/**
 * verify-build.mjs: assert the shipped build's contract.
 *
 * Run after `npm run build`. These are the properties that are easy to break by
 * accident and expensive to notice: the precache quietly swallowing 1,000 HTML
 * pages, a CDN link creeping back in, the offline fallback going missing.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = join(ROOT, 'build');

/**
 * The base the build under inspection was made with. Every absolute URL the app
 * emits is prefixed by it, so a checker that assumes "" cannot verify a Pages
 * build: it fails on the service worker path and, worse, passes everything
 * else against output it never looked at properly.
 */
const BASE = process.env.BASE_PATH ?? '';

const results = [];
let failed = 0;

function check(label, fn) {
	try {
		results.push({ ok: true, label, detail: fn() ?? '' });
	} catch (err) {
		failed++;
		results.push({ ok: false, label, detail: err.message });
	}
}

const assert = (cond, msg) => {
	if (!cond) throw new Error(msg);
};

if (!existsSync(BUILD)) {
	console.error('\n  no build/ directory: run `npm run build` first\n');
	process.exit(1);
}

function walk(dir, out = []) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) walk(p, out);
		else out.push(p);
	}
	return out;
}

const files = walk(BUILD);
const rel = (p) => p.slice(BUILD.length + 1).replace(/\\/g, '/');
const sw = readFileSync(join(BUILD, 'sw.js'), 'utf8');
const precached = [...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]);

// ── prerendered surface ──────────────────────────────────────────────────────
const html = files.filter((f) => extname(f) === '.html');

/* Counted from the data, never typed in. These were hardcoded at 970 and 94 and
   both went stale the moment the corpus grew, which is the third time a literal
   page count has drifted in this repo. The rule earned by those: a count is
   computed, or emitted and gated, or absent. Typed here it only ever records
   what was true the day somebody typed it.

   What is actually being checked is unchanged and still worth checking: that
   EVERY recipe and EVERY chapter got a prerendered page, so a routing or
   pagination regression that silently drops pages cannot ship. */
/*
 * Counted from the file the PAGES come from.
 *
 * This read recipes.full.json while `entries()` maps over `recipes`, which
 * src/lib/data.ts loads from recipes.index.json. Both are 1,844 today and in the
 * same slug order, so it was latent rather than live - but a check whose number
 * comes from a different file than the thing it checks is not checking, it is
 * agreeing by coincidence.
 *
 * The pair is asserted below, so the coincidence becomes a contract.
 */
const indexRecipes = JSON.parse(
	readFileSync(join(ROOT, 'src/lib/data/recipes.index.json'), 'utf8')
);
const expectedRecipes = indexRecipes.length;
const expectedChapters = JSON.parse(
	readFileSync(join(ROOT, 'src/lib/data/chapters.json'), 'utf8')
).length;

/*
 * The two recipe files are one corpus in two shapes: the index is what the app
 * eagerly loads and prerenders from, the full file is the lazy detail. Nothing
 * anywhere required them to hold the same dishes in the same order, so a
 * derivation that dropped a recipe from one would leave the other's pages
 * pointing at details that are not there - and every count in this file would
 * still add up, because each was read from whichever file happened to be handy.
 */
check('the two recipe files are the same corpus, in the same order', () => {
	const full = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/recipes.full.json'), 'utf8'));
	assert(
		full.length === indexRecipes.length,
		`index has ${indexRecipes.length}, full has ${full.length}`
	);
	const a = indexRecipes.map((r) => r.slug);
	const b = full.map((r) => r.slug);
	const firstDiff = a.findIndex((slug, i) => slug !== b[i]);
	assert(firstDiff === -1, `slug order diverges at ${firstDiff}: ${a[firstDiff]} vs ${b[firstDiff]}`);
	return `${a.length} slugs, identical order`;
});

check('every recipe has a prerendered page', () => {
	const n = html.filter((f) => rel(f).startsWith('recipe/')).length;
	assert(n === expectedRecipes, `found ${n}, data has ${expectedRecipes}`);
	return String(n);
});

check('every chapter has a prerendered page', () => {
	const n = html.filter((f) => rel(f).startsWith('chapter/')).length;
	assert(n === expectedChapters, `found ${n}, data has ${expectedChapters}`);
	return String(n);
});

/**
 * Asserted against techniques.json rather than a magic number: the table is
 * meant to grow, and a check that has to be edited every time it grows is a
 * check people learn to edit without reading.
 */
check('every live technique has a page', () => {
	const techniques = JSON.parse(
		readFileSync(join(ROOT, 'src', 'lib', 'data', 'techniques.json'), 'utf8')
	);
	const n = html.filter((f) => rel(f).startsWith('technique/')).length;
	assert(n === techniques.length, `${techniques.length} techniques but ${n} pages`);
	assert(
		techniques.every((t) => t.recipes.length > 0),
		'a technique shipped with no recipes'
	);
	return `${n} techniques`;
});

/**
 * Read the mode bar rather than a list kept alongside it.
 *
 * This check shipped as six hardcoded filenames and was already wrong: /family
 * had been a mode for months and nothing here knew. A tab that 404s is the most
 * visible failure the build can have, and the version of this check that could
 * not see a new tab was the version that let one through, which is the exact
 * argument the technique check twenty lines up makes about magic numbers.
 */
check('every mode in the bar has a page', () => {
	const layout = readFileSync(join(ROOT, 'src', 'routes', '+layout.svelte'), 'utf8');
	const open = layout.indexOf("const MODES = [");
	assert(open >= 0, 'could not find the MODES array in +layout.svelte');
	const close = layout.indexOf('];', open);
	assert(close > open, 'MODES array is not terminated');

	// String scanning, not a regex: the array is a literal list of literals,
	// and a regex here would be one more thing to get subtly wrong.
	const body = layout.slice(open, close);
	const hrefs = [];
	let at = body.indexOf("href: '");
	while (at >= 0) {
		const from = at + 7;
		hrefs.push(body.slice(from, body.indexOf("'", from)));
		at = body.indexOf("href: '", from);
	}
	// A floor, not a count. Its job is to catch a MODES array the scanner failed
	// to PARSE: zero hrefs would otherwise pass this check vacuously and then
	// assert nothing in the loop below. It is not a claim about how many tabs
	// the app should have, and the message must not say so: the bar went from
	// ten to five, then to four (Home, Levels, Library, Mine, the one nav the
	// three apps share) deliberately, and a gate that reads as "you broke the
	// parser" on correct code is a gate people learn to edit without reading.
	assert(
		hrefs.length >= 4,
		`parsed only ${hrefs.length} modes: either the bar lost a tab, or the scanner ` +
			'no longer recognises the MODES literal (it needs the exact declaration and single-quoted hrefs)'
	);

	for (const href of hrefs) {
		const file = href === '' ? 'index.html' : `${href.slice(1)}.html`;
		assert(existsSync(join(BUILD, file)), `mode "${href || '/'}" has no page (${file})`);
	}
	return `${hrefs.length} modes`;
});

check('a deep link renders its dish without JavaScript', () => {
	const page = readFileSync(join(BUILD, 'recipe', 'cacio-e-pepe.html'), 'utf8');
	assert(page.includes('Cacio e Pepe'), 'name missing from prerendered HTML');
	assert(page.includes('Pecorino Romano'), 'ingredients missing');
	assert(page.includes('the starch does the emulsifying'), 'note missing');
	return 'name, ingredients and note all in the HTML';
});

check('the collided slugs both resolved', () => {
	assert(existsSync(join(BUILD, 'recipe', 'bun-thit-nuong-vietnamese.html')), 'missing Vietnamese');
	assert(existsSync(join(BUILD, 'recipe', 'bun-thit-nuong-lunch-atlas.html')), 'missing Lunch Atlas');
	return 'both chapter-qualified pages exist';
});

/**
 * Every content page has one first-level heading and never skips a level.
 * All 171 chapter pages shipped for a long time with none at all - the
 * layout promotes the brandline to an h1 only on '/', and the chapter/filter
 * heading the pages shared with /recipes rendered as an h2 - so a screen
 * reader's outline for the largest single route family in the app began at
 * "Chapters" (the rail's own label) with no page title above it. A handful
 * of non-content surfaces (404, the offline fallback, the app shell, the
 * print-only guest menu) are exempt: none of them is a page a reader lands
 * on and reads by heading.
 */
check('every content page has an h1, and no page skips a heading level', () => {
	const EXEMPT = new Set(['404.html', 'fallback.html', 'shell.html', 'menu/guest.html']);
	const noH1 = [];
	const skips = [];
	for (const f of html) {
		const r = rel(f);
		if (EXEMPT.has(r)) continue;
		const levels = [...readFileSync(f, 'utf8').matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]));
		if (!levels.includes(1)) {
			noH1.push(r);
			continue;
		}
		let prev = 0;
		for (const lvl of levels) {
			if (prev && lvl - prev > 1) {
				skips.push(`${r}: h${prev} -> h${lvl}`);
				break;
			}
			prev = lvl;
		}
	}
	assert(noH1.length === 0, `${noH1.length} pages with no h1: ${noH1.slice(0, 5).join(', ')}`);
	assert(skips.length === 0, `${skips.length} pages skip a heading level: ${skips.slice(0, 5).join(', ')}`);
	return `${html.length - 4} content pages checked, all with a clean h1-down outline`;
});

// ── service worker ───────────────────────────────────────────────────────────
check('service worker generated', () => {
	assert(sw.length > 1000, 'sw.js is suspiciously small');
	assert(precached.length > 0, 'precache manifest is empty');
	return `${precached.length} entries`;
});

check('every precache entry exists on disk', () => {
	// The check that was too weak once: a manifestTransform bug prefixed all 66
	// entries with client/, every install fetch 404'd, and the service worker
	// never survived a single build. Counting entries did not catch it; only
	// resolving each URL against the build output does.
	const missing = precached.filter((u) => {
		const p = join(BUILD, decodeURIComponent(u.split('?')[0]).replace(/^\//, ''));
		return !existsSync(p);
	});
	assert(missing.length === 0, `${missing.length} entries 404 at install: ${missing.slice(0, 3).join(', ')}`);
	assert(!precached.some((u) => u.startsWith('client/') || u.includes('server/')), 'unstripped output-dir prefixes in manifest');
	return `${precached.length} entries, all real`;
});

check('the offline shell itself is precached', () => {
	assert(precached.some((u) => u.endsWith('shell.html')), 'shell.html missing from precache: offline navigation would fail');
	return 'shell.html in manifest';
});

check('service worker registers with an absolute path', () => {
	// SvelteKit's relative-paths default makes vite-pwa register './sw.js',
	// which resolves to /recipe/sw.js on a deep link and 404s, so a user whose
	// first visit is a shared link never gets offline capability.
	const chunks = walk(join(BUILD, '_app')).filter((f) => f.endsWith('.js'));
	const want = `\`${BASE}/sw.js\``;
	const registers = chunks.some((f) => readFileSync(f, 'utf8').includes(want));
	assert(registers, `no absolute ${BASE}/sw.js registration found: check kit paths.relative`);
	return `${BASE}/sw.js, scope ${BASE || '/'}`;
});

/**
 * Jekyll eats `_app/`. Without this file GitHub Pages deploys the HTML and
 * 404s every script, stylesheet and font it references, a blank page that
 * looks like a broken app rather than a missing dotfile.
 */
check('.nojekyll present for GitHub Pages', () => {
	assert(existsSync(join(BUILD, '.nojekyll')), 'missing build/.nojekyll: Jekyll will strip _app/');
	return 'Jekyll disabled';
});

/**
 * Guards the false green that hid the base-path failure: `verify:build` was run
 * against a stale build/ from an earlier, differently-based run and passed all
 * sixteen checks while the actual build had errored out.
 */
check('the build on disk matches the base being verified', () => {
	const page = readFileSync(join(BUILD, 'index.html'), 'utf8');
	const assetRef = BASE ? `${BASE}/_app/` : '/_app/';
	assert(
		page.includes(assetRef),
		`index.html has no ${assetRef} reference: build/ was made with a different BASE_PATH than ${JSON.stringify(BASE)}`
	);
	return `base ${JSON.stringify(BASE)}`;
});

check('precache holds no prerendered HTML', () => {
	const pages = precached.filter((u) => u.includes('.html') && !u.includes('shell.html'));
	assert(pages.length === 0, `${pages.length} HTML pages precached: ${pages.slice(0, 3).join(', ')}`);
	return 'none: navigateFallback reconstructs them';
});

/**
 * The check this replaced was `/shell\.html/.test(sw)`, which passes whether
 * the fallback reads 'shell.html' or '/shell.html', and the difference between
 * those two strings was the entire offline story on the deployed origin. A
 * substring test cannot see a resolution bug; resolve it the way Workbox does.
 */
check('offline navigation fallback resolves to a precached URL', () => {
	assert(existsSync(join(BUILD, 'shell.html')), 'shell.html not emitted');

	const m = sw.match(/createHandlerBoundToURL\(\s*["']([^"']+)["']\s*\)/);
	assert(m, 'no createHandlerBoundToURL(...) in sw.js: navigateFallback is not wired at all');
	const fallback = m[1];

	// Workbox resolves the fallback AND every precache key against the service
	// worker's own location. Reproduce that, at the base this build targets.
	const swUrl = new URL(`https://example.test${BASE}/sw.js`);
	const resolved = new URL(fallback, swUrl).href;
	const precachedUrls = precached.map((u) => new URL(u, swUrl).href);

	assert(
		precachedUrls.includes(resolved),
		`navigateFallback ${JSON.stringify(fallback)} resolves to ${resolved}, which is NOT in the ` +
			`precache: createHandlerBoundToURL throws non-precached-url and the NavigationRoute ` +
			`never registers, so the app has no offline navigation`
	);
	return `${fallback} -> ${resolved.replace('https://example.test', '')}`;
});

/* The floor deck's own weight, measured the way the budget is: each emitted file
   compacted and gzipped, summed. It sits beside the per-recipe figure because a
   raise argued from the wrong number is how a budget stops meaning anything:
   the deck adds terms, not recipes, and the per-recipe figure cannot see it. */
function deckCost() {
	const at = (name) => join(ROOT, 'src', 'lib', 'data', name);
	if (!existsSync(at('floor-deck.json'))) return null;
	const emitted = JSON.parse(readFileSync(at('floor-deck.json'), 'utf8')).cards ?? [];
	const cards = emitted.length;
	if (!cards) return null;
	let gz = 0;
	for (const name of ['floor-deck.json', 'floor-deck.traps.json', 'floor-deck.index.json']) {
		if (!existsSync(at(name))) continue;
		gz += gzipSync(JSON.stringify(JSON.parse(readFileSync(at(name), 'utf8')))).length;
	}
	/* The first id EMITTED, not fd_0001: every id is minted on day one, but a
	   planned card is never emitted, and the first section written was not the
	   first section. This check shipped looking for fd_0001 and failed on the
	   first real deck, while a browser test was opening that deck offline. */
	return { cards, gz, firstId: emitted[0].id };
}

/* Raised from 2.7 MB to 3.0 MB on 2026-09-27, by the owner's decision, for
   the study material: the Plates' transcriptions (twenty reference plates
   as text, so they read and quiz offline from the first launch; the
   pictures themselves stay out, see below) and the level primers. At the
   raise the precache stood at 2.688 MB against the old cap.

   Raised from 3.0 MB to 3.5 MB on 2026-10-03, by the owner's decision of
   that day to raise every cap that constrains the House: the House engine
   the Table imports from src/lib/house, the /menu screens that read and
   keep her marks, and the quiz modes that drill them. The ported engine,
   the wings' house screen, the quote bank and the packs stay lazy and out
   of the manifest (SHARED_LAZY below), so what the raise buys is the
   Table's own screens. At the raise the precache stood at 2.887 MB against
   the old cap.

   Raised from 3.5 MB to 4.0 MB on 2026-10-12, by the owner's decision of
   that day, for Cuisine: the World Table's sixth tab, French and Creole
   cooking in depth for the kitchen and the floor at Brennan's, about 165
   entries in twelve chapters (the stocks and the mother sauces, butter and
   emulsions, the methods, Creole and Cajun, the larder, the old houses,
   Brennan's own plates, pastry, kitchen French, the history and food
   safety), each with its cards, its questions, its ordered methods and its
   family matches. All of it is precached, the index and every chapter, so
   it reads, flips and quizzes in a walk-in with no signal from the first
   launch, the Floor Deck's argument; the alternative weighed, the chapter
   bodies fetched on demand behind a runtime cache (the Cook at home
   pattern), is the fallback if Cuisine's own cost (printed by the check
   "Cuisine installs with the app") passes 0.6 MB. The owner's standing
   instruction is to raise every cap rather than thin the material, and the
   reason is written here as it asks. At the raise the precache stood at
   3.086 MB against the old cap, with Cuisine's seed of three entries in;
   the plan put the whole at about 0.40 to 0.48 MB.

   Raised from 4.0 MB to 4.5 MB on 2026-10-17, when Cuisine landed whole: 165
   entries, 1,928 cards and 1,444 questions cost 718 KB gzipped (4.35 KB an
   entry), past the 0.6 MB line above, and the precache stood at 3.847 MB,
   0.15 MB under the old cap. The material stays precached rather than
   fetched: a trainee's walk-in has no signal, and the owner's standing
   instruction is to raise the cap rather than thin the material or make it
   best-effort offline. The new headroom is for the next room's additions,
   so a feature does not meet the cap the week it lands. */
const CAP_MB = 4.5;

check(`precache stays under ${CAP_MB} MB gzipped`, () => {
	let raw = 0;
	let gz = 0;
	for (const f of files) {
		const r = '/' + rel(f);
		if (!precached.some((u) => u === r || u === rel(f))) continue;
		const b = readFileSync(f);
		raw += b.length;
		gz += gzipSync(b).length;
	}
	// Fall back to the whole non-HTML payload if URL matching missed (the plugin
	// may prefix entries); the point is to notice growth, not to be clever.
	if (gz === 0) {
		for (const f of files) {
			if (extname(f) === '.html' || extname(f) === '.woff') continue;
			const b = readFileSync(f);
			raw += b.length;
			gz += gzipSync(b).length;
		}
	}
	const mb = gz / 1048576;
	/* The ceiling moved from 2 MB to 2.5 MB when the corpus went from 970 recipes
	   to 1710. That is a deliberate decision, not a number nudged to make a red
	   check green: what this budget protects is the install, the one moment a
	   phone downloads the whole book to work offline forever after, and 2.15 MB
	   for 1710 recipes is a better trade than 2 MB for 970. Note the cost per
	   recipe FELL, which is the real signal here.

	   Raise it again only for a comparable gain in what the reader gets offline.
	   A jump with no new content is a regression in something shared, and the
	   per-recipe figure below is what makes the difference visible.

	   Raised from 2.5 MB to 2.65 MB on 2026-09-19, by the owner's decision, for
	   the Floor Deck: a staff-training deck of 300 terms that has to install
	   with the app and open in a walk-in with no signal, from the first launch.
	   The alternative weighed was shipping the deck as a fetched static JSON
	   behind a runtime cache, which keeps the cap and makes offline best effort;
	   a training tool that works only after it has been opened once on a good
	   connection was the wrong trade. At the raise the precache stood at
	   2,619,178 bytes, 2,262 under the old cap, and the new one is
	   2.65 * 1048576 = 2,778,726. The per-recipe figure cannot argue this
	   raise, because the deck adds no recipes, so the deck's own cost per card
	   is printed beside it. The next raise is argued from whichever of the two
	   figures the new content actually moves.

	   Raised again, 2.65 to 2.70 MB, later the same day and by the same owner,
	   argued from the deck figure as the paragraph above asks. Three sections in
	   (74 cards), a section of cards measured about 396 bytes each at the
	   margin, so the 226 still to write needed ~90 KB, and Producers in My Menu
	   was still to ship, against ~97 KB left under 2.65: a finish within a few
	   KB either side. The owner was offered shorter cards or fewer of them and
	   chose neither, in so many words: raise it by whatever makes this the best
	   training app it can be. 2.70 is the smallest round figure that carries
	   every card at the depth the first three sections set, plus the producer
	   screens, with room to spare, and it is 2.70 * 1048576 = 2,831,155. At the
	   raise the last measured build stood at 2.544 MB with 44 cards.

	   This check is the only place a headroom figure is written down. Every
	   copy of one in a comment elsewhere went stale within a month. */
	const perRecipe = gz / expectedRecipes;
	const deck = deckCost();
	assert(mb < CAP_MB, `${mb.toFixed(3)} MB gzipped against a cap of ${CAP_MB}`);
	return `${mb.toFixed(3)} MB gzipped, ${(perRecipe / 1024).toFixed(2)} KB per recipe, ` +
		(deck
			? `${(deck.gz / deck.cards / 1024).toFixed(2)} KB per deck card ` +
				`(${deck.cards} cards, ${(deck.gz / 1024).toFixed(1)} KB)`
			: 'deck not built') +
		` (${(raw / 1048576).toFixed(2)} MB raw)`;
});

check('the floor deck installs with the app', () => {
	const deck = deckCost();
	if (!deck) return 'deck not built';
	/* Find the chunk by the first EMITTED id, not by name: chunk names are
	   content hashes. A deck that is lazily imported and then left out of the
	   precache would pass every other check here and fail a server in a
	   basement. */
	/* The bare id, not the quoted one: Vite may emit a large JSON module as
	   JSON.parse("...") with its quotes escaped. */
	const chunks = files.filter(
		(f) => extname(f) === '.js' && readFileSync(f, 'utf8').includes(deck.firstId)
	);
	assert(chunks.length, `no built chunk carries ${deck.firstId}: the deck never reached the bundle`);
	const missing = chunks
		.map(rel)
		.filter((r) => !precached.some((u) => u === '/' + r || u === r));
	assert(!missing.length, `these hold deck data and are NOT in the precache: ${missing.join(', ')}`);
	return `${chunks.length} chunk(s), all precached`;
});

check('the levels data installs with the app', () => {
	/* The four levels' file is what the home paints its cards from and what
	   every level page lists; a lazily imported levels.json left out of the
	   precache would open a home with no word and no figure in a walk-in. Found
	   by a key only that file carries, since chunk names are content hashes. */
	const chunks = files.filter((f) => extname(f) === '.js' && readFileSync(f, 'utf8').includes('moduleTerms'));
	assert(chunks.length, 'no built chunk carries "moduleTerms": levels.json never reached the bundle');
	const missing = chunks.map(rel).filter((r) => !precached.some((u) => u === '/' + r || u === r));
	assert(!missing.length, `these hold the levels data and are NOT in the precache: ${missing.join(', ')}`);
	return `${chunks.length} chunk(s), all precached`;
});

check('the plates ship as text in the install and as pictures on demand', () => {
	/* Two halves, and the split is the design: the transcriptions are a lazily
	   imported chunk that installs with the app (found by a key only that
	   file carries); the pictures are static files the worker keeps only once
	   opened, and not one of them may be precached, or the install would grow
	   by seven megabytes for drawings a reader opens one at a time. */
	const chunks = files.filter((f) => extname(f) === '.js' && readFileSync(f, 'utf8').includes('lexiconCategories'));
	assert(chunks.length, 'no built chunk carries "lexiconCategories": plates.json never reached the bundle');
	const missing = chunks.map(rel).filter((r) => !precached.some((u) => u === '/' + r || u === r));
	assert(!missing.length, `these hold the plates' text and are NOT in the precache: ${missing.join(', ')}`);
	const plateData = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/plates.json'), 'utf8'));
	const pictures = files.filter((f) => /^(?:plates\/|standards\/|house\/brennans\/)/.test(rel(f)) && f.endsWith('.webp'));
	/* An archival original is a third picture, not a second teaching page.
	   Verify the actual graph rather than dividing the file count by two. */
	for (const plate of plateData.plates) {
		assert(/-v\d+\.webp$/.test(plate.image.src), `${plate.slug}: teaching image URL is not versioned`);
		assert(/-v\d+\.thumb\.webp$/.test(plate.image.thumb), `${plate.slug}: teaching thumbnail URL is not versioned`);
		for (const resource of [plate.image.src, plate.image.thumb, `plates/archive/${plate.slug}.webp`]) {
			assert(existsSync(join(BUILD, resource)), `${plate.slug}: missing picture ${resource}`);
		}
		assert(existsSync(join(BUILD, `plates/${plate.slug}.html`)) || existsSync(join(BUILD, `plates/${plate.slug}/index.html`)), `${plate.slug}: no prerendered teaching page`);
	}
	const cached = pictures.map(rel).filter((r) => precached.some((u) => u === '/' + r || u === r));
	assert(!cached.length, `plate pictures in the precache: ${cached.slice(0, 3).join(', ')}`);
	const pages = html.filter((f) => rel(f).startsWith('plates/') && rel(f).endsWith('.html')).length;
	assert(pages >= plateData.plates.length, `${pages} plate pages for ${plateData.plates.length} plates`);
	return `${chunks.length} text chunk(s) precached, ${pictures.length} pictures on demand, ${pages} pages`;
});

check('every fall ingredient study ships with its key and pictures on demand', () => {
	const art = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/fall-menu-art-2026.json'), 'utf8'));
	const resources = art.items.flatMap((item) => [item.src, item.thumbnailSrc])
		.map((resource) => resource.replace('img/fall-2026/', 'house/brennans/fall-'));
	for (const resource of resources) {
		assert(existsSync(join(BUILD, resource)), `fall study missing ${resource}`);
		assert(!precached.some((u) => u.replace(/^\//, '') === resource), `${resource} must stay on demand`);
		assert(readFileSync(join(BUILD, resource)).equals(readFileSync(join(ROOT, 'static', resource))), `${resource} differs from its reviewed original`);
	}
	const chunks = files.filter((f) => extname(f) === '.js' && readFileSync(f, 'utf8').includes(art.items[0].caption));
	assert(chunks.length, 'fall image teaching key never reached the bundle');
	for (const chunk of chunks) assert(precached.some((u) => u.replace(/^\//, '') === rel(chunk)), `fall teaching key ${rel(chunk)} is not precached`);
	return `${art.items.length} studies, ${resources.length} exact pictures on demand, teaching key precached`;
});

check('every Brennan final presentation ships on demand with its readable ingredient cues', () => {
	const art = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/brennans-final-dishes.json'), 'utf8'));
	const house = JSON.parse(readFileSync(join(ROOT, 'static/shared/packs/brennans-new-orleans.v1.oothouse.json'), 'utf8')).house;
	const fall = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/fall-menu-2026.json'), 'utf8'));
	const aliases = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/brennans-final-dish-links.json'), 'utf8'));
	assert(Object.keys(aliases).length === 8 && new Set(Object.values(aliases)).size === 8, 'the eight canonical fall dishes must have one-to-one legacy image bindings');
	for (const [dishId, fallId] of Object.entries(aliases)) {
		assert(house.dishes.some(d => d.id === dishId), `unknown canonical dish binding ${dishId}`);
		assert(fall.items.some(d => d.id === fallId && d.kind === 'dish'), `unknown fall dish binding ${fallId}`);
	}
	/* The plated dishes: every dish of the pack but the ones filed from a printed sheet with no plate.
	   The sections are named once, in src/lib/brennans-final-dishes.ts (UNPLATED_SECTIONS), and read
	   from there, so this check and the unit test move together. */
	const unplatedSource = readFileSync(join(ROOT, 'src/lib/brennans-final-dishes.ts'), 'utf8').match(/UNPLATED_SECTIONS[^=]*=\s*(\[[^\]]*\])/);
	assert(unplatedSource, 'src/lib/brennans-final-dishes.ts no longer names UNPLATED_SECTIONS');
	const unplatedSections = JSON.parse(unplatedSource[1].replace(/'/g, '"'));
	/* And the everyday dishes filed from a page with no plate, named once beside them (UNPLATED_DISHES). */
	const unplatedIdsSource = readFileSync(join(ROOT, 'src/lib/brennans-final-dishes.ts'), 'utf8').match(/UNPLATED_DISHES[^=]*=\s*(\[[^\]]*\])/);
	assert(unplatedIdsSource, 'src/lib/brennans-final-dishes.ts no longer names UNPLATED_DISHES');
	const unplatedIds = JSON.parse(unplatedIdsSource[1].replace(/'/g, '"'));
	const plated = house.dishes.filter(d => !unplatedSections.includes((d.section ?? '').trim()) && !unplatedIds.includes(d.id));
	const expected = [...plated.filter(d => !aliases[d.id]).map(d => `house:${d.id}`), ...fall.items.filter(d => d.kind === 'dish').map(d => `fall:${d.id}`)].sort();
	const keys = art.items.map(item => `${item.collection}:${item.itemId}`).sort();
	assert(JSON.stringify(keys) === JSON.stringify(expected), 'final presentations must cover every plated dish and legacy fall route without duplicate images');
	const resources = art.items.flatMap(item => [item.src, item.thumbnailSrc]);
	assert(new Set(resources).size === resources.length, 'final presentations must use separate image pairs');
	for (const resource of resources) {
		assert(existsSync(join(BUILD, resource)), `final presentation missing ${resource}`);
		assert(!precached.some(u => u.replace(/^\//, '') === resource), `${resource} must stay on demand`);
		assert(readFileSync(join(BUILD, resource)).equals(readFileSync(join(ROOT, 'static', resource))), `${resource} differs from its reviewed original`);
	}
	const chunks = files.filter(f => extname(f) === '.js' && readFileSync(f, 'utf8').includes('Illustrative final presentation'));
	assert(chunks.length, 'final presentation label never reached the bundle');
	for (const chunk of chunks) assert(precached.some(u => u.replace(/^\//, '') === rel(chunk)), `final presentation text ${rel(chunk)} is not precached`);
	return `${plated.length} plated dishes (${house.dishes.length - plated.length} filed with no plate) and ${Object.keys(aliases).length} legacy fall routes, ${resources.length} images on demand`;
});

check('the primers ship in the install, and each level has its reader page', () => {
	/* The primers are the text of /level/[n]/read: a lazily imported chunk
	   found by a key only that file carries, precached so the shell can
	   rebuild the page offline, and four prerendered pages on disk. The
	   count of primers is the data's business (PRIMERS_COMPLETE in
	   tools/derive/primers.mjs); this only proves what is written reaches
	   the install. */
	/* Vite emits a small JSON import as an object literal (primers:[) and a
	   large one as JSON.parse of a string (primers\":[), so the needle allows
	   the escaped quote. */
	const chunks = files.filter((f) => extname(f) === '.js' && /primers(?:\\")?:\[/.test(readFileSync(f, 'utf8')));
	assert(chunks.length, 'no built chunk carries primers:[ : primers.json never reached the bundle');
	const missing = chunks.map(rel).filter((r) => !precached.some((u) => u === '/' + r || u === r));
	assert(!missing.length, `these hold the primers and are NOT in the precache: ${missing.join(', ')}`);
	const pages = [1, 2, 3, 4].filter((n) => html.some((f) => rel(f) === `level/${n}/read.html` || rel(f) === `level/${n}/read/index.html`));
	assert(pages.length === 4, `${pages.length} of 4 level reader pages on disk`);
	return `${chunks.length} chunk(s) precached, 4 reader pages`;
});

/* Cuisine, the sixth tab (tools/derive/cuisine.mjs, stores/cuisine.svelte.ts):
   the index and every chapter file with a body are lazy chunks the worker
   installs, so Cuisine reads, flips and quizzes offline from the first launch.
   Each is found by what only it carries, since chunk names are content
   hashes: the index by its byDish key (assessability.json carries a
   byTechnique too, so that one is no needle); a chapter by its first card's id
   (else its first steps or match id) in a chunk that is not the index's,
   because the index names every id too. A card id is the needle rather than
   an entry id because Brennan's generated match names other chapters'
   entries. Cuisine's cost is printed here, gzipped and per entry, because a
   raise of the cap is argued from it (CAP_MB above). */
check('Cuisine installs with the app', () => {
	const dir = join(ROOT, 'src', 'lib', 'data', 'cuisine');
	assert(existsSync(join(dir, 'index.json')), 'src/lib/data/cuisine/index.json missing: run node tools/derive/cuisine.mjs');
	const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
	const js = files.filter((f) => extname(f) === '.js');
	const text = new Map(js.map((f) => [f, readFileSync(f, 'utf8')]));
	/* An object literal (byDish:), or JSON.parse of a string with the quotes
	   plain or escaped. */
	const indexChunks = js.filter((f) => /\bbyDish\\?"?:/.test(text.get(f) ?? ''));
	assert(indexChunks.length, 'no built chunk carries byDish: the Cuisine index never reached the bundle');
	const chunks = new Set(indexChunks);
	const written = index.chapters.filter((/** @type {{ file: string | null }} */ c) => c.file);
	for (const head of written) {
		assert(existsSync(join(dir, head.file)), `src/lib/data/cuisine/${head.file} missing, though the index names it`);
		const body = JSON.parse(readFileSync(join(dir, head.file), 'utf8'));
		const id = body.entries?.[0]?.cards?.[0]?.id ?? body.steps?.[0]?.id ?? body.matches?.[0]?.id;
		assert(id, `${head.file} holds no card, steps or match to find it by`);
		const found = js.filter((f) => !indexChunks.includes(f) && (text.get(f) ?? '').includes(id));
		assert(found.length, `no built chunk but the index's carries ${id}: ${head.file} never reached the bundle`);
		for (const f of found) chunks.add(f);
	}
	const missing = [...chunks].map(rel).filter((r) => !precached.some((u) => u === '/' + r || u === r));
	assert(!missing.length, `these hold Cuisine and are NOT in the precache: ${missing.join(', ')}`);
	const kb = [...chunks].reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1024;
	const entries = index.entries.length;
	return (
		`${chunks.size} chunk(s), index and ${written.length} chapter(s), all precached, ${kb.toFixed(1)} KB gzipped, ` +
		(entries ? `${(kb / entries).toFixed(2)} KB per entry (${entries} entries)` : 'no entries yet')
	);
});

check('cuisine.html exists with an h1', () => {
	const file = join(BUILD, 'cuisine.html');
	assert(existsSync(file), 'build/cuisine.html missing: the Cuisine tab has no prerendered page');
	assert(/<h1[ >]/.test(readFileSync(file, 'utf8')), 'build/cuisine.html has no h1');
	return 'prerendered, with its h1';
});

/* The language tabs (tools/languages/build-languages.mjs, /words/[lang]): each
   data file has its prerendered page with its h1, its words reach a built chunk
   the worker installs, found by the last entry's id (an id only that file
   carries), and More opens it; a language that links words to the Chef's
   Lexicon (French) links only to terms that exist. The chunk's weight is printed because the cap
   above is argued from what each room adds. */
check('every language tab is prerendered, installs its words and has its door in More', () => {
	const dir = join(ROOT, 'src', 'lib', 'data', 'languages');
	const langs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
	assert(langs.length, 'src/lib/data/languages holds no language: run node tools/languages/build-languages.mjs');
	const more = join(BUILD, 'more.html');
	assert(existsSync(more), 'build/more.html missing');
	const moreHtml = readFileSync(more, 'utf8');
	const js = files.filter((f) => extname(f) === '.js');
	const out = [];
	for (const lang of langs) {
		const data = JSON.parse(readFileSync(join(dir, `${lang}.json`), 'utf8'));
		const page = join(BUILD, 'words', `${lang}.html`);
		assert(existsSync(page), `build/words/${lang}.html missing: /words/${lang} was not prerendered`);
		const html = readFileSync(page, 'utf8');
		assert(/<h1[ >]/.test(html), `build/words/${lang}.html has no h1`);
		assert(html.includes(data.title), `build/words/${lang}.html does not name "${data.title}"`);
		const needle = data.entries[data.entries.length - 1].id;
		const chunks = js.filter((f) => readFileSync(f, 'utf8').includes(needle));
		assert(chunks.length, `no built chunk carries ${needle}: the ${lang} words never reached the bundle`);
		const missing = chunks.map(rel).filter((r) => !precached.some((u) => u === '/' + r || u === r));
		assert(!missing.length, `these hold the ${lang} words and are NOT in the precache: ${missing.join(', ')}`);
		assert(
			moreHtml.includes(`href="${BASE}/words/${lang}"`),
			`build/more.html has no door to ${BASE}/words/${lang}`
		);
		const linked = data.entries.filter((e) => e.lexicon);
		if (linked.length) {
			const slugs = new Set(JSON.parse(readFileSync(join(ROOT, 'src', 'lib', 'data', 'lexicon.json'), 'utf8')).map((t) => t.slug));
			const lost = [...new Set(linked.map((e) => e.lexicon).filter((s) => !slugs.has(s)))];
			assert(!lost.length, `${lang} links to Lexicon terms that do not exist: ${lost.join(', ')}`);
			assert(existsSync(join(BUILD, 'lexicon.html')), `build/lexicon.html missing: the ${lang} Lexicon links would open nothing`);
		}
		const kb = chunks.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1024;
		out.push(`${lang}: ${data.entries.length} entries${linked.length ? `, ${linked.length} to the Lexicon` : ''}, ${kb.toFixed(1)} KB gzipped`);
	}
	return out.join('; ');
});

// ── offline integrity ────────────────────────────────────────────────────────
/*
 * api.anthropic.com is the one host a shipped file may name, and exactly one
 * shipped file may name it: the Maitre d' client, which calls out only when a
 * person has added their own key and pressed a button that says what it
 * sends. The check's name stays honest because that file is loaded lazily and
 * nothing in the build references the host at load time. A second file naming
 * it would be a second place for a menu to be sent, and fails here.
 */
const THIRD_PARTY_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'unpkg.com', 'api.anthropic.com'];
const HOST_ALLOWANCE = { 'api.anthropic.com': 'shared/oot-maitre.js' };
const MAITRE_CLIENT = 'shared/oot-maitre.js';

check('no third-party resource references', () => {
	const offenders = [];
	for (const f of files) {
		if (!['.html', '.css', '.js'].includes(extname(f))) continue;
		const text = readFileSync(f, 'utf8');
		for (const host of THIRD_PARTY_HOSTS) {
			if (text.includes(host) && HOST_ALLOWANCE[host] !== rel(f)) offenders.push(`${rel(f)} -> ${host}`);
		}
	}
	assert(offenders.length === 0, offenders.slice(0, 3).join('; '));
	return "fonts self-hosted, no CDNs, Anthropic named by the Maitre d' client alone";
});

check("the Maitre d' client ships and is NOT precached", () => {
	/* Lazy and online-only by design: it costs no cap bytes and no app breaks
	   offline without it. A glob change that swept it into the manifest would
	   pass every size check today and put a client nobody asked for on every
	   device tomorrow. */
	assert(existsSync(join(BUILD, MAITRE_CLIENT)), `build/${MAITRE_CLIENT} missing: static/shared/oot-maitre.js did not ship`);
	const listed = precached.filter((u) => u.split('?')[0].endsWith(MAITRE_CLIENT));
	assert(listed.length === 0, `precache lists the Maitre d' client: ${listed.join(', ')}`);
	const text = readFileSync(join(BUILD, MAITRE_CLIENT), 'utf8');
	assert(text.includes('api.anthropic.com'), 'the shipped client no longer names its host: the allowance above is now dead weight');
	return 'shipped, lazy, zero cap bytes';
});

/*
 * The other shared files the plain wings and the hub load from this build's
 * static/shared, and the Table itself never loads: the House engine ported
 * for a wing with no bundler (the Table imports src/lib/house directly), the
 * wings' read-and-keep screen, and the quote bank. Each must ship, each must
 * stay out of the precache (a glob change that swept one in would pass every
 * size check today and install a script nobody asked for tomorrow), and
 * none may name the one host the allowance above reserves for the client:
 * a second file naming it is a second place for a menu to be sent. The
 * maitre check keeps its own label and its own host assertion above; these
 * are its siblings, generalised over the list so the next lazy file is one
 * line here.
 */
const SHARED_LAZY = ['shared/oot-house.js', 'shared/oot-house-ui.js', 'shared/oot-quotes.js'];
const SHARED_PACKS = 'shared/packs';

for (const lazy of SHARED_LAZY) {
	check(`${lazy} ships and is NOT precached`, () => {
		assert(existsSync(join(BUILD, lazy)), `build/${lazy} missing: static/${lazy} did not ship`);
		const listed = precached.filter((u) => u.split('?')[0].endsWith(lazy));
		assert(listed.length === 0, `precache lists ${lazy}: ${listed.join(', ')}`);
		const text = readFileSync(join(BUILD, lazy), 'utf8');
		for (const host of Object.keys(HOST_ALLOWANCE)) {
			assert(!text.includes(host), `${lazy} names ${host}, which only ${HOST_ALLOWANCE[host]} may name`);
		}
		return 'shipped, lazy, zero cap bytes';
	});
}

check('the house packs, when shipped, are NOT precached', () => {
	const dir = join(BUILD, SHARED_PACKS);
	if (!existsSync(dir)) return 'no packs shipped yet';
	const packs = walk(dir).map(rel);
	const listed = precached.filter((u) => u.split('?')[0].replace(/^\//, '').startsWith(SHARED_PACKS + '/'));
	assert(listed.length === 0, `precache lists a pack: ${listed.join(', ')}`);
	return `${packs.length} pack(s) on demand`;
});

/* Cook at home (tools/derive/kitchen.mjs, src/lib/kitchen.ts): the four
   level files are fetched on demand and kept by the worker's
   oot-table-kitchen-v1 route, never installed; the slim index that names all
   400 dishes rides in the precache so the level page's lists draw offline
   from the first launch. */
check('Cook at home: the four level files ship and are NOT precached; the index is', () => {
	const dir = join(BUILD, 'kitchen-data');
	assert(existsSync(dir), 'build/kitchen-data missing: static/kitchen-data did not ship (node tools/derive/kitchen.mjs)');
	const levels = [1, 2, 3, 4].map((l) => `kitchen-data/level-${l}.json`);
	for (const f of levels) assert(existsSync(join(BUILD, f)), `build/${f} missing`);
	const listed = precached.filter((u) => u.split('?')[0].replace(/^\//, '').startsWith('kitchen-data/'));
	assert(listed.length === 0, `precache lists a kitchen level: ${listed.join(', ')}`);
	const indexChunk = files.find((f) => extname(f) === '.js' && readFileSync(f, 'utf8').includes('soft-boiled-eggs-and-soldiers'));
	assert(indexChunk, 'no emitted chunk carries the kitchen index');
	const r = rel(indexChunk);
	assert(precached.some((u) => u === r || u === '/' + r), `the kitchen index chunk ${r} is not precached`);
	const kb = levels.reduce((n, f) => n + gzipSync(readFileSync(join(BUILD, f))).length, 0) / 1024;
	return `4 level files on demand (${kb.toFixed(0)} KB gzipped), the index precached (${(gzipSync(readFileSync(indexChunk)).length / 1024).toFixed(1)} KB)`;
});

check('fonts are latin subsets only', () => {
	const woff2 = files.filter((f) => extname(f) === '.woff2');
	assert(woff2.length > 0, 'no woff2 emitted');
	assert(woff2.length <= 16, `${woff2.length} font files: a non-latin subset has crept back in`);
	return `${woff2.length} files`;
});

/*
 * One product, one manifest, one robots.txt: both live at the ORIGIN ROOT of
 * Outside Of Time and this wing ships neither. static/manifest.webmanifest
 * used to be here, and with it a gate that read every figure out of its
 * description and checked each against totals.json, because a static file
 * cannot interpolate and had drifted to "970 recipes", 874 dishes stale. The
 * product's manifest quotes no figures; the wing's is gone; the gate that
 * kept it honest went with it.
 *
 * What is asserted instead: the two files are absent from the build, the
 * precache does not list a manifest (the glob still names the extension, so
 * a file that crept back into static/ would be precached and this would say
 * so), the icons the product's manifest points into this wing for are still
 * shipped, and no page links a manifest INSIDE this build: the only manifest
 * a page may link is the product's, above base.
 */
check('no manifest or robots of its own, icons still shipped', () => {
	assert(!existsSync(join(BUILD, 'manifest.webmanifest')), 'build/manifest.webmanifest exists: the product has one manifest, at the root');
	assert(!existsSync(join(BUILD, 'robots.txt')), 'build/robots.txt exists: the product has one robots.txt, at the root');
	const listed = precached.filter((u) => u.split('?')[0].endsWith('.webmanifest'));
	assert(listed.length === 0, `precache lists a manifest: ${listed.join(', ')}`);
	for (const icon of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
		assert(existsSync(join(BUILD, icon)), `missing icon ${icon}`);
	}
	const index = readFileSync(join(BUILD, 'index.html'), 'utf8');
	const own = `href="${BASE}/manifest.webmanifest"`;
	assert(!index.includes(own), `index.html links ${own}, a manifest this build does not ship`);
	const links = index.match(/<link[^>]+rel="manifest"[^>]*>/g) ?? [];
	return links.length ? `links the product manifest only: ${links[0].match(/href="([^"]*)"/)?.[1]}` : 'no manifest link (standalone)';
});

/*
 * And the layout must not grow a new literal where a total belongs. The rule
 * is narrow on purpose: a bare integer of three digits or more, inside the
 * description meta or the footer, is a corpus figure that should have been
 * interpolated. Years, pixel values and the rest of the file are none of its
 * business.
 */
check('no hardcoded corpus figure in the masthead or footer', () => {
	const layout = readFileSync(join(ROOT, 'src', 'routes', '+layout.svelte'), 'utf8');
	const spans = [];
	const desc = layout.match(/name="description"[\s\S]{0,400}?\/>/);
	if (desc) spans.push(['meta description', desc[0]]);
	const foot = layout.match(/<footer>[\s\S]*?<\/footer>/);
	if (foot) spans.push(['footer', foot[0]]);
	assert(spans.length === 2, 'could not find both the description meta and the footer');
	const offenders = [];
	for (const [where, text] of spans) {
		for (const m of text.matchAll(/\b\d{3,}\b/g)) offenders.push(`${where}: ${m[0]}`);
	}
	assert(offenders.length === 0, `hardcoded figure - interpolate TOTALS instead (${offenders.join('; ')})`);
	return 'both interpolate';
});

// ── report ───────────────────────────────────────────────────────────────────
const pad = (s, n) => String(s).padEnd(n);
console.log('\n  verifying build/\n');
for (const r of results) console.log(`  ${r.ok ? '✓' : '✗'} ${pad(r.label, 46)} ${r.detail}`);
console.log('');
if (failed) {
	console.error(`  ${failed} of ${results.length} checks FAILED\n`);
	process.exit(1);
}
console.log(`  all ${results.length} checks passed\n`);
