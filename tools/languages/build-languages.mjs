#!/usr/bin/env node
/**
 * build-languages: the language tabs' data, from the research files.
 *
 * Reads tools/languages/research/<lang>/*.json (one array of entries per file),
 * lints every entry, gives each a stable id and writes
 * src/lib/data/languages/<lang>.json, which /words/<lang> reads.
 *
 * Ids are minted once from the language, the group and the Spanish (or the
 * French, later), and frozen in tools/languages/<lang>.ids.json. A later edit
 * to the English keeps the id, so a drill record on a device still finds its
 * word. A retired word keeps its line in the ids file, so its id is never
 * handed to another word.
 *
 * The sources stay in the research files and are not shipped: the page shows
 * the word, how to say it, the Spain form, the register and the note.
 *
 *   node tools/languages/build-languages.mjs            write every language
 *   node tools/languages/build-languages.mjs spanish    write one
 *   node tools/languages/build-languages.mjs --check    exit 1 when a file is stale
 *   node tools/languages/build-languages.mjs --help
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const RESEARCH = join(HERE, 'research');
const OUT = join(ROOT, 'src', 'lib', 'data', 'languages');

/**
 * The sections, in the order the page shows them: the table first, then the
 * kitchen, then ingredients and dishes. One list for every language, so a
 * French file uses the same keys.
 */
export const GROUPS = [
	['greeting-seating', 'Greeting and seating', 'table'],
	['waiting', 'While they wait', 'table'],
	['menu-specials', 'The menu and the specials', 'table'],
	['ordering', 'Taking the order', 'table'],
	['allergies-diets', 'Allergies and diets', 'table'],
	['wine-cocktails', 'Wine and cocktails', 'table'],
	['checking-back', 'Checking back', 'table'],
	['problems-apologies', 'Problems and apologies', 'table'],
	['the-bill', 'The bill', 'table'],
	['goodbye', 'Goodbyes', 'table'],
	['numbers-time', 'Numbers and time', 'table'],
	['stations-brigade', 'Stations and the brigade', 'kitchen'],
	['line-calls', 'Calls on the line', 'kitchen'],
	['kitchen-talk', 'Kitchen talk', 'kitchen'],
	['kitchen-tools', 'Kitchen tools', 'kitchen'],
	['methods', 'Methods', 'kitchen'],
	['cuts', 'Cuts', 'kitchen'],
	['doneness', 'Doneness', 'kitchen'],
	['safety-allergens', 'Safety and allergens', 'kitchen'],
	['produce', 'Produce', 'ingredients'],
	['herbs-chiles', 'Herbs and chillies', 'ingredients'],
	['spices', 'Spices', 'ingredients'],
	['seafood', 'Fish and shellfish', 'ingredients'],
	['meat', 'Meat', 'ingredients'],
	['poultry', 'Poultry', 'ingredients'],
	['dairy-eggs', 'Dairy and eggs', 'ingredients'],
	['pantry', 'The pantry', 'ingredients'],
	['baking-sweets', 'Baking and sweets', 'ingredients'],
	['drinks-ingredients', 'Behind the bar', 'ingredients'],
	['brennans', 'Words from the Brennan’s menu', 'ingredients']
].map(([key, label, side]) => ({ key, label, side }));

export const SIDES = [
	{ key: 'table', label: 'At the table' },
	{ key: 'kitchen', label: 'In the kitchen' },
	{ key: 'ingredients', label: 'Ingredients and dishes' }
];

/**
 * Each language the tool knows. `voice` is the order the page tries the
 * phone's voices in; `regional` names the second form a word may carry.
 * `impersonal` lists the phrases that ask or say something to nobody in
 * particular, so they carry no tu or usted: every other phrase must.
 */
export const LANGS = {
	spanish: {
		code: 'es',
		name: 'Spanish',
		title: 'Spanish for the table',
		voice: ['es-MX', 'es-US', 'es-419', 'es'],
		regional: 'in Spain',
		lede:
			'words and phrases for the table, the kitchen and the market, in the Spanish of Mexico and Central America, with the word used in Spain where it differs. Each carries a say it respelling: the capitals are the stressed syllable.',
		impersonal: [
			'¿lleva nueces?',
			'¿qué hora es?',
			'¿cuántos?',
			'¿cuánto falta?',
			'¿cuánto tiempo?',
			'¿dónde está?',
			'¿qué pasa?',
			'¿cómo se hace?',
			'¿puede contener trazas?',
			'¡salud!',
			'¿cómo se dice en español?',
			'¿qué significa?',
			'¿cuánto es?'
		]
	}
};

const REGISTERS = new Set(['', 'tu', 'usted']);
const KNOWN_GROUPS = new Set(GROUPS.map((g) => g.key));
const GROUP_ORDER = new Map(GROUPS.map((g, i) => [g.key, i]));
const FIELDS = ['en', 'es', 'esSpain', 'say', 'register', 'group', 'region', 'note', 'sources'];

/* Every dash the house rule bars from prose: the em dash and its relatives,
   their entities, a spaced hyphen, a double hyphen, a hyphen at either end. */
const DASH = /[\u2012\u2013\u2014\u2015\u2212]|&(mdash|ndash|#8212|#8211|#x2014|#x2013);|\s-\s|--|^-|-$/i;

/** The publisher behind a URL: its registrable domain, Wikimedia as one. */
export function publisher(url) {
	const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
	if (/(^|\.)(wikipedia|wiktionary|wikimedia)\.org$/.test(host)) return 'wikimedia';
	const parts = host.split('.');
	const two = parts.slice(-2).join('.');
	if (parts.length > 2 && /^(co|com|org|gov|gob|ac|edu)$/.test(parts[parts.length - 2])) {
		return parts.slice(-3).join('.');
	}
	return two;
}

/** Lower case, accents off, the Spanish marks and punctuation off. */
export function fold(s) {
	return s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[¿¡?!.,;:'"“”‘’()]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A phrase: anything asked or exclaimed. */
const isPhrase = (es) => /[¿¡?!]/.test(es);

function lintEntry(e, where, lang, problems) {
	const bad = (msg) => problems.push(`${where}: ${msg}`);
	if (!e || typeof e !== 'object' || Array.isArray(e)) return bad('not an object');
	for (const k of Object.keys(e)) if (!FIELDS.includes(k)) bad(`unknown field ${k}`);
	for (const k of FIELDS.filter((f) => f !== 'sources')) {
		if (typeof e[k] !== 'string') bad(`${k} is not a string`);
	}
	if (FIELDS.some((k) => k !== 'sources' && typeof e[k] !== 'string')) return;
	if (!e.en.trim()) bad('no English');
	if (!e.es.trim()) bad('no Spanish');
	if (!e.say?.trim()) bad('no respelling');
	else if (!/^[A-Za-z' ,]+(-[A-Za-z' ,]+)*$/.test(e.say) || /\s-|-\s/.test(e.say)) bad(`respelling "${e.say}" is not syllables joined by hyphens`);
	if (!REGISTERS.has(e.register)) bad(`register "${e.register}" is not tu, usted or empty`);
	if (!KNOWN_GROUPS.has(e.group)) bad(`unknown group "${e.group}"`);
	if (e.esSpain && fold(e.esSpain) === fold(e.es)) bad('the Spain form is the same word');
	const impersonal = new Set(LANGS[lang].impersonal);
	if (isPhrase(e.es) && !e.register && !impersonal.has(e.es)) bad(`the phrase "${e.es}" carries no register`);
	for (const k of ['en', 'es', 'esSpain', 'region', 'note']) {
		if (typeof e[k] === 'string' && DASH.test(e[k])) bad(`a dash in ${k}: "${e[k]}"`);
	}
	if (!Array.isArray(e.sources) || e.sources.length < 2) return bad('fewer than two sources');
	const pubs = new Set();
	for (const s of e.sources) {
		if (!s || typeof s.title !== 'string' || !s.title.trim()) bad('a source with no title');
		else if (DASH.test(s.title)) bad(`a dash in a source title: "${s.title}"`);
		try {
			const u = new URL(s.url);
			if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
			pubs.add(publisher(s.url));
		} catch {
			bad(`a source with no usable url: ${JSON.stringify(s?.url)}`);
		}
	}
	if (pubs.size < 2) bad(`its sources come from one publisher (${[...pubs].join(', ')})`);
}

/** The frozen ids: one record per id, the word it was minted for. */
function readIds(lang) {
	const file = join(HERE, `${lang}.ids.json`);
	if (!existsSync(file)) return [];
	return JSON.parse(readFileSync(file, 'utf8'));
}

/**
 * Give every entry its id. An exact match on group, Spanish and English keeps
 * its id; an entry whose English changed is matched by group and Spanish when
 * exactly one frozen record of that pair is unclaimed; anything else is minted
 * from lang, group and Spanish, with the English added only when that is taken.
 */
export function assignIds(lang, entries, frozen) {
	const records = frozen.map((r) => ({ ...r }));
	const taken = new Set(records.map((r) => r.id));
	const claimed = new Set();
	const ids = new Array(entries.length);
	const key = (g, es, en) => `${g}\u0000${es}\u0000${en}`;
	const exact = new Map(records.map((r) => [key(r.group, r.es, r.en), r]));
	entries.forEach((e, i) => {
		const r = exact.get(key(e.group, e.es, e.en));
		if (r && !claimed.has(r.id)) {
			ids[i] = r.id;
			claimed.add(r.id);
		}
	});
	entries.forEach((e, i) => {
		if (ids[i]) return;
		const open = records.filter((r) => r.group === e.group && r.es === e.es && !claimed.has(r.id));
		if (open.length === 1) {
			ids[i] = open[0].id;
			claimed.add(open[0].id);
			open[0].en = e.en;
			return;
		}
		let id = `${lang}-${e.group}-${slug(e.es)}`;
		if (taken.has(id)) id = `${id}-${slug(e.en)}`;
		for (let n = 2; taken.has(id); n++) id = id.replace(/-\d+$/, '') + `-${n}`;
		taken.add(id);
		claimed.add(id);
		records.push({ id, group: e.group, es: e.es, en: e.en });
		ids[i] = id;
	});
	records.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
	return { ids, records };
}

export function buildLanguage(lang) {
	const meta = LANGS[lang];
	if (!meta) throw new Error(`unknown language "${lang}": known are ${Object.keys(LANGS).join(', ')}`);
	const dir = join(RESEARCH, lang);
	const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
	const problems = [];
	const entries = [];
	for (const f of files) {
		let arr;
		try {
			arr = JSON.parse(readFileSync(join(dir, f), 'utf8'));
		} catch (err) {
			problems.push(`${lang}/${f}: not JSON (${err.message})`);
			continue;
		}
		if (!Array.isArray(arr)) {
			problems.push(`${lang}/${f}: not an array`);
			continue;
		}
		arr.forEach((e, i) => {
			const where = `${lang}/${f} #${i + 1}${e?.es ? ` (${e.es})` : ''}`;
			const before = problems.length;
			lintEntry(e, where, lang, problems);
			if (problems.length === before) entries.push(e);
		});
	}
	const seen = new Map();
	for (const e of entries) {
		const k = `${e.group}|${e.es}|${e.en}`;
		if (seen.has(k)) problems.push(`${lang}: "${e.es}" (${e.en}) appears twice in ${e.group}`);
		seen.set(k, true);
	}
	/* Stable order: the section order, then the order the research gives. */
	const ordered = entries
		.map((e, i) => ({ e, i }))
		.sort((a, b) => GROUP_ORDER.get(a.e.group) - GROUP_ORDER.get(b.e.group) || a.i - b.i)
		.map(({ e }) => e);
	const { ids, records } = assignIds(lang, ordered, readIds(lang));
	if (new Set(ids).size !== ids.length) problems.push(`${lang}: two entries share an id`);
	const used = new Set(ordered.map((e) => e.group));
	const data = {
		lang,
		code: meta.code,
		name: meta.name,
		title: meta.title,
		voice: meta.voice,
		regional: meta.regional,
		lede: meta.lede,
		sides: SIDES.filter((s) => GROUPS.some((g) => g.side === s.key && used.has(g.key))),
		groups: GROUPS.filter((g) => used.has(g.key)).map((g) => ({
			...g,
			count: ordered.filter((e) => e.group === g.key).length
		})),
		entries: ordered.map((e, i) => {
			const out = { id: ids[i], group: e.group, en: e.en, es: e.es, say: e.say };
			if (e.esSpain) out.alt = e.esSpain;
			if (e.register) out.register = e.register;
			if (e.region) out.region = e.region;
			if (e.note) out.note = e.note;
			return out;
		})
	};
	return { data, records, problems };
}

const json = (v) => JSON.stringify(v, null, '\t') + '\n';

function main(argv) {
	if (argv.includes('--help') || argv.includes('-h')) {
		console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*?/, '').replace(/^ \* ?/gm, ''));
		return 0;
	}
	const check = argv.includes('--check');
	const named = argv.filter((a) => !a.startsWith('-'));
	const available = readdirSync(RESEARCH, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
	const langs = named.length ? named : available;
	let failed = false;
	for (const lang of langs) {
		if (!available.includes(lang)) {
			console.error(`build-languages: no research folder for "${lang}" under tools/languages/research`);
			failed = true;
			continue;
		}
		let built;
		try {
			built = buildLanguage(lang);
		} catch (err) {
			console.error(`build-languages: ${err.message}`);
			failed = true;
			continue;
		}
		const { data, records, problems } = built;
		if (problems.length) {
			console.error(`build-languages: ${lang} fails its lint, ${problems.length} problem(s):`);
			for (const p of problems.slice(0, 60)) console.error(`  ${p}`);
			if (problems.length > 60) console.error(`  and ${problems.length - 60} more`);
			failed = true;
			continue;
		}
		const outFile = join(OUT, `${lang}.json`);
		const idsFile = join(HERE, `${lang}.ids.json`);
		const want = [[outFile, json(data)], [idsFile, json(records)]];
		if (check) {
			for (const [file, text] of want) {
				const have = existsSync(file) ? readFileSync(file, 'utf8') : null;
				if (have !== text) {
					console.error(`build-languages: ${file.slice(ROOT.length + 1)} is stale; run node tools/languages/build-languages.mjs`);
					failed = true;
				}
			}
			if (!failed) console.log(`build-languages: ${lang} is current, ${data.entries.length} entries in ${data.groups.length} sections`);
		} else {
			mkdirSync(OUT, { recursive: true });
			for (const [file, text] of want) writeFileSync(file, text);
			console.log(`build-languages: ${lang}, ${data.entries.length} entries in ${data.groups.length} sections, written`);
		}
	}
	return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	process.exit(main(process.argv.slice(2)));
}
