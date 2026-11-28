#!/usr/bin/env node
/* The base edits of the second cut of 28 November 2026: the repairs that live in the component fragments.

   A staged entry changes the cards; the components are fragments, so their prose is changed here. Two
   producer records still asked the kitchen which glass price stands, the house Champagne at $28 or $30
   and the Damien Martin at $17 or $18: the Binwise list of 28 November 2026 prints $30 and $18, as the
   menus do, so each question is answered and dropped. The La Miraja record said the Barbera was not on
   the Binwise list, and the list of 28 November prints it by the glass. The Château d'Yquem story called
   it the most famous sweet wine in the world, a judging superlative: it now says what its own history
   holds, that the 1855 classification ranked it alone above every other Sauternes. The integrator runs
   this once, at the cut, before the build.

   Usage: node nov28-cut2.base-edits.mjs            what would change, and whether every anchor is found
          node nov28-cut2.base-edits.mjs --apply    make the edits (each once; a second run changes nothing)
   Then:  node tools/house/build-brennans.mjs --staging nov28-cut2
   Exits 1 when an anchor is missing, naming it, and writes nothing in that case. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BRENNANS = path.resolve(HERE, '..');
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const REL = (f) => path.relative(ROOT, f);
if (process.argv.includes('--help')) { console.log('node nov28-cut2.base-edits.mjs [--apply]  the base edits of the second cut of 28 November 2026; see the head of the file'); process.exit(0); }
const APPLY = process.argv.includes('--apply');

/* Each edit names the record by its component key, in components (c) or in producers (p), the path inside
   it, and a from and a to (a passage replaced). */
const EDITS = [
	{ list: 'producers', key: 'wine-story-piper-heidsieck', at: 'producer.askKitchen', drop: 'Which glass price stands for the house Champagne, $28 on Binwise or $30 on the menus?' },
	{ list: 'producers', key: 'wine-story-damien-martin', at: 'producer.askKitchen', drop: 'Is the glass price $18, as the current menu prints, or $17, as the Binwise list prints?' },
	{ list: 'producers', key: 'wine-story-le-masche', at: 'producer.facts.6', from: 'new on the glass page of 3 October 2026 and not on the Binwise list.', to: 'new on the glass page of 3 October 2026 and on the Binwise list of 28 November 2026.' },
	{ list: 'components', key: 'wine-story-yquem', at: 'explain', from: "Château d'Yquem is the most famous sweet wine in the world. In the 1855 classification of Sauternes it was ranked alone as Premier Cru Supérieur, above every other estate.", to: "In the 1855 classification of Sauternes, Château d'Yquem was ranked alone as Premier Cru Supérieur, above every other estate." },
	{ list: 'producers', key: 'wine-story-yquem', at: 'producer.who', from: "Château d'Yquem, the only Premier Cru Supérieur of Sauternes, the most famous sweet wine in the world", to: "Château d'Yquem, the only Premier Cru Supérieur of Sauternes" },
	{ list: 'producers', key: 'wine-story-yquem', at: 'producer.sayIt', from: "Château d'Yquem is the most famous sweet wine in the world, ranked alone above every Sauternes in 1855 and picked berry by berry.", to: "Château d'Yquem was ranked alone above every Sauternes in 1855, and it is picked berry by berry." }
];
const getAt = (c, at) => at.split('.').reduce((o, k) => (o == null ? o : o[k]), c);
const setAt = (c, at, v) => { const ks = at.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], c)[last] = v; };

const missing = [];
const report = [];
const writes = [];
const said = (file, what, state) => report.push(`${state.padEnd(7)} ${REL(file)}: ${what}`);
function readJson(file) {
	const text = fs.readFileSync(file, 'utf8');
	const data = JSON.parse(text);
	const indent = [2, '\t', 1].find((i) => JSON.stringify(data, null, i) + '\n' === text);
	if (indent === undefined) { missing.push(`${REL(file)}: not in a spelling this tool can write back byte for byte`); return null; }
	return { file, text, data, indent };
}
const COMPONENTS = path.join(BRENNANS, 'components');
for (const f of fs.readdirSync(COMPONENTS).filter((x) => x.endsWith('.json')).sort()) {
	const file = path.join(COMPONENTS, f);
	const j = readJson(file);
	if (!j) continue;
	for (const e of EDITS) {
		const list = Array.isArray(j.data[e.list]) ? j.data[e.list] : [];
		const rec = list.find((x) => (e.list === 'producers' ? x.component : x.key) === e.key);
		if (!rec) continue;
		e.seen = true;
		const cur = getAt(rec, e.at);
		if (e.drop !== undefined) {
			if (!Array.isArray(cur)) { missing.push(`${REL(file)}: ${e.key} has no list ${e.at}`); continue; }
			if (!cur.includes(e.drop)) { said(file, `${e.key} ${e.at}: the answered question is already gone`, 'done'); continue; }
			setAt(rec, e.at, cur.filter((x) => x !== e.drop));
			said(file, `${e.key} ${e.at}: one answered question dropped`, 'pending');
			continue;
		}
		if (typeof cur !== 'string') { missing.push(`${REL(file)}: ${e.key} has no ${e.at}`); continue; }
		/* The passage is looked for first: a new passage shorter than the old one may open it, and must not read as done. */
		if (!cur.includes(e.from)) {
			if (cur.includes(e.to)) { said(file, `${e.key} ${e.at} already carries the edit`, 'done'); continue; }
			missing.push(`${REL(file)}: ${e.key} ${e.at} does not contain: ${e.from}`);
			continue;
		}
		setAt(rec, e.at, cur.split(e.from).join(e.to));
		said(file, `${e.key} ${e.at}: one passage changed`, 'pending');
	}
	const next = JSON.stringify(j.data, null, j.indent) + '\n';
	if (next !== j.text) writes.push([file, next]);
}
for (const e of EDITS) if (!e.seen) missing.push(`${REL(COMPONENTS)}: no ${e.list} record with the key ${e.key}`);
for (const line of report) console.log('nov28-cut2.base-edits: ' + line);
if (missing.length) { for (const m of missing) console.error('nov28-cut2.base-edits: MISSING ' + m); console.error('nov28-cut2.base-edits: nothing written'); process.exit(1); }
if (!writes.length) { console.log('nov28-cut2.base-edits: nothing to do, every edit is in'); process.exit(0); }
if (!APPLY) { console.log(`nov28-cut2.base-edits: ${writes.length} file(s) would change; run with --apply to write them`); process.exit(0); }
for (const [file, text] of writes) fs.writeFileSync(file, text);
console.log(`nov28-cut2.base-edits: ${writes.length} file(s) written: ${writes.map(([f]) => REL(f)).join(', ')}`);
