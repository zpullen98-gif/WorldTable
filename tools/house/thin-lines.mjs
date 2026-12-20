#!/usr/bin/env node
/* thin-lines.mjs: the thin-line worklist of the design's section 5.4 over a built house or a pack,
   by code (short-10, short-20, short-45, menu-line, dup-part, long-part, price-in-profile), then the
   items with an empty part, the coaching notes each item carries under the fixed questions, and the
   spoken line lint of the tableside standard over every served wine (engine.mjs spokenLineProblems:
   degree, glass, tier-word, third-person, past-dish, age-in-words, long-sentence, unsaid-sweetness, capital-today),
   each code counted, 0 included, and with --spoken every line listed.
   A report, not a gate: it exits 0 whatever it finds (validate-pack and check-pack hold the gate,
   through engine.mjs thinLines and noteProblems).

   Usage: node house/thin-lines.mjs [--file <house.json or pack>]
   Runs from any directory. */

import fs from 'node:fs';
import { HOUSE_JSON, REL, checkArgs, thinLines, noteCounts, loadEngine, spokenLineProblems, spokenLineCounts, dishLineProblems, guestLineProblems, keptProblems, firstPickProblems, componentPastProblems, pastNameProblems, mealProblems, glassDriftProblems, FIRST_PICK_CODES, KEPT_CODES } from './engine.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log(`thin-lines.mjs: the thin-line worklist over ${REL(HOUSE_JSON)} (or --file), a report that exits 0.

  --file <path>  another built house, or a pack file read through its house key
  --spoken       list every spoken line problem, not only the counts
  --help         this text`);
	process.exit(0);
}
function fail(msg) { console.error('thin-lines: ' + msg); process.exit(1); }
checkArgs(args, ['--file', '--spoken'], ['--file'], fail);
const at = args.indexOf('--file');
const FILE = at >= 0 ? args[at + 1] : HOUSE_JSON;
if (!FILE || !fs.existsSync(FILE)) fail(`${REL(FILE || '(none)')}: missing; run build-brennans.mjs first`);
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const house = raw && raw.format === 'oot-house-pack' ? raw.house : raw;
const { fatal, report } = thinLines(house);
const byCode = {};
for (const line of fatal) { const code = (line.match(/: ([a-z0-9-]+): /) || [])[1] || 'other'; (byCode[code] = byCode[code] || []).push(line); }
for (const [code, lines] of Object.entries(byCode)) { console.log(`${code}: ${lines.length}`); for (const l of lines) console.log('    ' + l); }
console.log(`empty-part: ${report.length} item(s)`);
for (const l of report) console.log('    ' + l);
console.log('notes under the fixed questions: ' + Object.entries(noteCounts(house)).map(([q, c]) => `${c} "${q}"`).join(', '));
const spoken = spokenLineProblems(house, loadEngine(fail).isPast);
const sc = spokenLineCounts(spoken);
console.log(`spoken lines (a report): ${Object.entries(sc).map(([c, n]) => `${c} ${n}`).join(', ')}; ${new Set(spoken.map((l) => l.split(': ')[0])).size} served wine(s) with one`);
if (args.includes('--spoken')) for (const l of spoken) console.log('    ' + l);
const dishSide = dishLineProblems(house, loadEngine(fail).isPast);
const dsc = spokenLineCounts(dishSide);
const recs = (pre) => new Set(dishSide.filter((l) => l.startsWith(pre)).map((l) => l.split(': ')[0])).size;
console.log(`dish side (a report): ${Object.entries(dsc).map(([c, n]) => `${c} ${n}`).join(', ')}; ${recs('dishes ')} dish(es), ${recs('cocktails ')} cocktail(s), ${recs('wines ')} wine sale line(s) with one`);
if (args.includes('--spoken')) for (const l of dishSide) console.log('    ' + l);
const guestSide = guestLineProblems(house, loadEngine(fail).isPast);
const gsc = spokenLineCounts(guestSide);
console.log(`guest lines (a report): ${Object.entries(gsc).filter(([c]) => c !== 'third-person' && c !== 'unsaid-sweetness' && c !== 'capital-today').map(([c, n]) => `${c} ${n}`).join(', ')}; ${new Set(guestSide.map((l) => l.split(': ')[0])).size} record(s) with one`);
if (args.includes('--spoken')) for (const l of guestSide) console.log('    ' + l);
const keptSide = keptProblems(house, loadEngine(fail).isPast);
const kr = (pre) => new Set(keptSide.filter((l) => l.startsWith(pre)).map((l) => l.split(': ')[0])).size;
const kc = Object.fromEntries(KEPT_CODES.map((c) => [c, keptSide.filter((l) => l.includes(`: ${c}: `)).length]));
console.log(`kept answers (a report): ${Object.entries(kc).map(([c, n]) => `${c} ${n}`).join(', ')}; ${kr('wines ')} wine(s), ${kr('dishes ')} dish(es), ${kr('cocktails ')} cocktail(s) with one`);
if (args.includes('--spoken')) for (const l of keptSide) console.log('    ' + l);
const firstSide = firstPickProblems(house, loadEngine(fail).isPast);
const fc = Object.fromEntries(FIRST_PICK_CODES.map((c) => [c, firstSide.filter((l) => l.includes(`: ${c}: `)).length]));
console.log(`first picks (a report): ${Object.entries(fc).map(([c, n]) => `${c} ${n}`).join(', ')}; ${new Set(firstSide.map((l) => l.split(': ')[0])).size} wine(s) with one`);
if (args.includes('--spoken')) for (const l of firstSide) console.log('    ' + l);
const compSide = componentPastProblems(house, loadEngine(fail).isPast);
console.log(`component past lint (a report): past-dish ${compSide.length}; ${new Set(compSide.map((l) => l.split(': ')[0])).size} component(s) with one`);
if (args.includes('--spoken')) for (const l of compSide) console.log('    ' + l);
const pastNameSide = pastNameProblems(house, loadEngine(fail).isPast);
const pnKinds = {};
for (const l of pastNameSide) { const k = l.split(' ')[0]; pnKinds[k] = (pnKinds[k] || 0) + 1; }
console.log(`past name lint (a report): past-name ${pastNameSide.length} (${Object.entries(pnKinds).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}); ${new Set(pastNameSide.map((l) => l.split(': ')[0])).size} record(s) with one`);
if (args.includes('--spoken')) for (const l of pastNameSide) console.log('    ' + l);
const mealSide = mealProblems(house, loadEngine(fail).isPast);
console.log(`meal lint (a report): meal ${mealSide.length}; ${new Set(mealSide.map((l) => l.split(': ')[0])).size} wine(s) with one`);
if (args.includes('--spoken')) for (const l of mealSide) console.log('    ' + l);
const glassSide = glassDriftProblems(house, loadEngine(fail).isPast);
console.log(`glass drift lint (a report): glass-drift ${glassSide.length}; ${new Set(glassSide.map((l) => l.split(': ')[0])).size} record(s) with one`);
if (args.includes('--spoken')) for (const l of glassSide) console.log('    ' + l);
console.log(`thin-lines: ${REL(FILE)}: ${fatal.length} thin line(s), ${report.length} item(s) with an empty part (a report; exit 0)`);
