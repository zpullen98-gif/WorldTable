/**
 * build-data.mjs: turn the raw extracted literals into the typed JSON the app
 * actually ships.
 *
 * This is where every regex that used to run at render time runs instead: once,
 * here, with its output committed. The payoff is that tuning a keyword table
 * shows up as a reviewable `git diff` over recipes.index.json rather than as a
 * behaviour change nobody can see, and the app never does 970 linear scans of a
 * 970-element array to paint a grid.
 *
 * Output (src/lib/data/):
 *   recipes.index.json  : RecipeSummary[], shipped eagerly for the grid
 *   recipes.full.json   : RecipeDetail[], lazy + precached for offline
 *   chapters.json       : ChapterRef[], the cuisine rail
 *   lexicon.json, pantry.json, study.json, substitutions.json, cellar.json
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reviveRegex } from './extract-lib.mjs';
import { slugify, qualifiedSlugs } from './slugify.mjs';
import { deriveDiet } from './derive/diet.mjs';
import { deriveSeason } from './derive/season.mjs';
import { deriveEquipment } from './derive/equipment.mjs';
import { deriveFlavor } from './derive/flavor.mjs';
import { deriveCost, costBlob } from './derive/cost.mjs';
import { derivePairing } from './derive/pairing.mjs';
import { deriveTechniques, deriveFilms } from './derive/films.mjs';
import { fullTechTable, LEXICON_ANCHOR, SUPPLEMENT } from './derive/technique-table.mjs';
import { attachFilms } from './derive/technique-films.mjs';
import { RECIPE_SUPPLEMENT, SUPPLEMENT_ATLASES } from './derive/recipes-supplement.mjs';
import { placeOf, placedChapters } from './derive/geography.mjs';
import { buildCrosslinks } from './derive/crosslinks.mjs';
import { STANDARDS, MIN_MARKS, MAX_MARKS } from './derive/standards.mjs';
import {
	TECHNIQUE_STANDARDS,
	TECHNIQUE_GATE_MIN_RECIPES,
	JUDGED_BY_MAX
} from './derive/technique-standards.mjs';
import { buildPalate } from './derive/palate.mjs';
import { buildEconomics } from './derive/economics.mjs';
import { buildSanitation, GAPS } from './derive/sanitation.mjs';
import { LEXICON_SUPPLEMENT, ATLAS_CATEGORIES } from './derive/lexicon-supplement.mjs';
import { applyLexiconDefinitions } from './derive/lexicon-definitions.mjs';
import { buildWaste } from './derive/waste.mjs';
import { buildServiceTrack } from './derive/service-track.mjs';
import { buildDrills } from './derive/drills.mjs';
import { gateFloorDeck, buildFloorDeck } from './derive/floor-deck.mjs';
import { buildStations } from './derive/stations.mjs';
import { buildLevels } from './derive/levels.mjs';
import { buildPlates } from './derive/plates.mjs';
import { buildPrimers } from './derive/primers.mjs';
import { LADDERS, CUPS, TRIALS, PASS_AT } from './derive/calibration.mjs';
import { stepService, recipeService, ADVANCE_MIN } from './derive/service.mjs';
import { checkBeans, coaching, tempersCustard } from './derive/recipe-coaching.mjs';
import { advanceWait, QUICK_MINUTES } from './derive/advance.mjs';
import { derivePantryMap, narrowBlob } from './derive/pantry.mjs';
import MiniSearch from 'minisearch';
import { miniOptions } from '../src/lib/search-config.mjs';
import { CHECKED_FLAGS } from '../src/lib/allergens.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'src', 'lib', 'data', 'raw');
const OUT = join(ROOT, 'src', 'lib', 'data');

const raw = (name) => reviveRegex(JSON.parse(readFileSync(join(RAW, `${name}.json`), 'utf8')));

/* The original 970, sealed and proved lossless by verify-extraction.mjs,
   plus everything authored since. Downstream code cannot tell them apart, and
   should not: a supplement recipe is derived, tagged, gated and indexed on
   exactly the same terms. */
const R_ORIGINAL = raw('R');
const R = [...R_ORIGINAL, ...RECIPE_SUPPLEMENT];
/* The original 479, sealed and proved lossless by verify-extraction.mjs, plus
   every term authored since. Downstream cannot tell them apart and should not:
   a supplement term is slugged, crosslinked and rendered on the same terms. */
const D_ORIGINAL = raw('D');
const D = [...D_ORIGINAL, ...LEXICON_SUPPLEMENT];

/**
 * The supplement's own gate.
 *
 * The original 970 are proved correct by extraction. Nothing proves a hand
 * written recipe except this, so it checks the contract the file documents:
 * the nine keys and nothing else, a course the app can render, a difficulty
 * the filter can show, a name no other recipe already claims, and a note long
 * enough to have said something. A recipe that fails here never reaches the
 * data, which is the point.
 */
function gateSupplement() {
	const COURSES = new Set(['Bread', 'Breakfast', 'Dessert', 'Drink', 'Main',
		'Salad', 'Sauce', 'Side', 'Soup', 'Starter']);
	const KEYS = ['n', 'c', 'k', 'd', 't', 'v', 'i', 'm', 'p'];
	const problems = [];
	const seen = new Map();
	R_ORIGINAL.forEach((r) => seen.set(slugify(r.n), 'the original guide'));

	RECIPE_SUPPLEMENT.forEach((r, i) => {
		const where = `supplement[${i}] ${r && r.n ? JSON.stringify(r.n) : '(unnamed)'}`;
		if (!r || typeof r !== 'object') { problems.push(`${where}: not an object`); return; }

		const extra = Object.keys(r).filter((k) => !KEYS.includes(k));
		if (extra.length) problems.push(`${where}: unknown key(s) ${extra.join(', ')}`);
		for (const k of KEYS) if (r[k] === undefined) problems.push(`${where}: missing "${k}"`);
		if (problems.length && !r.n) return;

		if (typeof r.n !== 'string' || !r.n.trim()) problems.push(`${where}: name must be a non-empty string`);
		if (typeof r.c !== 'string' || !r.c.trim()) problems.push(`${where}: chapter must be a non-empty string`);
		if (!COURSES.has(r.k)) problems.push(`${where}: course ${JSON.stringify(r.k)} is not one the app renders`);
		if (![1, 2, 3].includes(r.d)) problems.push(`${where}: difficulty must be 1, 2 or 3`);
		if (!Number.isFinite(r.t) || r.t <= 0 || r.t > 600) problems.push(`${where}: t must be active minutes, 1 to 600`);
		if (r.v !== 0 && r.v !== 1) problems.push(`${where}: v must be 0 or 1`);

		/* Two, not three. The floor is here to catch a recipe that forgot its
		   ingredients, and 3 was copied from the original guide's observed
		   minimum rather than from anything true: a kraut is cabbage and salt,
		   a cure is meat and salt, and padding either to satisfy a gate would
		   be a lie about the dish. */
		if (!Array.isArray(r.i) || r.i.length < 2 || r.i.length > 18) {
			problems.push(`${where}: needs 2 to 18 ingredients, has ${Array.isArray(r.i) ? r.i.length : 'none'}`);
		} else if (r.i.some((x) => typeof x !== 'string' || !x.trim())) {
			problems.push(`${where}: an ingredient is empty or not a string`);
		}
		if (!Array.isArray(r.m) || r.m.length < 3 || r.m.length > 6) {
			problems.push(`${where}: needs 3 to 6 method steps, has ${Array.isArray(r.m) ? r.m.length : 'none'}`);
		} else if (r.m.some((x) => typeof x !== 'string' || !x.trim())) {
			problems.push(`${where}: a step is empty or not a string`);
		}
		if (typeof r.p !== 'string' || r.p.length < 120) {
			problems.push(`${where}: the note must explain a mechanism, 120 chars minimum, has ${typeof r.p === 'string' ? r.p.length : 0}`);
		}

		/* The product was swept of these. A new one puts it back. */
		const text = [r.n, r.c, r.p, ...(r.i || []), ...(r.m || [])].join(' ');
		if (/\u2014/.test(text)) problems.push(`${where}: contains an em dash`);
		if (/ \u2013 /.test(text)) problems.push(`${where}: contains a spaced en dash`);

		const slug = slugify(r.n);
		if (seen.has(slug)) problems.push(`${where}: name collides with one already in ${seen.get(slug)}`);
		else seen.set(slug, 'the supplement');
	});

	if (problems.length) {
		console.error(`\n  supplement: ${problems.length} problem(s)`);
		problems.forEach((x) => console.error(`    \u2717 ${x}`));
		return false;
	}
	console.log(`  supplement: ${RECIPE_SUPPLEMENT.length} authored recipes, contract holds`);
	return true;
}
/* Held, not exited on, so that gateGeography below still gets to speak: a
   run that fixes one gate only to discover the other on the next run wastes
   the report both of them just produced. The pair is enforced together at
   the emit boundary, before anything is written. */
const supplementHeld = gateSupplement();

/**
 * The lexicon supplement's own gate.
 *
 * Same argument as gateSupplement: the 479 are proved correct by extraction,
 * and nothing proves an authored term except this. It checks four things the
 * rest of the build does not:
 *
 * 1. SLUG UNIQUENESS ACROSS THE MERGED LEXICON. This is the one worth having
 *    even if the supplement were empty. Recipes go through qualifiedSlugs(),
 *    which throws on a collision; the lexicon is a bare D.map(slugify) and a
 *    collision is SILENT. Two terms that fold to one slug give a duplicate key
 *    in a keyed {#each}, a duplicate id so every /lexicon#slug deep link lands
 *    on the first, and a termToRecipes.set() that last-write-wins so the two
 *    quietly share one recipe list. slugify folds accents and deletes
 *    apostrophes, so "Creme Fraiche" and "Crème Fraîche" are the same slug.
 *
 * 2. THE BANNED TOKENS, imported from sanitation's own GAPS rather than
 *    restated, so the two can never drift apart. Those tokens must appear in
 *    zero definitions or the build fails much later and much less clearly;
 *    catching it here names the entry.
 *
 * 3. THE CATEGORY. Only the six atlases. The five front-of-house categories
 *    have their term counts pinned in service-track.mjs and every term in them
 *    must also be placed in a SERVER_MODULES entry, so an addition there is a
 *    three-file change and must be deliberate, never a typo in this file.
 *
 * 4. THE STRUCTURED FIELDS, required here and optional in the emitted shape.
 *    That asymmetry is the point: the sealed 479 stay valid, and new work
 *    cannot silently ship as a bare definition.
 */
function gateLexiconSupplement() {
	const problems = [];
	const KEYS = ['t', 'c', 'd', 'season', 'choose', 'store', 'prep', 'methods'];
	const REQUIRED = KEYS;
	const CATEGORIES = new Set(ATLAS_CATEGORIES);

	/* every token sanitation asserts is absent from the lexicon, taken from
	   the same list that enforces it, exceptions ignored because an exception
	   is granted to one existing slug and never to new work */
	const BANNED = [...new Set(GAPS.flatMap((g) => g.absent ?? []))];

	const seen = new Map();
	D_ORIGINAL.forEach((e) => seen.set(slugify(e.t), `the original guide (${e.t})`));

	LEXICON_SUPPLEMENT.forEach((e, i) => {
		const where = `lexicon supplement[${i}] ${e && e.t ? JSON.stringify(e.t) : '(unnamed)'}`;
		if (!e || typeof e !== 'object') { problems.push(`${where}: not an object`); return; }

		const extra = Object.keys(e).filter((k) => !KEYS.includes(k));
		if (extra.length) problems.push(`${where}: unknown key(s) ${extra.join(', ')}`);
		for (const k of REQUIRED) if (e[k] === undefined) problems.push(`${where}: missing "${k}"`);
		if (typeof e.t !== 'string' || !e.t.trim()) { problems.push(`${where}: term must be a non-empty string`); return; }

		if (!CATEGORIES.has(e.c)) {
			problems.push(`${where}: category ${JSON.stringify(e.c)} is not one of the atlases this file may add to`);
		}

		/* The ceiling is 1200, not the corpus maximum of 1586. Measured on the
		   first authored batch: writers land at roughly twice the house median
		   of 757 when only a floor is given, and a 1800 character definition
		   reads wrong beside a 500 character cheese entry, scrolls a page that
		   is already too long, and costs precache budget that the atlas needs
		   for its count. A floor alone is half a rule. */
		if (typeof e.d !== 'string' || e.d.length < 325 || e.d.length > 1200) {
			problems.push(`${where}: the definition must be 325 to 1200 chars, has ${typeof e.d === 'string' ? e.d.length : 0}`);
		}

		for (const f of ['choose', 'store', 'prep']) {
			if (e[f] === undefined) continue;
			if (typeof e[f] !== 'string' || e[f].trim().length < 40) {
				problems.push(`${where}: "${f}" must say something, 40 chars minimum`);
			} else if (e[f].length > 700) {
				/* These are a lookup, not a second essay. The cap was 400 until
				   the first batch produced a 597 character "choose" for
				   matsutake, and the length was the Amanita smithiana warning:
				   a lookalike sharing the same duff and season that has put
				   foragers into kidney failure, with the four marks that tell
				   them apart. A rule that forces THAT to be trimmed is the
				   wrong rule. 700 still catches a second essay, and the
				   entries that approach it are the ones that earn it. */
				problems.push(`${where}: "${f}" is ${e[f].length} chars, 700 maximum, it is a lookup not an essay`);
			}
		}
		if (e.season !== undefined) {
			if (!Array.isArray(e.season) || e.season.some((m) => !Number.isInteger(m) || m < 1 || m > 12)) {
				problems.push(`${where}: season must be month integers 1 to 12`);
			} else if (new Set(e.season).size !== e.season.length) {
				problems.push(`${where}: season repeats a month`);
			}
		}
		if (e.methods !== undefined) {
			if (!Array.isArray(e.methods) || !e.methods.length || e.methods.some((m) => typeof m !== 'string' || !m.trim())) {
				problems.push(`${where}: methods must be a non-empty array of non-empty strings`);
			}
		}

		/* The product was swept of these. A new one puts it back, and the
		   suite's publish gate has two characters of headroom for the whole
		   site, counted twice per entry because the wing ships the JSON and a
		   prerendered page of the same words. */
		const text = [e.t, e.c, e.d, e.choose, e.store, e.prep, ...(e.methods || [])].filter(Boolean).join(' ');
		if (/—/.test(text)) problems.push(`${where}: contains an em dash`);
		if (/ – /.test(text)) problems.push(`${where}: contains a spaced en dash`);

		const lower = text.toLowerCase();
		for (const token of BANNED) {
			if (lower.includes(token)) {
				problems.push(`${where}: contains ${JSON.stringify(token)}, which sanitation asserts appears in no definition`);
			}
		}

		const slug = slugify(e.t);
		if (!slug) problems.push(`${where}: term slugifies to nothing, keep it Latin script`);
		else if (seen.has(slug)) problems.push(`${where}: slug "${slug}" collides with ${seen.get(slug)}`);
		else seen.set(slug, `the supplement (${e.t})`);
	});

	if (problems.length) {
		console.error(`\n  lexicon supplement: ${problems.length} problem(s)`);
		problems.forEach((x) => console.error(`    ✗ ${x}`));
		return false;
	}
	const byCat = {};
	for (const e of LEXICON_SUPPLEMENT) byCat[e.c] = (byCat[e.c] ?? 0) + 1;
	const spread = Object.entries(byCat).map(([c, n]) => `${n} ${c.replace(/^The /, '')}`).join(', ');
	console.log(`  lexicon supplement: ${LEXICON_SUPPLEMENT.length} authored terms, contract holds${spread ? ` (${spread})` : ''}`);
	console.log(`  lexicon slugs: ${seen.size} distinct across the merged lexicon, no collisions`);
	return true;
}
const lexiconSupplementHeld = gateLexiconSupplement();

/**
 * The Floor Deck's authored contract, held with the other authored-content
 * gates so all of them report in one run. The contract itself is
 * tools/derive/floor-deck-contract.mjs, shared with the authoring validator;
 * this stage is everything knowable from the authored cards, the id ledger and
 * the Lexicon's slugs. What needs the recipe index or the emitted shape (the
 * prompts, the option-length tell, the bytes) runs later, in buildFloorDeck.
 */
const floorDeckHeld = gateFloorDeck({ lexiconSlugs: new Set(D.map((e) => slugify(e.t))) });

/**
 * Every chapter has a place on the map, and every place has a chapter.
 *
 * A chapter missing from the atlas would still be reachable by URL and by
 * search, so nothing would look broken; it would simply never appear in the
 * rail again, and nobody would notice for months. A place naming a chapter that
 * no longer exists is the same bug read backwards, and it is how a rail ends up
 * with an empty heading.
 */
function gateGeography(chapterNames) {
	const known = new Set(placedChapters());
	const atlases = new Set([...ATLAS, ...SUPPLEMENT_ATLASES]);
	const problems = [];

	for (const name of chapterNames) {
		if (atlases.has(name)) continue;
		if (!known.has(name)) {
			problems.push(`chapter "${name}" has no place in tools/derive/geography.mjs: add it under a continent and a country, or the rail will never show it`);
		}
	}
	const present = new Set(chapterNames);
	for (const name of known) {
		if (!present.has(name)) {
			problems.push(`geography.mjs places "${name}", which is not a chapter any more: remove it, or the rail grows an empty heading`);
		}
	}

	if (problems.length) {
		console.error(`\n  geography: ${problems.length} problem(s)`);
		problems.forEach((x) => console.error(`    \u2717 ${x}`));
		return false;
	}
	console.log(`  geography: ${chapterNames.length} chapters placed on the map`);
	return true;
}


const PANTRY = raw('PANTRY');
const STUDY = raw('STUDY');
const SUBS = raw('SUBS');
const CELLAR = raw('CELLAR');
const SEASON = raw('SEASON');
const RAIL_REGIONS = raw('RAIL_REGIONS');
const BOTTLE_NOTES = raw('BOTTLE_NOTES');
const EQUIP = raw('EQUIP');
const NOTE_DEFS = raw('NOTE_DEFS');
const F = raw('F');
const TEACHERS = raw('TEACHERS');
const DISH_FILMS = raw('DISH_FILMS');
const TECH = raw('TECH');

/*
 * AUTHORED INPUTS THAT LIVE IN THE OUTPUT DIRECTORY.
 *
 * overrides.json and notes.json are hand-written and sit in src/lib/data/,
 * which is also where this script emits to. Both were read with
 * `existsSync(p) ? JSON.parse(...) : {}`, so losing one was not an error, it was
 * an empty default.
 *
 * MEASURED rather than argued: move notes.json aside and `npm run build:data`
 * exits 0, prints "all gates passed", and changes 320 of the 1,844 index entries
 * - exactly the 320 the backfill overlay covers. Every downstream derivation
 * re-runs on the poorer text: flavour tags, seasons, cross-links, the search
 * index. Nothing says a word.
 *
 * The CI derived-data gate catches the UNSHIPPED version of this, because the
 * regenerated tree would be dirty. It does not catch a deletion committed
 * together with its regenerated data, which is the shape a careless sweep
 * actually takes. So absence is now fatal here, at the read.
 *
 * `required()` and not a bare existsSync check, because the failure has to name
 * the file and say it is authored. "Cannot find module" would send the next
 * reader looking for the script that generates it, and there isn't one.
 */
const required = (path, what) => {
	if (!existsSync(path)) {
		console.error(`\n  BUILD INPUT MISSING: ${path.replace(ROOT, '.')}\n`);
		console.error(`    ${what}`);
		console.error('    It is AUTHORED, not generated: nothing here can rebuild it.');
		console.error('    Restore it from git rather than letting the build default it away.\n');
		process.exit(1);
	}
	return JSON.parse(readFileSync(path, 'utf8'));
};

const overridesPath = join(OUT, 'overrides.json');
const OVERRIDES = required(
	overridesPath,
	'The hand-written per-recipe overrides: tags, courses and technique labels.'
);

/**
 * The backfill overlay: slug -> a rewritten "from the pass" note.
 *
 * The raw extraction stays WORD-identical to the archived original (that is
 * what verify:data proves - byte-identity stopped being the invariant with the
 * em dash sweep of 29 Aug, and the checks print "same words, repunctuated");
 * improved notes live here and are applied before
 * the blobs are built, so flavor tags, seasons, cross-links and the search
 * index all re-derive from the richer text, exactly the ripple the backfill
 * is meant to cause, visible in the recipes.json diff.
 */
const notesPath = join(OUT, 'notes.json');
const NOTES = required(
	notesPath,
	'The backfill overlay: 320 rewritten "from the pass" notes. Without it the ' +
		'build silently re-derives every one of them from the poorer original text.'
);

// ── chapter classification ───────────────────────────────────────────────────
// 52 US-rail chapters, 11 thematic Atlas chapters, 31 world cuisines = 94.
const US_GROUP = new Map();
for (const [group, members] of RAIL_REGIONS) {
	for (const m of members) US_GROUP.set(m, group);
}

const ATLAS = new Set([
	'Dessert Atlas',
	'Seafood Atlas',
	'Breakfast Atlas',
	'Lunch Atlas',
	'Noodle Atlas',
	'Soup & Stew Atlas',
	'Street Food Atlas',
	'Holiday Feast Atlas',
	'Grill & BBQ Atlas',
	'The Bakery',
	'The Saucier'
]);

function classifyChapter(name) {
	/* group is the continent, subgroup the country. The Atlases are not places
	   and carry no country, so the rail lists them flat under one heading. The
	   kind is unchanged and still says whether a chapter is American, thematic
	   or foreign, because the filters and the search facets read it. */
	if (ATLAS.has(name) || SUPPLEMENT_ATLASES.has(name)) {
		return { kind: 'atlas', group: 'The Atlases', subgroup: null };
	}
	const place = placeOf(name);
	if (place) {
		return {
			kind: place.continent === 'United States' ? 'us' : 'world',
			group: place.continent,
			subgroup: place.country
		};
	}
	/* Unreachable: gateGeography below fails the build first. Kept so a caller
	   that somehow gets here produces a chapter with an honest label rather
	   than undefined. */
	return { kind: 'world', group: 'Unplaced', subgroup: null };
}

// ── ingredient sections ──────────────────────────────────────────────────────
/**
 * Ported verbatim from the original's `isIngSection` (L1944) so the tagging
 * matches what the old app rendered. Difference: it runs once, here, instead of
 * on every render in three separate code paths.
 */
function isSectionHeader(s) {
	const t = String(s ?? '').trim();
	if (t.length < 4 || t.length > 40) return false;
	if (/[0-9]/.test(t)) return false;
	return t === t.toUpperCase() && /[A-Z]/.test(t);
}

const toIngredient = (line) =>
	isSectionHeader(line)
		? { kind: 'section', label: String(line).trim() }
		: { kind: 'item', text: line };

// ── step durations ───────────────────────────────────────────────────────────
/**
 * Ported from `stepDur` (L3407), with one deliberate change: the original
 * returned a default of 4 (minutes) when no duration was found, which the
 * service timeline then treated as a real measurement. Here "no duration stated"
 * is null, and the timeline supplies its own default, so the UI can tell the
 * difference between "4 minutes" and "we guessed".
 */
function stepDuration(text) {
	const m = String(text).match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*(min|minute|h\b|hour)/i);
	if (!m) return null;
	let v = parseInt(m[2] || m[1], 10);
	if (m[3].toLowerCase().startsWith('h')) v *= 60;
	return Math.min(v, 600) * 60; // seconds
}

// ── build ────────────────────────────────────────────────────────────────────
const recipeSlugs = qualifiedSlugs(
	R,
	(r) => r.n,
	(r) => r.c
);
const lexSlugs = D.map((e) => slugify(e.t));

/**
 * The line door: a hand-corrected ingredient or step in a SEALED recipe.
 *
 * raw/R.json is proved word-identical to the archived original by verify:data,
 * so a wrong line in it cannot be edited there. Until this existed the only
 * doors were tags, course, techniques, diet, serves and a whole-note overlay:
 * a nitrite dose written by the teaspoon at twice the legal ceiling had nowhere
 * to land. `ov.ingredients` and `ov.steps` are maps from the EXACT original
 * line to its replacement, keyed that way on purpose: if the raw line ever
 * changes, the key stops matching and the build fails here rather than
 * silently shipping the sealed text again. verify:data runs the same check
 * without deriving anything, so the two can never disagree about which line
 * a ruling binds to.
 *
 * Applied BEFORE the blobs are built, so every derivation (diet, flavour,
 * cross-links, the search index, the service split) sees the corrected text.
 */
const lineOverrideProblems = [];
{
	const bySlug = new Map(recipeSlugs.map((s, i) => [s, i]));
	for (const [slug, ov] of Object.entries(OVERRIDES.recipes ?? {})) {
		if (!ov.ingredients && !ov.steps) continue;
		const i = bySlug.get(slug);
		if (i === undefined) {
			lineOverrideProblems.push(`line override "${slug}" matches no recipe slug`);
			continue;
		}
		const r = { ...R[i], i: [...R[i].i], m: [...R[i].m] };
		for (const [field, key] of [['i', 'ingredients'], ['m', 'steps']]) {
			for (const [original, replacement] of Object.entries(ov[key] ?? {})) {
				const at = r[field].indexOf(original);
				if (at === -1) {
					lineOverrideProblems.push(
						`line override ${slug}: the ${key === 'steps' ? 'step' : 'ingredient'} ${JSON.stringify(original)} ` +
							`is not in the recipe any more, so the ruling binds to nothing. Re-key it to the current line ` +
							`or remove it deliberately.`
					);
					continue;
				}
				if (typeof replacement !== 'string' || !replacement.trim() || replacement === original) {
					lineOverrideProblems.push(`line override ${slug}: ${JSON.stringify(original)} needs a different, non-empty replacement`);
					continue;
				}
				if (/—/.test(replacement) || / -- /.test(replacement)) {
					lineOverrideProblems.push(`line override ${slug}: the replacement for ${JSON.stringify(original)} contains an em dash`);
				}
				r[field][at] = replacement;
			}
		}
		R[i] = r;
	}
}

/** Notes with the backfill overlay applied: the text the app actually ships. */
const effNotes = R.map((r, i) => NOTES[recipeSlugs[i]] ?? r.p);

/** Lowercased searchable blob per recipe, built once and reused by every rule. */
const blobs = R.map(
	(r, i) => `${r.n} ${r.c} ${r.i.join(' ')} ${r.m.join(' ')} ${effNotes[i]}`.toLowerCase()
);

const pantryMap = derivePantryMap(R, blobs, PANTRY);

/**
 * Cross-links score WITHOUT the note. A term should link to recipes that use
 * it (in the name, the ingredients, the method) not to recipes whose margin
 * commentary mentions it. Scoring prose made links follow note richness, which
 * during the rolling backfill meant links followed backfill ORDER: the first
 * chapters rewritten swept the links (Italian hit 9.1% the moment its ten
 * notes landed). Method text is where technique terms actually live.
 */
const linkBlobs = R.map((r) => `${r.n} ${r.c} ${r.i.join(' ')} ${r.m.join(' ')}`.toLowerCase());

/** Name + ingredients only: the original's RTEXT. What the dish CONTAINS. */
const narrowBlobs = R.map((r) => narrowBlob(r));
// OVERRIDES.lexicon is the hand-ruling door for word-sense collisions the
// scorer cannot see, the same doctrine as ov.techniques. Dead rows come back
// as problems and fail the build below.
const crosslinks = buildCrosslinks(R, recipeSlugs, D, lexSlugs, linkBlobs, OVERRIDES.lexicon ?? {});

/**
 * Techniques score off linkBlobs, the same note-free text as cross-links, for
 * the same reason, which measurement caught before this shipped: with the note
 * in the blob, 111 tags existed ONLY because of note prose, 62 recipes were
 * tagged solely by their margin commentary, and the 320-note backfill had
 * silently minted 50 new tags. A recipe demonstrates braising because its
 * method braises, not because someone wrote the word in the margin. Scoring
 * prose would make the technique pages follow backfill order the way the
 * cross-links once followed it into Italian.
 *
 * deriveFilms keeps the full blob and the ORIGINAL table below, and still
 * should: the note is where a dish explains its own mechanism, so for many
 * recipes it is the only place the technique is named at all. Cacio e Pepe
 * never types "emulsion" in its method. Cutting films down to the tags would
 * delete 242 links, and most of them are apt.
 *
 * This comment used to say film links "are not a claim about what the recipe
 * demonstrates". They are: the line under each one reads "The skill inside this
 * recipe", and on a canon URL it reads "verified". So the note stays evidence
 * and is read properly instead, by the three guards in films.mjs against prose
 * that denies, inflects or collides. deriveFilms is handed the note-free text
 * alongside the blob so it can tell a method statement from a margin one.
 */
const TECH_ALL = attachFilms(fullTechTable(TECH), slugify);

/** The original's `isAmerican` (L3837): membership in any US rail region. */
const AMERICAN = new Set(RAIL_REGIONS.flatMap(([, members]) => members));
const isAmerican = (c) => AMERICAN.has(c);

const chapterCounts = new Map();
for (const r of R) chapterCounts.set(r.c, (chapterCounts.get(r.c) ?? 0) + 1);

const index = [];
const full = [];

/**
 * The sommelier's decision tree only has 41 distinct outcomes, but each one is
 * five strings of prose. Storing them inline 970 times costs ~280KB gzip for
 * nothing, so they go in a lookup table and each recipe keeps an index.
 */
const pairingTable = [];
const pairingIds = new Map();
function internPairing(p) {
	const key = JSON.stringify(p);
	if (!pairingIds.has(key)) {
		pairingIds.set(key, pairingTable.length);
		pairingTable.push(p);
	}
	return pairingIds.get(key);
}

/** Authored, not derived: see tools/derive/standards.mjs. */
const standardBySlug = new Map(STANDARDS.map((x) => [x.slug, x]));

R.forEach((r, i) => {
	const slug = recipeSlugs[i];
	const region = classifyChapter(r.c);
	const ov = OVERRIDES.recipes?.[slug] ?? {};

	/*
	 * "Reviewed by hand" (RecipeDetailView.svelte) renders under the allergen
	 * screen whenever confidence isn't 'derived', but an override's OWN
	 * `confidence: 'reviewed'` used to mean "a human touched this recipe's
	 * diet block at all" - vegetarian and containsMeat included, neither of
	 * them a screened allergen (CHECKED_FLAGS, src/lib/allergens.ts). Two
	 * enchiladas ruled only on stock and the vegetarian filter still printed
	 * "Reviewed by hand" over an allergen list nobody had reviewed. Confidence
	 * is computed from what the override actually touches, not trusted from
	 * the override's own say-so.
	 */
	const dietOverride = ov.diet ?? {};
	const dietTouchesAllergenScreen = Object.keys(dietOverride).some((k) => CHECKED_FLAGS.includes(k));
	const diet = { ...deriveDiet(r, blobs[i]), ...dietOverride };
	if (!dietTouchesAllergenScreen) diet.confidence = 'derived';
	const flavor = deriveFlavor(blobs[i], NOTE_DEFS);
	/*
	 * techniquesDrop is SUBTRACTIVE, and that is the difference that matters.
	 * `ov.techniques` replaces the derived array wholesale, so every row using
	 * it freezes that recipe against every future widening - eleven recipes are
	 * already unreachable that way. A ruling that one keyword read the wrong
	 * sense should remove that one label and leave the rest of the derivation
	 * live. Both are honoured; new rulings should use the drop.
	 */
	checkBeans(r.i, r.m);
	const relevant = (/** @type {{l:string}} */ x) => x.l !== 'Tempering a custard' || tempersCustard(r.i, r.m);
	const derivedTech = deriveTechniques(linkBlobs[i], TECH_ALL.filter(relevant));
	const dropTech = ov.techniquesDrop ?? [];
	const techniques = ov.techniques ?? derivedTech.filter((t) => !dropTech.includes(t));

	/* Read from the raw method, not from the split steps: the split caps a
	   duration at 600 minutes and never learned the word "weeks". Absent rather
	   than zero, the way judgedBy is, so a card can test for the key. */
	const adv = advanceWait([...r.m, ...r.i.filter((/** @type {string} */ line) => /soak|marinat|overnight|rested|chilled/i.test(line))]);
	if (slug === 'beignets') adv.advancePhrase = '1–2 hours to rise or overnight cold';
	if (slug === 'red-beans-and-rice') adv.advancePhrase = 'an overnight soak, a 30 minute boil and 2–3 hours to simmer';
	const cues = coaching(slug, r.m, techniques);

	index.push({
		slug,
		name: r.n,
		chapter: r.c,
		chapterSlug: slugify(r.c),
		course: r.k,
		difficulty: r.d,
		minutes: r.t,
		/*
		 * Absent rather than defaulted, the way advanceMin is a few lines below
		 * ("Absent rather than zero... so a card can test for the key").
		 *
		 * This shipped `serves: 4` on all 1,844 recipes. The number was not
		 * checked and could not be: raw/R.json carries c,d,i,k,m,n,p,t,v and no
		 * servings field, and no recipe states a yield in its prose. The original
		 * made the claim ONCE, as a blanket line in its subtitle; the port turned
		 * one editorial sentence into 1,844 data points and inherited an "unless
		 * noted" escape with no mechanism behind it.
		 *
		 * Inferring one was measured and rejected: a strict multi-anchor estimator
		 * covers 29.5% of the corpus and hand-scored 5 of 24 acceptable inside its
		 * OWN best tier, so a derived yield would be wrong four times in five on
		 * exactly the dishes it was most sure of. A varying wrong number also
		 * reads as measured where a constant reads as a default, so it would be
		 * harder to catch, not easier. overrides.json stays the door for a
		 * hand-ruled yield with a written reason.
		 */
		...(ov.serves ? { serves: ov.serves } : {}),
		diet,
		// costBlob, not blobs[i]: the wide blob carries the NOTE, and a dish is
		// not made expensive by prose about it. See cost.mjs.
		costTier: ov.costTier ?? deriveCost(r, costBlob(r)),
		flavorTags: flavor.tags,
		// Narrow text, like the original's RTEXT and like the pantry matcher:
		// seasonality is about what is IN the dish. A note remarking that a stew
		// "eats well against a peach salad" must not make it a summer recipe.
		season: ov.season ?? deriveSeason(narrowBlobs[i], SEASON, PANTRY),
		region,
		source: 'guide',
		noteChars: effNotes[i].length,
		...(adv.advanceMin ? { advanceMin: adv.advanceMin, advancePhrase: adv.advancePhrase } : {})
	});

	full.push({
		slug,
		...(cues.length ? { cues } : {}),
		ingredients: r.i.map(toIngredient),
		// durationSec is the timer's number and is left exactly as it was; the
		// service split is additive. See tools/derive/service.mjs.
		steps: r.m.map((text) => ({ text, durationSec: stepDuration(text), ...stepService(text) })),
		note: effNotes[i],
		equipment: ov.equipment ?? deriveEquipment(r, EQUIP),
		techniques,
		flavor,
		// costBlob, not blobs[i]: same reason as costTier above. 'ham' inside
		// "pressure chamber", 'ham' inside a note comparing this dish to another
		// wrapped in béchamel, 'lime' inside "slime" all sat in the editorial
		// commentary, not in what the recipe actually asks for.
		pairingId: internPairing(
			ov.pairing ?? derivePairing(r, costBlob(r), CELLAR, BOTTLE_NOTES, flavor.tags)
		),
		films: deriveFilms(
			r,
			{ blob: blobs[i], linkBlob: linkBlobs[i], note: effNotes[i] },
			{ F, TEACHERS, DISH_FILMS, TECH: TECH.filter(relevant) },
			isAmerican
		),
		lexiconTerms: crosslinks.recipeToTerms.get(slug) ?? [],
		pantryItems: pantryMap.get(i) ?? [],
		// Absent rather than empty for the 925 dishes with no standard yet:
		// the recipe page tests for the key, and an empty array would render
		// an empty block.
		...(standardBySlug.has(slug) ? { standard: standardBySlug.get(slug) } : {})
	});
});

const chapters = [...chapterCounts.entries()]
	.map(([name, count]) => {
		const { kind, group, subgroup } = classifyChapter(name);
		return { name, slug: slugify(name), kind, group, subgroup, count };
	})
	/* The locale is PINNED, and it is not decoration. A bare localeCompare
	   resolves against the runtime's default locale, so this file is authored on
	   Windows/Node 24 under en-US and re-derived in CI on ubuntu under LANG=C.UTF-8.
	   The derived JSON is committed and CI now fails when re-deriving changes it,
	   which makes collation drift a red build on a machine nobody is looking at.
	   Chapter names are ASCII but still reorder under cs-CZ and lt-LT, and the
	   technique labels carry Béchamel, Crêpes, Flambé, puréeing, Sautéing, brûlée
	   and soufflé. Pinning reproduces the committed order exactly: it is a lock,
	   not a change. Do NOT swap these for a codepoint sort — that DOES reorder
	   techniques.json and stations.json. */
	.sort((a, b) => a.name.localeCompare(b.name, 'en'));

const geographyHeld = gateGeography(chapters.map((c) => c.name));

/* The five atlas fields are emitted ONLY when the entry carries them, rather
   than as empty strings and arrays on all 479 sealed terms. Two reasons, and
   the second is the one that matters: a `choose: ''` on a cheese is a promise
   the page has to test for anyway, and the lexicon chunk is precached against
   a capped budget (tools/verify-build.mjs holds the cap and prints what is
   left), so five empty keys 479 times is weight every reader pays for on every
   install. `!== undefined` and
   not a truthiness test, because an entry whose season is a deliberate empty
   array, meaning genuinely year round, must keep it. */
const atlasFields = (e) => {
	const out = {};
	for (const f of ['season', 'choose', 'store', 'prep', 'methods']) {
		if (e[f] !== undefined) out[f] = e[f];
	}
	return out;
};

const lexicon = applyLexiconDefinitions(D.map((e, i) => ({
	slug: lexSlugs[i],
	term: e.t,
	category: e.c,
	definition: e.d,
	recipes: crosslinks.termToRecipes.get(lexSlugs[i]) ?? [],
	...atlasFields(e)
})), OVERRIDES.lexiconDefinitions ?? {});

const pantry = PANTRY.map((g) => ({
	group: g.g,
	items: g.items.map((it) => ({
		label: it.l,
		slug: slugify(it.l),
		keywords: it.k,
		blurb: it.d,
		season: SEASON[it.l] ?? []
	}))
}));

const nameToSlug = new Map(R.map((r, i) => [r.n, recipeSlugs[i]]));
const termToSlug = new Map(D.map((e, i) => [e.t, lexSlugs[i]]));

/**
 * The Path of Study, with the skills each semester actually teaches.
 *
 * The curriculum shipped with a reading list (Lexicon terms, authored) but no
 * account of its own technique content, so the semester titled "The Braise"
 * could not say that it drills searing harder than braising, which it does:
 * four of its five dishes sear, and a braise IS sear-then-simmer.
 *
 * Derived, not authored, so it can never drift from the dishes. `dishes` is how
 * many of that semester's recipes demonstrate the skill, the weight that makes
 * a semester's real emphasis visible.
 */
const recipeTechniques = new Map(full.map((d) => [d.slug, d.techniques]));

const study = STUDY.map((s, i) => {
	const recipes = s.r.map((n) => nameToSlug.get(n)).filter(Boolean);
	const counts = new Map();
	for (const slug of recipes) {
		for (const label of recipeTechniques.get(slug) ?? []) {
			counts.set(label, (counts.get(label) ?? 0) + 1);
		}
	}
	return {
		n: i + 1,
		title: s.t,
		description: s.d,
		recipes,
		terms: s.x.map((t) => termToSlug.get(t)).filter(Boolean),
		skills: [...counts.entries()]
			.map(([label, dishes]) => ({ slug: slugify(label), label, dishes }))
			.sort((a, b) => b.dishes - a.dishes || a.label.localeCompare(b.label, 'en'))
	};
});

const substitutions = SUBS.map(([term, advice]) => ({ term, advice }));

const cellar = CELLAR.map((name) => ({
	name,
	slug: slugify(name),
	note: BOTTLE_NOTES[name] ?? ''
}));

/**
 * The technique index: every label the table produces, with the COMPLETE set
 * of recipes that demonstrate it.
 *
 * This is the mapping the guide never had. The Lexicon's technique entries are
 * capped at three recipes each by crosslinks.mjs (right for a definition card's
 * "see also", wrong as the only answer to "show me every braise"), so all 33
 * technique terms together reached 72 of 970 recipes. Here "Braising" carries
 * every recipe that braises, and borrows the Lexicon's prose to explain itself.
 *
 * Labels that tag nothing are dropped rather than shipped as empty pages, and
 * a dead label is now a BUILD FAILURE rather than a console line (see the gate
 * below).
 *
 * What stood here said: "Five of the original's entries never fire against this
 * corpus: Gnocchi and Boiling bagels because it contains no gnocchi and no
 * bagel, which is not a bug, just a table written for a wider guide than the
 * one that shipped." Every clause of that was wrong. The corpus holds ONE
 * gnocchi recipe and THREE bagel recipes. `Gnocchi` fires. `Boiling bagels`
 * asked for the single phrase "boil the bagels", which no recipe says - they
 * say "45 seconds a side in malty water" and "Boil 30 seconds a side". The
 * keyword had been written from the label instead of from the corpus, and the
 * comment then explained the silence away with a premise nobody checked.
 */
const chapterOfSlug = new Map(index.map((r) => [r.slug, r.chapter]));
const techRecipes = new Map();
for (const d of full) {
	for (const label of d.techniques) {
		if (!techRecipes.has(label)) techRecipes.set(label, []);
		techRecipes.get(label).push(d.slug);
	}
}

/**
 * The anchored definition is COPIED here rather than looked up at render time.
 * lexicon.json is 453KB; making a leaf page parse all of it to show one
 * paragraph is the wrong trade on a phone, and the duplication is build-time
 * derived data that no human edits. 45 definitions, ~35KB, gzipped to nothing.
 */
const lexByAnchor = new Map(lexicon.map((e) => [e.slug, e]));

/** The Path, inverted: which semesters teach this skill. Closes the loop both ways. */
const semestersByLabel = new Map();
for (const s of study) {
	for (const skill of s.skills) {
		if (!semestersByLabel.has(skill.label)) semestersByLabel.set(skill.label, []);
		semestersByLabel.get(skill.label).push({ n: s.n, title: s.title });
	}
}

const techniques = TECH_ALL.map((x, i) => {
	const list = techRecipes.get(x.l) ?? [];
	const anchor = LEXICON_ANCHOR[x.l] ?? null;
	const term = anchor ? lexByAnchor.get(anchor) : null;
	return {
		slug: slugify(x.l),
		label: x.l,
		query: x.q ?? '',
		/** The chosen film for this skill, checked against YouTube, or null when
		    the reader is still sent to a search. See derive/technique-films.mjs. */
		film: x.film ?? null,
		/** The Lexicon term that defines this skill, when one does. */
		lexiconSlug: anchor,
		lexiconTerm: term ? term.term : null,
		definition: term ? term.definition : null,
		origin: i < TECH.length ? 'original' : 'supplement',
		chapters: new Set(list.map((s) => chapterOfSlug.get(s))).size,
		/** Semesters of the Path that teach this skill: empty for most of them. */
		semesters: semestersByLabel.get(x.l) ?? [],
		recipes: list
	};
})
	.filter((t) => t.recipes.length)
	.sort((a, b) => a.label.localeCompare(b.label, 'en'));

/**
 * `judgedBy`: the technique standards a recipe is assessed against.
 *
 * 45 recipes carry a dish standard. The other 925 could be recorded as cooked
 * and nothing more, and 782 of those exercise at least one technique that now
 * has a written standard. This is the join that reaches them.
 *
 * A dish standard always wins. It is specific to the plate and it is read at
 * the pass; a technique standard is the fallback for everything else, read at
 * the pan. A recipe never carries both; see tools/derive/technique-standards.mjs.
 *
 * Ordered most-specific-first (ascending recipe count) and capped at
 * JUDGED_BY_MAX. Slugs only: the prose lives once in technique-standards.json
 * rather than being copied into 782 recipes, for the same reason the pairing
 * table is interned.
 */
const techStandardSlugs = new Set(TECHNIQUE_STANDARDS.map((x) => x.slug));
const techniqueRecipeCount = new Map(techniques.map((t) => [t.slug, t.recipes.length]));

for (const r of full) {
	if (r.standard) continue;
	const judged = (r.techniques ?? [])
		.map((label) => slugify(label))
		.filter((s) => techStandardSlugs.has(s))
		.sort((a, b) => techniqueRecipeCount.get(a) - techniqueRecipeCount.get(b))
		.slice(0, JUDGED_BY_MAX);
	// Absent rather than empty, matching `standard` above: the recipe page
	// tests for the key and an empty array would render an empty block.
	if (judged.length) r.judgedBy = judged;
}

/**
 * Shipped with the label and the count alongside the prose so the recipe page
 * can name the technique without importing techniques.json, which is 145KB and
 * carries every definition in the table.
 */
const techniqueStandards = TECHNIQUE_STANDARDS.map((x) => ({
	slug: x.slug,
	label: techniques.find((t) => t.slug === x.slug)?.label ?? x.slug,
	recipeCount: techniqueRecipeCount.get(x.slug) ?? 0,
	marks: x.marks,
	fault: x.fault
})).sort((a, b) => b.recipeCount - a.recipeCount);

/*
 * The two gates above are enforced HERE, on the same reasoning the mark-id
 * ledger block is ordered by: a gate that fails after the write has not
 * gated anything.
 *
 * Both of them used to do `process.exitCode = 1`, which sets the code the
 * process will exit WITH and does not stop it. So the run continued, derived
 * the corpus, and wrote all 25 files; the build announced a supplement recipe
 * that broke the nine-key contract and then shipped it anyway, while the
 * comment on gateSupplement claimed a failing recipe never reaches the data.
 * It reached the data every time. Only the exit code said otherwise, and only
 * to a caller that bothered to read it.
 *
 * Exiting at the emit boundary rather than at each gate is what lets both
 * still report in one run.
 */
if (!supplementHeld || !geographyHeld || !lexiconSupplementHeld || !floorDeckHeld) {
	console.error('\n  BUILD GATE FAILED: nothing was written\n');
	process.exit(1);
}

// ── emit ─────────────────────────────────────────────────────────────────────
/*
 * STAGED, then promoted once every gate has spoken.
 *
 * These calls used to write straight into src/lib/data/. The emit runs here,
 * around line 770, and the gate block that can still fail the build is a
 * THOUSAND lines further down - so a run that failed its late gates had already
 * put poisoned artifacts on disk, then exited 1, leaving a tree that looks
 * built. The partial fix above (the supplement/geography gate, "nothing was
 * written") only ever covered the gates that had spoken by that point.
 *
 * Staging costs one copy of the output in memory: a few MB, against a build
 * that already holds every recipe twice. The table still prints as each file is
 * prepared, because it is a progress report and the sizes are its useful part.
 */
mkdirSync(OUT, { recursive: true });
/** @type {Map<string, string>} file name -> the exact bytes it will get */
const staged = new Map();
const stage = (file, text) => staged.set(file, text);
const write = (file, value) => {
	const text = JSON.stringify(value, null, 2) + '\n';
	stage(file, text);
	const kb = (JSON.stringify(value).length / 1024).toFixed(0);
	console.log(`  ${file.padEnd(24)} ${String(Array.isArray(value) ? value.length : '').padStart(5)}  ${kb.padStart(6)} KB`);
};

console.log('\n  build:data\n');
/**
 * The palate. Structure over the guide's own Repair Table rather than new
 * content: see tools/derive/palate.mjs for what is checked against what.
 */
const { palate, problems: palateProblems } = buildPalate(lexicon);

/**
 * Menu economics. Same treatment as the palate: the targets are the guide's and
 * the build fails if the prose stops supporting them.
 */
const { economics, problems: economicsProblems } = buildEconomics(lexicon);

/**
 * The waste log's vocabulary. Five reason codes, each carrying the phrase in the
 * guide that names it, and gated in REVERSE against the guide's own list of
 * leaks: so a leak it names that nothing carries fails the build rather than
 * quietly not existing. Theft and vendor creep are declared as refused rather
 * than omitted; see the module header for why a bin with a THEFT button on it
 * is the wrong instrument.
 */
const { waste, problems: wasteProblems } = buildWaste(lexicon);
if (waste) {
	console.log(
		`  waste: ${waste.reasons.length} reason codes, ${waste.excluded.length} leaks refused (${waste.excluded
			.map((e) => e.key)
			.join(', ')}), villain "${waste.villain}"`
	);
}

/**
 * Sanitation. Structure over the guide's two food-safety entries, and, the
 * unusual part, over its SILENCES: each gap asserts both that the guide still
 * names a practice and that it still states no figure for it, so nobody can
 * quietly fill a gap with invented regulatory content. Ships no per-recipe
 * hazard flag; see the module header for the five rules that were measured and
 * refused.
 */
const { sanitation, problems: sanitationProblems } = buildSanitation(
	lexicon,
	index.map((r) => r.slug)
);

/**
 * The service track. An authored teaching ORDER over the five front-of-house
 * atlases, referencing terms by slug; no definition is copied. Gated forward
 * (every reference resolves, exactly once) and in reverse (no front-of-house
 * term is left out of the track).
 */
const { serviceTrack, problems: serviceTrackProblems } = buildServiceTrack(
	lexicon,
	cellar,
	index.map((r) => r.slug)
);

/**
 * Drill prompts: the guide's definitions with the term redacted out of its own
 * question, gated in both directions. Built from the service track's modules,
 * so a term that leaves the track leaves the drill with it.
 */
const { drills, problems: drillProblems } = buildDrills(lexicon, serviceTrack.modules);

/**
 * The Floor Deck, emitted: the cards, the written test's traps in a file of
 * their own (so a card has no traps field to show), and the small index the
 * Lexicon and the tiles read without loading the deck.
 */
const {
	floorDeck,
	floorDeckTraps,
	floorDeckIndex,
	problems: floorDeckProblems
} = buildFloorDeck({ recipes: index });

/**
 * The brigade's stations, and which technique belongs to which. The station
 * list is gated against the guide's own Brigade entry; the map is gated in
 * reverse, so a technique nobody accounts for fails the build rather than
 * becoming a hole in the coverage board.
 */
const { stations, problems: stationProblems } = buildStations(lexicon, techniques);

/**
 * The four levels: the authored placements (tools/derive/levels/*.json)
 * checked against the universe of items this build holds, the deck copied
 * from its index, and the emitted shape the home and the level pages read.
 * The build reads the authored files and never writes them; the placement
 * tool does. See tools/derive/levels.mjs and tools/levels/README.md.
 */
/**
 * The Plates: the twenty authored transcriptions (tools/derive/plates/*.json)
 * gated and linked to the deck and the Lexicon by name. Built before the
 * levels, which place them. See tools/derive/plates.mjs.
 */
const { plates: platesData, problems: plateProblems, notes: plateNotes } = buildPlates({ deck: floorDeck.cards, lexicon });
for (const n of plateNotes) console.log(`  note: ${n}`);

const { levels, problems: levelProblems, universe: levelUniverse } = buildLevels({
	study,
	techniques,
	lexicon,
	serviceTrack,
	palate,
	sanitation,
	deckIndex: floorDeckIndex,
	recipes: index,
	techniqueStandards,
	plates: platesData.plates
});

write('recipes.index.json', index);
write('recipes.full.json', full);
write('pairings.json', pairingTable);
write('chapters.json', chapters);
write('lexicon.json', lexicon);
write('pantry.json', pantry);
write('study.json', study);
write('substitutions.json', substitutions);
write('cellar.json', cellar);
write('techniques.json', techniques);

/**
 * The header numbers, EMITTED for the same reason assessability.json is.
 *
 * The masthead printed a hardcoded 479 for the Lexicon and the technique page
 * printed "of 970 dishes" long after the corpus reached 1710, which rendered
 * the arithmetically impossible "1620 of 970". Recipes and chapters are free
 * for a page to count, because data.ts already holds those arrays. The lexicon
 * and the technique table are NOT: both are deliberately dynamic imports worth
 * a few hundred KB, and pulling one into the eager bundle to read `.length`
 * would trade a wrong number for a slow one.
 */
write('totals.json', {
	recipes: R.length,
	chapters: chapters.length,
	lexicon: lexicon.length,
	techniques: techniques.length,
	deck: floorDeck.cards.length
});
write('technique-standards.json', techniqueStandards);
write('palate.json', palate);
write('economics.json', economics);
write('waste.json', waste);
write('sanitation.json', sanitation);
write('service-track.json', serviceTrack);
write('drills.json', drills);
write('floor-deck.json', floorDeck);
/*
 * The primers: one reader per level per subsection, gated against the
 * levels' own items (every cite an item placed there that the text names).
 * See tools/derive/primers.mjs and tools/primers/README.md.
 */
const { primers: primersData, problems: primerProblems } = buildPrimers({ levels, universe: levelUniverse, deckCards: floorDeck.cards });

write('floor-deck.traps.json', floorDeckTraps);
write('floor-deck.index.json', floorDeckIndex);
write('stations.json', stations);
write('levels.json', levels);
write('plates.json', platesData);
write('primers.json', primersData);
write('calibration.json', {
	cups: CUPS,
	trials: TRIALS,
	passAt: PASS_AT,
	ladders: LADDERS
});



/**
 * The search index, prebuilt so the browser never pays tokenization cost.
 *
 * Fields mirror the ORIGINAL's search surface: name + ingredients (RTEXT,
 * L2746), plus chapter and flavor tags. The grid's substring fallback covers
 * only name/chapter/tags, which is how "lemongrass" went from 13 hits to 1
 * until this index existed. Document ids are positions in the recipes array.
 *
 * Written compact, not pretty-printed: it is a machine artifact ~10x the size
 * of any other data file, and nobody reviews a posting list by eye.
 */
const mini = new MiniSearch(miniOptions);
mini.addAll(
	R.map((r, i) => ({
		id: i,
		name: r.n,
		chapter: r.c,
		/* From the emitted record rather than from r.k, so the indexed course is
		   the same string filter.ts compares against. Two sources for one field
		   is how the index and the grid came to disagree in the first place. */
		course: index[i].course,
		ingredients: r.i.join(' '),
		flavor: index[i].flavorTags.join(' '),
		technique: full[i].techniques.join(' ')
	}))
);
{
	const json = JSON.stringify(mini);
	// Staged like every other artifact: this one bypassed write() because it
	// serializes itself, not because it is exempt from the gates.
	stage('search-index.json', json + '\n');
	/* Counted, not typed. This said 970 long after the corpus reached 1710, so
	   the build report claimed for weeks that two in five recipes were missing
	   from search. They were not: the index had them all. A wrong number in a
	   report is worse than no number, because it sends somebody hunting a bug
	   that does not exist, or hides one that does. Reports what the INDEX holds
	   rather than what the corpus holds, so that if the two ever do drift apart
	   the report shows it instead of hiding it behind a matching number. */
	console.log(`  ${'search-index.json'.padEnd(24)} ${String(mini.documentCount).padStart(5)}  ${(json.length / 1024).toFixed(0).padStart(6)} KB`);
}

// ── gates ────────────────────────────────────────────────────────────────────
const problems = [...lineOverrideProblems];

/**
 * A cure dosed by the spoon, REPORTED rather than gated.
 *
 * Sodium nitrite is the one number in the corpus a kitchen cannot eyeball: the
 * Lexicon's own entry says cures are "used in grams per kilo, weighed on a
 * scale, never eyeballed", and every other cure line gives grams at 0.25
 * percent of the meat. One sealed line read "1 tsp pink curing salt" against
 * 1.2 kg, about twice the ceiling, and was corrected through the line door
 * above. This keeps the count visible so the next one is seen the day it is
 * authored. Not a gate, because a supplement author may legitimately write
 * "never a teaspoon of cure" in a warning, and a false stop on prose costs
 * more than a line in the report.
 */
{
	const SPOON = /\b(?:tsp|tbsp|teaspoons?|tablespoons?)\b/i;
	const CURE = /\b(?:cur(?:e|ing) salt|pink (?:curing )?salt|prague powder|nitrite|instacure|peklosol)\b/i;
	const spooned = [];
	R.forEach((r, i) => {
		for (const line of r.i) {
			if (SPOON.test(line) && CURE.test(line)) spooned.push(`${r.n} [${recipeSlugs[i]}]: ${line}`);
		}
	});
	console.log(
		`  cure: ${spooned.length} ingredient line${spooned.length === 1 ? '' : 's'} dose a nitrite cure by the spoon (reported, not gated)` +
			(spooned.length ? `\n${spooned.map((x) => `      ${x}`).join('\n')}` : '')
	);
}

/**
 * The 970-row test. Those hand-authored `v` booleans are ground truth nobody had
 * to create, so we run the keyword tables against them, but we only fail on the
 * two classes of disagreement that are unambiguously *errors*, not judgement:
 *
 *   A. Marked vegetarian, yet an animal product appears with no stated
 *      alternative anywhere in the ingredients. Someone filtering for vegetarian
 *      would be served meat.
 *   B. Marked non-vegetarian, yet no animal keyword appears at all. Almost
 *      always a hole in the tables: this is what surfaced walleye, whitefish,
 *      geoduck, whelk, carnitas and hot dogs as missing words.
 *
 * The large middle class: the corpus disagreeing with itself about whether
 * "pork (or shiitake for veg)" counts, is reported, not failed. See the note in
 * derive/diet.mjs.
 */
const gateA = [];
const gateB = [];
const judgement = [];

R.forEach((r, i) => {
	const slug = recipeSlugs[i];
	if (OVERRIDES.recipes?.[slug]?.diet) return; // a human already ruled
	const d = deriveDiet(r, blobs[i]);
	const authored = Boolean(r.v);
	if (d.vegetarianStrict === authored) return;

	if (authored && !d.vegetarianStrict && !d.vegetarianOption) {
		gateA.push({ slug, name: r.n, chapter: r.c });
	} else if (!authored && d.vegetarianStrict && !d.vegetarianOption) {
		gateB.push({ slug, name: r.n, chapter: r.c, ingredients: r.i.join(' | ') });
	} else {
		judgement.push({ slug, name: r.n, chapter: r.c, authored });
	}
});

const fmt = (list) =>
	list.map((d) => `      ${d.name} (${d.chapter})  [${d.slug}]`).join('\n');

if (gateA.length) {
	problems.push(
		`${gateA.length} marked vegetarian but carry an animal product with no stated alternative:\n` +
			fmt(gateA)
	);
}
if (gateB.length) {
	problems.push(
		`${gateB.length} marked non-vegetarian but no animal keyword matched, likely a gap in the keyword tables:\n` +
			gateB.map((d) => `      ${d.name} (${d.chapter})\n        ${d.ingredients.slice(0, 160)}`).join('\n')
	);
}
if (judgement.length) {
	console.log(
		`  diet: ${judgement.length} substitution judgement calls (reported, not gated): ` +
			`the corpus is inconsistent about "X (or Y for veg)"`
	);
}

/**
 * The vegan claim, gated, because it is an ASSERTION, not an omission.
 *
 * A missing allergen flag says "we did not find one". A Vegan badge says "there
 * is none", to a guest who is not going to read the ingredient list underneath
 * it. Those fail in opposite directions and only one of them is survivable.
 *
 * 16 recipes shipped `vegan: true` and `vegetarianOption: true` together, which
 * is a contradiction in the data's own terms: `vegetarianOption` means an
 * animal product IS named somewhere and only escaped. Escabecheng Isda, whose
 * first ingredient is a whole tilapia fried in oil, painted a Vegan badge.
 *
 * So: nothing flagged vegan may carry an animal word anywhere in its text,
 * escaped or not. Break this by dropping the `!vegetarianOption` clause in
 * derive/diet.mjs and it names all 16.
 */
{
	const veganLies = [];
	R.forEach((r, i) => {
		const slug = recipeSlugs[i];
		const d = OVERRIDES.recipes?.[slug]?.diet ?? deriveDiet(r, blobs[i]);
		if (!d.vegan) return;
		const carries = [];
		if (d.containsMeat) carries.push('meat');
		if (d.containsFish) carries.push('fish');
		if (d.containsShellfish) carries.push('shellfish');
		if (d.containsDairy) carries.push('dairy');
		if (d.containsEgg) carries.push('egg');
		/* Honey is not an allergen, but it is an animal product, and this gate is
		   about the Vegan badge rather than about allergy. It was invisible here
		   until the word entered diet.mjs at all: six recipes wore the badge over
		   their own honey. */
		if (d.containsHoney) carries.push('honey');
		if (d.vegetarianOption) carries.push('vegetarianOption');
		/* `veganOption` means an animal product is named and only escaped, which
		   is the same contradiction `vegetarianOption` is here for. The two are
		   disjoint by construction in derive/diet.mjs; this is what says so. */
		if (d.veganOption) carries.push('veganOption');
		if (carries.length) veganLies.push(`${r.n} [${slug}]: ${carries.join(', ')}`);
	});
	if (veganLies.length) {
		problems.push(
			`${veganLies.length} recipes claim vegan while their own text names an animal product:\n` +
				veganLies.map((x) => `      ${x}`).join('\n')
		);
	}

	/**
	 * And the mirror: a vegan OPTION whose escape was a meat escape, or which
	 * carries no dairy/egg/honey at all, is not an option, it is either a
	 * `vegetarianOption` or a plain `vegan`. Both fail the flag's own definition
	 * ("vegan by the binding reading, but an animal product is named somewhere")
	 * and both would put a second, weaker claim on a page that already makes a
	 * stronger one.
	 */
	const optionLies = [];
	R.forEach((r, i) => {
		const slug = recipeSlugs[i];
		const d = OVERRIDES.recipes?.[slug]?.diet ?? deriveDiet(r, blobs[i]);
		if (!d.veganOption) return;
		if (d.vegan) optionLies.push(`${r.n} [${slug}]: also claims vegan`);
		else if (d.vegetarianOption) optionLies.push(`${r.n} [${slug}]: also claims vegetarianOption`);
		else if (!d.containsDairy && !d.containsEgg && !d.containsHoney)
			optionLies.push(`${r.n} [${slug}]: names no dairy, egg or honey to be an option around`);
	});
	if (optionLies.length) {
		problems.push(
			`${optionLies.length} recipes claim a vegan option they cannot hold:\n` +
				optionLies.map((x) => `      ${x}`).join('\n')
		);
	}

	/**
	 * The authored `vegetarian` flag is a human judgement the build trusts by
	 * design (see derive/diet.mjs), so this is REPORTED, not gated, but it only
	 * became visible once fish and shellfish started reading every line, and a
	 * server reading a Vegetarian badge over a dish containing dashi or
	 * Worcestershire is the exact conversation this product exists to prevent.
	 */
	const vegWithAnimal = [];
	R.forEach((r, i) => {
		const slug = recipeSlugs[i];
		const d = OVERRIDES.recipes?.[slug]?.diet ?? deriveDiet(r, blobs[i]);
		const authored = OVERRIDES.recipes?.[slug]?.diet ? d.vegetarian : Boolean(r.v);
		if (authored && (d.containsFish || d.containsShellfish || d.containsMeat)) {
			vegWithAnimal.push(r.n);
		}
	});
	if (vegWithAnimal.length) {
		console.log(
			`  diet: ${vegWithAnimal.length} authored-vegetarian recipes carry a fish/shellfish/meat ` +
				`allergen flag (reported, not gated): ${vegWithAnimal.slice(0, 4).join(', ')}…`
		);
	}
}

/**
 * containsPork implies containsMeat. PORK is a subset of what MEAT should
 * catch - measured, PORK carries 32 tokens and 'speck' was the only one MEAT
 * did not also carry, which is exactly how a meringue shipped
 * containsPork:true, containsMeat:false: "not a speck of yolk" matched the
 * cured-meat word list and nothing else. A one-line invariant catches the
 * whole SHAPE of that bug, not just this one word, in either keyword table.
 */
{
	const porkWithoutMeat = [];
	R.forEach((r, i) => {
		const slug = recipeSlugs[i];
		const d = OVERRIDES.recipes?.[slug]?.diet ?? deriveDiet(r, blobs[i]);
		if (d.containsPork && !d.containsMeat) porkWithoutMeat.push(`${r.n} [${slug}]`);
	});
	if (porkWithoutMeat.length) {
		problems.push(
			`${porkWithoutMeat.length} recipes carry containsPork with no containsMeat - a PORK keyword ` +
				`matched something MEAT's own list does not, which is how "not a speck of yolk" once ` +
				`flagged a meringue:\n` +
				porkWithoutMeat.map((x) => `      ${x}`).join('\n')
		);
	}
}

// Cross-link concentration: the original always scanned from index 0, so links
// piled onto whatever chapter came first (Italian). Assert nobody dominates.
const linkChapter = new Map();
let linkTotal = 0;
for (const [, slugs] of crosslinks.termToRecipes) {
	for (const s of slugs) {
		const rec = index.find((x) => x.slug === s);
		if (!rec) continue;
		linkChapter.set(rec.chapter, (linkChapter.get(rec.chapter) ?? 0) + 1);
		linkTotal++;
	}
}
const worst = [...linkChapter.entries()].sort((a, b) => b[1] - a[1])[0];
/*
 * The zero-skip is fixed: this block used to be wrapped in
 * `if (worst && linkTotal > 0)`, so a build that produced NO links at all
 * skipped the concentration gate AND its console line and passed. Zero links
 * is now its own failure, and the minimums below catch the subtler version -
 * a filter change that quietly deletes half the table.
 */
if (linkTotal === 0) {
	problems.push('cross-links: the build produced zero links, which no rule change should');
} else {
	const share = worst[1] / linkTotal;
	if (share > 0.08) {
		problems.push(
			`cross-links concentrated: ${worst[0]} holds ${(share * 100).toFixed(1)}% ` +
				`of ${linkTotal} links (cap 8%)`
		);
	}
	console.log(
		`
  cross-links: ${linkTotal} total, top chapter ${worst[0]} at ${((worst[1] / linkTotal) * 100).toFixed(1)}%`
	);
}

/*
 * The justification floor, as a GATE (item 20's lesson: console lines are not
 * gates). Every emitted link must sit in the justified set the builder computed
 * from raw scoring, so a wiring bug in the pick path cannot ship a coincidence.
 * The unit fixture in src/lib/crosslinks.test.ts holds the other end: the
 * hand-read bad pairs must never reappear in the shipped JSON.
 */
{
	const unjustified = [];
	for (const [termSlug, slugs] of crosslinks.termToRecipes)
		for (const s of slugs)
			if (!crosslinks.justified.has(termSlug + '|' + s)) unjustified.push(`${termSlug} -> ${s}`);
	if (unjustified.length) {
		problems.push(
			`cross-links shipping without justification (${unjustified.length}): ` +
				unjustified.slice(0, 5).join(', ')
		);
	}

	// Dead override rows: a judgement that no longer binds must be re-made.
	problems.push(...crosslinks.overrideProblems);

	/*
	 * Minimums, with slack for content growth. Post-fix values are 631 links
	 * across 279 entries; the floor is what makes catastrophic over-deletion a
	 * build failure instead of a Playwright surprise.
	 */
	const entriesWithLinks = [...crosslinks.termToRecipes.values()].filter((v) => v.length).length;
	if (linkTotal < 550) problems.push(`cross-links: only ${linkTotal} links shipped (floor 550)`);
	if (entriesWithLinks < 250)
		problems.push(`cross-links: only ${entriesWithLinks} entries carry links (floor 250)`);
}

// Overlay hygiene: a key that matches no slug is a silent no-op, the worst
// kind of typo. And a backfilled note SHORTER than the bar defeats the point.
{
	const slugSet = new Set(recipeSlugs);
	const unknown = Object.keys(NOTES).filter((k) => !slugSet.has(k));
	if (unknown.length) {
		problems.push(`notes.json keys matching no recipe slug: ${unknown.join(', ')}`);
	}
	const short = Object.entries(NOTES).filter(([, v]) => String(v).length < 180);
	if (short.length) {
		problems.push(
			`backfilled notes under the 180-char bar: ${short.map(([k, v]) => `${k} (${String(v).length})`).join(', ')}`
		);
	}
}

/*
 * Technique-override hygiene, which did not exist.
 *
 * `ov.techniques` and `ov.techniquesDrop` were applied with NO validation of
 * any kind: not the recipe slug, not the label, not whether the row still
 * changes anything. A mistyped slug shipped silently, and a row whose ruling
 * the derivation had already stopped producing sat there looking load-bearing.
 * The lexicon overrides got exactly this gate in item 21 and the technique
 * overrides never had it - which is how five sealed-keyword collisions
 * (`choux` the cabbage, `lye` the cure, `flamb` inside a tart's name, `churn`
 * inside a denial) went unnoticed long enough to reach a technique page.
 *
 * A dead row is a judgement that no longer binds, and it must be re-made
 * rather than silently carried.
 */
{
	const slugSet = new Set(recipeSlugs);
	const liveLabels = new Set(TECH_ALL.map((t) => t.l));
	const bySlug = new Map(index.map((r, n) => [r.slug, full[n]]));
	for (const [slug, ov] of Object.entries(OVERRIDES.recipes ?? {})) {
		const rules = ov.techniques ?? ov.techniquesDrop;
		if (!rules) continue;
		if (!slugSet.has(slug)) {
			problems.push(`technique override "${slug}" matches no recipe slug`);
			continue;
		}
		for (const label of rules) {
			if (!liveLabels.has(label))
				problems.push(`technique override ${slug}: "${label}" is not a label the table produces`);
		}
		if (ov.techniquesDrop) {
			const derived = deriveTechniques(linkBlobs[index.findIndex((r) => r.slug === slug)], TECH_ALL);
			const inert = ov.techniquesDrop.filter((l) => !derived.includes(l));
			if (inert.length)
				problems.push(
					`technique override ${slug}: drop ${inert.map((l) => `"${l}"`).join(', ')} suppressed nothing this build`
				);
		} else if (bySlug.has(slug)) {
			const derived = deriveTechniques(linkBlobs[index.findIndex((r) => r.slug === slug)], TECH_ALL);
			const same =
				derived.length === ov.techniques.length && derived.every((t) => ov.techniques.includes(t));
			if (same)
				problems.push(
					`technique override ${slug}: the list equals what the table derives, so the row rules nothing`
				);
		}
	}
}

/**
 * Technique-table hygiene.
 *
 * The original's dead entries are reported, not failed: five of them describe
 * dishes this corpus does not contain, and that is the archived table's
 * business, not ours. A SUPPLEMENT entry that tags nothing is our own mistake
 * and fails the build: it means a keyword was written that the corpus never
 * says, which is exactly the near-miss that left "Caramelizing onions" dead
 * against a corpus that says "Caramelize onion".
 */
{
	const bySlugTech = new Map();
	for (const t of techniques) {
		if (bySlugTech.has(t.slug)) {
			problems.push(
				`technique slug collision: "${t.label}" and "${bySlugTech.get(t.slug)}" both slugify to ${t.slug}`
			);
		}
		bySlugTech.set(t.slug, t.label);
	}

	const labelSet = new Set(TECH_ALL.map((x) => x.l));
	const lexSet = new Set(lexicon.map((e) => e.slug));
	const badKeys = Object.keys(LEXICON_ANCHOR).filter((k) => !labelSet.has(k));
	/* An explicit null is a ruling, not a typo: the Lexicon was searched and has
	   no entry that defines this skill (Flambé, the baker's egg wash). It is
	   written into the table rather than left as an absent key so the search
	   isn't repeated, and it renders exactly as an absent key does — no
	   definition block. Only a NON-null value has to resolve to a real slug. */
	const badVals = Object.entries(LEXICON_ANCHOR).filter(([, v]) => v !== null && !lexSet.has(v));
	if (badKeys.length) {
		problems.push(`LEXICON_ANCHOR keys matching no technique label: ${badKeys.join(', ')}`);
	}
	if (badVals.length) {
		problems.push(
			`LEXICON_ANCHOR values matching no lexicon slug: ${badVals.map(([k, v]) => `${k} -> ${v}`).join(', ')}`
		);
	}

	const counts = new Map(techniques.map((t) => [t.label, t.recipes.length]));
	const deadSupp = SUPPLEMENT.filter((x) => !counts.has(x.l));
	if (deadSupp.length) {
		problems.push(
			`supplemental technique entries tagging nothing (keywords the corpus never says): ${deadSupp.map((x) => x.l).join(', ')}`
		);
	}
	/* Breadth is a SHARE, not a count. The rule was written as "more than 150
	   recipes" when the corpus was 970, which is about fifteen percent: a
	   technique on one dish in seven distinguishes nobody. The corpus is half as
	   large again now, so a fixed 150 has quietly become ten percent and would
	   start failing techniques that are no broader than they ever were. The
	   author's intent was the proportion, so that is what is checked. */
	const TOO_WIDE_SHARE = 0.15;
	const tooWideAt = Math.round(full.length * TOO_WIDE_SHARE);
	const tooWide = SUPPLEMENT.filter((x) => (counts.get(x.l) ?? 0) > tooWideAt);
	if (tooWide.length) {
		problems.push(
			`supplemental entries too broad to be a distinguishing skill (>${tooWideAt} recipes, ${Math.round(TOO_WIDE_SHARE * 100)}% of ${full.length}): ${tooWide.map((x) => `${x.l} (${counts.get(x.l)})`).join(', ')}`
		);
	}
	const tooThin = SUPPLEMENT.filter((x) => (counts.get(x.l) ?? 0) > 0 && counts.get(x.l) < 5);
	if (tooThin.length) {
		console.log(
			`  techniques: ${tooThin.length} supplemental entries under 5 recipes: ${tooThin.map((x) => `${x.l} (${counts.get(x.l)})`).join(', ')}`
		);
	}

	// A semester skill pointing at no technique page is a dead link in the
	// curriculum, the one place a broken link is least forgivable.
	const liveSlugs = new Set(techniques.map((t) => t.slug));
	const dangling = study.flatMap((s) =>
		s.skills.filter((k) => !liveSlugs.has(k.slug)).map((k) => `S${s.n} -> ${k.label}`)
	);
	if (dangling.length) {
		problems.push(`Path skills pointing at no technique page: ${dangling.join(', ')}`);
	}

	const taught = new Set(study.flatMap((s) => s.skills.map((k) => k.slug)));
	console.log(
		`  path: ${taught.size} of ${techniques.length} skills are taught somewhere in the ten semesters ` +
			`(${techniques.length - taught.size} reachable only by browsing)`
	);

	const deadOriginal = TECH.filter((x) => !counts.has(x.l)).map((x) => x.l);
	const tagged = full.filter((d) => d.techniques.length).length;
	const anchored = techniques.filter((t) => t.lexiconSlug).length;
	console.log(
		`\n  techniques: ${tagged} of ${index.length} recipes tagged (${index.length - tagged} untagged), ` +
			`${techniques.length} live labels, ${anchored} anchored to a lexicon definition`
	);
	/*
	 * A label that tags NOTHING is a keyword written from the label instead of
	 * from the corpus. This printed on every build for months - "2 original
	 * entries never fire: Caramelizing onions, Boiling bagels" - beside a
	 * comment explaining it away, and nothing failed. Both were real techniques
	 * the guide teaches, on six and two recipes respectively.
	 *
	 * A console line nobody reads is not a gate. If a sealed row genuinely has
	 * no recipe in this corpus, widen it on the authored side or say why in
	 * SUPPLEMENT; do not let it go quiet again.
	 */
	if (deadOriginal.length) {
		problems.push(
			`technique labels that tag no recipe at all, which means a keyword written from the ` +
				`label rather than from the corpus: ${deadOriginal.join(', ')}`
		);
	}
	const untaggedChapters = [...new Set(index.map((r) => r.chapter))].filter((c) =>
		index.every((r, i) => r.chapter !== c || !full[i].techniques.length)
	);
	if (untaggedChapters.length) {
		console.log(`  techniques: chapters with no tagged recipe at all: ${untaggedChapters.join(', ')}`);
	}
}

/**
 * Seasonal produce that resolves to nothing.
 *
 * Reported, not failed: "Stone fruit" resolving to zero WAS a bug (the label is
 * a category no recipe would ever write, and 29 dishes naming peaches, apricots
 * and cherries had no season at all), but Brussels sprouts, Chard and Figs
 * resolve to zero because this corpus genuinely contains none of them. The
 * number moving is the signal worth watching.
 */
{
	const deadProduce = Object.keys(SEASON).filter(
		(label) => !narrowBlobs.some((b) => deriveSeason(b, { [label]: SEASON[label] }, PANTRY).length)
	);
	const seasoned = index.filter((r) => r.season.length).length;
	console.log(
		`\n  season: ${seasoned} of ${index.length} recipes carry peak months` +
			(deadProduce.length ? `; ${deadProduce.length} produce keys match nothing: ${deadProduce.join(', ')}` : '')
	);
}

// Note-length backfill tracker.
const thin = index.filter((r) => r.noteChars < 180);
console.log(`  notes under 180 chars: ${thin.length} of ${index.length}  (backfilled: ${Object.keys(NOTES).length})`);

console.log('');
/**
 * Standards hygiene.
 *
 * A standard whose slug matches no recipe is our own mistake, exactly like a
 * SUPPLEMENT entry that tags nothing: it means a slug was written that the
 * corpus never had, and the block would silently never render. Fails the build.
 *
 * The mark count is gated too. Two marks is not a standard and six is a recipe,
 * and the number is the one thing about this data that drifts without anybody
 * noticing, a chef adding "one more thing to check" a dish at a time.
 *
 * A dish with NO standard is not an error. 45 of 970 are written; the rest are
 * a rolling job and render without the block. What IS reported is a Path of
 * Study dish missing one, because that is the teaching spine and the whole
 * reason the field exists.
 */
{
	const slugSet = new Set(recipeSlugs);
	const orphans = STANDARDS.filter((x) => !slugSet.has(x.slug));
	if (orphans.length) {
		problems.push(
			`standards for slugs no recipe has: ${orphans.map((x) => x.slug).join(', ')}`
		);
	}

	const dupes = STANDARDS.map((x) => x.slug).filter((v, i, a) => a.indexOf(v) !== i);
	if (dupes.length) problems.push(`duplicate standards: ${[...new Set(dupes)].join(', ')}`);

	const badCount = STANDARDS.filter(
		(x) => !Array.isArray(x.marks) || x.marks.length < MIN_MARKS || x.marks.length > MAX_MARKS
	);
	if (badCount.length) {
		problems.push(
			`standards outside ${MIN_MARKS}-${MAX_MARKS} marks: ` +
				badCount.map((x) => `${x.slug} (${x.marks?.length ?? 0})`).join(', ')
		);
	}

	const noFault = STANDARDS.filter((x) => !x.fault || !String(x.fault).trim());
	if (noFault.length) {
		problems.push(`standards with no stated fault: ${noFault.map((x) => x.slug).join(', ')}`);
	}

	// STUDY carries recipe NAMES; `study` above has already resolved them to
	// slugs through nameToSlug, so read the derived value rather than mapping a
	// second time and risking the two disagreeing.
	const spine = [...new Set(study.flatMap((s) => s.recipes))];
	const covered = new Set(STANDARDS.map((x) => x.slug));
	const uncovered = spine.filter((x) => !covered.has(x));
	if (uncovered.length) {
		console.log(
			`  note: ${uncovered.length} of ${spine.length} Path of Study dishes have no standard yet`
		);
	}
}

{
	/**
	 * The service split. A recipe that costs a cook NO time is not a slow
	 * recipe, it is a parse failure: every stated number in it was read as a
	 * wait and its real work carries no duration at all. That is exactly how
	 * Kansas City barbecue ribs scored 475 minutes elapsed and zero of work
	 * before stepService earned the default for unnamed work, so it is gated
	 * rather than reported.
	 */
	const svc = full.map((r) => ({ slug: r.slug, ...recipeService(r.steps) }));

	const idle = svc.filter((r) => r.handsOnMin <= 0);
	if (idle.length) {
		problems.push(
			`recipes costing the cook no time at all (${idle.length}): ` +
				idle.slice(0, 5).map((r) => r.slug).join(', ')
		);
	}

	/*
	 * The mirror of `idle`, and the gate that should have existed.
	 *
	 * What stood here was `handsOnMin > elapsedMin`, which is ARITHMETICALLY
	 * UNREACHABLE: recipeService defines `elapsedSec += hands + wait` with both
	 * terms non-negative (service.mjs), so elapsed is the sum and hands can
	 * never exceed it. It measured zero recipes on every build since it was
	 * written and always would have. False assurance, not a lenient threshold,
	 * so it is deleted rather than loosened.
	 *
	 * This is the check it was reaching for. `idle` catches a recipe where every
	 * stated number was read as a wait; this catches a STEP where a wait was
	 * read as work. ADVANCE_MIN is the service module's own "cannot be fitted
	 * into a service", so a step booking that much of one pair of hands is a
	 * misparse by definition. 43 steps in 40 recipes tripped it before the
	 * classifier was fixed; the worst surviving step is 186 min.
	 */
	const overworked = full.flatMap((r) =>
		(r.steps ?? [])
			.map((s, i) => ({ slug: r.slug, i: i + 1, min: Math.round((s.handsOnSec ?? 0) / 60) }))
			.filter((s) => s.min >= ADVANCE_MIN)
	);
	if (overworked.length) {
		problems.push(
			`steps booking a block of hands too long to fit inside a service, which is a wait read as work: ` +
				overworked.slice(0, 5).map((s) => `${s.slug} #${s.i} (${s.min} min)`).join(', ')
		);
	}

	/*
	 * The derived number held to the ceiling the AUTHORED one already signs:
	 * `t` must be active minutes, 1 to 600. Nineteen recipes exceeded it before
	 * the fix, the worst by 55x its own author's figure.
	 */
	const ceiling = svc.filter((r) => r.handsOnMin > 600);
	if (ceiling.length) {
		problems.push(
			`derived hands-on above the 600-minute ceiling an authored t must obey: ` +
				ceiling.slice(0, 5).map((r) => `${r.slug} (${r.handsOnMin} min)`).join(', ')
		);
	}

	/*
	 * NOT the hands-on share, which cannot say anything. elapsed is DEFINED as
	 * hands + wait, so the share is bounded in [0, 1] by construction and 646 of
	 * 1,844 recipes sit at exactly 1.00 - "p90 1.00" printed on every build
	 * since the split shipped and meant nothing.
	 *
	 * This counts the shape the defect actually had: a long recipe with no
	 * unattended time at all, which no method has. Eleven before the fix, zero
	 * after. Printed rather than gated, for now.
	 */
	const allWork = svc.filter(
		(r) => r.handsOnMin === r.elapsedMin && r.elapsedMin >= ADVANCE_MIN
	).length;
	const advance = svc.filter((r) => r.advance).length;
	const elapsed = svc.map((r) => r.elapsedMin).sort((a, b) => a - b);
	console.log(
		`  service: median ${elapsed[Math.floor(elapsed.length / 2)]} min elapsed, ` +
			`${allWork} recipes run ${ADVANCE_MIN}+ min with zero unattended time`
	);
	console.log(
		`  service: ${advance} recipes carry a wait of ${ADVANCE_MIN}+ min and cannot start inside a service`
	);
}

/*
 * Advance time, which is a different question from the service split above and
 * is measured separately for the reasons in tools/derive/advance.mjs.
 *
 * Gated on its own contract only: a stated wait must carry the phrase it was
 * read from, so the card can quote the method rather than paraphrase it, and no
 * wait may exceed a year, which would mean a shelf-life sentence got through.
 */
{
	const planned = index.filter((r) => r.advanceMin);
	const YEAR = 525600;

	const mute = planned.filter((r) => !r.advancePhrase);
	if (mute.length) {
		problems.push(
			`recipes with an advance wait and no phrase to show for it: ${mute.map((r) => r.slug).join(', ')}`
		);
	}
	const absurd = planned.filter((r) => r.advanceMin > YEAR);
	if (absurd.length) {
		problems.push(
			`advance waits over a year, which is a shelf life read as a wait: ` +
				absurd.map((r) => `${r.slug} (${r.advancePhrase})`).join(', ')
		);
	}

	const quickAndSlow = index.filter((r) => r.minutes <= QUICK_MINUTES && r.advanceMin >= ADVANCE_MIN);
	console.log(
		`  advance: ${planned.length} recipes need planning ahead, ` +
			`${planned.filter((r) => r.advanceMin >= 1440).length} of them a day or more`
	);
	console.log(
		`  advance: ${quickAndSlow.length} are under ${QUICK_MINUTES} active minutes and no longer answer "Under ${QUICK_MINUTES} min"`
	);
}

/**
 * The calibration ladders, authored apparatus, gated on shape.
 *
 * Same treatment standards.mjs gets, for the same reason: nothing here derives
 * from the guide, so nothing but a gate stops it drifting into a number that
 * cannot be built with a kitchen scale or a gap nobody could ever hear.
 *
 * IT LIVES DOWN HERE BECAUSE IT HAS TO. The first version sat beside the emit,
 * above `const problems = []`, so every `problems.push` was a ReferenceError,
 * which only threw when a problem was actually FOUND. With none, the array was
 * never touched and the build passed. A gate that could not report, sitting
 * quietly green. It was found by breaking it, which is the only way it could
 * have been found.
 */
{
	const seen = new Set();
	for (const ladder of LADDERS) {
		// unit is in this list because it was MISSED on one ladder of six and the
		// build sheet read "Jug one 3 of fine salt" -- a quantity with no unit is
		// not a build sheet.
		if (!ladder.taste || !ladder.label || !ladder.substance || !ladder.per || !ladder.unit) {
			problems.push(`calibration ladder ${ladder.taste ?? '?'} is missing a field`);
			continue;
		}
		if (seen.has(ladder.taste)) problems.push(`duplicate calibration ladder: ${ladder.taste}`);
		seen.add(ladder.taste);

		const levels = ladder.levels ?? [];
		if (levels.length < 3) {
			problems.push(`calibration ladder ${ladder.taste} has fewer than 3 levels`);
		}

		let previousGap = Infinity;
		for (const [i, lv] of levels.entries()) {
			if (lv.level !== i + 1) {
				problems.push(`calibration ${ladder.taste} levels are not 1..n in order`);
			}
			const gap = Math.abs(lv.odd - lv.base);
			if (!(gap > 0)) {
				problems.push(`calibration ${ladder.taste} level ${lv.level} has two identical cups`);
			}
			// A LADDER MUST NARROW. If a later level were easier than an earlier
			// one, clearing it would say less than the level below it and the whole
			// ordering would be a lie.
			if (gap >= previousGap) {
				problems.push(
					`calibration ${ladder.taste} level ${lv.level} is no harder than the one before it ` +
						`(gap ${gap} vs ${previousGap})`
				);
			}
			previousGap = gap;

			// Buildable with a kitchen scale. 0.25 g is already generous.
			for (const v of [lv.base, lv.odd]) {
				if (Math.round(v * 4) !== v * 4) {
					problems.push(
						`calibration ${ladder.taste} level ${lv.level} asks for ${v}, which no kitchen scale reads`
					);
				}
			}
		}
	}

	// A run must be long enough that a clean sweep is not luck. Three cups is a
	// 1-in-3 guess, so the odds of a perfect run by chance are 1/3^TRIALS.
	if (TRIALS < 5) problems.push(`calibration runs are ${TRIALS} trials, too short to mean anything`);
	if (PASS_AT > TRIALS) problems.push('calibration cannot be passed: PASS_AT exceeds TRIALS');
	if (PASS_AT <= TRIALS / 2) {
		problems.push(`calibration passes at ${PASS_AT} of ${TRIALS}, which is near the guess rate`);
	}

	console.log(
		`  calibration: ${LADDERS.length} ladders, ${LADDERS.reduce((n, l) => n + l.levels.length, 0)} levels, ` +
			`${PASS_AT} of ${TRIALS} to clear`
	);
}

problems.push(...palateProblems);

/*
 * Pushed HERE, above the mark-id ledger block below, because a build failing
 * on any of these six had already appended newly minted mark ids to the
 * COMMITTED ledger before exiting — an abandoned edit then left phantom ids
 * whose honest retraction would itself fail the next build. The ledger's
 * guard is `!problems.length`; it only means "every gate passed" if every
 * gate has already spoken, which requires these six to run before it.
 *
 * This comment used to sit BELOW the ledger block, beside these same six
 * lines, describing a move that had never been made — every one of them ran
 * after the ledger write it warns against. Caught by measuring, not by
 * reading: `node -e` reproduction of buildWaste with one lexicon word
 * changed showed `problems` still empty at the ledger's guard while a real
 * problem sat two hundred lines further down. Fixed by actually moving the
 * six lines here, not by rewriting the sentence to match where they already
 * were.
 */
problems.push(...economicsProblems);
problems.push(...wasteProblems);
problems.push(...sanitationProblems);
problems.push(...serviceTrackProblems);
problems.push(...drillProblems);
problems.push(...floorDeckProblems);
problems.push(...stationProblems);
problems.push(...plateProblems);
problems.push(...primerProblems);
problems.push(...levelProblems);

/**
 * The technique standards: gated in both directions, with the numbers in the
 * module's own headline read back out of it.
 *
 * See tools/derive/technique-standards.mjs. Same shape rules as the dish
 * standards, plus a reverse gate the dish standards cannot have: a DISH with no
 * standard is a rolling job and not an error, but a TECHNIQUE the corpus leans
 * on heavily with nothing written is a hole in the assessment of hundreds of
 * recipes at once, and it should not be possible to add one quietly.
 */
{
	const techBySlug = new Map(techniques.map((t) => [t.slug, t]));
	const authored = new Set(TECHNIQUE_STANDARDS.map((x) => x.slug));

	// FORWARD: a standard for a technique the table does not have means a slug
	// was written that the corpus never had.
	const orphans = TECHNIQUE_STANDARDS.filter((x) => !techBySlug.has(x.slug));
	if (orphans.length) {
		problems.push(
			`technique standards for slugs no technique has: ${orphans.map((x) => x.slug).join(', ')}`
		);
	}

	const dupes = TECHNIQUE_STANDARDS.map((x) => x.slug).filter((v, i, a) => a.indexOf(v) !== i);
	if (dupes.length) {
		problems.push(`duplicate technique standards: ${[...new Set(dupes)].join(', ')}`);
	}

	const badCount = TECHNIQUE_STANDARDS.filter(
		(x) => !Array.isArray(x.marks) || x.marks.length < MIN_MARKS || x.marks.length > MAX_MARKS
	);
	if (badCount.length) {
		problems.push(
			`technique standards outside ${MIN_MARKS}-${MAX_MARKS} marks: ` +
				badCount.map((x) => `${x.slug} (${x.marks?.length ?? 0})`).join(', ')
		);
	}

	const noFault = TECHNIQUE_STANDARDS.filter((x) => !x.fault || !String(x.fault).trim());
	if (noFault.length) {
		problems.push(
			`technique standards with no stated fault: ${noFault.map((x) => x.slug).join(', ')}`
		);
	}

	// REVERSE, the half that stops rot. A SUPPLEMENT entry added later that
	// tags 30 recipes must not be able to ship unassessable and unnoticed.
	const unassessable = techniques
		.filter((t) => t.recipes.length >= TECHNIQUE_GATE_MIN_RECIPES && !authored.has(t.slug))
		.sort((a, b) => b.recipes.length - a.recipes.length);
	if (unassessable.length) {
		problems.push(
			`techniques on ${TECHNIQUE_GATE_MIN_RECIPES}+ recipes with no standard written: ` +
				unassessable.map((t) => `${t.slug} (${t.recipes.length})`).join(', ')
		);
	}

	// The join must resolve, and it must never double up with a dish standard.
	const unresolved = new Set();
	for (const r of full) for (const s of r.judgedBy ?? []) if (!authored.has(s)) unresolved.add(s);
	if (unresolved.size) {
		problems.push(`judgedBy pointing at no technique standard: ${[...unresolved].join(', ')}`);
	}

	const both = full.filter((r) => r.standard && r.judgedBy);
	if (both.length) {
		problems.push(
			`recipes carrying a dish standard AND technique standards: ${both
				.map((r) => r.slug)
				.join(', ')}`
		);
	}

	/**
	 * Read the numbers back out of the prose that justifies them.
	 *
	 * economics.mjs shipped with only the forward half of its gate working, so
	 * `lowPct` could drift 25 -> 30 while the entry still read "25-35%". The
	 * module's headline claim is therefore checked against what actually
	 * happened, not merely asserted in a comment nobody re-runs.
	 */
	const src = readFileSync(new URL('./derive/technique-standards.mjs', import.meta.url), 'utf8')
		.replace(/^[ \t]*\*[ \t]?/gm, ' ')
		.replace(/\s+/g, ' ');
	const claim = src.match(
		/The (\d+) techniques written here are every technique the corpus uses on (\d+) or more recipes\. They put a standard on (\d+) recipes that had none, taking the assessable corpus from (\d+) to (\d+) of (\d+)/
	);
	if (!claim) {
		problems.push(
			'technique-standards.mjs: the headline paragraph no longer parses, so its numbers cannot be checked; restore the sentence or update this gate'
		);
	} else {
		const [, nTech, nThreshold, nGained, nDish, nAssessable, nCorpus] = claim.map(Number);
		const gained = full.filter((r) => r.judgedBy).length;
		const dish = full.filter((r) => r.standard).length;
		const stated = { nTech, nThreshold, nGained, nDish, nAssessable, nCorpus };
		const actual = {
			nTech: TECHNIQUE_STANDARDS.length,
			nThreshold: TECHNIQUE_GATE_MIN_RECIPES,
			nGained: gained,
			nDish: dish,
			nAssessable: dish + gained,
			nCorpus: full.length
		};
		/**
		 * The ceiling sentence, gated the same way and for the same reason. It was
		 * written first as "146 ... and the rest", both reasoned from other figures
		 * rather than measured, and both wrong, 143 and 38. A number nobody can
		 * re-run is a number that is already drifting.
		 */
		const ceiling = src.match(
			/(\d+) of the (\d+) remain unassessable and always will on this approach: (\d+) carry no technique tag at all, and the other (\d+)/
		);
		if (!ceiling) {
			problems.push(
				'technique-standards.mjs: the ceiling sentence no longer parses, so its numbers cannot be checked'
			);
		} else {
			const [, cUn, cCorpus, cUntagged, cTagged] = ceiling.map(Number);
			const un = full.filter((r) => !r.standard && !r.judgedBy);
			const cActual = {
				cUn: un.length,
				cCorpus: full.length,
				cUntagged: un.filter((r) => !r.techniques?.length).length,
				cTagged: un.filter((r) => r.techniques?.length).length
			};
			const cStated = { cUn, cCorpus, cUntagged, cTagged };
			const cDrift = Object.keys(cActual).filter((k) => cActual[k] !== cStated[k]);
			if (cDrift.length) {
				problems.push(
					'technique-standards.mjs ceiling sentence disagrees with the build: ' +
						cDrift.map((k) => `${k} states ${cStated[k]}, measured ${cActual[k]}`).join('; ')
				);
			}
		}

		/**
		 * The same measured numbers, EMITTED, so no page ever hardcodes them
		 * again. The coverage board shipped "683 ... 45 ... 638" in its limits
		 * copy and the corpus moved twice underneath it: a page number that is
		 * not computed or emitted-and-gated is a page number already drifting.
		 *
		 * STAGED, not written directly. This was a bare writeFileSync, the one
		 * artifact the item-30 staging pass missed because it is spelled
		 * `new URL(...)` rather than `join(OUT, ...)` — the exact blind spot
		 * build-integrity.test.ts's own regex shared. A build that failed a
		 * later gate (economics, waste, sanitation, service-track, drills,
		 * stations) still rewrote this one committed file from the new corpus
		 * while the other twenty stayed on the old one, and then printed
		 * "nothing was written". stage() makes that promise true.
		 */
		stage(
			'assessability.json',
			JSON.stringify(
				{ corpus: actual.nCorpus, dishStandards: actual.nDish, byTechnique: actual.nGained, assessable: actual.nAssessable },
				null,
				'\t'
			) + '\n'
		);

		const drift = Object.keys(actual).filter((k) => actual[k] !== stated[k]);
		if (drift.length) {
			problems.push(
				'technique-standards.mjs claims something the build disagrees with: ' +
					drift.map((k) => `${k} states ${stated[k]}, measured ${actual[k]}`).join('; ')
			);
		}
	}

	console.log(
		`  technique standards: ${TECHNIQUE_STANDARDS.length} written, judging ${
			full.filter((r) => r.judgedBy).length
		} recipes that carry no dish standard`
	);
}

/**
 * The mark-id ledger: what makes a mark id a PROMISE rather than a label.
 *
 * A cook's annotation records "the crust mark was off" as an id. The whole
 * value of that record is that it still means the same sentence in March, so
 * the id has to be something the build refuses to let move:
 *
 *   - dropped or renamed  -> FAIL. Every annotation pointing at it is orphaned,
 *     and unlike a broken link there is no symptom: the record just quietly
 *     stops matching anything and the histogram loses a row.
 *   - added               -> appended, silently. Minting is additive; a new
 *     mark is ordinary authoring and must not need a ceremony.
 *
 * This is the rule the Codex already holds for question ids, and the reason it
 * holds it: a changed id orphans progress.
 *
 * The ledger is COMMITTED and the build writes to it. That is deliberate:
 * `git diff` on this file is the review surface. An append is a new line; a
 * rename is a delete plus an add, and the delete fails the build before it can
 * ever reach the diff.
 */
{
	const LEDGER = join(ROOT, 'tools', 'derive', 'mark-ids.ledger.json');

	const allMarks = [
		...STANDARDS.map((s) => ({ slug: s.slug, marks: s.marks, kind: 'dish' })),
		...TECHNIQUE_STANDARDS.map((s) => ({ slug: s.slug, marks: s.marks, kind: 'technique' }))
	];

	const live = [];
	for (const s of allMarks) {
		const seen = new Set();
		for (const m of s.marks) {
			if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !m.id) {
				problems.push(
					`${s.slug} has a mark with no id: run \`node tools/mint-mark-ids.mjs\``
				);
				continue;
			}
			if (typeof m.text !== 'string' || !m.text.trim()) {
				problems.push(`${s.slug} has a mark id (${m.id}) with no text`);
			}
			// An id that does not carry its own standard's slug is a copy-paste
			// that now points a cook's annotation at somebody else's dish.
			if (!m.id.startsWith(`${s.slug}#`)) {
				problems.push(`mark id ${m.id} does not belong to ${s.slug}`);
			}
			if (seen.has(m.id)) problems.push(`${s.slug} uses the mark id ${m.id} twice`);
			seen.add(m.id);
			live.push(m.id);
		}
	}

	const dupes = live.filter((v, i, a) => a.indexOf(v) !== i);
	if (dupes.length) {
		problems.push(`mark ids used by more than one standard: ${[...new Set(dupes)].join(', ')}`);
	}

	const liveSet = new Set(live);
	let ledgered = [];
	if (existsSync(LEDGER)) {
		try {
			ledgered = JSON.parse(readFileSync(LEDGER, 'utf8')).ids ?? [];
		} catch {
			problems.push('mark-ids.ledger.json is unreadable: restore it from git rather than deleting it');
		}
	}

	const orphaned = ledgered.filter((id) => !liveSet.has(id));
	if (orphaned.length) {
		problems.push(
			`${orphaned.length} mark ids in the ledger no longer exist: a rename or a drop orphans ` +
				`every annotation pointing at them. Restore the id (the TEXT is free to change), ` +
				`or remove it from the ledger deliberately:\n` +
				orphaned.map((id) => `      ${id}`).join('\n')
		);
	}

	const minted = live.filter((id) => !ledgered.includes(id));
	if (!problems.length) {
		const next = [...ledgered, ...minted].sort();
		writeFileSync(LEDGER, JSON.stringify({ ids: next }, null, 1) + '\n', 'utf8');
		console.log(
			`  mark ids: ${live.length} live, ${next.length} ledgered` +
				(minted.length ? `, ${minted.length} newly minted` : '')
		);
	}
}

if (problems.length) {
	console.error('  BUILD GATE FAILED: nothing was written\n');
	for (const p of problems) console.error(`    ✗ ${p}\n`);
	process.exit(1);
}

/* Every gate has spoken. Only now does anything touch the tree. */
for (const [file, text] of staged) writeFileSync(join(OUT, file), text, 'utf8');
console.log(`  all gates passed, ${staged.size} files written\n`);
