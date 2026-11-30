#!/usr/bin/env node
/* The base edits the regular menus of 29 November 2026 need that no staged entry can carry.

   nov29-regular.overrides.json applies the audit of the ten menu pages read that day (prices, names,
   printed lines, sections, past filings, the tastings, the sweep). Three things it asks for live in the
   builder's own code, so the integrator runs this once, at the merge, before the build:

   1. A dish or a drink filed by an add (dish:+, cocktail:+) is given the name it was filed under as the
      name its id was minted from (idName), as a wine filed by wine:+ already is. Without it a set on the
      name of such a record mints a new id and the shipped id is lost: eight of the twelve renames of the
      day are records filed by an add (Steak Tartare with Rye, Chateau Espagnole, Fish Bouillabaisse,
      Chocolate Crémeux, Old Buttermilk Sky, Creole Spiced Nuts, Fries with Pink Sauce, Roost Burger and
      the two coffees). A record never renamed builds as before, byte for byte.
   2. The names prose reaches an item by (ALIASES) follow the renames: "Pecan Redfish", "Redfish en
      Papillote" and "Redfish Bouillabaisse" no longer link the past Redfish Véronique, "chateaubriand"
      still reaches the served Roasted Chateaubriand (now d-8onx3lq1, the later record of that name), and
      the oysters, the tartare, the coffees, the nuts, the fries and the burger are named as printed.
   3. The breakfast tasting's printed coffee (Congregation Coffee & Chicory) resolves to the chicory
      coffee under its printed name, New Orleans Style Coffee (ZERO_ALIASES).

   Usage: node nov29-regular.base-edits.mjs            what would change, and whether every anchor is found
          node nov29-regular.base-edits.mjs --apply    make the edits (each once; a second run changes nothing)
   Then:  node tools/house/build-brennans.mjs --staging <the new records chunk>,nov29-regular
   Exits 1 when an anchor is missing, naming it, and writes nothing in that case. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const BUILDER = path.resolve(HERE, '..', '..', 'build-brennans.mjs');
const REL = (f) => path.relative(ROOT, f);
if (process.argv.includes('--help')) { console.log('node nov29-regular.base-edits.mjs [--apply]  the base edits of the regular menus of 29 November 2026; see the head of the file'); process.exit(0); }
const APPLY = process.argv.includes('--apply');

const EDITS = [
	{
		what: 'newItem: a dish or drink filed by an add answers to the name it was filed under (idName), as a wine does',
		from: "say: v.say, guest: v.guest, why: v.why, pairs: v.pairs || '', origin: v.origin || '', kept: Array.isArray(v.kept) ? v.kept.map((k) => ({ q: k.q, a: k.a })) : []\n\t};",
		to: "say: v.say, guest: v.guest, why: v.why, pairs: v.pairs || '', origin: v.origin || '', kept: Array.isArray(v.kept) ? v.kept.map((k) => ({ q: k.q, a: k.a })) : [],\n\t\t/* The name its id is minted from, kept when a later entry renames it (the menus of 29 November 2026). */\n\t\tidName: v.name\n\t};"
	},
	{
		what: 'byName: where a past record and a served one share a name (the Roasted Chateaubriand), the name reaches the served one',
		from: "\tr.id = idFor(list, slug(r.idName || r.name));\n\tbyName.set(slug(r.name), r.id);\n",
		to: "\tr.id = idFor(list, slug(r.idName || r.name));\n\t/* Past records sort last; a name a served record already holds stays the served record's (the menus of 29 November 2026). */\n\tif (!(byName.has(slug(r.name)) && lib.isPast(r))) byName.set(slug(r.name), r.id);\n"
	},
	{ what: 'ALIASES: the Pecan Redfish', from: "[/pecan gulf fish|pecan fish/i, 'Pecan Gulf Fish']", to: "[/pecan (?:gulf )?fish|pecan redfish/i, 'Pecan Redfish']" },
	{ what: 'ALIASES: redfish reaches the past Véronique only where no renamed dish is meant', from: "[/redfish/i, 'Redfish Véronique']", to: "[/(?<!pecan )\\bredfish\\b(?! en papillote| bouillabaisse)|v[eé]ronique/i, 'Redfish Véronique']" },
	{ what: 'ALIASES: the papillote', from: "[/papillote/i, 'Gulf Fish en Papillote']", to: "[/papillote/i, 'Redfish en Papillote']" },
	{ what: 'ALIASES: the oysters as printed', from: "[/grand isle|jewel oysters|raw oysters|\\boysters\\b/i, 'Grand Isle Jewel Oysters']", to: "[/grande? isle|jewel oysters|raw oysters|\\boysters\\b/i, 'Grande Isle Jewel Oysters']" },
	{ what: 'ALIASES: the tartare as printed', from: "\\btartare\\b(?! cannoli)/i, 'Steak Tartare with Rye']", to: "\\btartare\\b(?! cannoli)/i, 'Montreal Spiced Steak Tartare']" },
	{ what: 'ALIASES: the chicory coffee as printed', from: "[/chicory coffee|coffee with chicory/i, 'New Orleans-Style Coffee with Chicory']", to: "[/chicory coffee|coffee with chicory|new orleans.style coffee/i, 'New Orleans Style Coffee']" },
	{ what: 'ALIASES: the single origin as printed', from: "[/single.origin/i, 'Congregation Single-Origin Coffee']", to: "[/single.origin/i, 'Single Origin ~ Peru']" },
	{ what: 'ALIASES: the nuts, the fries and the burger as printed', from: "[/spiced nuts/i, 'Creole Spiced Nuts'], [/meat pies?/i, 'Crawfish Meat Pies'], [/pink sauce/i, 'Fries with Pink Sauce']", to: "[/spiced (?:mixed )?nuts/i, 'Creole Spiced Mixed Nuts'], [/meat pies?/i, 'Crawfish Meat Pies'], [/pink sauce/i, 'French Fries']" },
	{ what: 'ALIASES: the burger as printed', from: "[/roost burger/i, 'Roost Burger']", to: "[/roost burger/i, 'The Roost Burger']" },
	{ what: 'ZERO_ALIASES: the tasting\'s printed coffee is the chicory coffee under its printed name', from: "const ZERO_ALIASES = [[/^congregation coffee (&|and) chicory$/i, 'New Orleans-Style Coffee with Chicory']];", to: "const ZERO_ALIASES = [[/^congregation coffee (&|and) chicory$/i, 'New Orleans Style Coffee']];" }
];

/* 4. The components that named both Chateaubriand plates. The plate with sauce Espagnole (d-8onx3lq1) takes the
   printed name Roasted Chateaubriand (ruling a), so a component that listed both "Roasted Chateaubriand" (the
   Foyot plate, now past) and "Chateau Espagnole" would name one dish twice: the Foyot plate's pointer moves to
   the served plate (the audit's pointers), so "Roasted Chateaubriand" leaves those three lists. */
const COMPONENT_DROPS = [
	{ key: 'story-mother-sauces', drop: 'Roasted Chateaubriand', keep: 'Chateau Espagnole' },
	{ key: 'butter', drop: 'Roasted Chateaubriand', keep: 'Chateau Espagnole' },
	{ key: 'stock-and-glace', drop: 'Roasted Chateaubriand', keep: 'Chateau Espagnole' }
];
/* 5. The sweep's three entries that live in the fragments: the Irish Coffee's whiskey (the menu of 29 November 2026
   prints Jameson Triple Triple), and the Rare glass, which the Binwise list and the glass page of that day both print
   as the 2012. Each names its record by its list and key, the path inside it, and one passage replaced. */
const PROSE = [
	{ file: 'producers.json', list: 'producers', by: 'component', key: 'bar-tullamore-dew', at: 'producer.notes.0', from: 'The menu prints Tullamore Dew; the bottle writes D.E.W.', to: 'The menu printed Tullamore Dew for the Irish Coffee until November 2026 and now prints Jameson Triple Triple; the bottle writes D.E.W.' },
	{ file: 'producers.json', list: 'producers', by: 'component', key: 'wine-story-rare', at: 'producer.askKitchen.0', from: 'Which Rare vintage is open by the glass tonight, 2012 or 2013?', to: 'Is the Rare by the glass still the 2012, as the list and the menu print?' },
	{ file: 'producers.json', list: 'producers', by: 'component', key: 'wine-story-rare', at: 'producer.notes.0', from: 'Binwise prints 2012 for the glass, the current glass page 2013.', to: 'Binwise and the glass page of 29 November 2026 both print 2012 for the glass.' },
	{ file: 'drinks.json', list: 'compare', by: 'item', key: 'Brennan’s Irish Coffee', at: 'entries.0.different', from: 'names Tullamore D.E.W.', to: 'names Jameson Triple Triple' }
];
const getAt = (c, at) => at.split('.').reduce((o, k) => (o == null ? o : o[k]), c);
const setAt = (c, at, v) => { const ks = at.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], c)[last] = v; };
const COMPONENTS = path.join(HERE, '..', 'components');
const compWrites = [];
const compMissing = [];
let compareSeen = false;
for (const f of fs.readdirSync(COMPONENTS).filter((x) => x.endsWith('.json')).sort()) {
	const file = path.join(COMPONENTS, f);
	const raw = fs.readFileSync(file, 'utf8');
	const data = JSON.parse(raw);
	const indent = [2, '\t', 1].find((i) => JSON.stringify(data, null, i) + '\n' === raw);
	const list = Array.isArray(data.components) ? data.components : [];
	let changed = 0;
	for (const d of COMPONENT_DROPS) {
		const c = list.find((x) => x.key === d.key);
		if (!c) continue;
		d.seen = true;
		if (!Array.isArray(c.items) || !c.items.includes(d.keep)) { compMissing.push(`${REL(file)}: ${d.key} does not name ${d.keep}`); continue; }
		if (!c.items.includes(d.drop)) { console.log(`nov29-regular.base-edits: done    ${REL(file)}: ${d.key} names the Chateaubriand once`); continue; }
		c.items = c.items.filter((x) => x !== d.drop);
		changed++;
		console.log(`nov29-regular.base-edits: pending ${REL(file)}: ${d.key}: ${d.drop} leaves the list (the plate is named once, as ${d.keep})`);
	}
	/* The Foyot plate's own comparisons (a Sunday roast, a Chateaubriand with béarnaise, both said against its sauce
	   Foyot) would land on the served plate, which carries its own two; the past plate keeps none. */
	if (Array.isArray(data.compare) && data.compare.some((x) => x.item === 'Chateau Espagnole')) {
		const at = data.compare.findIndex((x) => x.item === 'Roasted Chateaubriand');
		compareSeen = true;
		if (at >= 0) {
			data.compare.splice(at, 1);
			changed++;
			console.log(`nov29-regular.base-edits: pending ${REL(file)}: the comparisons filed for the Foyot plate leave (the served plate keeps its own two)`);
		} else console.log(`nov29-regular.base-edits: done    ${REL(file)}: the Foyot plate's comparisons are gone`);
	}
	for (const e of PROSE) {
		if (e.file !== f) continue;
		const rec = (Array.isArray(data[e.list]) ? data[e.list] : []).find((x) => x[e.by] === e.key);
		if (!rec) continue;
		e.seen = true;
		const cur = getAt(rec, e.at);
		if (typeof cur !== 'string') { compMissing.push(`${REL(file)}: ${e.key} has no ${e.at}`); continue; }
		if (!cur.includes(e.from)) {
			if (cur.includes(e.to)) { console.log(`nov29-regular.base-edits: done    ${REL(file)}: ${e.key} ${e.at}`); continue; }
			compMissing.push(`${REL(file)}: ${e.key} ${e.at} does not contain: ${e.from}`);
			continue;
		}
		setAt(rec, e.at, cur.split(e.from).join(e.to));
		changed++;
		console.log(`nov29-regular.base-edits: pending ${REL(file)}: ${e.key} ${e.at}: one passage changed`);
	}
	if (!changed) continue;
	if (indent === undefined) { compMissing.push(`${REL(file)}: not in a spelling this tool can write back byte for byte`); continue; }
	compWrites.push([file, JSON.stringify(data, null, indent) + '\n']);
}
for (const d of COMPONENT_DROPS) if (!d.seen) compMissing.push(`${REL(COMPONENTS)}: no component with the key ${d.key}`);
for (const e of PROSE) if (!e.seen) compMissing.push(`${REL(COMPONENTS)}/${e.file}: no ${e.list} record ${e.key}`);
if (!compareSeen) compMissing.push(`${REL(COMPONENTS)}: no fragment compares the Chateau Espagnole`);

const missing = [...compMissing];
const text = fs.readFileSync(BUILDER, 'utf8');
let next = text;
let pending = 0;
for (const e of EDITS) {
	if (next.includes(e.from)) {
		if (next.split(e.from).length !== 2) { missing.push(`${e.what}: the anchor occurs more than once`); continue; }
		next = next.replace(e.from, () => e.to);
		pending++;
		console.log(`nov29-regular.base-edits: pending ${REL(BUILDER)}: ${e.what}`);
	} else if (next.includes(e.to)) console.log(`nov29-regular.base-edits: done    ${REL(BUILDER)}: ${e.what}`);
	else missing.push(`${REL(BUILDER)}: ${e.what}: the anchor is not there: ${e.from}`);
}
if (missing.length) { for (const m of missing) console.error('nov29-regular.base-edits: MISSING ' + m); console.error('nov29-regular.base-edits: nothing written'); process.exit(1); }
if (!pending && !compWrites.length) { console.log('nov29-regular.base-edits: nothing to do, every edit is in'); process.exit(0); }
if (!APPLY) { console.log(`nov29-regular.base-edits: ${pending} edit(s) would change ${REL(BUILDER)} and ${compWrites.length} component file(s); run with --apply to write them`); process.exit(0); }
if (pending) fs.writeFileSync(BUILDER, next);
for (const [file, body] of compWrites) fs.writeFileSync(file, body);
console.log(`nov29-regular.base-edits: ${pending} edit(s) written to ${REL(BUILDER)}, ${compWrites.length} component file(s) written`);
