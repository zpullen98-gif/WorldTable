#!/usr/bin/env node
/* rank-bottles.mjs: ranks the served wines that are not poured by the glass or in a tasting by the
   number of served dishes whose pairing names them (first pick, second pick, the bottle ladder's
   value, classic, splurge and half tiers); Christmas Eve dishes are left out of the count by default
   (--christmas-eve counts them), and the wines of the files named by --exclude (by default the first
   two batches, research/bottles-batch1.json and bottles-batch2.json) are left out of the list; ties by price order (the bottle price, lowest first, then
   the house's own order). A served dish is one outside a Past section. Writes the top N, with counts,
   to a JSON file. A report that writes only the file asked for.

   With --by-lint the served wines are ranked instead by their spoken line finding count (the engine's
   spokenLineProblems, as thin-lines.mjs reads it), most first, ties by bottle price lowest first;
   wines with no finding are left out, --out defaults to research/bottles-batch4.json and --exclude to none.

   Usage: node house/rank-bottles.mjs [--file <house.json>] [--top 40] [--out <path>]
   [--exclude <a.json,b.json>] [--christmas-eve] [--by-lint] */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine, spokenLineProblems } from './engine.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log('rank-bottles.mjs: rank served wines not poured by the glass or in a tasting by the dishes that name them.\n\n  --file <path>  the built house (default brennans/house.json)\n  --top <n>      how many to keep (default 40)\n  --out <path>   the file to write (default brennans/research/bottles-batch3.json)\n  --exclude <a,b> files whose top list is left out (default batch1 and batch2)\n  --by-lint      rank by spoken line findings instead (default out research/bottles-batch4.json, exclude none)\n  --christmas-eve  count the Christmas Eve dishes too (by default they are left out of the count)');
	process.exit(0);
}
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const FILE = opt('--file', path.join(here, 'brennans/house.json'));
const TOP = Number(opt('--top', '40'));
const LINT = args.includes('--by-lint');
const OUT = opt('--out', path.join(here, LINT ? 'brennans/research/bottles-batch4.json' : 'brennans/research/bottles-batch3.json'));
const EXCL = opt('--exclude', LINT ? '' : path.join(here, 'brennans/research/bottles-batch1.json') + ',' + path.join(here, 'brennans/research/bottles-batch2.json')).split(',').filter(Boolean);
const XMAS = args.includes('--christmas-eve');
if (!fs.existsSync(FILE)) { console.error('rank-bottles: ' + FILE + ': missing'); process.exit(1); }
const house = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const skipped = new Set();
for (const f of EXCL) {
	if (!fs.existsSync(f)) { console.error('rank-bottles: ' + f + ': missing'); process.exit(1); }
	for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).top || []) skipped.add(r.id);
}
const past = (r) => /^Past /i.test(r.section || '');
const dollars = (s) => { const m = String(s || '').replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : Infinity; };

if (LINT) {
	const fail = (m) => { console.error('rank-bottles: ' + m); process.exit(1); };
	const isPast = loadEngine(fail).isPast;
	const found = new Map();
	for (const p of spokenLineProblems(house, isPast)) { const n = p.split(': ')[0].replace(/^wines /, ''); found.set(n, (found.get(n) || 0) + 1); }
	const lrows = [];
	(house.wines || []).forEach((w, order) => {
		if (past(w) || !found.has(w.name) || skipped.has(w.id)) return;
		lrows.push({ id: w.id, name: w.name, section: w.section, bottle: w.bottle || w.price || '', findings: found.get(w.name), order });
	});
	lrows.sort((a, b) => b.findings - a.findings || dollars(a.bottle) - dollars(b.bottle) || a.order - b.order);
	const ltop = lrows.slice(0, TOP).map((r, i) => ({ rank: i + 1, id: r.id, name: r.name, section: r.section, bottle: r.bottle, findings: r.findings }));
	fs.mkdirSync(path.dirname(OUT), { recursive: true });
	fs.writeFileSync(OUT, JSON.stringify({ about: 'Served wines ranked by their spoken line findings (engine spokenLineProblems), most first; ties by bottle price.', candidates: lrows.length, top: ltop }, null, 1) + '\n');
	for (const r of ltop) console.log(`${r.rank}\t${r.findings}\t${r.bottle}\t${r.name}`);
	console.log(`rank-bottles: ${lrows.length} wine(s) with a spoken line finding, top ${ltop.length} written to ${path.relative(process.cwd(), OUT)}`);
	process.exit(0);
}
const tasted = new Set();
for (const t of house.tastings || []) for (const c of t.courses || []) if (c.pourId) tasted.add(c.pourId);
const counts = new Map();
const names = new Map();
for (const d of house.dishes || []) {
	if (past(d) || (!XMAS && /^Christmas Eve$/i.test(d.section || ''))) continue;
	const p = d.pairing && d.pairing.value;
	if (!p) continue;
	const ids = new Set([p.wineId, p.secondId]);
	const b = p.bottles || {};
	for (const tier of ['value', 'classic', 'splurge', 'half']) if (b[tier] && b[tier].wineId) ids.add(b[tier].wineId);
	ids.delete(undefined); ids.delete('');
	for (const id of ids) { counts.set(id, (counts.get(id) || 0) + 1); (names.get(id) || names.set(id, []).get(id)).push(d.name); }
}
const rows = [];
(house.wines || []).forEach((w, order) => {
	if (past(w) || !counts.has(w.id) || skipped.has(w.id)) return;
	const byGlass = (w.glass && String(w.glass).trim()) || (w.prices || []).some((x) => /glass/i.test(x.meal));
	if (byGlass || (w.pours || []).length || tasted.has(w.id)) return;
	rows.push({ id: w.id, name: w.name, section: w.section, bottle: w.bottle || w.price || '', dishes: counts.get(w.id), named: names.get(w.id), order });
});
rows.sort((a, b) => b.dishes - a.dishes || dollars(a.bottle) - dollars(b.bottle) || a.order - b.order);
const top = rows.slice(0, TOP).map((r, i) => ({ rank: i + 1, id: r.id, name: r.name, section: r.section, bottle: r.bottle, dishes: r.dishes, named: r.named }));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ about: 'Served wines not poured by the glass or in a tasting, ranked by the served dishes whose pairing names them; ties by bottle price.', candidates: rows.length, top }, null, 1) + '\n');
for (const r of top) console.log(`${r.rank}\t${r.dishes}\t${r.bottle}\t${r.name}`);
console.log(`rank-bottles: ${rows.length} candidate(s), top ${top.length} written to ${path.relative(process.cwd(), OUT)}`);
