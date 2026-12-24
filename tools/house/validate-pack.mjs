#!/usr/bin/env node
/* validate-pack.mjs: the built Brennan's house through the engine's normaliseHouse, then
   validateHouse(house, { sourceText: guide.txt plus every snapshot in pages/, fatal: FATAL_CODES }),
   with engine.mjs stemProblems (no shared drill stem, no filler part, no unconfirmed glass),
   upsellRoomProblems (every upsell poured where the guest sits), noteProblems (the description and
   the coaching notes on every item, in range, sourced and allergen free) and thinLines (no timed
   line under its floor, no wine part copying its profile, no sale under its floor or over two
   sentences), sellingProblems (no banned word in any timed line, sale, pairing line or bottle tier
   line, the code banned-line), pastProblems (no tasting course names a past dish, no served dish's
   pairing names a past wine or drink, the code past) and, with --require-sale, a wine without a sale,
   as fatal beside the engine's codes,
   so a price the guide does not print stands on a committed page whose first line names its
   source, by the same verbatim rule; every problem printed by
   code with the item and the field; the counts asserted; exit 1 on any fatal, any count that is
   off, or a proper-noun flag that neither the guide nor the research answers.

   The advisory codes are printed and counted: service-note flags are expected on every item whose
   service note names an allergen without the word confirm (the note is a person's words and
   stands); proper-noun flags are each looked up in the guide and the research directory, and one
   found in neither is a name that was invented, which fails the run; quote flags are listed.

   Usage: node house/validate-pack.mjs [--file <house.json>] [--verbose]
   Runs from any directory. Reads house/brennans/house.json by default (the builder's output). */

import fs from 'node:fs';
import { praiseHouse } from './praise-lint.mjs';
import { peopleHouse } from './people-lint.mjs';
import { loadEngine, GUIDE, HOUSE_JSON, REL, countProblems, describe, answerNames, checkArgs, sourceText as pageText, pageFiles, stemProblems, upsellRoomProblems, noteProblems, noteHay, noteCounts, thinLines, componentProblems, fragmentCounts, stagingNames, stagingFragmentFiles, sellingProblems, saleCounts, pastProblems, menuProblems, keysProblems, sayProblems, spokenLineProblems, dishLineProblems, guestLineProblems } from './engine.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log(`validate-pack.mjs: normalise and validate ${REL(HOUSE_JSON)} against ${REL(GUIDE)} and the page snapshots beside it.

  --file <path>  validate another house file (a pack file is read through its house key)
  --staging <a,b>  the file is a staged dry build (build-brennans --staging): the staged fragments are
                 counted with the edition's, and the edition's fixed counts are printed as advisory
  --require-sale make a wine without a sale (lines.sale) fatal; off by default, the count is always printed
  --verbose      print every advisory flag, not only the counts
  --help         this text`);
	process.exit(0);
}
function fail(msg) { console.error('validate-pack: ' + msg); process.exit(1); }
checkArgs(args, ['--file', '--verbose', '--staging', '--require-sale'], ['--file', '--staging'], fail);
const REQUIRE_SALE = args.includes('--require-sale');
const fileAt = args.indexOf('--file');
const FILE = fileAt >= 0 ? args[fileAt + 1] : HOUSE_JSON;
const VERBOSE = args.includes('--verbose');
const stagingAt = args.indexOf('--staging');
const STAGED = stagingAt >= 0 ? stagingNames(args[stagingAt + 1]) : [];
if (!FILE || !fs.existsSync(FILE)) fail(`${REL(FILE || '(none)')}: missing; run build-brennans.mjs first`);
if (!fs.existsSync(GUIDE)) fail(`${REL(GUIDE)}: missing`);

const lib = loadEngine(fail);
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const input = raw && raw.format === 'oot-house-pack' ? raw.house : raw;
const { house, report } = lib.normaliseHouse(input);
const changed = report.filter((r) => r.code === 'id' || r.code === 'forbidden');
for (const r of changed) console.error(`validate-pack: normaliser ${r.code} at ${r.path}: ${r.said}`);
if (!lib.sameJson(house, input)) console.error('validate-pack: the normaliser changed the record (a key outside the shape, a blank mark or a stamp that was not a number)');

const sourceText = pageText(fail);
const { problems, fatalCount } = lib.validateHouse(house, { sourceText, fatal: lib.constants.FATAL_CODES });
console.log(`validate-pack: the price source is ${REL(GUIDE)} and ${pageFiles().length} page snapshot(s)`);

const byCode = new Map();
for (const p of problems) { if (!byCode.has(p.code)) byCode.set(p.code, []); byCode.get(p.code).push(p); }
for (const [code, list] of byCode) {
	const fatal = list[0].fatal;
	console.log(`${fatal ? 'FATAL' : 'flag '} ${code}: ${list.length}`);
	if (fatal || VERBOSE) for (const p of list) console.log(`    ${describe(house, p.path)}: ${p.said}`);
}
const names = answerNames(problems);
const unanswered = names.filter((n) => !n.answered);
if (names.length) {
	console.log(`proper nouns flagged: ${names.length} distinct names, ${names.length - unanswered.length} found in the guide or the research, ${unanswered.length} found in neither`);
	if (VERBOSE) for (const n of names) console.log(`    ${n.answered ? 'answered  ' : 'UNANSWERED'} ${n.name} (${n.count}) ${n.where[0]}`);
	for (const n of unanswered) console.log(`    UNANSWERED ${n.name} (${n.count}) at ${n.where.join(', ')}`);
}
const counts = countProblems(house, undefined, fragmentCounts(undefined, stagingFragmentFiles(STAGED)));
for (const c of counts) console.error(`validate-pack: ${STAGED.length ? "staging count (advisory, the edition's fixed figures): " : 'count: '}` + c);
/* The pack's own fatal rules beside the engine's: no two records share a drill stem, no filler part
   or unconfirmed glass stands as a drill stem or answer, and no upsell sends a guest to a drink
   that is not poured where they sit. */
const stems = stemProblems(house);
for (const s of stems) console.error('validate-pack: FATAL stem: ' + s);
const rooms = upsellRoomProblems(house);
for (const r of rooms) console.error('validate-pack: FATAL upsell-room: ' + r);
/* The past rule's guard (engine.mjs pastProblems, the November 2026 edition): nothing served points at
   a dish, wine or drink filed under a section that begins "Past ". Fatal here. */
const pasts = pastProblems(house, lib.isPast);
for (const p of pasts) console.error('validate-pack: FATAL past: ' + p);
/* The four keys (engine.mjs keysProblems): on scale, resting on the card's words, and no past wine. Fatal here. */
const keyed = keysProblems(house, lib.isPast);
for (const p of keyed) console.error('validate-pack: FATAL keys: ' + p);
console.log(`validate-pack: keys ${['sweet', 'body', 'oak', 'fizz'].map((k) => `${house.wines.filter((w) => w.keys && w.keys[k]).length} ${k}`).join(', ')}; ${keyed.length} problem(s)`);
/* The menu rules (engine.mjs menuProblems, the Thanksgiving edition): nothing served without a price, a
   menu that prices it or an ask for the price; no wine without a vintage unasked. Fatal here. In a staged
   dry build an unpriced dish is advisory: a chunk may hold a fixed price menu's dishes without the menu
   (the builder prints the same note), and the whole build holds it. */
const menuAll = menuProblems(house, lib.isPast);
const menuSoft = STAGED.length ? menuAll.filter((m) => m.startsWith('unpriced-dish:')) : [];
const menus = menuAll.filter((m) => !menuSoft.includes(m));
for (const m of menuSoft) console.error('validate-pack: staging menu rule (advisory until the menu is in the build): ' + m);
for (const m of menus) console.error('validate-pack: FATAL menu: ' + m);

/* The coaching notes and the thin lines (engine.mjs noteProblems and thinLines, the design's
   sections 5.2 to 5.6): every dish, drink and wine carries its description and its coaching notes
   under the fixed questions, each in its range and true to its sources, and no guest-facing line is
   left under its floor or copying a field the card prints in its own block. Fatal here; the empty
   parts are printed as a report. */
const notes = noteProblems(house, noteHay(), lib.onPage);
for (const n of notes) console.error('validate-pack: FATAL note: ' + n);
const thin = thinLines(house);
for (const t of thin.fatal) console.error('validate-pack: FATAL thin: ' + t);
if (VERBOSE) for (const t of thin.report) console.log('    report ' + t);
/* The selling lines (engine.mjs sellingProblems, the five-star card edition): no banned word in a timed
   line, a sale, a pairing's lines or a bottle tier's. Fatal here. The sale count is printed, and with
   --require-sale a wine without one is fatal. */
const banned = sellingProblems(house);
for (const b of banned) console.error('validate-pack: FATAL banned-line: ' + b);
const sales = saleCounts(house);
const noSale = REQUIRE_SALE ? sales.without : [];
for (const n of noSale) console.error(`validate-pack: FATAL no-sale: wines ${n}: no sale (lines.sale); --require-sale asks one of every wine`);
console.log(`validate-pack: ${sales.withSale} of ${house.wines.length} wines carry a sale${REQUIRE_SALE ? ' (required)' : ''}`);
/* One respelling a word (engine.mjs sayProblems over say.json). Fatal here. */
const saids = sayProblems(house);
for (const x of saids) console.error('validate-pack: FATAL say: ' + x);
/* No judging superlative and no living person named (praise-lint.mjs, people-lint.mjs). Fatal here. */
const words = [...praiseHouse(house), ...peopleHouse(house)];
/* The voice codes (engine.mjs SPOKEN_CODES, the tableside standard), over the served wines' lines, the
   dish side and the guest lines: report only until the glasses were clean, fatal since Wave 6c. */
const voice = [...spokenLineProblems(house, lib.isPast), ...dishLineProblems(house, lib.isPast), ...guestLineProblems(house, lib.isPast)];
for (const x of voice) console.error('validate-pack: FATAL voice: ' + x);
/* The components and the comparisons (engine.mjs componentProblems): every component reaching an
   item, its explanation and card in their ranges, sourced, dash and verdict free; every item's one or
   two comparisons, the in-app one first, within their caps. Fatal here. */
const comps = componentProblems(house, noteHay());
for (const c of comps) console.error('validate-pack: FATAL component: ' + c);
const nc = noteCounts(house);
console.log(`validate-pack: notes ${Object.entries(nc).map(([q, c]) => `${c} "${q}"`).join(', ')}; ${thin.report.length} item(s) with an empty part (a report, not a gate)`);

/* Printed last and cut short: a long report before the other gates would be lost at exit. */
for (const x of words.slice(0, 40)) console.error('validate-pack: FATAL words: ' + x);
if (words.length > 40) console.error(`validate-pack: FATAL words: and ${words.length - 40} more`);
const bad = words.length + fatalCount + (STAGED.length ? 0 : counts.length) + changed.length + unanswered.length + stems.length + rooms.length + pasts.length + menus.length + notes.length + thin.fatal.length + comps.length + banned.length + noSale.length + keyed.length + saids.length + voice.length + (lib.sameJson(house, input) ? 0 : 1);
if (bad) fail(`${REL(FILE)}: ${fatalCount} fatal problem(s), ${stems.length} drill stem problem(s), ${rooms.length} upsell room problem(s), ${pasts.length} past rule problem(s), ${menus.length} menu rule problem(s), ${notes.length} note problem(s), ${comps.length} component problem(s), ${thin.fatal.length} thin line(s), ${banned.length} banned line(s), ${keyed.length} keys problem(s), ${saids.length} say problem(s), ${voice.length} voice problem(s), ${noSale.length} wine(s) without a sale, ${counts.length} count(s) off, ${changed.length} normaliser change(s), ${unanswered.length} unanswered name(s)`);
console.log(`validate-pack: ${REL(FILE)}: 0 fatal, ${problems.length} advisory flag(s) in ${byCode.size} code(s), counts hold (${house.dishes.length} dishes, ${house.cocktails.length} cocktails, ${house.wines.length} wines, ${house.tastings.length} tastings, ${house.lexicon.length} terms, ${house.scenarios.length} scenarios, ${house.mixUps.length} mix-ups, ${house.mustKnows.length} must-knows, ${house.askAtLineup.length} to ask, ${house.disputes.length} disputes, ${(house.components || []).length} components)`);
