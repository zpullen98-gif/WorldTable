/* engine.mjs: the House engine (oot-house.js, a classic browser script) loaded with node:vm into a
   context whose window has no indexedDB, so OOT.house installs over a Map and OOT.houseLib carries
   every pure function the tools call. Shared by validate-pack, keep-all and check-pack; the builder
   and the parser's check load it the same way on their own.

   Also the counts every gate asserts over the Brennan's house, in one place, the walk that
   collects every string with its path, and the American spelling map: the guide is American
   English and so is every house field, while the research's forThePack sentences are British, so
   the builder maps each British form it knows to the American one as the string enters the pack
   and check-pack refuses any that remains. No dash of any spelling in this file. */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(HERE, '..');
export const ENGINE = path.join(HERE, '..', '..', 'static', 'shared', 'oot-house.js');
export const DIR = path.join(HERE, 'brennans');
export const GUIDE = path.join(DIR, 'guide.txt');
export const RESEARCH = path.join(DIR, 'research');
/* The committed snapshots of the pages a price outside the guide stands on, one .txt per page,
   its provenance in the first line. The guide plus these is the page the price rule reads. */
export const PAGES = path.join(DIR, 'pages');
export const HOUSE_JSON = path.join(DIR, 'house.json');
export const PACK = path.join(HERE, '..', '..', 'static', 'shared', 'packs', 'brennans-new-orleans.v1.oothouse.json');
/* Staging, for authors working in parallel (17 October 2026). A chunk's overrides go in
   brennans/_staging/<name>.overrides.json ({ entries: [...] } in overrides.json's own shape) and its
   component fragments in components/_staging/<name>.json (a fragment's own shape), never in
   overrides.json or a fragment file, until the integrator merges them. build-brennans --staging a,b
   reads the base files plus those chunks and writes under _staging/out/, minting ids in memory and
   never writing the ledger; validate-pack --staging a,b reads the same fragments and prints the
   edition's fixed counts as advisory. readFragments never reads the _staging directory on its own:
   a file there is not a fragment of the edition until it is merged. */
export const STAGING = path.join(DIR, '_staging');
export function stagingNames(arg) { return String(arg || '').split(',').map((s) => s.trim()).filter(Boolean); }
export function stagingOverrideFiles(names) { return names.map((n) => path.join(STAGING, n + '.overrides.json')).filter((f) => fs.existsSync(f)); }
export function stagingFragmentFiles(names) { return names.map((n) => path.join(componentsDir(), '_staging', n + '.json')).filter((f) => fs.existsSync(f)); }
/* The edition rule. A shipped pack carries house.pack.builtAt, and every mark and every record's
   ts carries exactly Date.parse of it, so a stamp that differs on a device is a person's edit.
   Fixed, so a rebuild is byte for byte the same; --stamp or --now on the builder and keep-all set
   another for a fresh edition. The 21:00 edition of 3 October 2026 was the fuller pack; the 22:00
   edition adds the coaching notes and the rewritten thin lines (noteProblems and thinLines below)
   and moves every stamp with it. The 01:30 edition of 4 October 2026 reads the menus the owner
   pasted on 3 October: the fall list and the dessert, coffee and Bubbles drinks in, the summer
   list out (tombstoned, so a device drops each one nobody touched), the glass list as printed. It was
   first stamped 06:00, hours ahead of the clock: keep-all makes every mark a person's at the stamp, so
   any edit a person made between the publish and 06:00 would have lost to the pack. The stamp is
   01:30 instead, after the 22:00:00.001 tombstones and before any publish, and editionInFuture below
   holds every later edition to the same rule. The 04:00 edition of 4 October 2026 adds the floor's
   bottles from the Binwise list the owner pasted on 3 October, each a full study card, and the
   bottles offered with each dish in three price tiers and a half; it is stamped at the half hour
   before its build, never ahead of the clock. The 06:30 edition of 4 October 2026 carries the
   master review of My Menu (the chef's, the bartender's and the sommelier's overrides, recorded in
   research/master-review-2026-10-04.md) and the first videos, each filed by a video:+ override. The
   18:30 edition of 5 October 2026 reads the two tasting menus the owner pasted that day
   (pages/brennans-tasting-menus-pasted-2026-10-05.txt): each course labelled and ordered as printed,
   the choice of, the lines printed under each course and the words over its pour, the breakfast's
   printed line and the dinner's supplement, the breakfast coffee course linked to the house's chicory
   coffee, and the dinner tasting named Dinner Tasting Menu under its old id; stamped at the half hour
   before its build, never ahead of the clock. The 18:30 edition of 6 October 2026 carries the
   producers deep dive for the kitchen (components/producers.json, from the five
   research/producers-food-*-2026-10-06.md files): a producer profile on forty components, one new
   component for the Parmesan on the Eggs Sardou, the corrections the research made to existing
   explanations, and the sourcing questions no source answers, each an ask:+ override for lineup;
   stamped at the half hour before its build, never ahead of the clock. The 08:30 edition of 10 October
   2026 carries the producers deep dive for the bar (components/producers.json, from the five
   research/producers-bar-*-2026-10-10.md files): a producer profile on thirty-five drink components,
   each held to the Ledger's living rule with the surnames that research met in living.json, the
   corrections the research made to existing drink explanations and cards, and the questions about a
   drink's producer no source answers, each an ask:+ override for lineup; stamped at the half hour
   before its build, never ahead of the clock. The 09:30 edition of the same day carries the producer
   walk-through's repairs: the British forms the spelling map had missed in the drink producers and
   elsewhere (reorganised, learnt, neighbourhood, dealcoholised and their kin) in American spelling, and
   the producer cards' who card saying a founded phrase as its own sentence (house-drills.ts
   foundedSentence); stamped at the half hour before its build, never ahead of the clock. The 20:00
   edition of the same day carries the producers deep dive for the cellar (components/producers.json,
   from the twenty-two research/producers-cellar-*-2026-10-10.md files): a producer profile for every
   one of the 204 producer names on the wine list, 200 profiles in all, 144 of them on new components
   (one per producer where a story component named two or three), the corrections the research made
   to existing wine explanations, cards and four wine cards, the wine list's producer lines it
   corrected, and the questions about a wine's producer no source answers, each an ask:+ override for
   lineup; stamped at the half hour before its build, never ahead of the clock. The 23:00 edition of the
   same day carries the second round of the producer walk-through's repairs: research provenance taken out
   of what a server reads (the research of a date, a search, the pages read on a day, the pack, an earlier
   card, Wikipedia), each fact said as its source says it and dated as of October 2026 where the rule asks
   for a date, now held by componentProblems' PROVENANCE rule; Moët's wines named as our menus print them,
   Imperial, with the house's own Impérial explained once; the where of Raymond Dupont-Fahn and Pol Roger a
   place, the disputes kept in their stories; and the glass of the house Champagne printing its label with
   the curly apostrophe its name carries; stamped at the half hour before its build, never ahead of the
   clock.
   The 19:45 edition of 10 October corrects
   Champagne sweetness terminology: finished sugar content is distinguished from dosage,
   overlapping categories do not rank two bottles, and the dosage component teaches the
   Brut Nature condition. The 20:20 edition applies the same finished wine ranges and overlap
   caveat to the Brut lexicon definition. IDs, menu facts and personal-edit merge rules are unchanged.
   The 00:30 edition of 11 October joins the two: the cellar producers and their repairs with the
   Champagne sweetness corrections made on the visual learning branch; stamped at the half hour before its
   build, never ahead of the clock. The 16:20 edition of 11 October carries the correction published with
   the site's Ledger method studies: Prisoner of Love's comparison with the Ramos no longer says the
   clarification takes the cream away, since clarifying does not establish that the milk is gone, and it
   sends the server to confirm the preparation with the bar. The 23:30 edition of 11 October carries the
   bounded cellar review of the house's wine cards (the six research/cellar-review-2026-10-11-house files
   and their notes, as the refuters left them): region strings in the appellation, region and country
   shape (a Bourgogne Blanc read as Bourgogne, not Meursault), the withdrawn and unsourced claims the
   reviewers filed taken off the fields they swept, the Moulin d'Issan Merlot-led, Rare no longer called
   Piper-Heidsieck's, and the questions no source settled, each an ask:+ override for the sommelier at
   lineup; it left named living people in present roles on cards outside the swept fields. The 01:00
   edition of 12 October carries the verifier's repairs to those cards
   (research/cellar-review-2026-10-12-verifier.md): the house Champagne by the bottle labeled for us, not
   made for us, and said as the glass card says it; Roulot, Dupont-Fahn, Loimer and both Stein cards no
   longer name who runs the estate today, and Coche-Dury dates its change of hands to 2010; the Stein
   Weihwasser keeps only its sourced steep slate on its card, the parcel, the vine age and the casks left
   to the lineup ask (its comparison row, built from components/wines.json, still says old vines at Alf,
   for the owner); stamped at the half hour before its build, never ahead of the clock. This is not a
   claim that no card anywhere names a living person in a present role: only the cards named here were
   read for it. The 04:00 edition of 12 October carries the term links, each an items override on the
   term (build-brennans.mjs namedItems): Roux on the five dishes of its component beside its Riesling,
   the six culinary terms that linked nothing (Mother sauces, Escoffier, Guéridon, Bavarois and Blangé
   on the items their own words name, Creole and Cajun on its story component's) and a new Filé term on
   the Seafood Gumbo that keeps the rule of published recipe, never menu; stamped at the half hour
   before its build, never ahead of the clock. The 05:00 edition of 12 October reconciles the house's
   respellings with the World Table's Floor Deck (research/respellings-2026-10-12.md): the guide's own
   printed words stand (min-yo-NET over the French long ee), rémoulade takes the city's first-syllable
   stress (REM-uh-lahd), and bordelaise, mascarpone, burrata, shiitake, harissa and bavarois take the
   American dining room's dictionary form the Floor Deck carries; stamped at the hour before its build,
   never ahead of the clock. */
/* 15 October wine label review: corrected selected blends, overlapping Champagne sugar ranges,
   vintage qualification and mature bottle service. Saved inventory and record ids remain intact. */
/* 15 October bar review: correct product categories and service claims without changing
   the saved menu, then connect the reviewed collection to practical cocktail recall. */
/* The 22:15 edition of 16 October corrects five cards that gave Escoffier five mother sauces
   (research/escoffier-mother-sauces-2026-10-16.md): Le Guide Culinaire (1903) builds on four base
   sauces, hollandaise sits with the warm emulsions, and the five are how kitchens teach the families
   now; the Hollandaise technique, the Escoffier story, the courtyard turtles, the sauces must-know
   and the Mother sauces term say so; stamped at the quarter hour before its build, never ahead of
   the clock. */
/* The 04:15 edition of 19 October is the coffee edition: the three coffees read as the menu of
   3 October prints them (each at $11.00 on the breakfast and lunch menu, the single origin printed
   as Papua New Guinea by the house itself, the Café Glacé under an orange flower cold foam), the dinner
   price a lineup question since no dinner menu prints coffee, the two lineup questions reworded to
   match (the price question under a new id, its old one tombstoned), five new lineup questions for
   what guests ask that the menus never print (the teas, an espresso machine and espresso drinks on
   request, café au lait on request, hot chocolate, how the bar brews its coffee and whether it pours
   a plain iced coffee), the cold brew film attached to the Café Glacé and
   the Espresso Martini film's mislinked roaster term removed; stamped at the quarter hour before its
   build, never ahead of the clock. */
/* The 12:30 edition of 18 October is the drinks edition: the 32 drinks filed under the menus' own
   headings in the menus' own order (the cocktail list a guest is handed first, Billboard Songs from
   1946, Temperance, 1946 and the Sazerac Selections; then the breakfast menu's Classic Eye Openers,
   Coffee and Cold Pressed Juices, the Bubbles at Brennan's cocktails, the dessert menu's Dessert
   Cocktails and Coffee Cocktails, and the Luxury Roost Bar Cocktails), ordered by the house's
   cocktailOrder; and every drink's ten, twenty and forty-five second lines polished to the tableside
   standard (the spirit and its maker, the build as printed, how it tastes, what it goes with on the
   house's own menu, one line of the drink's story), staged in four chunks, each written by one
   bartender and refuted by a second, the two guest lines that follow the twenty set to the new line,
   the OBX's kept notes given its gin's maker, and one lineup ask for the Apple Crumble's cider and
   maple; stamped at the quarter hour before its build, never ahead of the clock. */
/* The 02:00 edition of 18 October is the wine lines edition: every one of the 271 wines' ten, twenty
   and forty-five second lines polished to the tableside standard (the grape and the place, how it is
   made, how it tastes, what it goes with on the house's own menu by the dishes' printed names, how
   the house pours it and one line of the producer's or the place's story), staged in thirty chunks
   by how the wine is sold and by section, each written by one sommelier and refuted by a second, a
   dish named only where the pack pairs it with the wine or the record names that dish; and the
   lineup asks the polish raised where a record and its sources disagree; stamped at the quarter
   hour before its build, never ahead of the clock.
   The 12:30 edition of 17 October is the Fall 2026 edition: the eight dishes of the owner's Fall 2026
   training sheets (pages/brennans-fall-2026-training-sheets-2026-10-15.txt), filed in a Fall 2026
   section with no price (priceUnknown, a manager ask blocking the price), each with its pairing, its
   bottle tiers, its lineup asks, its components and its compare rows; the polished lines of every
   dish (s10, s20 and s45 to the standard, the guest line following the s20, and the parts and origins
   a line contradicted); the ingredient and technique components of the whole menu
   (components/_staging comp-1 to comp-6, research/ingredients-comp-1 to 6-2026-10-17.md) with the
   dishes the existing components gained (_staging/gains.json); the Eggs Hussarde origin reconciled
   across its origin, its lines, its kept notes, the Blangé term and the Hussarde versus Sardou
   mix-up (older than the restaurant, Blangé credited with the Brennan's version, never invented
   here); the nine fall cocktails' sheet notes; the mascarpone, burrata and harissa kept notes set to
   the pack's term cards; and the Fall 2026 sheets filed as the fifteenth source; stamped at the
   quarter hour before its build, never ahead of the clock. */
/* 27 October 2026, 17:00 UTC: source checked Madeira Solera base year and component age
   distinctions. One edition stamp preserves the refresh engine's detection of personal edits. */
/* The 07:15 edition of 31 October 2026 is the five-star card edition's first stamp: the banned word
   rule on every selling line (sellingProblems: the timed lines, the sale, a pairing's lines and the
   bottle tiers' lines, the 19 lines that said "perfect" corrected through overrides), a wine's
   firstPickIds derived from the dishes' pairings with the derived secondFor and offeredWith beside it
   (the hand set lists gone, the fallback why line naming the derived dishes), and the sale field
   (lines.sale, SALE_RULE, --require-sale) for the sale edition to fill; stamped at the quarter hour
   before its build, never ahead of the clock. */
/* The 03:15 edition of 2 November 2026 is the five-star card edition: a sale on every wine (lines.sale on
   all 271, two sentences under the description) and the forty-five second descriptions reviewed to the
   five-star standard (268 rewritten), from ten staged chunks merged into overrides.json; stamped at the
   quarter hour before its build, never ahead of the clock. */
/* The 15:04 edition of 15 November 2026 is the November edition, read from the owner's sheets of that day
   (pages/brennans-sheets-2026-11-15.txt, filed as the sixteenth source): the four replaced dishes filed
   under Past menu items and the two wines that left the glass list under Past wines by the glass, kept to
   be read and never dealt (the engine's isPast and liveHouse); the dinner tasting's courses 2, 3 and 5
   re-pointed to the Tuna Crudo, the Fish Bouillabaisse and the Chocolate Cremeux; four new glass wines
   with no printed price (priceUnknown, a manager ask blocking the price), the menus' wines 34 to 38, and
   the twelve dishes that poured the two past wines re-paired; the chef's notes on the seven sheet dishes;
   and the Wine class, 38 must-knows; from three staged chunks (nov-dishes, nov-wines, nov-wines-names)
   merged into overrides.json and one staged fragment into components/wines.json; stamped at the minute
   of its build, never ahead of the clock. */
/* The 10:24 edition of 22 November 2026 is the Thanksgiving edition, read from the owner's sheets of that
   day (pages/brennans-sheets-2026-11-22.txt, filed as the seventeenth source): the Thanksgiving Day menu
   as a fixed price menu among the tastings (three courses for $80, each a choice, no pour; the third
   tasting), its twelve new course dishes in section Thanksgiving Day and its four sides in Thanksgiving
   Day sides (86 dishes), the three dishes the house already serves joined by their meal, and Thanksgiving
   Day the fifth meal of the house; the dinner tasting's five pours as the Dinner Pairing Wines sheet
   prints them, the sheet's words kept on each wine: the Domaine Weinbach Sylvaner and the Domaine du
   Vieux Lazaret Chateauneuf-du-Pape Blanc new, with no printed vintage and no price (tastingPour, the
   menus' wines 38 to 40), the Fichet Macon-Ige and the Louis Jadot Beaune 1er Cru filed under Past
   tasting pours, the three November asks about the pours answered by the sheet; the twelve course
   dishes' pairings (43 to 55); from four staged chunks (tg-menu, tg-dishes-a, tg-dishes-b, tg-wines)
   merged into overrides.json, three staged fragments into components/dishes.json and wines.json, and
   the base edits of _staging/tg-wines.base-edits.mjs; stamped at the minute of its build, never ahead
   of the clock. */
/* The 00:01 edition of 28 November 2026 is the past Thanksgiving edition, cut on the owner's instruction
   of 27 November 2026 (research/menu-2026-11-27-past.md) once the day had passed: the Thanksgiving Day menu
   retired from the tastings under its tombstone (2 tastings again), its twelve course dishes filed under
   Past Thanksgiving Day 2026 and its four sides under Past Thanksgiving Day 2026 sides, kept to be read and
   never dealt, each with a note on why it left; the three dishes the house already serves back to their
   three meals, their note on the day in the past tense; the house's four meals; and the 31 lineup asks
   about the day answered as moot. Before it, the terms the menu taught were written into the Kitchen
   Fieldbook, which no edition derives. From appended overrides only; stamped at the minute of its build,
   never ahead of the clock. */
/* The 15:47 edition of 28 November 2026 is the wine list edition, read from the whole Binwise list the
   owner pasted that day (pages/binwise-wine-list-2026-11-28.txt, filed as the eighteenth source; held
   token for token against the published page, research/winelist-live-check-2026-11-28.md): the seventeen
   pours by the glass as the list prints them, to the dollar and the year (the Lemelson, the Kokomo and the
   two Coravin pours priced, the Durban at $18, the rosé and the Moulin d'Issan at the vintages printed);
   the Louis Michel Chablis rolled to the 2023 and five bottles at their new bins; seven floor bottles the
   list no longer prints filed under Past bottles, kept to be read and never dealt, each with a note on
   what stands in its place (293 wines: the menus' 40 and 253 floor bottles; 282 served, 11 past); sixteen
   new bottle cards, the Blackened Tofu, the Blackberry Trifle and the Pineapple Tarte Tatin re-tiered off
   the past bottles, and the standing words on bottles and bins the list no longer bears out; the lineup
   asks the list answers gone under their tombstones. From nine staged chunks (nov28-c1 to c6, nov28-r1,
   nov28-past-tiered, nov28-xg) and the cut's own (nov28-cut, nov28-source, nov28-cut-terms) merged into
   overrides.json, six staged fragments into components/wines.json and the base edits of the nine
   _staging/nov28-* tools. The whole list beside it is static/shared/packs/brennans-new-orleans.winelist.v1.json, built
   by build-winelist.mjs on the catalogue of 28 November with its past rows; stamped at the minute of its
   build, never ahead of the clock. */
/* The 20:24 edition of 28 November 2026 is the wine list edition cut a second time. The cut of 15:47 was
   never published: an independent reading of it found no missing or wrong glass or bottle and a handful of
   small faults, and this cut repairs them and replaces it, so no device ever held a mark at the 15:47
   stamp. The repairs: the house Champagne at $30 and the Damien Martin at $18 a glass said plainly wherever
   a note still called the price disputed (both disputes stay on the record, settled); Cru Monplaisir,
   Charleux La Fussière and the Foillard Côte du Py 2024 magnum reworded; Château d'Yquem told by its rank
   of 1855 with no superlative; the Barbera on the list by the glass, its ask filed again (41 asks under
   the 00:01 tombstone now); the must know on the glass list at seventeen pours; the Billecart-Salmon
   Réserve without the magnum the list dropped; and the service notes of 223 served floor cards moved to
   the date of the list in hand, each proved on the catalogue of 28 November by _staging/nov28-redate.mjs
   (the 7 past bottles keep 3 October 2026, the list that last printed them). From two staged chunks
   (nov28-cut2, nov28-redate) merged into overrides.json and the base edits of
   _staging/nov28-cut2.base-edits.mjs. The counts stand as the 15:47 cut had them: 293 wines, 86 dishes,
   646 asks, 12 disputes, 18 sources. Stamped at the minute of its build, never ahead of the clock and
   later than every tombstone. */
/* The 22:12 edition of 30 November 2026 is the menus and Christmas Eve edition, read from the restaurant's
   pages of 29 November 2026: the regular menus audited against the pages (prices, names, printed lines,
   sections, past filings, the tastings and the sweep), their new records (three dishes, the breakfast
   tasting's fourth course, four dessert pours, a cocktail and two juices), and the Christmas Eve Menu of
   24 December 2026 as a meal of its own with its twelve new dishes and the two the house already serves.
   From eight staged chunks (nov29-new, nov29-regular, xmas-dishes-pilot, xmas-dishes-a to d, xmas-menu)
   merged into overrides.json, six staged fragments into components/dishes.json, wines.json and
   drinks.json, and the base edits of _staging/nov29-regular.base-edits.mjs. The counts move with it: 102
   dishes, 35 cocktails (8 spirit-free), 45 wines on the menus (MENU_WINES; 50 from the 02:25 cut), 3 tastings, 20 sources, 71
   pairings, 6 Bubbles snacks. Stamped at the minute of its build, never ahead of the clock and later than
   every tombstone. */
/* The 01:24 edition of 1 December 2026 is the same edition cut a second time; the 22:12 cut was never
   published and this one replaces it. The gates after the cut found the page's pour names filed as the
   dinner tasting's pairing sheet words, in place of the Dinner Pairing Wines sheet's own: the course
   lines now take the page's names alone and the sheet's words stand. The counts stand as the 22:12 cut
   had them. Stamped at the minute of its build, never ahead of the clock and later than every tombstone
   (the latest is 2026-11-28T20:24:00.001Z). */
/* The 02:25 edition of 1 December 2026 is the same edition cut a third time; the 01:24 cut was never
   published and this one replaces it. An independent reading of the cut found four faults, repaired
   here: the wine notes that still set the menu page of 3 October against the Binwise list now say what
   the page of 29 November prints and that the card follows the list; the five Bubbles bottles the page
   prints and the pack lacked (Rodez, Taittinger La Française, Gonet-Médeville, Delamotte, Louis Salmon
   2009) are filed at the page's prices, 303 wines in all; the Beef Wellington no longer names a filling
   the page does not print; Cherries Jubilee records the owner's word of 29 November that it is served
   and its ask is answered, and the allergen wording beyond the pointer line leaves three cards. Stamped
   at the minute of its build, never ahead of the clock and later than every tombstone (the latest is
   2026-11-28T20:24:00.001Z). */
/* The 05:17 edition of 1 December 2026 is the winter cocktails edition: the staged chunk winter-cocktails
   (the Brennan's Winter Cocktails 2026 staff sheet, launching 3 December 2026) merged into overrides.json,
   its fragment into components/drinks.json. Eight drinks join (six cocktails and two spirit-free), the
   eight 1946 drinks are filed under Past menu items, six terms join. The counts move with it: 43
   cocktails (10 spirit-free), 145 dishes and cocktails. Stamped at the minute of its build, never ahead of
   the clock and later than every tombstone (the latest is 2026-11-28T20:24:00.001Z). Recut at the same
   stamp with the staff sheet of 1 December as the 21st source and menusReadOn 2026-11-29, the winter
   cards' own notes saying their price is the sheet's. */
/* The 17:49 edition of 1 December 2026 is the pours edition: the staged chunks pours-a and pours-b merged
   into overrides.json. Twenty-seven wines are said to the tableside standard (PLAN section 3: the guest,
   the name once and short, one picture, the glass honestly, one served dish and why), twenty-three cards'
   bridges re-pointed from a past dish to a served one, the wine's age out of the spoken lines of about
   ninety served wines, and the four past Bubbles rosé bottles no longer draw their prices under By the
   glass. No record joins or leaves, so the counts stand as the 05:17 edition had them. Stamped at the
   minute of its build, never ahead of the clock and later than every tombstone (the latest is
   2026-12-01T02:25:00.001Z). */
/* The 22:24 edition of 4 December 2026 is the bottles edition: the staged chunks bottles-a and bottles-b
   merged into overrides.json. Forty served bottles, ranked by the served dishes whose pairing names
   them (tools/house/rank-bottles.mjs), are said to the tableside standard (PLAN section 3), each bridged
   to one served everyday dish. No record joins or leaves, so the counts stand as the 17:49 edition had
   them. Stamped at the minute of its build, never ahead of the clock and later than every tombstone
   (the latest is 2026-12-01T02:25:00.001Z). */
/* The 23:00 recut of 4 December 2026 keeps the bottles edition and mends three unsupported details in its
   lines: Saint-Estèphe is a great Médoc village, the gumbo's spice is its andouille and gentle heat rather
   than a roux, and the Huet card no longer says the family bought Le Mont in 1957. Stamped at the minute of
   its build, never ahead of the clock and later than every tombstone (the latest is
   2026-12-01T02:25:00.001Z). */
/* The 02:00 edition of 5 December 2026 is the second bottles edition: the staged chunks bottles-a and
   bottles-b of bottles-2 merged into overrides.json. Forty more served bottles, ranked by the served
   dishes whose pairing names them (tools/house/rank-bottles.mjs, batch one excluded), are said to the
   tableside standard (PLAN section 3), each bridged to one served everyday dish. No record joins or
   leaves, so the counts stand as the 23:00 edition had them. Stamped at the minute of its build, never
   ahead of the clock and later than every tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 03:30 edition of 5 December 2026 is the third bottles edition: the staged chunks bottles3-a and
   bottles3-b of bottles-3 merged into overrides.json. Forty more served bottles, ranked by
   tools/house/rank-bottles.mjs with batches one and two excluded, are said to the tableside standard
   (PLAN section 3), each bridged to one served everyday dish; the Boxler and Ultreia lines of the
   second batch are recast. No record joins or leaves, so the counts stand as the 02:00 edition had
   them. Stamped at the minute of its build, never ahead of the clock and later than every tombstone
   (the latest is 2026-12-01T02:25:00.001Z). */
/* The 04:09 edition of 5 December 2026 corrects one line of the 03:30 edition: the Vieux Telegraphe
   La Crau 2014 line s45 no longer says the wine was raised in large oak foudres, which its card does
   not state; it says La Crau is the estate's main red. No record joins or leaves. Stamped at the minute
   of its build (the latest tombstone is 2026-12-01T02:25:00.001Z). */
/* The 13:25 edition of 5 December 2026 is the fourth bottles edition: the staged chunks bottles4-a and
   bottles4-b of bottles-4 merged into overrides.json. Forty more served bottles, ranked by
   tools/house/rank-bottles.mjs --by-lint (the served wines with the most spoken line findings first), are
   said to the tableside standard (PLAN section 3), each bridged to one served everyday dish. No record
   joins or leaves, so the counts stand as the 04:09 edition had them. Stamped at the minute of its build,
   never ahead of the clock and later than every tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 14:04 edition of 5 December 2026 recuts the fourth bottles edition after its recheck: Rayas at three flavours, Mirabelle bridged to the Bubbles popcorn shrimp, and six small line fixes. No record joins or leaves. */
/* The 14:56 edition of 5 December 2026 is the fifth bottles edition: the staged chunks bottles5-a and
   bottles5-b of bottles-5 merged into overrides.json. Forty more served bottles, ranked by
   tools/house/rank-bottles.mjs --by-lint (research/bottles-batch5.json), are said to the tableside
   standard (PLAN section 3), each bridged to one served everyday dish. No record joins or leaves, so the
   counts stand. Stamped at the minute of its build, never ahead of the clock and later than every
   tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 15:58 recut of 5 December 2026 mends the Huet Pétillant lines to say its plain answer (dry or very
   nearly so) and tidies eleven other bottles' s10, s20 and s45 after the recheck; no record joins or leaves.
   Stamped at the minute of the build. */
/* The 18:13 edition of 5 December 2026 is the sixth bottles edition: the staged chunks bottles6-a,
   bottles6-b and bottles6-c of bottles-6 merged into overrides.json. Sixty more served bottles, ranked by
   tools/house/rank-bottles.mjs --by-lint (research/bottles-batch6.json), are said to the tableside
   standard (PLAN section 3), each bridged to one served everyday dish. No record joins or leaves, so the
   counts stand. Stamped at the minute of its build, never ahead of the clock and later than every
   tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 01:25 edition of 6 December 2026 is the seventh lines edition: the staged chunks lines7-a, lines7-b
   and lines7-c of lines-7 merged into overrides.json. The served dishes' and cocktails' s10, s20 and s45
   are said to the tableside standard (PLAN section 3), and the served wines' sale lines no longer name a
   past dish or an age in words (research/lines7-batch.json); dishLineProblems holds them at 0. No record
   joins or leaves, so the counts stand. Stamped at the minute of its build, never ahead of the clock and
   later than every tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 02:26 edition of 6 December 2026 is the seventh lines edition recut after its recheck: Baked Apple speaks to the guest, the Little Harry Bailey makes no flat promise of no alcohol, three meat phrasings and the Sazerac, Spoonbill and Origin Story are corrected, the age-in-words and person rules are widened, and 19 wine sale lines lose an age clause or a tier word the ladder gives to another wine. No record joins or leaves. Stamped at the minute of its build. */
/* The 03:52 edition of 6 December 2026 is the eighth lines edition: the staged chunks lines8-a, lines8-b and lines8-c of lines-8 merged into overrides.json. The served records' kept answers speak as the sommelier himself (stock, bins and house policy go to the wine director at lineup), and the guest lines and the spoken lines lose their ages in words and their long sentences (research/lines8-batch.json); keptProblems and guestLineProblems hold them at 0. No record joins or leaves, so the counts stand. Stamped at the minute of its build, never ahead of the clock and later than every tombstone (the latest is 2026-12-01T02:25:00.001Z). */
/* The 05:19 edition of 6 December 2026 is the eighth lines edition recut after its recheck: age in words leaves the staff Say lines and the celebration tier sentences, a guest reply names no wine director and no lineup, the sommelier's call, choice and assessment are his own, and keptProblems reads all three (kept-age, kept-internal and the possessive defers). No record joins or leaves. Stamped at the minute of its build, never ahead of the clock. */
/* The 15:00 edition of 7 December 2026 is corrections 0c: Clos Sainte Hune a 1.67 hectare parcel in Rosacker, vin jaune ageing as its cahier des charges sets it, Tignanello's white grapes and Cabernet, Puligny's grand crus, Krug in Grande Cuvée throughout and the 170th built on 2014, Gainey settled as Sta. Rita Hills, first picks reconciled to the pairings, sweet said where the wine is off dry, the pairing scenario's arithmetic and Rare 2013 joined to Piper-Heidsieck. */
/* The 00:00 edition of 8 December 2026 is the pours edition of Wave 3 (the dessert ruling, the landing lines, the tier openings and the lineup sort). */
/* The menus edition of 13 December 2026: the staged chunks dec13-dishes, dec13-drinks
   and dec13-fix merged into overrides.json, with the pages read on 13 December 2026 as the twenty-second
   source. Three dishes join (Fried Artichokes, Bloody Bull Oysters, Fig & Prosciutto French Toast), the
   Creole Tomato Tostada and the Framboise French Toast are filed past, the raw Grande Isle Jewel Oysters
   go past by the ruling below, the Pecan Redfish, the duck's satsuma and the Agnolotti
   del Plin follow their printed lines, the Bubbles specials and two new Champagnes are filed, and every
   served line that still described an old plate says the printed one. The counts move with it: 105 dishes,
   148 dishes and cocktails, 51 wines on the menus, 74 pairings, 22 sources. Stamped at the minute of its
   build, never ahead of the clock and later than every tombstone (the latest is 2026-12-08T00:00:00.001Z). */
/* The 09:00 edition of 14 December 2026 is that menus edition cut after the owner's ruling of 14 December
   ("I would like that set go to past and the new one published"): the staged chunk dec14-ruling merged
   too. The raw Grande Isle Jewel Oysters are filed to Past menu items like every other gone dish, the id
   kept; the Bloody Bull Oysters are the served oyster dish and the first course of the dinner tasting,
   the Lafitte kept as its pour; no served line names the raw oysters as served. The counts: 105 dishes,
   148 dishes and cocktails, 51 wines on the menus, 74 pairings (past dishes keep theirs), 22 sources. */
/* The 20:00 edition of 19 December 2026 is that menus edition recut after the recheck of 14 December and the
   owner's ruling of 19 December ("Follow the drinks page"): the staged chunks dec14-recheck and dec19-glass
   merged. The study components, the wine lines and the lexicon no longer speak the raw Grand Isle Jewel
   oysters, the duck's peaches, the old Pecan Redfish, the tostada or the Framboise French Toast as served
   (componentPastProblems reads them), and the seven glasses the Cocktails and Wine by the Glass page of
   13 December 2026 prints differently follow the page (the Durban at $19.00, the Issan, Durand and Minuty
   vintages, Les Grands Épenots, Pazo das Brujas, Rare Millésime Brut). Counts unchanged. */
/* The 21:00 edition of 19 December 2026 is that recut after the second recheck: the ruling held across the
   pack. The Minuty card tells the 2024 (no fact tied to the 2025), the Durban is $19 in every answer, the
   Issan asks ask the 2021, the Albariño is the Pazo das Brujas in every pairing, answer, card, term and ask
   (the Binwise Bruxas kept in the wine card's explanation alone), and no sentence tells the Courcel glass as
   the Grand Clos des Épenots. glassDriftProblems holds it: a served sentence naming a glass wine with
   another vintage or glass price is a finding, and the shipped pack carries none. */
/* The 07:00 edition of 20 December 2026 is the November past dishes recut: the staged chunks nov-past-b,
   nov-past-c and nov-past-d merged. No served record speaks of a dish that left the menus in November or
   earlier as served: the wine lines rest on one served dish each, the components tell the old plate as past,
   and the asks whose answer changed leave under tombstones and are filed again (700 to ask becomes 698).
   pastNameProblems holds it, and "gone" is no longer a past mark. */
/* The 17:00 edition of 20 December 2026 answers the second recheck: pastNameProblems reads a clause at a time (a past
   mark must stand in the clause that names the dish, so one "past" in a long semicolon sentence no longer hides a
   served mention in another), the alias table gains the paraphrases (the redfish and the grapes, the tartare's
   cured yolk, the chive rémoulade, our white beans, the tasting's Côtes du Rhône, the trifle's curds, the tostada's
   tomato water and burrata), and mealProblems proves a served wine never offers a dish at a meal it is not served
   at (the dinner-only Roasted Chateaubriand at breakfast or lunch, the Fried Artichokes with a lunch pour). The
   cards that told the old plates as served are told as past or name the served dish, and every lint reads 0.
   The 09:00 edition of 20 December 2026 is the recheck of that recut: a past dish told by its short name or a
   paraphrase (the Owen, the BBQ lobster, the trifle, the Thanksgiving agnolotti, the meat pies, the Véronique,
   the breakfast tasting's red with the petite filet) is now read by pastNameProblems through PAST_NAME_ALIASES,
   and every served sentence it found tells the plate as past or names a served plate: the breakfast tasting
   pours its Pierre Sparr Pinot Gris with the Gulf Shrimp & Grits and no red, the Lobster card tells the old
   plate as past throughout, the Gigondas half offers the Chateaubriand at dinner only, the Dom Pérignon P2 no
   longer pairs with the Swordfish Grenobloise, and no card names a plain filet. */
/* The 14:00 edition of 21 December 2026 is the pack restore: the owner's ruling of 20 December 2026 is that telling a plate
   as past is a move, never a cut, and the audit (research/pack-restore-lost.md) found what the November clean-up had
   dropped: the pairings, offer lines, sale lines and sides of the plates that left the menus, the retired asks, mix-ups and
   scenario, and the trims on about thirty components. Each fact is back, told as past (Until November 2026, the earlier,
   the past): a wine's own kept answer and pairing sentence, the past dish's kept answers, the past component's
   explanation. Staged chunk pack-restore folds into overrides.json. Every lint reads 0. */
/* The 00:00 edition of 24 December 2026 is Wave 6 edition one, the four keys: a served wine carries keys
   { sweet, body, oak, fizz } only where its card says so plainly, each resting on a phrase kept in
   research/wave6-keys.evidence.json (keysProblems). Staged chunk wave6-keys folds into overrides.json; at the cut
   two keys were dropped as hedges (the Huet Pétillant's sweetness, the Barbera's oak the card asks to confirm).
   Every lint reads 0. */
/* The 09:00 edition of 24 December 2026 is Wave 6 edition two, Wave 6c: every place line is split into a guest
   sentence and a note (place-lines.mjs), twenty wine guests join Guest at the table, the producer marks cite no
   Codex and state no pour, served wines gain their grapes from the producer and a second source (the Minuty keeps
   none, its cuvée recipe unverified for the 2024 by the earlier review), and one
   say dictionary (say.json) governs every say field. Staged chunks wave6c-guests and wave6c-grapes fold into
   overrides.json. Every lint reads 0. */
/* The 20:00 edition of 27 December 2026 is Wave 7k, the class notes: the 38 wine class must-knows from the
   class sheets of 15 November 2026 were read against the Codex's records, and the nine notes found wrong are
   corrected (the aroma wheel's Spices and Dry, the Cote d'Or, the four levels, premier and grand cru, the Cote
   Chalonnaise, barrels, rose and the missing page's title), each old wording kept under was in
   research/menu-2026-11-15-wine-class.json. Staged chunk wave7k-notes folds into overrides.json. Every lint reads 0. */
/* The 06:15 edition of 29 December 2026 is the menus of that day, read again from the live pages. The Christmas
   Eve menu is past; the Crawfish Meat Pies at Bubbles and the Café Glacé at breakfast are served again; the
   Uganda single origin takes the place of the Peru; the Coravin white Burgundy is the Jadot Meursault-Genevrieres
   2007 in place of Les Pucelles 2008. Nothing is deleted: what left the pages is told as past. Staged chunks
   xmas-past and dec29-house fold into overrides.json, and the dec29-house base edits into the components. */
export const EDITION_BUILT_AT = '2026-12-29T06:15:00.000Z';
export const EDITION_TS = Date.parse(EDITION_BUILT_AT);

/* An edition stamped later than the clock that writes or checks it. Every mark in the pack is a
   person's at that stamp, and pickMark lets the newer of two person marks win, so an edit made on a
   device after the publish but before the stamp would lose to the pack: the builder, keep-all and
   check-pack refuse such a stamp. Returns the sentence to fail with, or empty. */
export function editionInFuture(ts, now = Date.now()) {
	return Number.isFinite(ts) && ts > now ? `the edition stamp ${new Date(ts).toISOString()} is later than now (${new Date(now).toISOString()}): a person's edit made before it would lose to the pack; stamp the edition no later than its publish` : '';
}

/* The page text the verbatim price rule reads: the guide, then every snapshot under pages/ in
   name order, each on its own line. A snapshot whose first line does not name where it came from
   is refused, so no price can stand on text of unknown provenance. */
export function pageFiles() {
	if (!fs.existsSync(PAGES)) return [];
	return fs.readdirSync(PAGES).filter((f) => f.endsWith('.txt')).sort().map((f) => path.join(PAGES, f));
}
export function sourceText(fail) {
	if (!fs.existsSync(GUIDE)) fail(`${REL(GUIDE)}: missing; the price rule reads it as the page`);
	const parts = [fs.readFileSync(GUIDE, 'utf8')];
	for (const f of pageFiles()) {
		const text = fs.readFileSync(f, 'utf8');
		const first = text.split('\n')[0];
		if (!/^Source: \S/.test(first)) fail(`${REL(f)}: the first line must name the source ("Source: ..."), read ${JSON.stringify(first.slice(0, 60))}`);
		parts.push(DOLLAR_PAGE.test(first) ? dollarReading(text) : text);
	}
	return parts.join('\n');
}
/* A page whose source line says its prices are "the bottle price in dollars" (the Binwise paste) prints
   each entry as a bin line, the wine, the vintage and the price, a bare figure on the line before the
   blank line that closes the entry (two pastes: 3,577 such lines on that of 3 October 2026 and 3,560 on
   that of 28 November 2026, one per catalogue entry). Each price line is read
   also in dollars, on the same line ("190 $190"), so a bottle printed "$190" stands on the very figure
   the list prints: a bin or a vintage, which never closes an entry, is never read as a price. */
export const DOLLAR_PAGE = /the bottle price in dollars/;
export function dollarReading(text) {
	const lines = text.split('\n');
	const figure = /^(?:\d{1,3}(?:,\d{3})+|\d+)$/;
	return lines.map((l, i) => (i > 0 && figure.test(l.trim()) && (i + 1 >= lines.length || lines[i + 1].trim() === '') ? l + ' $' + l.trim() : l)).join('\n');
}

export const REL = (p) => (typeof p === 'string' && p ? path.relative(process.cwd(), p) || p : '(none)');

/* The flags a tool knows, against what it was given: any other --flag, and any bare word that is
   not the value of a flag that takes one, is refused with the rule named, so a misspelt flag never
   passes or fails for the wrong reason. `valued` lists the flags whose next argument is a value. */
export function checkArgs(args, known, valued, fail) {
	const take = new Set(valued || []);
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		if (a.startsWith('-')) {
			if (!known.includes(a)) fail(`unknown argument ${a}; see --help`);
			if (take.has(a)) {
				if (i + 1 >= args.length || args[i + 1].startsWith('-')) fail(`${a} needs a value; see --help`);
				i++;
			}
		} else fail(`unexpected argument ${a}; see --help`);
	}
}

export function loadEngine(fail) {
	if (!fs.existsSync(ENGINE)) fail(`${REL(ENGINE)}: the engine is missing`);
	const window = {};
	window.window = window;
	window.self = window;
	const ctx = vm.createContext({ window, console });
	vm.runInContext(fs.readFileSync(ENGINE, 'utf8'), ctx, { filename: ENGINE });
	const lib = window.OOT && window.OOT.houseLib;
	if (!lib || typeof lib.validateHouse !== 'function') fail(`${REL(ENGINE)}: window.OOT.houseLib is not there after the script ran`);
	return lib;
}

/* The sections the overrides file beyond the guide's menus: the children's menu (two cards, one
   price, three courses, never a pairing) and the Roost Bar and Bubbles snacks (a pairing line to a
   house drink or wine allowed, never a pairing block invented for them). */
export const CHILD_SECTIONS = ["Children's breakfast", "Children's dinner"];
export const SNACK_SECTION = 'Roost Bar & Bubbles snacks';
/* A sides section: the menus' own Sides, and any section whose name ends " sides" (the Thanksgiving Day
   sheet's Sides for the Table file under "Thanksgiving Day sides", and under "Past Thanksgiving Day
   2026 sides" once the day has passed, so the past rule and this one read one name). A side is ordered for
   the table beside a main: no pairing is ever invented for one, and it need not carry a why line. */
export const SIDES_SECTION = 'Sides';
export function isSidesSection(section) {
	const s = typeof section === 'string' ? section.trim() : '';
	return s === SIDES_SECTION || / sides$/.test(s);
}
/* The question a wine's kept note stands under when it quotes what a house pairing sheet prints of the
   pour (the builder's op pours writes it, from the Dinner Pairing Wines sheet of 22 November 2026). Not
   one of the fixed questions: the words are the house's, quoted, and no range holds them. */
export const SHEET_Q = 'What does the pairing sheet say?';
/* The question a past dish's kept note stands under when it says why it is past (the Thanksgiving Day
   dishes of 26 November 2026 carry it, written by hand; the builder's op past writes it for every dish
   of a fixed price menu whose day is done). Not one of the fixed questions: no range holds it. */
export const LEFT_Q = 'Why did it leave the menu?';

/* The counts the Brennan's pack must carry: the guide's 47 dishes plus the 8 children's plates, the
   7 Bubbles snacks and, from the 12:30 edition of 17 October 2026, the 8 dishes of the Fall 2026
   section read from the owner's training sheets (70) and, from the edition of 22 November 2026, the
   12 course dishes and the 4 sides of the Thanksgiving Day menu (86); from the 01:30 edition of 4 October 2026, read
   against the owner's paste, 32 drinks: the 4 signature drinks still printed, the 3 Luxury Roost Bar
   cocktails, the 2 premium Sazeracs, the Bloody Mary, the Champagne Cocktail, the 3 coffees and the
   juice, the 6 drinks of Billboard Songs from 1946 and the 2 of Temperance, 1946, the 3 dessert and 2
   coffee cocktails and the 4 Bubbles cocktails (6 of them zero-proof; the summer list's 8 are
   retired); 118 items with a formula in all; 40 wines (the guide's 20, the Barbera and the Argyle Brut
   by the glass, the 7 Birthday Bubbles bottles, the 5 Bubbles rosés and, from the edition of 15
   November 2026, the 4 new glass wines of the November sheet and, from the edition of 22 November 2026,
   the 2 new pours of the Dinner Pairing Wines sheet), the menus' wines, with the
   floor's bottles and the dishes they tier counted from the overrides (overrideCounts); 2 tastings (the two tasting menus; the Thanksgiving
   Day fixed price menu was the third from the edition of 22 November 2026 and retired in that of 28 November);
   18 sources (the Fall 2026 training sheets the fifteenth, the November 2026 sheets the sixteenth, the
   sheets of 22 November 2026 the seventeenth, the whole Binwise wine list pasted on 28 November 2026 the
   eighteenth);
   at least 115 terms; at least 33
   scenarios; 4 or more mix-ups; the must-knows; a lineup register of at least 60 questions; the 55
   pairings (the guide's 35, the 8 fall dishes' and the 12 Thanksgiving course dishes'); and the five disputes the plan names. */
/* THE FLOOR'S BOTTLES. The menus' wines stay fixed at 40 (list 'glass', the default), and the bottle
   list's wines and the dishes with bottle tiers are counted from what the overrides file asks for,
   so a new bottle or a new tier moves the expected figure with it rather than a number here: every
   wine:+ add whose value says list "bottle", and every dish a 'bottles' entry names. A count passed
   in `expect` stands instead (a test, or an integrator holding the edition to a figure it states). */
export const OVERRIDES = path.join(DIR, 'overrides.json');
export const MENU_WINES = 52;
export function overrideCounts(file = OVERRIDES) {
	const out = { bottles: 0, tiered: 0 };
	if (!fs.existsSync(file)) return out;
	const entries = (JSON.parse(fs.readFileSync(file, 'utf8')).entries || []);
	const dishes = new Set();
	/* A wine filed by a wine:+ add is a floor bottle when the add says list bottle; a later set of its list
	   field (a Bubbles special that goes back to its list price, 13 December 2026) moves it either way. */
	const list = new Map();
	for (const e of entries) {
		if (e.target === 'wine:+' && (e.op || 'set') === 'add' && e.value && typeof e.value.name === 'string') list.set(e.value.name.toLowerCase(), e.value.list === 'bottle');
		else if (typeof e.target === 'string' && e.target.startsWith('wine:') && e.field === 'list' && (e.op || 'set') === 'set' && list.has(e.target.slice(5).toLowerCase())) list.set(e.target.slice(5).toLowerCase(), e.value === 'bottle');
		if (e.op === 'bottles' && typeof e.target === 'string') dishes.add(e.target.toLowerCase());
	}
	out.bottles = [...list.values()].filter(Boolean).length;
	out.tiered = dishes.size;
	return out;
}

/* THE COMPONENTS. The ingredients, techniques and stories behind every item arrive as fragments, one
   JSON file per author under brennans/components/ (dishes.json, drinks.json, wines.json, videos.json),
   in one shape: { components: [{ key, kind, name, say, explain, card: { front, back }, items, terms,
   sources }], compare: [{ item, entries: [{ app, ref, label, same, different }] }] }, and videos.json
   { videos: [a research video record with componentKeys, or { id, componentKeys } attaching
   components to a video an override already files] }. A fragment may also carry producers: [{ component,
   producer, sources }], each attaching a producer profile ({ type, who, where, founded, history, facts,
   notes, sayIt, askKitchen }) to the component an existing key names (producers.json, the producer
   research), and a component of its own may carry "producer" inline. BRENNANS_COMPONENTS names another directory
   (a fixture), and the builder's --components flag does the same; an absent directory is no
   fragments. The builder reads them through readFragments, and the counts the gates hold the pack to
   come from the same read (fragmentCounts), so a new fragment moves the expected figures with it. */
export function componentsDir() {
	return process.env.BRENNANS_COMPONENTS ? path.resolve(process.env.BRENNANS_COMPONENTS) : path.join(DIR, 'components');
}
export const FRAGMENT_FILES = ['dishes.json', 'drinks.json', 'wines.json', 'videos.json'];
/* Every fragment file in the directory: the four named files first in that order, then any other .json
   in name order. Throws with the file named when one does not parse or is not a fragment. */
export const FRAGMENT_KEYS = ['components', 'compare', 'videos', 'producers'];
/* The one .json beside the fragments that is not one: living.json, the surnames the Ledger's living rule
   refuses (livingNames below). */
export const LIVING_FILE = 'living.json';
export function readFragments(dir = componentsDir(), extra = []) {
	const out = { dir, files: [], components: [], compare: [], videos: [], producers: [] };
	const readOne = (file) => {
		let data;
		try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${REL(file)}: does not parse as JSON (${e.message})`); }
		if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`${REL(file)}: a fragment is an object`);
		for (const k of Object.keys(data)) if (!FRAGMENT_KEYS.includes(k)) throw new Error(`${REL(file)}: unknown key ${k}; a fragment carries components, compare, videos or producers`);
		out.files.push(file);
		for (const k of FRAGMENT_KEYS) {
			const list = data[k];
			if (list === undefined) continue;
			if (!Array.isArray(list)) throw new Error(`${REL(file)}: ${k} is a list`);
			list.forEach((v, i) => out[k].push({ file, at: `${REL(file)} ${k}[${i}]`, v }));
		}
	};
	if (dir && fs.existsSync(dir)) {
		const names = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== LIVING_FILE);
		const rank = (f) => (FRAGMENT_FILES.indexOf(f) < 0 ? 99 : FRAGMENT_FILES.indexOf(f));
		names.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
		for (const f of names) readOne(path.join(dir, f));
	}
	/* The staged chunks (STAGING above), read after the edition's own files, in the order named. */
	for (const file of extra) readOne(path.resolve(file));
	return out;
}
/* The figures the pack must show for the fragments read: components, distinct items named, items
   compared, videos naming a component and components carrying a producer (inline or by a producers
   entry, each component once). Zero everywhere when there are none. */
export function fragmentCounts(dir = componentsDir(), extra = []) {
	const out = { components: 0, componentItems: 0, compared: 0, componentVideos: 0, producers: 0 };
	let f;
	try { f = readFragments(dir, extra); } catch { return out; }
	out.components = f.components.length;
	const items = new Set();
	for (const c of f.components) for (const n of (c.v && Array.isArray(c.v.items) ? c.v.items : [])) items.add(foldName(String(n)));
	out.componentItems = items.size;
	out.compared = new Set(f.compare.map((c) => foldName(String((c.v && c.v.item) || ''))).filter(Boolean)).size;
	out.componentVideos = new Set(f.videos.filter((x) => x.v && Array.isArray(x.v.componentKeys) && x.v.componentKeys.length).map((x) => x.v.id)).size;
	const produced = new Set();
	for (const c of f.components) if (c.v && c.v.producer && typeof c.v.key === 'string') produced.add(c.v.key);
	for (const p of f.producers) if (p.v && typeof p.v.component === 'string') produced.add(p.v.component);
	out.producers = produced.size;
	return out;
}

export function countProblems(house, expect = overrideCounts(), frag = fragmentCounts()) {
	const out = [];
	const n = (list) => (Array.isArray(house[list]) ? house[list].length : 0);
	const zero = (house.cocktails || []).filter((c) => c.zeroProof === true).length;
	const eq = (what, got, want) => { if (got !== want) out.push(`${what}: ${got}, expected ${want}`); };
	const ge = (what, got, want) => { if (got < want) out.push(`${what}: ${got}, expected at least ${want}`); };
	const inSection = (names) => (house.dishes || []).filter((d) => names.includes(d.section)).length;
	eq('dishes', n('dishes'), 105);
	eq("children's plates", inSection(CHILD_SECTIONS), 8);
	eq('Bubbles snacks', inSection([SNACK_SECTION]), 7);
	eq('cocktails', n('cocktails'), 44);
	eq('spirit-free cocktails', zero, 11);
	eq('dishes and cocktails in all', n('dishes') + n('cocktails'), 149);
	const bottles = (house.wines || []).filter((w) => w.list === 'bottle');
	eq('wines on the menus (list glass)', n('wines') - bottles.length, MENU_WINES);
	eq("the floor's bottles (list bottle, from the overrides' wine:+ adds)", bottles.length, expect.bottles);
	/* The bin is not held here: the builder requires it named, blank only where the list prints none. */
	for (const w of bottles) if (!w.size || !w.bottle) out.push(`bottle ${w.name}: a bottle on the list carries its size and bottle price`);
	const tiered = (house.dishes || []).filter((d) => d.pairing && d.pairing.value && d.pairing.value.bottles).length;
	eq("dishes with bottle tiers (from the overrides' bottles entries)", tiered, expect.tiered);
	eq('tastings', n('tastings'), 2);
	eq('sources', (house.sources || []).length, 22);
	ge('terms', n('lexicon'), 115);
	ge('scenarios', n('scenarios'), 33);
	ge('mix-ups', n('mixUps'), 4);
	ge('must-knows', n('mustKnows'), 12);
	ge('askAtLineup', n('askAtLineup'), 60);
	const pairings = (house.dishes || []).filter((d) => d.pairing && d.pairing.value && d.pairing.value.wineId).length;
	eq('pairings', pairings, 74);
	const disputeText = JSON.stringify(house.disputes || []).toLowerCase();
	for (const [name, re] of [
		['the Hussarde Champagne', /lafitte/],
		['the lobster pour', /meursault|fichet/],
		['the duck course', /rohan/],
		['the Rare vintage', /2013/],
		['the house Champagne price', /\$30/]
	]) if (!re.test(disputeText)) out.push(`disputes: ${name} is not among them`);
	/* The components, read from the fragments the builder read (fragmentCounts): every component they
	   file, every item they name carrying at least one, every item they compare carrying its
	   comparisons, and every video they attach naming its components. No fragments, no components. */
	const comps = Array.isArray(house.components) ? house.components : [];
	eq('components (from the fragments)', comps.length, frag.components);
	const withComp = new Set();
	for (const c of comps) for (const id of c.itemIds || []) withComp.add(id);
	eq('items carrying a component (from the fragments)', withComp.size, frag.componentItems);
	const compared = ['dishes', 'wines', 'cocktails'].reduce((n, l) => n + (house[l] || []).filter((r) => r.compare && Array.isArray(r.compare.value) && r.compare.value.length).length, 0);
	eq('items with comparisons (from the fragments)', compared, frag.compared);
	const vidComp = (house.videos || []).filter((v) => Array.isArray(v.componentIds) && v.componentIds.length).length;
	eq('videos naming a component (from the fragments)', vidComp, frag.componentVideos);
	eq('components carrying a producer (from the fragments)', comps.filter((c) => c.producer && c.producer.value).length, frag.producers || 0);
	if (!house.menusReadOn) out.push('menusReadOn is empty');
	if (house.began !== 'pack') out.push(`began is ${house.began}, expected pack`);
	if (!house.pack || house.pack.version !== 1) out.push('pack stamp missing or not version 1');
	for (const step of ['card', 'menus', 'filed', 'formula', 'pairings', 'wines', 'lexicon', 'scenarios']) {
		if (!house.build || typeof house.build[step] !== 'number') out.push(`build.${step} is not stamped`);
	}
	return out;
}

/* THE PAST RULE'S GUARD (the November 2026 edition). A dish, wine or drink filed under a section that
   begins "Past " is what the house no longer serves, kept to be read; the rule itself is the engine's
   isPast (house-schema.ts), handed in so it is written once. Nothing served may point at something
   past: no course of a tasting names a past dish; no served dish's pairing names a past wine or drink
   as its first pick, its second pick, its zero-proof pick or a bottle tier; and a past dish or wine
   still names the meals it was served at (an empty list would show it under every meal). Each problem
   is a sentence naming the record and the repair; fatal in the builder, validate-pack and check-pack. */
export function pastProblems(house, isPast) {
	const out = [];
	if (typeof isPast !== 'function') return ['the engine has no isPast; port the engine first (node tools/port-house.mjs)'];
	const past = new Map();
	for (const list of ['dishes', 'wines', 'cocktails']) for (const r of house[list] || []) if (isPast(r)) past.set(r.id, r);
	if (!past.size) return out;
	const said = (id) => `${past.get(id).name} (${id}, ${past.get(id).section})`;
	for (const t of house.tastings || []) for (const c of t.courses || []) {
		for (const id of c.dishIds || []) if (past.has(id)) out.push(`tasting ${t.name}, course ${c.n}: names the past dish ${said(id)}; name the dish served in its place`);
	}
	for (const d of house.dishes || []) {
		if (isPast(d)) continue;
		const p = d.pairing && d.pairing.value;
		if (!p) continue;
		for (const [key, what, field] of [['wineId', 'first pick', 'pairing.wine'], ['secondId', 'second pick', 'pairing.second'], ['zeroProofId', 'zero-proof pick', 'pairing.zeroProof']]) {
			if (p[key] && past.has(p[key])) out.push(`dish ${d.name}: its ${what} is the past ${said(p[key])}; re-pair the dish on its own side (dish:${d.name} ${field})`);
		}
		for (const tier of Object.keys(p.bottles || {})) {
			const id = p.bottles[tier] && p.bottles[tier].wineId;
			if (id && past.has(id)) out.push(`dish ${d.name}: its ${tier} bottle is the past ${said(id)}; re-tier the dish (dish:${d.name} bottles)`);
		}
	}
	for (const r of past.values()) {
		if (r.kind !== 'cocktail' && !(Array.isArray(r.meals) && r.meals.length)) out.push(`${r.kind} ${r.name}: a past ${r.kind} with no meals would be shown under every meal; set the meals it was served at`);
	}
	return out;
}

/* THE MENU RULES (the Thanksgiving edition, November 2026): three things an edition could get wrong
   without a word, each a sentence naming the record and the repair; fatal in the builder, validate-pack
   and check-pack. A past record (isPast) is read, never sold, and is left alone.
   - unpriced-dish: a served dish with no printed price is on a course of a tasting or a fixed price
     menu (the menu's price covers it) or is named by a lineup ask that blocks its price. Otherwise the
     card would show no price and nobody would know to ask.
   - unpriced-wine: a served menu wine with no printed price is the pour of a tasting course or is named
     by a lineup ask that blocks its price. A pour that left its tasting is caught here: it is re-filed
     under a section that begins "Past " or given its price.
   - vintage: a served wine with no vintage (a page that prints none) is named by a lineup ask whose
     question says vintage, so the floor asks which year is open rather than guessing one.
   Each problem opens with its code and a colon, so a staged dry build can hold one kind as advisory. */
export function menuProblems(house, isPast) {
	const out = [];
	const past = (r) => typeof isPast === 'function' && isPast(r);
	const text = (x) => (typeof x === 'string' ? x.trim() : '');
	const onCourse = new Set();
	const pourOf = new Set();
	for (const t of house.tastings || []) for (const c of t.courses || []) {
		for (const id of c.dishIds || []) onCourse.add(id);
		if (c.pourId) pourOf.add(c.pourId);
	}
	const asks = house.askAtLineup || [];
	const priceAsked = new Set(asks.filter((a) => a.blocksField === 'price').flatMap((a) => a.itemIds || []));
	const vintageAsked = new Set(asks.filter((a) => /\bvintages?\b/i.test(a.question || '')).flatMap((a) => a.itemIds || []));
	const priced = (r) => !!text(r.price) || (r.prices || []).some((p) => p && text(p.printed)) || !!text(r.glass) || !!text(r.bottle);
	for (const d of house.dishes || []) {
		if (past(d) || priced(d) || onCourse.has(d.id) || priceAsked.has(d.id)) continue;
		out.push(`unpriced-dish: dish ${d.name}: no printed price, on no course of a tasting or a fixed price menu, and no lineup ask blocks its price; name it on the menu that prices it, or file it with priceUnknown and its ask`);
	}
	for (const w of house.wines || []) {
		if (past(w)) continue;
		if (w.list !== 'bottle' && !priced(w) && !pourOf.has(w.id) && !priceAsked.has(w.id)) out.push(`unpriced-wine: wine ${w.name}: no printed price, the pour of no tasting course, and no lineup ask blocks its price; a pour that left its tasting is re-filed under a section that begins "Past " (wine:${w.name} section), or given the price a page prints`);
		if (!text(w.vintage) && !vintageAsked.has(w.id)) out.push(`vintage: wine ${w.name}: no vintage, and no lineup ask that says vintage names it; add an ask:+ for the sommelier (which vintage is open) naming the wine`);
	}
	return out;
}

/* The drill stems, held as the engine's dealer reads them (house-drills.ts SPECS): a stem is a kept
   string a question shows, its answer the name the question asks for. dealQuestion draws its
   distractors from every name in the field and never asks whether another record shares the stem,
   so two records with one stem make a question whose right answer can be marked wrong. A stem that
   holds its own answer is skipped by the dealer and so here. A filler part ('not printed', 'ask
   the kitchen') makes a question nobody can answer, so a dish's sauce and sides are held to say
   something or be left empty, which the dealer skips. A cocktail's glass is a drill answer, so it
   carries no parenthesis and no 'confirm': a glass the bar has not confirmed is left empty. */
const stemText = (v) => (typeof v === 'string' ? v.trim() : '');
const stemFold = (s) => stemText(s).toLowerCase().replace(/\s+/g, ' ');
const keptStem = (m) => (m && typeof m === 'object' && m.by === 'person' ? m.value : m && typeof m === 'object' && 'value' in m ? m.value : undefined);
export const FILLER_PART = /\b(not printed|nothing printed)\b|^ask the (kitchen|bar)\b/i;
export function stemProblems(house) {
	const out = [];
	const kinds = new Map();
	const add = (kind, where, answer, stem) => {
		const a = stemText(answer);
		const t = stemText(stem);
		if (!a || !t || stemFold(t).indexOf(stemFold(a)) !== -1) return;
		if (!kinds.has(kind)) kinds.set(kind, new Map());
		const byStem = kinds.get(kind);
		const f = stemFold(t);
		if (!byStem.has(f)) byStem.set(f, []);
		byStem.get(f).push({ where, answer: a, stem: t });
	};
	const dishes = house.dishes || [];
	for (const d of dishes) {
		const lines = keptStem(d.lines) || {};
		add('lineToDish', `dish ${d.name} lines`, d.name, lines.s10);
		add('lineToDish', `dish ${d.name} lines`, d.name, lines.s20);
		const parts = keptStem(d.parts) || {};
		for (const k of ['sauce', 'sides']) {
			add(k === 'sauce' ? 'sauceOf' : 'sidesOf', `dish ${d.name} parts.${k}`, d.name, parts[k]);
			if (FILLER_PART.test(stemText(parts[k]))) out.push(`dish ${d.name} parts.${k} is filler a drill cannot ask: "${parts[k]}"; say what it is or leave it empty`);
		}
	}
	for (const t of house.lexicon || []) {
		add('termToGuest', `term ${t.term} toGuest`, t.term, keptStem(t.toGuest));
		add('sayIt', `term ${t.term} say`, t.term, keptStem(t.say));
	}
	for (const list of ['dishes', 'wines', 'cocktails']) for (const r of house[list] || []) add('sayIt', `${list} ${r.name} say`, r.name, keptStem(r.say));
	for (const w of house.wines || []) add('wineGoesWith', `wine ${w.name} goesWith`, w.name, keptStem(w.goesWith));
	for (const c of house.cocktails || []) {
		add('cocktailSpec', `cocktail ${c.name} spec`, c.name, (c.spec || []).map(stemText).filter(Boolean).join(', '));
		if (/[()]|\bconfirm\b/i.test(stemText(c.glass))) out.push(`cocktail ${c.name} glass is a drill answer and carries a parenthesis or a confirm: "${c.glass}"; leave it empty until the bar confirms it`);
	}
	for (const [kind, byStem] of kinds) for (const [, hits] of byStem) {
		const answers = new Set(hits.map((h) => stemFold(h.answer)));
		if (answers.size > 1) out.push(`${kind}: one stem on ${hits.map((h) => h.where).join(' and ')}: "${hits[0].stem}"`);
	}
	return out;
}

/* Where a guest sits decides what can be poured: the dining room at breakfast and lunch (the
   breakfast tasting with it), the dining room at dinner (the dinner tasting with it), and the bar
   (the Roost Bar and Lounge, where the luxury list is poured exclusively, and Bubbles at Brennan's,
   held in the Roost and the courtyard). A drink's upsells are the next round for the guest in the
   same seat, so every sitting the drink is poured at must pour each upsell too. */
const SITTING = { 'Breakfast & lunch': 'breakfast', 'Breakfast tasting': 'breakfast', Dinner: 'dinner', 'Dinner tasting': 'dinner', 'Roost Bar & Lounge': 'bar', "Bubbles at Brennan's": 'bar' };
export function sittingsOf(meals) {
	const out = new Set();
	for (const m of meals || []) out.add(SITTING[m] || m);
	return out;
}
export function upsellRoomProblems(house) {
	const out = [];
	const byId = new Map((house.cocktails || []).map((c) => [c.id, c]));
	for (const c of house.cocktails || []) {
		const ups = keptStem(c.upsells) || [];
		const from = sittingsOf(c.meals);
		for (const id of ups) {
			const to = byId.get(id);
			if (!to) continue;
			const there = sittingsOf(to.meals);
			const missing = [...from].filter((s) => !there.has(s));
			if (missing.length) out.push(`cocktail ${c.name} upsells ${to.name}, which is not poured at ${missing.join(' or ')} where ${c.name} is`);
		}
	}
	return out;
}

/* The British spellings the research writes and the American forms the house's English wants, as
   whole words, each with its common endings. The list is explicit rather than a rule over every
   -ise or -our, because wise, noise, promise, hour and flour are not British. A capital first
   letter is kept. */
const BRITISH = [
	['litre', 'liter'], ['labelled', 'labeled'], ['labelling', 'labeling'], ['per cent', 'percent'],
	['centre', 'center'], ['centred', 'centered'], ['kilometre', 'kilometer'], ['metre', 'meter'],
	['apologise', 'apologize'], ['apologised', 'apologized'], ['apologises', 'apologizes'], ['apologising', 'apologizing'],
	['moralise', 'moralize'], ['moralising', 'moralizing'], ['favourite', 'favorite'], ['theatre', 'theater'],
	['programme', 'program'], ['organise', 'organize'], ['organised', 'organized'], ['organises', 'organizes'], ['organising', 'organizing'], ['organisation', 'organization'],
	['ageing', 'aging'], ['flavour', 'flavor'], ['flavourful', 'flavorful'], ['flavoured', 'flavored'], ['colour', 'color'], ['coloured', 'colored'],
	['savoury', 'savory'], ['honour', 'honor'], ['humour', 'humor'], ['labour', 'labor'], ['neighbour', 'neighbor'], ['behaviour', 'behavior'],
	['vigour', 'vigor'], ['rigour', 'rigor'], ['odour', 'odor'], ['harbour', 'harbor'], ['candour', 'candor'],
	['realise', 'realize'], ['realised', 'realized'], ['recognise', 'recognize'], ['recognised', 'recognized'],
	['caramelise', 'caramelize'], ['caramelised', 'caramelized'], ['specialise', 'specialize'], ['specialised', 'specialized'],
	['emphasise', 'emphasize'], ['emphasised', 'emphasized'], ['criticise', 'criticize'], ['prioritise', 'prioritize'], ['summarise', 'summarize'],
	['travelled', 'traveled'], ['travelling', 'traveling'], ['cancelled', 'canceled'], ['modelled', 'modeled'],
	['defence', 'defense'], ['licence', 'license'], ['practise', 'practice'], ['practised', 'practiced'],
	['mould', 'mold'], ['draught', 'draft'], ['grey', 'gray'], ['jewellery', 'jewelry'], ['sulphite', 'sulfite'], ['sulphur', 'sulfur'],
	['yoghurt', 'yogurt'], ['sceptical', 'skeptical'], ['catalogue', 'catalog'], ['aluminium', 'aluminum'], ['enquire', 'inquire'], ['enquiry', 'inquiry'],
	['whilst', 'while'], ['amongst', 'among'], ['storey', 'story'], ['tyre', 'tire'], ['kerb', 'curb'], ['cheque', 'check'],
	/* the forms the producer walk-through of 10 October 2026 found the map had missed, and their kin met in the
	   same pack; never 'gramme', which would cut the wine called Télégramme (a letter with an accent is no word
	   character to the boundary) */
	['reorganise', 'reorganize'], ['reorganised', 'reorganized'], ['reorganising', 'reorganizing'], ['reorganisation', 'reorganization'],
	['learnt', 'learned'], ['neighbourhood', 'neighborhood'], ['neighbouring', 'neighboring'],
	['dealcoholise', 'dealcoholize'], ['dealcoholised', 'dealcoholized'], ['amphitheatre', 'amphitheater'], ['botrytised', 'botrytized'],
	['caramelising', 'caramelizing'], ['recognising', 'recognizing'], ['chiselled', 'chiseled'], ['jewelled', 'jeweled'], ['shrivelled', 'shriveled'],
	['colouring', 'coloring'], ['favour', 'favor'], ['favoured', 'favored'], ['honoured', 'honored'], ['honouring', 'honoring'],
	['savour', 'savor'], ['vapour', 'vapor'], ['crystallise', 'crystallize'], ['crystallised', 'crystallized'],
	['fertilise', 'fertilize'], ['fertilised', 'fertilized'], ['fossilised', 'fossilized'], ['mechanised', 'mechanized'],
	['oxidise', 'oxidize'], ['oxidised', 'oxidized'], ['pasteurise', 'pasteurize'], ['pasteurised', 'pasteurized'],
	['popularise', 'popularize'], ['popularised', 'popularized'], ['pressurise', 'pressurize'], ['pressurised', 'pressurized']
];
const BRITISH_RE = new RegExp('\\b(' + BRITISH.map((b) => b[0]).join('|') + ')(s?)\\b', 'gi');
const AMERICAN = new Map(BRITISH);
/* The string with every British form above in its American spelling, and the forms it found. */
export function americanise(s) {
	if (typeof s !== 'string' || !s) return { out: s, found: [] };
	const found = [];
	const out = s.replace(BRITISH_RE, (m, word, plural, at, whole) => {
		const to = AMERICAN.get(word.toLowerCase());
		if (!to) return m;
		/* Earl Grey is a name, the tea's, and keeps its spelling wherever it is printed. */
		if (word.toLowerCase() === 'grey' && /\bEarl\s+$/i.test(whole.slice(0, at))) return m;
		found.push(word + plural);
		const cased = /^[A-Z]/.test(word) ? to.charAt(0).toUpperCase() + to.slice(1) : to;
		return cased + plural;
	});
	return { out, found };
}
/* The British forms a string still carries, for the gate. */
export function britishWords(s) {
	return americanise(s).found;
}

/* Every string in a value, with its path in the client's spelling. */
export function eachString(value, where, visit) {
	if (typeof value === 'string') { visit(where, value); return; }
	if (!value || typeof value !== 'object') return;
	if (Array.isArray(value)) { value.forEach((v, i) => eachString(v, where + '[' + i + ']', visit)); return; }
	for (const k of Object.keys(value)) eachString(value[k], where + '.' + k, visit);
}

/* The record a problem path points at, named for a reader: "dishes[3] Eggs Hussarde .lines.value.s45". */
export function describe(house, problemPath) {
	const m = problemPath.match(/^house\.(\w+)\[(\d+)\](.*)$/);
	if (!m) return problemPath.replace(/^house\./, '');
	const row = (house[m[1]] || [])[Number(m[2])];
	const name = row ? row.name || row.term || row.title || row.question || row.field || row.id : '?';
	return `${m[1]}[${m[2]}] ${name}${m[3]}`;
}

/* The proper-noun flags, each name looked for in the guide, the research and the page snapshots so
   a reader sees which were answered by a source and which were not. A say line's respelling writes
   its stressed syllable in capitals (KORS, SHOH-pan, TAT-in-jer); a word with a run of two or more
   capitals, flagged only in say lines, is that syllable and not a name, so it is answered as one. */
const RESPELLING = /[A-Z]{2,}/;
export function answerNames(problems) {
	const sources = [];
	if (fs.existsSync(GUIDE)) sources.push(fs.readFileSync(GUIDE, 'utf8'));
	/* Files only: research/deep-2026-10-03/ holds sweeps whose unverifiable and refuted records are
	   never a source, so a subdirectory is not read here. */
	if (fs.existsSync(RESEARCH)) for (const f of fs.readdirSync(RESEARCH)) { const p = path.join(RESEARCH, f); if (fs.statSync(p).isFile()) sources.push(fs.readFileSync(p, 'utf8')); }
	for (const f of pageFiles()) sources.push(fs.readFileSync(f, 'utf8'));
	const hay = sources.join('\n').replace(/\u2013/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").toLowerCase();
	const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").toLowerCase();
	const names = new Map();
	for (const p of problems) {
		if (p.code !== 'proper-noun') continue;
		const m = p.said.match(/^the name (.+?) is nowhere in the house/);
		if (!m) continue;
		const name = m[1];
		const sayOnly = /\.say\.value$/.test(p.path) && RESPELLING.test(name);
		if (!names.has(name)) names.set(name, { name, count: 0, answered: false, respelling: true, where: [] });
		const r = names.get(name);
		if (!sayOnly) r.respelling = false;
		r.answered = hay.indexOf(fold(name)) >= 0 || hay.indexOf(fold(name.replace(/[\u2019']s?$/, ''))) >= 0 || r.respelling;
		r.count++;
		if (r.where.length < 3) r.where.push(p.path);
	}
	return [...names.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/* THE COACHING NOTES (docs/study-menus-design.md, sections 5.2 to 5.6). Every dish, drink and wine
   carries one kept note under ABOUT_Q, the description a master gives a new server, and the
   coaching notes under the fixed questions: every kind answers SELL_Q, ASK_Q and WATCH_Q, a wine
   answers POUR_Q too, a drink may, and a dish never does. The questions are matched character for
   character, so a wing's notesFor finds them; the word ranges are the design's. These rules run
   fatal in validate-pack and check-pack over the shipped edition only: a person's own note on a
   device is never refused. */
export const ABOUT_Q = 'Tell me about it.';
export const SELL_Q = 'How do I sell it?';
export const ASK_Q = 'What do guests ask?';
export const WATCH_Q = 'What should I watch for?';
export const POUR_Q = 'How do I pour it?';
export const COACH_ORDER = [SELL_Q, ASK_Q, WATCH_Q, POUR_Q];
export const FIXED_QS = [ABOUT_Q, ...COACH_ORDER];
export const NOTE_WORDS = { [ABOUT_Q]: [120, 200], [SELL_Q]: [50, 110], [ASK_Q]: [60, 140], [WATCH_Q]: [40, 110], [POUR_Q]: [40, 110] };
export const WATCH_CLOSE = 'Allergens: read the service note and confirm at lineup.';
/* The floors under the timed lines (a line under them is thin, section 5.4); the caps are the
   engine's LINE_CAPS. */
export const LINE_FLOORS = { s10: 12, s20: 25, s45: 60 };
/* The sale (the five-star card edition, 31 October 2026): the two sentences a server says under the
   description to sell a wine, lines.sale. The builder's side of the engine's SALE_RULE: present, it
   runs at least the floor in words and at most two sentences (thinLines, fatal like a thin timed
   line); its cap is the engine's LINE_CAPS.sale (word-cap). Absent, it is no problem here; the gates'
   --require-sale makes a wine without one fatal, and the count of wines with one is always printed. */
export const SALE_RULE = { floor: 15, cap: 45, sentences: 2 };
const SENTENCE_END_RE = /[.!?]["”']?(?=\s|$)/g;
export function sentences(s) {
	const m = typeof s === 'string' && s.trim() ? s.match(SENTENCE_END_RE) : null;
	return m ? m.length : 0;
}
/* The wines with a sale, and those without, for the gates' counts and --require-sale. */
export function saleCounts(house) {
	const has = (w) => !!(w.lines && w.lines.value && typeof w.lines.value.sale === 'string' && w.lines.value.sale.trim());
	const wines = house.wines || [];
	return { withSale: wines.filter(has).length, without: wines.filter((w) => !has(w)).map((w) => w.name) };
}
const NOTE_WORD_RE = /[A-Za-z0-9\u00C0-\u024F'\u2019]+(?:-[A-Za-z0-9\u00C0-\u024F'\u2019]+)*/g;
export function words(s) {
	const m = typeof s === 'string' ? s.match(NOTE_WORD_RE) : null;
	return m ? m.length : 0;
}
/* The words no note may use (5.2), and the talk no note may hold: a note names what is on the plate
   and never rules on an allergen or a diet, so a sentence naming an allergen class or a diet must
   send the server to the service note, the kitchen or lineup, and a verdict is refused outright. */
export const BANNED_WORDS = /\b(delicious|amazing|perfect(ly)?|decadent|to die for|mouth-?watering|elevated|unique|world-class)\b/i;
const ALLERGEN_CLASS = /\b(allerg\w*|intoleran\w*|gluten|dairy|celiac|coeliac|lactose|tree nuts?|shellfish|vegan|vegetarian|sesame|soy)\b/i;
const ALLERGEN_POINTER = /service note|kitchen|lineup/i;
const VERDICT = /\b(gluten|dairy|nut|egg|allergen|shellfish|soy|sesame|lactose|meat)[- ]free\b|\bcontains no\b|\bsuitable for\b|\bsafe\b/i;
const sentencesOf = (s) => s.split(/(?<=[.!?][\u201D"]?)\s+|\n+/).filter((x) => x.trim());
/* RESEARCH PROVENANCE, held out of what a server reads (the producer walk-through of 10 October 2026,
   its second round): how a fact was found (the research of a date, a search, the pages read on a day,
   the pack, an earlier card, Wikipedia) is the file's business, never the card's. The fact is said as
   its source says it, dated by "as of" where the rule asks for a date (a current owner, a winemaker, a
   certification), and the source itself stays in the fragment's sources. "Was read as a U" (CVNE) is
   reading, not research, and is left alone. */
export const PROVENANCE = /\b(?:by|in|from|of|as|the|our|a|any|no) (?:house's |house |earlier |fresh |future )?(?:research|search(?:es)?)\b|\bresearch of\b|\bsearched\b|\bsearches\b|\bsearch notes\b|\bread (?:in|on) (?:early )?(?:\d{1,2} )?October\b|\bas read on\b|\bthe pack\b|\bpack's\b|\bwikipedia\b|\bearlier (?:records?|research|search)\b|\bcard of \d|\bsources? read\b|\bwas read\b(?! as)/i;
const quotedSpans = (s) => [...s.matchAll(/[\u201C"]([^\u201D"]+)[\u201D"]/g)].map((m) => m[1]);
const foldName = (s) => s.normalize('NFD').replace(/[\u0300-\u036F]/g, '').replace(/[\u2018\u2019]/g, "'").toLowerCase();
const noteOf = (row, q) => (Array.isArray(row.kept) ? row.kept.filter((n) => n && n.q === q) : []);

/* The text the content gates read a note against: the guide, the page snapshots and every file at
   the top of research/ (the deep sweeps under research/deep-2026-10-03/ are left out, since their
   unverifiable and refuted records are never a source); noteProblems adds the house itself. A page
   that prints its prices as bare figures (DOLLAR_PAGE above, the Binwise paste) is read as sourceText
   reads it, each price line also in dollars, so a note may say the "$23" the list prints as 23 and the
   price field already stands on; a bin or a vintage is still never a price (the list of 28 November
   2026, whose glass prices no other page prints). */
export function noteHay() {
	const parts = [];
	if (fs.existsSync(GUIDE)) parts.push(fs.readFileSync(GUIDE, 'utf8'));
	for (const f of pageFiles()) { const text = fs.readFileSync(f, 'utf8'); parts.push(DOLLAR_PAGE.test(text.split('\n')[0]) ? dollarReading(text) : text); }
	if (fs.existsSync(RESEARCH)) for (const f of fs.readdirSync(RESEARCH)) { const p = path.join(RESEARCH, f); if (fs.statSync(p).isFile()) parts.push(fs.readFileSync(p, 'utf8')); }
	return parts.join('\n');
}

/* The years and the names in one text that stand in no source: `folded` is the source text folded by
   foldName. Every year from 1600 to 2099 must be there, and every capitalised word that does not open
   a sentence, a quote or an Asked/Answer turn is a name that must be there too. Shared by the coaching
   notes and the components, so both are held to one rule. */
export function sourceProblems(a, folded) {
	const out = [];
	for (const y of a.match(/\b(1[6-9]\d\d|20\d\d)\b/g) || []) if (folded.indexOf(y) < 0) out.push(`the year ${y} is in no source`);
	const re = /(^|[\s(])([A-Z\u00C0-\u00DE][\w\u00C0-\u024F'\u2019.]*(?:[- ][A-Z\u00C0-\u00DE][\w\u00C0-\u024F'\u2019.]*)*)/g;
	for (const m of a.matchAll(re)) {
		const before = a.slice(0, m.index + m[1].length).replace(/\s+$/, '');
		if (!before || /[.!?:\u201C"(]$/.test(before) || /\n$/.test(a.slice(0, m.index + m[1].length))) continue;
		const name = m[2].replace(/[.'\u2019]+$/, '').replace(/[\u2019']s$/, '');
		if (name.length < 2 || /^(I|A|OK)$/.test(name)) continue;
		for (const piece of name.split(/[- ]/)) {
			const f = foldName(piece.replace(/[.,;:]+$/, '').replace(/[\u2019']s$/, '').replace(/[.'\u2019]+$/, ''));
			if (f.length < 2) continue;
			if (folded.indexOf(f) < 0) out.push(`the name ${piece} is in no source and not in the house`);
		}
	}
	return out;
}

/* THE SELLING LINES (the five-star card edition, 31 October 2026): BANNED_WORDS over every line a
   server says to sell, where before it read the notes, the components and the producers only. For
   every dish, wine and cocktail: lines.s10, s20, s45 and sale; for every dish's pairing: sayIt,
   whyThisWine, stepUp, secondWhy, zeroProofWhy and why, and every bottle tier's why and sayIt. Each
   hit is one problem under the code banned-line, naming the record, the field and the word; fatal in
   validate-pack and check-pack. */
export const SELLING_LINE_KEYS = ['s10', 's20', 's45', 'sale'];
export const SELLING_PAIRING_KEYS = ['sayIt', 'whyThisWine', 'stepUp', 'secondWhy', 'zeroProofWhy', 'why'];
export function sellingProblems(house) {
	const out = [];
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const hit = (at, field, text) => {
		if (typeof text !== 'string' || !text) return;
		const m = text.match(BANNED_WORDS);
		if (m) out.push(`${at}: banned-line: ${field}: the banned word "${m[0]}"`);
	};
	for (const list of ['dishes', 'wines', 'cocktails']) for (const r of house[list] || []) {
		const at = `${list} ${r.name}`;
		const L = kv(r.lines);
		if (L) for (const k of SELLING_LINE_KEYS) hit(at, `lines.${k}`, L[k]);
		if (list !== 'dishes') continue;
		const P = kv(r.pairing);
		if (!P) continue;
		for (const k of SELLING_PAIRING_KEYS) hit(at, `pairing.${k}`, P[k]);
		if (P.bottles) for (const tier of ['value', 'classic', 'splurge', 'half']) {
			const t = P.bottles[tier];
			if (!t) continue;
			hit(at, `pairing.bottles.${tier}.why`, t.why);
			hit(at, `pairing.bottles.${tier}.sayIt`, t.sayIt);
		}
	}
	return out;
}

/* The coaching-note problems of one shipped house, each a sentence naming the item and the rule.
   `hay` is noteHay() plus the house JSON; `onPage` is the engine's price rule. */
export function noteProblems(house, hay, onPage) {
	const out = [];
	/* The house's own words, its kept notes left out: a note must not vouch for itself. */
	const folded = foldName(hay + '\n' + JSON.stringify(house, (k, v) => (k === 'kept' ? undefined : v)));
	const required = { dishes: [SELL_Q, ASK_Q, WATCH_Q], cocktails: [SELL_Q, ASK_Q, WATCH_Q], wines: [SELL_Q, ASK_Q, WATCH_Q, POUR_Q] };
	for (const list of ['dishes', 'cocktails', 'wines']) for (const row of house[list] || []) {
		const at = `${list} ${row.name}`;
		const about = noteOf(row, ABOUT_Q);
		if (about.length !== 1) out.push(`${at}: ${about.length} notes under "${ABOUT_Q}", expected one`);
		for (const q of required[list]) if (noteOf(row, q).length !== 1) out.push(`${at}: ${noteOf(row, q).length} notes under "${q}", expected one`);
		if (list === 'dishes' && noteOf(row, POUR_Q).length) out.push(`${at}: a dish carries "${POUR_Q}"`);
		if (list === 'cocktails' && noteOf(row, POUR_Q).length > 1) out.push(`${at}: "${POUR_Q}" twice`);
		for (const n of row.kept || []) {
			if (!FIXED_QS.includes(n.q)) continue;
			const a = n.a;
			const w = words(a);
			const [lo, hi] = NOTE_WORDS[n.q];
			if (w < lo || w > hi) out.push(`${at} "${n.q}": ${w} words, the range is ${lo} to ${hi}`);
			if (BANNED_WORDS.test(a)) out.push(`${at} "${n.q}": the banned word "${a.match(BANNED_WORDS)[0]}"`);
			if (/[\u2013\u2014]|\s--\s|&[mn]dash;|&#821[12];/.test(a)) out.push(`${at} "${n.q}": a dash`);
			if (VERDICT.test(a)) out.push(`${at} "${n.q}": an allergen or diet verdict ("${a.match(VERDICT)[0]}")`);
			for (const s of sentencesOf(a)) if (ALLERGEN_CLASS.test(s) && !ALLERGEN_POINTER.test(s)) out.push(`${at} "${n.q}": names an allergen or a diet without sending the server to the service note or the kitchen: "${s.trim()}"`);
			for (const p of a.match(/\$\d+(?:\.\d+)?/g) || []) if (!onPage(hay, p)) out.push(`${at} "${n.q}": the price ${p} is printed nowhere in the guide or the page snapshots`);
			for (const p of sourceProblems(a, folded)) out.push(`${at} "${n.q}": ${p}`);
			if (n.q === SELL_Q) { const qs = quotedSpans(a); if (!qs.length || !qs.some((s) => words(s) <= 25)) out.push(`${at} "${n.q}": no quoted sentence to say of 25 words or fewer`); }
			if (n.q === POUR_Q) { const qs = quotedSpans(a); if (!qs.length || !qs.some((s) => words(s) <= 20)) out.push(`${at} "${n.q}": no quoted line to say while pouring of 20 words or fewer`); }
			if (n.q === WATCH_Q && !a.trim().endsWith(WATCH_CLOSE)) out.push(`${at} "${n.q}": does not close on "${WATCH_CLOSE}"`);
			if (n.q === ASK_Q) {
				const paras = a.split(/\n\n/).map((p) => p.trim()).filter(Boolean);
				const pairs = paras.length / 2;
				const shaped = paras.length % 2 === 0 && paras.every((p, i) => p.startsWith(i % 2 === 0 ? 'Asked: ' : 'Answer: '));
				if (!shaped || pairs < 2 || pairs > 3) out.push(`${at} "${n.q}": not two or three Asked and Answer pairs, each its own paragraph`);
			}
			if (n.q === ABOUT_Q && a.split(/\n\n/).filter((p) => p.trim()).length < 2) out.push(`${at} "${n.q}": one paragraph; the description is written in paragraphs`);
		}
	}
	/* The critic's two rules over the whole edition (5.5): no two descriptions open alike (the first
	   six words), and no sentence of six words or more in one "How do I sell it?" repeats in another. */
	const openings = new Map();
	const sells = new Map();
	for (const list of ['dishes', 'cocktails', 'wines']) for (const row of house[list] || []) {
		for (const n of noteOf(row, ABOUT_Q)) {
			const open = foldName(n.a).replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
			if (openings.has(open)) out.push(`${list} ${row.name} "${ABOUT_Q}": opens as ${openings.get(open)} does ("${open}")`);
			else openings.set(open, row.name);
		}
		for (const n of noteOf(row, SELL_Q)) for (const s of sentencesOf(n.a)) {
			if (words(s) < 6) continue;
			const key = foldName(s).trim();
			if (sells.has(key) && sells.get(key) !== row.name) out.push(`${list} ${row.name} "${SELL_Q}": repeats a sentence of ${sells.get(key)}'s: "${s.trim()}"`);
			else sells.set(key, row.name);
		}
	}
	return out;
}

/* Every kept note under a fixed question, counted by question, for the gates' summary lines. */
export function noteCounts(house) {
	const out = Object.fromEntries(FIXED_QS.map((q) => [q, 0]));
	for (const list of ['dishes', 'cocktails', 'wines']) for (const row of house[list] || []) for (const n of row.kept || []) if (n.q in out) out[n.q]++;
	return out;
}

/* THE COMPONENT GATES, over the shipped edition only (a person's own edit on a device is never
   refused): every component reaches at least one item; its explanation runs 80 to 160 words in two or
   more paragraphs separated by a blank line; its card's front is 14 words or fewer and its back 20 to
   45; nothing in it carries a dash, a banned word or an allergen or diet verdict, and a sentence naming
   an allergen class or a diet sends the server to the service note, the kitchen or lineup (the fixed
   sentence COMPONENT_DIET_LINE does); every year and every name in the explanation and the card stands
   in a source (sourceProblems: the guide, the page snapshots, the top of research/ and the house, its
   kept notes, its components and its comparisons left out so none vouches for itself). Each item's
   comparisons: one or two, an in-app one before a classic, the label 8 words or fewer and same and
   different 30 or fewer, no dash, no banned word and no verdict. A component's producer profile is held
   by producerProblems below, with the explanation's own prose rule, and one behind a drink by the Ledger's
   living rule too (livingIn below, the names printed on the menu read past). */
export const COMPONENT_DIET_LINE = 'Dietary questions go to the service note and the kitchen.';
export function componentProblems(house, hay) {
	const out = [];
	const folded = foldName(hay + '\n' + JSON.stringify(house, (k, v) => (k === 'kept' || k === 'components' || k === 'compare' ? undefined : v)));
	const DASHED = /[\u2013\u2014]|\s--\s|&[mn]dash;|&#821[12];/;
	const prose = (at, text) => {
		if (DASHED.test(text)) out.push(`${at}: a dash`);
		if (BANNED_WORDS.test(text)) out.push(`${at}: the banned word "${text.match(BANNED_WORDS)[0]}"`);
		if (VERDICT.test(text)) out.push(`${at}: an allergen or diet verdict ("${text.match(VERDICT)[0]}")`);
		if (PROVENANCE.test(text)) out.push(`${at}: research provenance ("${text.match(PROVENANCE)[0]}"): say what the source says, dated "as of" where a date is due, and keep the source in the fragment's sources`);
		for (const s of sentencesOf(text)) if (ALLERGEN_CLASS.test(s) && !ALLERGEN_POINTER.test(s)) out.push(`${at}: names an allergen or a diet without sending the server to the service note or the kitchen: "${s.trim()}"`);
	};
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	for (const c of house.components || []) {
		const at = `component ${c.name}`;
		if (!Array.isArray(c.itemIds) || !c.itemIds.length) out.push(`${at}: reaches no item`);
		const explain = typeof kv(c.explain) === 'string' ? kv(c.explain) : '';
		const w = words(explain);
		if (w < 80 || w > 160) out.push(`${at}: the explanation is ${w} words, the range is 80 to 160`);
		if (explain.split(/\n\s*\n/).filter((p) => p.trim()).length < 2) out.push(`${at}: the explanation is one paragraph; it is written in paragraphs separated by a blank line`);
		const card = kv(c.card) || {};
		const fw = words(card.front);
		const bw = words(card.back);
		if (!fw || fw > 14) out.push(`${at}: the card's front is ${fw} words, at most 14`);
		if (bw < 20 || bw > 45) out.push(`${at}: the card's back is ${bw} words, the range is 20 to 45`);
		for (const [part, text] of [['explanation', explain], ['card front', card.front || ''], ['card back', card.back || ''], ['say', kv(c.say) || ''], ['name', c.name || '']]) {
			prose(`${at} ${part}`, String(text));
			if (part === 'explanation' || part.startsWith('card')) for (const p of sourceProblems(String(text), folded)) out.push(`${at} ${part}: ${p}`);
		}
	}
	/* The Ledger names nobody living: a profile whose component reaches a drink is held to the living rule too. */
	let living;
	try { living = livingRegex(livingNames()); } catch (e) { out.push(e.message); living = livingRegex(LIVING_FLOOR); }
	const drinkIds = new Set((house.cocktails || []).map((d) => d.id));
	const printed = ['dishes', 'cocktails', 'wines'].flatMap((l) => (house[l] || []).map((r) => r.name));
	for (const c of house.components || []) {
		const p = kv(c.producer);
		if (p === undefined) continue;
		const at = `component ${c.name} producer`;
		for (const problem of producerProblems(p, folded, (part, text) => prose(`${at} ${part}`, text))) out.push(`${at} ${problem}`);
		if ((c.itemIds || []).some((id) => drinkIds.has(id))) for (const [part, text] of producerStrings(p)) for (const name of livingIn(text, living, printed)) out.push(`${at} ${part}: ${LIVING_SAID(name)}`);
	}
	for (const list of ['dishes', 'cocktails', 'wines']) for (const r of house[list] || []) {
		const entries = kv(r.compare);
		if (entries === undefined) continue;
		const at = `${list} ${r.name} compare`;
		if (!Array.isArray(entries) || entries.length < 1 || entries.length > 2) { out.push(`${at}: one or two comparisons, read ${Array.isArray(entries) ? entries.length : 'none'}`); continue; }
		if (entries.length === 2 && entries[0].app === 'classic' && entries[1].app !== 'classic') out.push(`${at}: the in-app comparison comes first, the classic second`);
		entries.forEach((e, i) => {
			const lw = words(e.label);
			if (!lw || lw > 8) out.push(`${at}[${i}]: the label is ${lw} words, at most 8`);
			for (const k of ['same', 'different']) { const n = words(e[k]); if (!n || n > 30) out.push(`${at}[${i}]: ${k} is ${n} words, at most 30`); }
			for (const k of ['label', 'same', 'different']) prose(`${at}[${i}] ${k}`, String(e[k] || ''));
		});
	}
	return out;
}

/* THE PRODUCER GATE, over the shipped edition only, with component explain's treatment: the type one of
   the five and a who; the caps (PRODUCER_CAPS, the engine's PRODUCER_WORDS and PRODUCER_MAX); no dash,
   no banned word, no allergen or diet verdict, and a sentence naming an allergen class or a diet sends the
   server to the service note, the kitchen or lineup, in every string of the profile (through `prose`,
   componentProblems' own, which files its sentence itself); and every name and every year in it stands in
   a source (sourceProblems: the guide, the page snapshots and the files at the top of research/, the
   producer research among them, the house's components left out so none vouches for itself). The who and
   the where are names from their first word, so their first word is held too. Returns the rest of the
   problems, each a sentence naming the field. */
export const PRODUCER_TYPES = ['maker', 'farm', 'fishery', 'origin', 'house'];
export const PRODUCER_CAPS = { history: 300, fact: 35, note: 60, sayIt: 30, facts: 12, notes: 8, askKitchen: 6 };
/* A producer mark states facts about the producer (Wave 6c, rows 19 and 20). The Codex is a study tool,
   never a source a mark cites ("the Codex Wachau" is that code's own name), and what the house pours is
   computed from the list, never written: no "our", no "by the glass", no count of bottles held. A
   production figure (9,000 bottles) is a fact about the producer and passes. */
export const MARK_RULES = [
	['cites "the Codex" as a source', /\bthe Codex\b(?! Wachau)/i],
	['says "our": what we pour is computed', /\bours?\b/i],
	['says "by the glass": what we pour is computed', /\bby the glass\b/i],
	['counts bottles: what we hold is computed', /(?<![\d,.])\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2}) (?:(?:half|standard)[- ])?(?:of [\w’]+ )?bottles?\b/i]
];
export const markProblems = (text) => MARK_RULES.filter(([, re]) => re.test(String(text || ''))).map(([said, re]) => `${said} ("${String(text).match(re)[0]}")`);

/* ONE SAY DICTIONARY (Wave 6c, row 33): say.json beside this file gives one respelling for a word said.
   sayRespell reads a say string ("Term: RESP; Term: RESP", or a bare respelling read against the
   record's name) and puts the dictionary's respelling where a word carries a different one. A token is
   touched only when it is close to the dictionary's, so a misaligned word is never overwritten. */
export const sayDictionary = () => JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'say.json'), 'utf8'));
const sayWord = (w) => w.normalize('NFC').toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
const sayClose = (a, b) => {
	const x = a.toLowerCase().replace(/[^\p{L}]/gu, ''), y = b.toLowerCase().replace(/[^\p{L}]/gu, '');
	let row = Array.from({ length: y.length + 1 }, (_, i) => i);
	for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; }
	return row[y.length] <= 0.6 * Math.max(x.length, y.length);
};
export function sayRespell(name, say, dict = sayDictionary()) {
	const segment = (whole) => {
		/* What follows a bracket or a comma is another way of saying it: left as written. */
		const cut = whole.search(/\(|,/);
		const seg = cut < 0 ? whole : whole.slice(0, cut), rest = cut < 0 ? '' : whole.slice(cut);
		const at = seg.indexOf(':');
		const term = (at >= 0 ? seg.slice(0, at) : String(name || '')).replace(/\(.*?\)/g, '').trim().split(/\s+/);
		const head = at >= 0 ? seg.slice(0, at + 1) : '';
		const parts = seg.slice(head.length).split(/(\s+)/);
		const tokens = parts.map((p, i) => [p, i]).filter(([p]) => /\p{L}/u.test(p) && /\p{Lu}{2}/u.test(p));
		term.forEach((w, i) => {
			const want = Object.hasOwn(dict, sayWord(w)) ? dict[sayWord(w)] : '';
			if (!want) return;
			const t = tokens.length === term.length ? tokens[i] : i === term.length - 1 && at >= 0 ? tokens[tokens.length - 1] : null;
			if (!t) return;
			const m = parts[t[1]].match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
			if (m[2] !== want && sayClose(m[2], want)) parts[t[1]] = m[1] + want + m[3];
		});
		return head + parts.join('') + rest;
	};
	return String(say || '').split(';').map(segment).join(';');
}
/* Every say field of a house, as [record name, holder], a plain string or a mark's value. */
export function sayFields(house) {
	const out = [];
	const walk = (o, name) => {
		if (!o || typeof o !== 'object') return;
		const n = o.name || o.term || name;
		if (typeof o.say === 'string' && o.say) out.push([n, o, 'say']);
		else if (o.say && typeof o.say.value === 'string' && o.say.value) out.push([n, o.say, 'value']);
		for (const [k, x] of Object.entries(o)) if (k !== 'say' && x && typeof x === 'object') walk(x, n);
	};
	walk(house, '');
	return out;
}
export function sayProblems(house, dict = sayDictionary()) {
	return sayFields(house).filter(([n, o, k]) => sayRespell(n, o[k], dict) !== o[k]).map(([n, o, k]) => `${n}: say "${o[k]}" disagrees with say.json; it reads "${sayRespell(n, o[k], dict)}"`);
}

/* The mark rules over the fragments (readFragments' shape), the source every edition is built from:
   the builder fails on them. The shipped pack is not read here; it follows at its next cut. */
export function producerMarkProblems(frags) {
	const out = [];
	const all = [...(frags.components || []).filter((c) => c.v && c.v.producer).map((c) => [c.v.key, c.v.producer]), ...(frags.producers || []).map((p) => [p.v.component, p.v.producer])];
	for (const [key, p] of all) for (const [part, text] of producerStrings(p)) for (const said of markProblems(text)) out.push(`${key} producer ${part}: ${said}`);
	/* Row 20 widened (Wave 6d): the explanation and the card of a producer's component say neither "ours"
	   nor "the listed one". */
	for (const c of frags.components || []) if (c.v && c.v.producer && String(c.v.key).startsWith('cellar-')) for (const part of ['explain', 'card']) { const m = JSON.stringify(c.v[part] ?? '').match(/\bours\b|\bthe listed one\b/i); if (m) out.push(`${c.v.key} ${part}: says "${m[0]}": what we pour is computed`); }
	return out;
}

export function producerProblems(p, folded, prose) {
	const out = [];
	if (!p || typeof p !== 'object' || Array.isArray(p)) return ['is not a record'];
	const str = (k) => (typeof p[k] === 'string' ? p[k] : '');
	const list = (k) => (Array.isArray(p[k]) ? p[k].filter((x) => typeof x === 'string') : []);
	if (!PRODUCER_TYPES.includes(p.type)) out.push(`type ${JSON.stringify(p.type)} is not one of ${PRODUCER_TYPES.join(', ')}`);
	if (!str('who').trim()) out.push('has no who');
	const cap = (at, text, n) => { const w = words(text); if (w > n) out.push(`${at}: ${w} words, at most ${n}`); };
	cap('history', str('history'), PRODUCER_CAPS.history);
	cap('sayIt', str('sayIt'), PRODUCER_CAPS.sayIt);
	list('facts').forEach((f, i) => cap(`facts[${i}]`, f, PRODUCER_CAPS.fact));
	list('notes').forEach((f, i) => cap(`notes[${i}]`, f, PRODUCER_CAPS.note));
	for (const k of ['facts', 'notes', 'askKitchen']) if (list(k).length > PRODUCER_CAPS[k]) out.push(`${k}: ${list(k).length}, at most ${PRODUCER_CAPS[k]}`);
	const strings = [['who', str('who')], ['where', str('where')], ['founded', str('founded')], ['history', str('history')], ['sayIt', str('sayIt')]];
	for (const k of ['facts', 'notes', 'askKitchen']) list(k).forEach((x, i) => strings.push([`${k}[${i}]`, x]));
	for (const [at, text] of strings) {
		if (!text) continue;
		/* A question in askKitchen is printed under Ask the kitchen on every screen, so it is read as sent
		   there: it may name what only the kitchen can answer, and a verdict in it is still refused. */
		prose(at, at.startsWith('askKitchen') ? 'Ask the kitchen: ' + text : text);
		for (const s of sourceProblems(at === 'who' || at === 'where' ? 'of ' + text : text, folded)) out.push(`${at}: ${s}`);
	}
	return out;
}

/* THE LEDGER NAMES NOBODY LIVING, over the producers behind a drink. A drink's producer is read in the
   Ledger, which names no living person: not a founder still alive, a current master distiller, an owner
   or a bartender; they are said by role (the founder, the current master distiller). The dead may be
   named. LIVING_FLOOR is the list the drink research met first and no file can shorten; living.json
   beside the fragments (an array of surnames, each a capitalised word or two) adds the names later
   research meets. livingRegex matches a name as a whole word, case as written. */
export const LIVING_FLOOR = ['Ralph', 'Patrick', 'Breaux', 'Zamanian', 'Gracie', 'Winters', 'Rupf', 'Murray', 'Guthrie', 'Barrileaux', 'Underhill', 'Kulsveen', 'Hauck', 'Berg', 'Livings', 'Hartmann', 'Branson', 'Kregar'];
const LIVING_NAME = /^[A-Z\u00C0-\u00DE][A-Za-z\u00C0-\u024F'\u2019]+(?:[ -][A-Z\u00C0-\u00DE][A-Za-z\u00C0-\u024F'\u2019]+)?$/;
export function livingNames(dir = componentsDir()) {
	const out = [...LIVING_FLOOR];
	const file = path.join(dir, LIVING_FILE);
	if (!fs.existsSync(file)) return out;
	let list;
	try { list = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${REL(file)}: does not parse as JSON (${e.message})`); }
	if (!Array.isArray(list)) throw new Error(`${REL(file)}: is a list of surnames, read ${typeof list}`);
	list.forEach((n, i) => {
		if (typeof n !== 'string' || !LIVING_NAME.test(n)) throw new Error(`${REL(file)}: [${i}] ${JSON.stringify(n)} is not a surname (a capitalised word, or two)`);
		if (!out.includes(n)) out.push(n);
	});
	return out;
}
export function livingRegex(names = livingNames()) {
	const esc = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return new RegExp('(?<![\\p{L}\\p{N}])(' + names.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
}
/* Every living name a text carries, each once, in the order met. `exempt` are the names printed on the
   menu (the pack's items: Ralph's Coffee is the drink's printed name), blanked before the text is read,
   with either apostrophe. */
export function livingIn(text, living = livingRegex(), exempt = []) {
	let t = String(text || '');
	for (const n of exempt) {
		const name = String(n || '');
		if (!name) continue;
		for (const form of new Set([name, name.replace(/\u2019/g, "'"), name.replace(/'/g, '\u2019')])) t = t.split(form).join(' '.repeat(form.length));
	}
	const out = [];
	for (const m of t.matchAll(new RegExp(living.source, 'gu'))) if (!out.includes(m[1])) out.push(m[1]);
	return out;
}
export const LIVING_SAID = (name) => `names a living person ("${name}"); the Ledger names nobody living, so say it by role (the founder, the current master distiller)`;

/* The prose of a producer profile, field by field, as [field, text]: who, where, founded, history, each
   fact, each note, sayIt and each question for the kitchen. */
export const PRODUCER_PROSE = ['who', 'where', 'founded', 'history', 'facts', 'notes', 'sayIt', 'askKitchen'];
export function producerStrings(p) {
	const out = [];
	if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
	for (const k of PRODUCER_PROSE) {
		if (typeof p[k] === 'string') { if (p[k]) out.push([k, p[k]]); }
		else if (Array.isArray(p[k])) p[k].forEach((x, i) => { if (typeof x === 'string' && x) out.push([`${k}[${i}]`, x]); });
	}
	return out;
}

/* The producers in the fragments (readFragments' shape) whose component touches a drink: one a component
   naming a drink carries inline, and one a producers entry attaches by key to a component (in any fragment)
   that names a drink. `drinkNames` are the pack's cocktails, matched folded for case, accents and curly
   quotes. Each as { at, key, producer, drinks }. */
export function drinkProducers(frags, drinkNames) {
	const drinks = new Map([...drinkNames].map((n) => [foldName(String(n)), String(n)]));
	const drinksOf = (c) => (c && Array.isArray(c.items) ? c.items.filter((i) => drinks.has(foldName(String(i)))) : []);
	const byKey = new Map();
	for (const { v } of frags.components || []) if (v && typeof v.key === 'string' && !byKey.has(v.key)) byKey.set(v.key, v);
	const out = [];
	for (const { at, v } of frags.components || []) {
		if (!v || v.producer === undefined || !drinksOf(v).length) continue;
		out.push({ at: `${at} (${v.key}) producer`, key: v.key, producer: v.producer, drinks: drinksOf(v) });
	}
	for (const { at, v } of frags.producers || []) {
		const c = v && byKey.get(v.component);
		if (!c || !drinksOf(c).length) continue;
		out.push({ at: `${at} (${v.component}) producer`, key: v.component, producer: v.producer, drinks: drinksOf(c) });
	}
	return out;
}

/* The drink producers' prose held to the Ledger's rules: no living person named, no dash, no allergen or
   diet verdict, and a sentence naming an allergen class or a diet sends the server to the service note,
   the kitchen or lineup (a question under Ask the kitchen is read as sent there). `exempt` are the names
   printed on the menu, read past by the living rule. Each problem a sentence naming the fragment, the key
   and the field. A food producer is not read here. */
export function drinkProducerProblems(frags, drinkNames, living = livingRegex(), exempt = []) {
	const out = [];
	const DASHED = /[\u2013\u2014]|\s--\s|&[mn]dash;|&#821[12];|&#x201[34];/i;
	for (const { at, producer } of drinkProducers(frags, drinkNames)) {
		for (const [part, text] of producerStrings(producer)) {
			const here = `${at} ${part}`;
			for (const name of livingIn(text, living, exempt)) out.push(`${here}: ${LIVING_SAID(name)}`);
			if (DASHED.test(text)) out.push(`${here}: a dash; write it with a comma, a colon or a full stop`);
			const read = part.startsWith('askKitchen') ? 'Ask the kitchen: ' + text : text;
			if (VERDICT.test(read)) out.push(`${here}: an allergen or diet verdict ("${read.match(VERDICT)[0]}")`);
			for (const s of sentencesOf(read)) if (ALLERGEN_CLASS.test(s) && !ALLERGEN_POINTER.test(s)) out.push(`${here}: names an allergen or a diet without sending the server to the service note or the kitchen: "${s.trim()}"`);
		}
	}
	return out;
}

/* The thin lines of section 5.4, by code, each a sentence. Fatal in the gates once the edition
   answers them: a timed line under its floor, a sale under its floor (short-sale) or over two
   sentences (long-sale), a dish guest line that restates the menu line, a wine part that copies the
   field the card prints in its own block, and a price in a profile. An empty part is reported and
   not refused (a part no source holds stays empty; a drill skips it); an absent sale is not read. */
export function thinLines(house) {
	const fatal = [];
	const report = [];
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const fold = (s) => foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim();
	for (const list of ['dishes', 'cocktails', 'wines']) for (const r of house[list] || []) {
		const at = `${list} ${r.name}`;
		const L = kv(r.lines);
		if (L) for (const k of ['s10', 's20', 's45']) { const w = words(L[k]); if (w && w < LINE_FLOORS[k]) fatal.push(`${at}: short-${k.slice(1)}: lines.${k} is ${w} words, the floor is ${LINE_FLOORS[k]}`); }
		if (L && typeof L.sale === 'string' && L.sale.trim()) {
			const w = words(L.sale);
			if (w < SALE_RULE.floor) fatal.push(`${at}: short-sale: lines.sale is ${w} words, the floor is ${SALE_RULE.floor}`);
			const n = sentences(L.sale);
			if (n > SALE_RULE.sentences) fatal.push(`${at}: long-sale: lines.sale is ${n} sentences, at most ${SALE_RULE.sentences}`);
		}
		const P = kv(r.parts);
		if (P) { const empty = ['main', 'technique', 'sauce', 'sides', 'taste'].filter((k) => !String(P[k] || '').trim()); if (empty.length) report.push(`${at}: empty-part: ${empty.join(', ')}`); }
		if (list === 'dishes' && r.description && kv(r.guest)) {
			const g = fold(kv(r.guest)).split(' ');
			const d = new Set(fold(r.description).split(' '));
			const shared = g.filter((x) => d.has(x)).length / g.length;
			if (shared >= 0.8 && g.length - d.size <= 8) fatal.push(`${at}: menu-line: the guest line restates the menu line`);
		}
		if (list === 'wines' && P) {
			if (P.sauce && fold(kv(r.profile)).indexOf(fold(P.sauce)) >= 0) fatal.push(`${at}: dup-part: parts.sauce copies the profile`);
			if (P.sides && fold(kv(r.goesWith)).indexOf(fold(P.sides)) >= 0) fatal.push(`${at}: dup-part: parts.sides copies goesWith`);
			for (const k of Object.keys(P)) if (words(P[k]) > 14) fatal.push(`${at}: long-part: parts.${k} is ${words(P[k])} words; a wine's part is the short form, 14 or fewer`);
			if (/\$\d/.test(kv(r.profile) || '')) fatal.push(`${at}: price-in-profile: the profile carries a price`);
		}
	}
	return { fatal, report };
}

/* THE SPOKEN LINE LINT (the tableside standard of December 2026, PLAN section 3): what a served
   wine's timed lines (s10, s20, s45) must never say at the table, each a code. A report, never a
   gate: the legacy lines still carry these, and the gates hold only the thin lines above. Each
   problem opens with the record, then its code and a colon, as thinLines does, so thin-lines.mjs
   counts them by code. Past wines are read, never poured, and are left alone.
   - degree: a temperature (a figure with a degree sign, or the word degrees).
   - glass: a glass's name (a flute, a coupe, a Burgundy bowl, a white wine glass).
   - tier-word: a house tier word (first pick, value bottle, classic bottle, celebration bottle,
     sweet spot).
   - third-person: "the sommelier" in any line, or an s20 or s45 that speaks to nobody: no I, me,
     my, we, our, and no you or your.
   - past-dish: a dish the house no longer serves (isPast), named whole.
   - age-in-words: the wine's age said aloud ("ten years old", "at twelve years", "with fourteen
     years", "twelve years on", "eighty years", "thirteen years have", "a decade in bottle", "more than a decade", "forty-nine years in bottle", "fifty-one years in old casks"); an unnumbered age counts too ("years in bottle", "time in bottle", "decades in old casks", "for many years");
     a time in cask, on the lees or before release is
     the making, not the age, and a sentence about the vines is the vineyard's age: neither is read.
   - long-sentence: a sentence over SPOKEN_SENTENCE_CAP words.
   - unsaid-sweetness: the card says the wine is off dry (or keeps a touch of sweetness) and its s10
     or s20 does not say so.
   - capital-today: a capitalised "Today" anywhere but the first word of a sentence, the scar of an
     age taken out of a line by a find and replace ("left Today its lees"). */
export const SPOKEN_CODES = ['degree', 'glass', 'tier-word', 'third-person', 'past-dish', 'age-in-words', 'long-sentence', 'unsaid-sweetness', 'capital-today'];
export const SPOKEN_SENTENCE_CAP = 25;
/* The bare forms a past or changed plate leaves behind (the check of the menus of 13 December 2026):
   a line can name an old plate without its whole name, "the tostada", "the raspberry French toast",
   "the pecan bordelaise", "ricotta" on the agnolotti. Each form here is read as past-dish while no
   served dish prints it in its name, description or ingredients, so a form comes back to life by
   itself when a served plate prints it again. Lowercase, read on the folded text, word bounded.
   The owner's ruling of 14 December 2026 files the raw Grande Isle Jewel Oysters past, so their bare forms
   join: "raw oysters", "oysters served raw" and the "mignonette" they were served with. */
export const PAST_FORMS = ['tostada', 'raspberry french toast', 'pecan bordelaise', 'ricotta', 'raspberry coulis', 'mascarpone mousse', 'cauliflower puree', 'cane syrup glazed peaches', 'raw oysters', 'oysters served raw', 'mignonette'];
function pastFormsFor(house, past, fold) {
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : m);
	const printed = (house.dishes || []).filter((d) => !past(d)).map((d) => fold([d.name, kv(d.description), ...(Array.isArray(kv(d.ingredients)) ? kv(d.ingredients) : [])].filter((x) => typeof x === 'string').join(' '))).join(' ');
	return PAST_FORMS.map((f) => ({ form: f, key: fold(f) })).filter((p) => !printed.includes(p.key));
}
const SPOKEN_KEYS = ['s10', 's20', 's45'];
const NUM_WORD = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a hundred)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?';
export const SPOKEN_RULES = {
	degree: /\d+\s*°|°\s*[FC]\b|\bdegrees?\b/i,
	glass: /\b(?:flutes?|coupes?|tulips?|Zalto|Riedel|copitas?|stemware|(?:Burgundy|Bordeaux|white[- ]wine|red[- ]wine|universal|all[- ]purpose|dessert|port|sherry|aromatic|standard|wide|large|big|tasting)[- ](?:glass(?:es)?|bowls?|stems?))\b/i,
	'tier-word': /\b(?:first pick|value bottle|classic bottle|celebration bottle|sweet spot)\b/i,
	sommelier: /(?<!\p{L})sommeliers?(?!\p{L})/iu,
	person: /(?<!\p{L})(?:I|me|my|you|your|yours|we|us|our)(?!\p{L})/iu,
	'age-in-words': new RegExp(`\\b${NUM_WORD}[- ]years?[- ]old\\b|\\b(?:at|with|after|now) ${NUM_WORD} years\\b(?! (?:in|on|of|under|before|aging|ageing|barrel|cask|wood|oak)\\b)|\\b${NUM_WORD} years on\\b(?! (?:the |its |their )?(?:lees|yeast|skins?|cork)\\b)|\\b(?:eighty|seventy|ninety|sixty|fifty|forty|thirty|twenty|a hundred) years\\b(?! (?:in|on|of|under|before|aging|ageing|barrel|cask|wood|oak|ago)\\b)|\\b(?:${NUM_WORD}|a|an) (?:years?|decades?) (?:in|of) (?:bottle|old casks?)\\b|\\b${NUM_WORD} years (?:have|had|has|of age|behind|since)\\b|\\b(?:a|one) decade\\b(?!(?: at the \\w+)? (?:on|before|under|ago|of vines)\\b|[^.]*\\bbefore release\\b)|\\b(?:${NUM_WORD}|a) years? in (?:bottle|old casks?)\\b|\\b(?:over|more than|well over|nearly|almost) (?:a|${NUM_WORD}) (?:decades?|years)\\b(?!(?: at the \\w+)? (?:on|before|under|ago|of vines)\\b|[^.]*\\bbefore release\\b)|\\b(?:(?:many|several|some|a few|more|plenty of) )?(?:years?|decades?) (?:in|of) (?:bottle|old casks?|concrete vats?)\\b|\\b(?:time in bottle|bottle age|long in bottle|the years have|at this age)\\b|\\bfor (?:many|several) (?:years|decades)\\b|\\blast for (?:decades|years)\\b`, 'i'),
	offDry: /\boff[- ]dry\b|\bmedium[- ](?:dry|sweet)\b|\bdemi[- ]sec\b|\bsemi[- ]sweet\b|\bhalbtrocken\b|\bfeinherb\b|\b(?:a )?(?:touch|hint|kiss|trace) of (?:residual )?sweetness\b|\bresidual sugar\b/i,
	saysSweet: /\bsweet\w*|\boff[- ]dry\b|\bdemi[- ]sec\b/i,
};
const spokenSentences = (s) => s.split(/(?<=[.!?][”"']?)\s+/).filter((x) => x.trim());
export function spokenLineProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => !past(d)).map((d) => fold(d.name));
	/* A past dish is named whole; a past name a served dish also bears (a dish carried over) is not read. */
	const pastDishes = (house.dishes || []).filter((d) => past(d) && d.name).map((d) => ({ name: d.name, key: fold(d.name) })).filter((p) => p.key.trim() && !served.some((s) => s.includes(p.key)));
	const pastForms = pastFormsFor(house, past, fold);
	for (const w of house.wines || []) {
		if (past(w)) continue;
		const L = kv(w.lines);
		if (!L) continue;
		const at = `wines ${w.name}`;
		for (const k of SPOKEN_KEYS) {
			const s = typeof L[k] === 'string' ? L[k] : '';
			if (!s.trim()) continue;
			const hit = (re) => (s.match(re) || [])[0];
			for (const code of ['degree', 'glass', 'tier-word']) { const m = hit(SPOKEN_RULES[code]); if (m) out.push(`${at}: ${code}: lines.${k} says "${m}"`); }
			/* The age of the vines is the vineyard, not the wine: a sentence about vines is not read for age. */
			for (const sentence of spokenSentences(s)) { const m = /\bvines?\b/i.test(sentence) ? null : (sentence.match(SPOKEN_RULES['age-in-words']) || [])[0]; if (m) out.push(`${at}: age-in-words: lines.${k} says "${m}"`); }
			if (SPOKEN_RULES.sommelier.test(s)) out.push(`${at}: third-person: lines.${k} says "${hit(SPOKEN_RULES.sommelier)}"; he is the sommelier and says "I"`);
			else if (k !== 's10' && !SPOKEN_RULES.person.test(s)) out.push(`${at}: third-person: lines.${k} speaks to nobody (no I, no you); he says "I" to the guest`);
			const f = fold(s);
			for (const p of pastDishes) if (f.includes(p.key)) out.push(`${at}: past-dish: lines.${k} names ${p.name}, which the house no longer serves`);
			for (const p of pastForms) if (f.includes(p.key)) out.push(`${at}: past-dish: lines.${k} says "${p.form}", a plate the house no longer prints`);
			for (const sentence of spokenSentences(s)) if (/\S\s+Today\b/.test(sentence)) out.push(`${at}: capital-today: lines.${k} has a capital Today in mid sentence`);
			for (const sentence of spokenSentences(s)) { const n = words(sentence); if (n > SPOKEN_SENTENCE_CAP) out.push(`${at}: long-sentence: lines.${k} has a sentence of ${n} words, the cap is ${SPOKEN_SENTENCE_CAP}`); }
		}
		const card = [w.style, kv(w.profile), JSON.stringify(kv(w.parts) || {})].filter((x) => typeof x === 'string').join(' ');
		if (SPOKEN_RULES.offDry.test(card)) for (const k of ['s10', 's20']) {
			const s = typeof L[k] === 'string' ? L[k] : '';
			if (s.trim() && !SPOKEN_RULES.saysSweet.test(s)) out.push(`${at}: unsaid-sweetness: the card says "${card.match(SPOKEN_RULES.offDry)[0]}" and lines.${k} does not say it`);
		}
	}
	return out;
}
/* The same lint over the served dishes and cocktails (the dish side of the tableside standard): their
   s10, s20 and s45 are read by the same rules and messages as a wine's, the record named "dishes
   <name>" or "cocktails <name>", minus unsaid-sweetness (which asks a wine's card). A served wine's
   lines.sale is read for past-dish and age-in-words only ("wines <name>: <code>: lines.sale ...").
   A dish's own name, and any name a served dish also bears, is never a past dish. The glass rule
   reads cocktails too: no cocktail card keeps a glass, so a cocktail line that names one says
   what its card does not. Past records are left alone. */
export function dishLineProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => !past(d)).map((d) => fold(d.name));
	const pastDishes = (house.dishes || []).filter((d) => past(d) && d.name).map((d) => ({ name: d.name, key: fold(d.name) })).filter((p) => p.key.trim() && !served.some((s) => s.includes(p.key)));
	const pastForms = pastFormsFor(house, past, fold);
	const read = (at, k, s, keys) => {
		if (!s.trim()) return;
		const hit = (re) => (s.match(re) || [])[0];
		const full = keys !== 'sale';
		if (full) for (const code of ['degree', 'glass', 'tier-word']) { const m = hit(SPOKEN_RULES[code]); if (m) out.push(`${at}: ${code}: lines.${k} says "${m}"`); }
		for (const sentence of spokenSentences(s)) { const m = /\bvines?\b/i.test(sentence) ? null : (sentence.match(SPOKEN_RULES['age-in-words']) || [])[0]; if (m) out.push(`${at}: age-in-words: lines.${k} says "${m}"`); }
		if (full) {
			if (SPOKEN_RULES.sommelier.test(s)) out.push(`${at}: third-person: lines.${k} says "${hit(SPOKEN_RULES.sommelier)}"; he is the sommelier and says "I"`);
			else if (k !== 's10' && !SPOKEN_RULES.person.test(s)) out.push(`${at}: third-person: lines.${k} speaks to nobody (no I, no you); he says "I" to the guest`);
		}
		const f = fold(s);
		for (const p of pastDishes) if (f.includes(p.key)) out.push(`${at}: past-dish: lines.${k} names ${p.name}, which the house no longer serves`);
		for (const p of pastForms) if (f.includes(p.key)) out.push(`${at}: past-dish: lines.${k} says "${p.form}", a plate the house no longer prints`);
		if (full) {
			for (const sentence of spokenSentences(s)) if (/\S\s+Today\b/.test(sentence)) out.push(`${at}: capital-today: lines.${k} has a capital Today in mid sentence`);
			for (const sentence of spokenSentences(s)) { const n = words(sentence); if (n > SPOKEN_SENTENCE_CAP) out.push(`${at}: long-sentence: lines.${k} has a sentence of ${n} words, the cap is ${SPOKEN_SENTENCE_CAP}`); }
		}
	};
	for (const [list, label] of [[house.dishes, 'dishes'], [house.cocktails, 'cocktails']]) {
		for (const r of list || []) {
			if (past(r)) continue;
			const L = kv(r.lines);
			if (!L) continue;
			for (const k of SPOKEN_KEYS) read(`${label} ${r.name}`, k, typeof L[k] === 'string' ? L[k] : '', 'full');
		}
	}
	for (const w of house.wines || []) {
		if (past(w)) continue;
		const L = kv(w.lines);
		if (L && typeof L.sale === 'string') read(`wines ${w.name}`, 'sale', L.sale, 'sale');
	}
	return out;
}
/* THE GUEST LINE LINT (lines 8): the guest field is the large display line on the floor card, a
   description the guest hears, so a served wine, dish or cocktail's guest is read for degree, glass,
   tier-word, past-dish, age-in-words and long-sentence (never the person rule: third person is fine
   there). A guest that is the record's own s10, s20 or s45 word for word is read already as that line
   and is not read twice. Each as "<list> <name>: <code>: guest says ..." so spokenLineCounts counts it. */
export function guestLineProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => !past(d)).map((d) => fold(d.name));
	const pastDishes = (house.dishes || []).filter((d) => past(d) && d.name).map((d) => ({ name: d.name, key: fold(d.name) })).filter((p) => p.key.trim() && !served.some((s) => s.includes(p.key)));
	const pastForms = pastFormsFor(house, past, fold);
	for (const [list, label] of [[house.wines, 'wines'], [house.dishes, 'dishes'], [house.cocktails, 'cocktails']]) {
		for (const r of list || []) {
			if (past(r)) continue;
			const g = kv(r.guest);
			if (typeof g !== 'string' || !g.trim()) continue;
			const L = kv(r.lines) || {};
			if (SPOKEN_KEYS.some((k) => L[k] === g)) continue;
			const at = `${label} ${r.name}`;
			const hit = (re) => (g.match(re) || [])[0];
			for (const code of ['degree', 'glass', 'tier-word']) { const m = hit(SPOKEN_RULES[code]); if (m) out.push(`${at}: ${code}: guest says "${m}"`); }
			for (const sentence of spokenSentences(g)) { const m = /\bvines?\b/i.test(sentence) ? null : (sentence.match(SPOKEN_RULES['age-in-words']) || [])[0]; if (m) out.push(`${at}: age-in-words: guest says "${m}"`); }
			const f = fold(g);
			for (const p of pastDishes) if (f.includes(p.key)) out.push(`${at}: past-dish: guest names ${p.name}, which the house no longer serves`);
			for (const p of pastForms) if (f.includes(p.key)) out.push(`${at}: past-dish: guest says "${p.form}", a plate the house no longer prints`);
			for (const sentence of spokenSentences(g)) { const n = words(sentence); if (n > SPOKEN_SENTENCE_CAP) out.push(`${at}: long-sentence: guest has a sentence of ${n} words, the cap is ${SPOKEN_SENTENCE_CAP}`); }
		}
	}
	return out;
}
/* THE COMPONENT PAST LINT (the recheck of the menus of 13 December 2026). A study component is a card, an
   explanation and a producer profile the app serves as questions; one that names a past dish, or a plate
   the house no longer prints, as if it were served is a fault the other lints never read. A sentence of a
   served component's explain, card, producer facts, notes, say-it or kitchen questions that names a past
   dish whole, or one of the plate-only forms below, passes only when it says the plate is past: past,
   earlier, no longer, gone, filed, replaced, was or were, once, formerly, used to, carried, printed, until.
   The plates read are those the menus of 13 December 2026 took off (COMPONENT_PAST_PLATES, while the
   house still files them past) and the plate-only forms; the older past dishes of November 2026 are a
   wider debt of the components, carried and not read here. The general words (mignonette, ricotta,
   raspberry coulis, mascarpone mousse) are techniques and ingredients a card may teach, so they are not read. Each as "components <name>: past-dish:
   <field> names <plate> as served" so spokenLineCounts counts it. A report, held at 0. */
export const COMPONENT_PAST_PLATES = ['Creole Tomato Tostada', 'Framboise French Toast', 'Grande Isle Jewel Oysters'];
export const COMPONENT_PAST_FORMS = ['tostada', 'raspberry french toast', 'pecan bordelaise', 'cauliflower puree', 'cane syrup glazed peaches'];
export const COMPONENT_PAST_MARK = /\b(?:past|earlier|no longer|filed|replac\w+|was|were|once|formerly|used to|carried|printed|until|before|had|did|left|ended|retired|replaces)\b/i;
export function componentPastProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : m);
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => !past(d)).map((d) => fold(d.name));
	const pastDishes = (house.dishes || []).filter((d) => past(d) && COMPONENT_PAST_PLATES.includes(d.name)).map((d) => ({ name: d.name, key: fold(d.name) })).filter((p) => p.key.trim() && !served.some((s) => s.includes(p.key)));
	const printed = (house.dishes || []).filter((d) => !past(d)).map((d) => fold([d.name, kv(d.description), ...(Array.isArray(kv(d.ingredients)) ? kv(d.ingredients) : [])].filter((x) => typeof x === 'string').join(' '))).join(' ');
	const forms = COMPONENT_PAST_FORMS.map((f) => ({ name: f, key: fold(f) })).filter((p) => !printed.includes(p.key));
	const targets = pastDishes.concat(forms);
	const pieces = (c) => {
		const list = [];
		const add = (field, v) => { if (typeof v === 'string' && v.trim()) list.push([field, v]); };
		add('explain', kv(c.explain));
		const card = kv(c.card) || {};
		add('card.front', card.front); add('card.back', card.back);
		const pr = kv(c.producer) || {};
		add('producer.who', pr.who); add('producer.sayIt', pr.sayIt);
		for (const k of ['facts', 'notes', 'askKitchen']) if (Array.isArray(pr[k])) pr[k].forEach((t, i) => add(`producer.${k}.${i}`, t));
		add('sayIt', kv(c.sayIt)); add('say', kv(c.say));
		return list;
	};
	const pastIds = new Set([...(house.dishes || []), ...(house.wines || []), ...(house.cocktails || [])].filter((r) => past(r)).map((r) => r.id));
	for (const c of house.components || []) {
		/* A card filed with past items only is itself a card of the past, and teaches the plate by name. */
		if ((c.itemIds || []).length && c.itemIds.every((id) => pastIds.has(id))) continue;
		for (const [field, text] of pieces(c)) {
			for (const sentence of text.split(/(?<=[.!?])\s+|\n+/)) {
				if (!sentence.trim() || COMPONENT_PAST_MARK.test(sentence)) continue;
				const f = fold(sentence);
				for (const t of targets) if (f.includes(t.key)) out.push(`components ${c.name}: past-dish: ${field} names ${t.name} as served`);
			}
		}
	}
	return out;
}
/* THE PAST NAME LINT (nov-past, December 2026). A dish that left the menus in November, or earlier, and that
   no served dish shares a name with, is a past dish; a served record that speaks of it as if it were served
   tells a guest a plate the house no longer cooks. The targets are derived from the pack, never listed: every
   dish whose section starts "Past " and whose folded name no served dish's name contains (so the Agnolotti del
   Plin, the Lamb Shank en Croute, Cherries Jubilee and The Snickers, which the house serves, are never
   targets, and the Christmas Eve dishes are filed served until their day is over). Every served record of
   every kind (components, wines, dishes, cocktails, scenarios, mixUps, mustKnows, askAtLineup, lexicon) is
   read string by string; a record in a past section, the
   disputes, the tombstones, the sources and every id or item-id field are history and are not read. A
   sentence passes when it says the plate is past or says what changed (PAST_NAME_MARK), or when it speaks of
   a course and a served tasting's own printed lines carry that dish as one of its courses. Each as
   "<kind> <name>: past-name: <field> names <dish> as served" so spokenLineCounts counts it. A report, held at 0
   once the writers of nov-past are done. */
export const PAST_NAME_KINDS = ['components', 'wines', 'dishes', 'cocktails', 'scenarios', 'mixUps', 'mustKnows', 'askAtLineup', 'lexicon'];
export const PAST_NAME_MARK = /\b(?:past|earlier|no longer|filed|replac\w+|formerly|used to|retired|off the menu|left the menu|has left|have left|came off|taken off|took off|was on|were on|was served|were served|was cut|were cut|once|in place of|in the place|until (?:the menu of )?november|since november|do you mean)\b/i;
/* The short names and paraphrases a server says for a past dish (the recheck of 20 December 2026: the full
   name is rarely what is said at a table). Each is tied to its past dish by name, folded as the lint folds
   (lower case, no accents, no punctuation: "the Owen's potato" reads "the owen s potato"), and may carry
   `with`, words one of which the sentence must also hold ("petite filet" needs no more, a bare "filet" needs
   "breakfast" or "tasting"). An alias is dropped when a served dish's name, description or ingredients print
   it, so "agnolotti" or "lobster" alone is never one (the Agnolotti del Plin is served) and "sauce piquante"
   is not once the Shrimp à la Plancha prints it. Past marks and the printed course of a served tasting pass
   as for a full name. The table sits beside the targets the lint derives, and derives more of its own below:
   "the Owen" from "Eggs Owen", "BBQ Lobster" from "Louisiana BBQ Lobster". */
/* The Foyot and the squash are also the words of technique (the Restaurant Foyot, the summer squashes of the garden), so
   the two bare aliases speak for the past Chateaubriand only where a word of that plate stands in the clause. */
const FOYOT_WITH = ['chateaubriand', 'tenderloin', 'steak', 'our ', 'tonight', 'dinner', 'for two'];
const SQUASH_WITH = ['chateaubriand', 'roasted', 'beside', 'our ', 'tonight', 'dinner', 'tenderloin'];
export const PAST_NAME_ALIASES = [
	{ dish: 'Petite Filet Mignon', alias: 'petite filet' },
	{ dish: 'Petite Filet Mignon', alias: 'filet', with: ['breakfast', 'tasting'] },
	{ dish: 'Petite Filet Mignon', alias: 'chateaumar', with: ['breakfast'] },
	{ dish: 'Petite Filet Mignon', alias: 'breakfast tasting s red' },
	{ dish: 'Eggs Owen', alias: 'the owen' },
	{ dish: 'Eggs Owen', alias: 'owen s short rib' },
	{ dish: 'Eggs Owen', alias: 'owen s potato' },
	{ dish: 'Eggs Owen', alias: 'owen s creole' },
	{ dish: 'Eggs Owen', alias: 'hussarde and owen' },
	{ dish: 'Eggs Owen', alias: 'sardou or owen' },
	{ dish: 'Eggs Owen', alias: 'hussarde sardou owen' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'bbq lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'the lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'our lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'tonight s lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'with lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'for lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'and lobster' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'or lobster' },
	{ dish: 'Blackberry Trifle', alias: 'the trifle' },
	{ dish: 'Sweet Potato Agnolotti', alias: 'thanksgiving agnolotti' },
	{ dish: 'Sweet Potato Agnolotti', alias: 'agnolotti' },
	{ dish: 'Crawfish Meat Pies', alias: 'the meat pies' },
	{ dish: 'Crawfish Meat Pies', alias: 'our meat pies' },
	{ dish: 'Redfish Véronique', alias: 'the veronique' },
	{ dish: 'Redfish Véronique', alias: 'redfish on the veronique' },
	{ dish: 'Steak Tartare Cannoli', alias: 'tartare cannoli' },
	/* The paraphrases of the recheck of 20 December 2026 (second): each tied to its past dish, and read with
	   a word of the old plate where the bare phrase also fits a served one ("the redfish" alone is the
	   Bouillabaisse or the Papillote; "the tartare's yolk" alone is the served tartare's raw yolk). */
	{ dish: 'Redfish Véronique', alias: 'the redfish', with: ['grapes', 'hibiscus', 'beurre blanc'] },
	{ dish: 'Redfish Véronique', alias: 'our redfish', with: ['grapes', 'hibiscus', 'beurre blanc'] },
	{ dish: 'Redfish Véronique', alias: 'our grapes', with: ['hibiscus', 'pickled', 'relish', 'redfish', 'beurre blanc'] },
	{ dish: 'Redfish Véronique', alias: 'the grapes', with: ['hibiscus', 'pickled', 'relish', 'redfish', 'beurre blanc'] },
	{ dish: 'Redfish Véronique', alias: 'pickled grapes', with: ['hibiscus', 'redfish', 'ruby', 'beurre blanc', 'our '] },
	{ dish: 'Redfish Véronique', alias: 'hibiscus pickled grapes' },
	{ dish: 'Redfish Véronique', alias: 'beurre blanc with grapes' },
	{ dish: 'Redfish Véronique', alias: 'beurre blanc and grapes' },
	{ dish: 'Redfish Véronique', alias: 'beurre blanc and the grapes' },
	{ dish: 'Steak Tartare Cannoli', alias: 'the tartare s yolk', with: ['cured', 'curing', 'salt', 'sugar', 'grate', 'bottarga', 'buried'] },
	{ dish: 'Steak Tartare Cannoli', alias: 'the tartare s egg yolk', with: ['cured', 'curing', 'salt', 'sugar', 'grate', 'bottarga', 'buried'] },
	{ dish: 'Steak Tartare Cannoli', alias: 'cured yolk' },
	{ dish: 'Steak Tartare Cannoli', alias: 'cured egg yolk' },
	{ dish: 'Crawfish Meat Pies', alias: 'chive remoulade' },
	{ dish: 'Blackberry Trifle', alias: 'blackberry curd' },
	{ dish: 'Blackberry Trifle', alias: 'blackberry and lemon curds' },
	{ dish: 'Blackberry Trifle', alias: 'blackberry financier' },
	{ dish: 'Blackberry Trifle', alias: 'coconut chia' },
	{ dish: 'Creole Tomato Tostada', alias: 'smoked tomato water' },
	{ dish: 'Creole Tomato Tostada', alias: 'creamy burrata' },
	{ dish: 'Creole Tomato Tostada', alias: 'okra tostada' },
	{ dish: 'Creole Tomato Tostada', alias: 'tomato and burrata' },
	{ dish: 'Steak Tartare Cannoli', alias: 'potato cannoli' },
	{ dish: 'Steak Tartare Cannoli', alias: 'potato shell' },
	{ dish: 'Eggs Owen', alias: 'short rib debris' },
	{ dish: 'Redfish Véronique', alias: 'preserved lemon beurre blanc' },
	{ dish: 'Redfish Véronique', alias: 'braised leeks' },
	{ dish: 'Louisiana BBQ Lobster', alias: 'our white beans' },
	{ dish: 'Petite Filet Mignon', alias: 'the tasting s cotes du rhone' },
	{ dish: 'Petite Filet Mignon', alias: 'tasting pours a cotes du rhone' },
	{ dish: 'Petite Filet Mignon', alias: 'tasting s cotes du rhone' },
	/* The past Roasted Chateaubriand (summer squash, sauce Foyot) shares its name with the served one (frascarelli,
	   sauce Espagnole), so only its own parts can name it: freed if a served dish prints them. */
	{ dish: 'Roasted Chateaubriand', alias: 'sauce foyot', with: FOYOT_WITH },
	{ dish: 'Roasted Chateaubriand', alias: 'foyot', with: FOYOT_WITH },
	{ dish: 'Roasted Chateaubriand', alias: 'glazed summer squash' },
	{ dish: 'Roasted Chateaubriand', alias: 'summer squash', with: SQUASH_WITH }
];
/* A sentence read clause by clause: a semicolon, or a ", and" or ", but", breaks it. A colon does not: what follows
   it is the first clause's own elaboration ("now a past dish, it stood in: firm enough for the pickled grapes"). */
export function pastClauses(sentence) {
	return String(sentence).split(/\s*;\s+|,\s+(?:and|but)\s+/).filter((c) => c.trim());
}
export function pastNameProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => !past(d)).map((d) => fold(d.name));
	const targets = (house.dishes || []).filter((d) => past(d) && d.name).map((d) => ({ name: d.name, key: fold(d.name) })).filter((p) => p.key.trim() && !served.some((s) => s.includes(p.key)));
	const kvv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : m);
	const printedText = (house.dishes || []).filter((d) => !past(d)).map((d) => fold([d.name, kvv(d.description), ...(Array.isArray(kvv(d.ingredients)) ? kvv(d.ingredients) : [])].filter((x) => typeof x === 'string').join(' '))).join(' ');
	const pastNames = new Map(targets.map((t) => [t.name, t]));
	/* A past dish that shares its name with a served one (the past Roasted Chateaubriand) is no target by name, but its
	   own aliases (its squash, its sauce Foyot) still stand for it. */
	const pastHosts = new Set((house.dishes || []).filter((d) => past(d) && d.name).map((d) => d.name));
	const words = (n) => fold(n).trim().split(' ').filter(Boolean);
	const candidates = [];
	for (const a of PAST_NAME_ALIASES) if (pastNames.has(a.dish) || pastHosts.has(a.dish)) candidates.push({ name: a.dish, key: fold(a.alias), with: a.with });
	for (const t of targets) {
		const w = words(t.name);
		if (w[0] === 'eggs' && w.length === 2) candidates.push({ name: t.name, key: ' the ' + w[1] + ' ' });
		if (w[0] === 'louisiana' && w.length >= 3) candidates.push({ name: t.name, key: ' ' + w.slice(1).join(' ') + ' ' });
	}
	const seenAlias = new Set();
	const aliases = candidates.filter((c) => {
		const id = c.name + '|' + c.key;
		if (seenAlias.has(id) || !c.key.trim() || targets.some((t) => t.key === c.key)) return false;
		seenAlias.add(id);
		return !served.some((s) => s.includes(c.key)) && !printedText.includes(c.key);
	}).map((c) => ({ ...c, alias: true }));
	const allTargets = targets.concat(aliases);
	const printedByTasting = (house.tastings || []).map((t) => fold((t.courses || []).map((c) => (c.printed || []).join(' ')).join(' ')));
	const tasted = (t) => !!t && printedByTasting.some((p) => p.includes(t.key));
	const SKIP = new Set(['sources', 'items', 'itemIds', 'termIds', 'id', 'ts', 'by', 'key', 'kind', 'section', 'routes', 'term']);
	const sentences = (text) => String(text).split(/(?<=[.!?])\s+|\n+/);
	const clauses = pastClauses;
	const walk = (kind, rec, label, path, v) => {
		if (typeof v === 'string') {
			const said = new Set();
			for (const sentence of sentences(v)) for (const clause of clauses(sentence)) {
				/* The past mark must stand in the same clause as the name (the second recheck, 20 December 2026: one
				   "past" in a long semicolon sentence hid a served mention in another clause). */
				if (!clause.trim() || PAST_NAME_MARK.test(clause)) continue;
				const f = fold(clause);
				for (const t of allTargets) {
					if (!f.includes(t.key) || said.has(t.name + '|' + clause)) continue;
					if (t.with && !t.with.some((w) => f.includes(' ' + w))) continue;
					if (/\b(?:course|tasting)\b/i.test(clause) && tasted(pastNames.get(t.name))) continue;
					said.add(t.name + '|' + clause);
					out.push(`${kind} ${label}: past-name: ${path} names ${t.name} as served`);
				}
			}
		} else if (Array.isArray(v)) v.forEach((x, i) => walk(kind, rec, label, `${path}.${i}`, x));
		else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k) && !/Ids?$/.test(k)) walk(kind, rec, label, path ? `${path}.${k}` : k, x);
	};
	const pastIds = new Set([...(house.dishes || []), ...(house.wines || []), ...(house.cocktails || [])].filter((r) => past(r)).map((r) => r.id));
	for (const kind of PAST_NAME_KINDS) {
		for (const r of house[kind] || []) {
			if (past(r)) continue;
			/* A card filed with past items only is a card of the past: its title is its topic, not a claim. */
			const titled = kind === 'components' && (r.itemIds || []).length && r.itemIds.every((id) => pastIds.has(id));
			walk(kind, r, String(r.name || r.term || r.id || r.question || '').slice(0, 80), '', titled ? { ...r, name: '' } : r);
		}
	}
	return out;
}
/* THE MEAL LINT (the second recheck of 20 December 2026). A served wine's text that names a served dish together
   with a meal word the dish is not served at tells the server to offer, say, the dinner-only Roasted Chateaubriand
   at breakfast or the dinner Fried Artichokes with a lunch pour. The meals of a dish are the dish record's own
   (its `meals`: "Breakfast & lunch" gives breakfast, brunch and lunch; "Breakfast tasting" breakfast; "Dinner" and
   "Dinner tasting" dinner; "Christmas Eve" dinner), never listed here. A dish is named by its whole name or by that
   name without a leading "Roasted", "Eggs" or "Creole(-Spiced)" ("the Chateaubriand", "the Hussarde", "hanger
   steak"); a short name two dishes share takes the meals of both. A sentence (a full stop, a semicolon or a line
   ends it) that holds one meal word gives that meal to every dish it names; one that holds several gives each dish
   the nearest meal word. Each as "wines <name>: meal: <field> names <dish> at <meal>, which it is not served at".
   Only served wines are read; a record in a past section, the sources and every id field are history. A report,
   held at 0. */
export const MEAL_WORDS = ['breakfast', 'brunch', 'lunch', 'dinner'];
export function mealsOfDish(d) {
	const out = new Set();
	for (const m of d.meals || []) {
		const n = String(m).toLowerCase();
		if (n.includes('breakfast')) { out.add('breakfast'); if (n.includes('lunch')) { out.add('brunch'); out.add('lunch'); } }
		if (n.includes('dinner') || n.includes('christmas eve')) out.add('dinner');
	}
	return out;
}
export function mealProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	/* Words, with the commas kept as tokens of their own: a comma ends the reach of a meal word backwards. */
	const tokens = (s) => foldName(String(s || '')).replace(/&/g, ' and ').replace(/[,;:]/g, ' , ').replace(/[^a-z0-9,]+/g, ' ').trim().split(/\s+/).filter(Boolean);
	const keys = new Map();
	const addKey = (k, d) => { if (!k.length) return; const id = k.join(' '); if (!keys.has(id)) keys.set(id, { toks: k, ds: [] }); keys.get(id).ds.push(d); };
	for (const d of (house.dishes || []).filter((x) => !past(x) && x.name && mealsOfDish(x).size)) {
		const full = tokens(d.name).filter((t) => t !== ',');
		addKey(full, d);
		const short = full.join(' ').replace(/^(?:roasted|eggs|creole spiced|creole) /, '').split(' ');
		if (short.length !== full.length) addKey(short, d);
		const last = full[full.length - 1];
		if (/^(?:hanger steak|roost burger)$/.test(short.join(' '))) addKey([short[0]], d);
	}
	const keyList = [...keys.values()].sort((a, b) => b.toks.length - a.toks.length);
	const SKIP = new Set(['sources', 'items', 'itemIds', 'termIds', 'id', 'ts', 'by', 'key', 'kind', 'section', 'routes', 'meals', 'prices', 'house', 'offeredWith']);
	const sentences = (text) => String(text).split(/(?<=[.!?])\s+|\n+|;\s+/);
	const FILLER = new Set(['the', 'a', 'an', 'our', 'this', 'that']);
	/* The meal an "Asked:" line speaks of, which its "Answer:" paragraph keeps when the answer names none of its own. */
	const askedMeals = (para) => MEAL_WORDS.filter((m) => tokens(para).includes(m));
	const read = (label, path, text) => {
		let ctx = [];
		for (const para of String(text).split(/\n{2,}/)) {
			if (/^\s*Asked:/i.test(para)) { ctx = askedMeals(para); continue; }
			const own = /^\s*Answer:/i.test(para) ? ctx : [];
			for (const sentence of sentences(para)) readSentence(label, path, sentence, own);
		}
	};
	const readSentence = (label, path, sentence, ctx) => {
		const t = tokens(sentence);
		const mealAt = t.map((w, i) => (MEAL_WORDS.includes(w) ? i : -1)).filter((i) => i >= 0);
		const used = new Array(t.length).fill(false);
		const found = [];
		for (let i = 0; i < t.length; i++) {
			if (used[i]) continue;
			const k = keyList.find((e) => e.toks.every((w, j) => t[i + j] === w));
			if (!k) continue;
			found.push({ start: i, end: i + k.toks.length, ds: k.ds });
			for (let j = i; j < i + k.toks.length; j++) used[j] = true;
			i += k.toks.length - 1;
		}
		const words = (a, b) => { let n = 0; for (let i = a; i < b; i++) if (t[i] !== ',') n++; return n; };
		const between = (a, b) => { for (let i = a; i < b; i++) if (MEAL_WORDS.includes(t[i]) && used[i] === false) return true; return false; };
		const said = new Set();
		const flag = (dish, meal) => {
			if (dish.ds.some((d) => mealsOfDish(d).has(meal))) return;
			const id = dish.ds[0].name + '|' + meal;
			if (said.has(id)) return;
			said.add(id);
			out.push(`wines ${label}: meal: ${path} names ${dish.ds[0].name} at ${meal}, which it is not served at`);
		};
		/* An answer to a question about a meal, with no meal word of its own, keeps that meal for every dish it names. */
		if (!mealAt.length) { for (const m of ctx) for (const d of found) flag(d, m); return; }
		for (const m of mealAt) {
			/* A meal word that stands just before a dish ("the dinner Creole hanger steak") belongs to it; else to the dish just before it. */
			const fillers = (a, b) => { for (let i = a; i < b; i++) if (!FILLER.has(t[i])) return false; return b - a <= 1; };
			const right = found.find((d) => d.start > m && fillers(m + 1, d.start));
			const left = found.filter((d) => d.end <= m && !t.slice(d.end, m).includes(',') && words(d.end, m) <= 2 && !between(d.end, m)).pop();
			let run = [];
			if (right) {
				run = [right];
				let cur = right.end;
				for (;;) {
					const next = found.find((d) => d.start >= cur);
					if (!next || words(cur, next.start) > 3 || between(cur, next.start)) break;
					run.push(next);
					cur = next.end;
				}
			} else if (left) {
				run = [left];
				let cur = left.start;
				for (;;) {
					const prev = found.filter((d) => d.end <= cur).pop();
					if (!prev || words(prev.end, cur) > 3 || between(prev.end, cur)) break;
					run.push(prev);
					cur = prev.start;
				}
			} else {
				const first = found.find((d) => d.start > m);
				if (first && words(m + 1, first.start) <= 2 && !between(m + 1, first.start)) {
					run = [first];
					let cur = first.end;
					for (;;) {
						const next = found.find((d) => d.start >= cur);
						if (!next || words(cur, next.start) > 3 || between(cur, next.start)) break;
						run.push(next);
						cur = next.end;
					}
				}
			}
			for (const d of run) flag(d, t[m]);
		}
	};
	const walk = (label, path, v) => {
		if (typeof v === 'string') read(label, path, v);
		else if (Array.isArray(v)) v.forEach((x, i) => walk(label, `${path}.${i}`, x));
		else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k) && !/Ids?$/.test(k)) walk(label, path ? `${path}.${k}` : k, x);
	};
	for (const w of house.wines || []) {
		if (past(w)) continue;
		walk(String(w.name || w.id || '').slice(0, 80), '', w);
	}
	return out;
}
/* THE GLASS DRIFT LINT (the recheck of 19 December 2026, after the owner's ruling "Follow the drinks page").
   A wine poured by the glass has one vintage and one glass price, the record's own; a served sentence
   anywhere in the pack (a dish's pairing or kept answer, a cocktail, a component, an ask, a scenario,
   a lexicon entry, a tasting) that names the wine with another vintage, or another by-the-glass price,
   tells a guest the wrong glass. The table is derived from the wine records (every wine not past that
   carries a glass price): the names it answers to are the producer's distinctive words ("Issan",
   "Durban", "Minuty"), and the record's name without its vintage and its brackets. A year within five words after a name, or immediately before it (the
   nearest name taking it), must be a vintage of a wine that name reaches; a price within six words after a
   name, in a sentence that says no bottle, must be a glass price of a wine that name reaches. A name two
   wines share ("Durban", the red and the Muscat) accepts the vintages and prices of both. A sentence that
   says the old figure is past (the same marks as the component lint) is history and passes; a record in a
   past section, the disputes, the tombstones and the sources are history and are not read. Each as
   "<list> <name>: glass-drift: <field> says <vintage|price> for <wine>". A report, held at 0. */
export const GLASS_DRIFT_SKIP = ['disputes', 'removed', 'history', 'sources', 'build', 'pack', 'menusReadOn', 'format', 'version'];
export function glassTable(house, isPast) {
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const fold = (s) => foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim();
	const GENERIC = new Set(['domaine', 'chateau', 'de', 'd', 'du', 'des', 'la', 'le', 'les', 'winery', 'vineyards', 'vineyard', 'estate', 'estates', 'wines', 'champagne', 'family', 'familia']);
	const price = (v) => { const m = String(v || '').match(/\$\s*(\d+(?:\.\d+)?)/); return m ? String(Number(m[1])) : ''; };
	const byKey = new Map();
	const add = (key, w) => {
		if (!key || key.length < 4) return;
		if (!byKey.has(key)) byKey.set(key, { key, wines: [], years: new Set(), prices: new Set() });
		const e = byKey.get(key);
		if (!e.wines.includes(w.name)) e.wines.push(w.name);
		for (const y of String(w.vintage || '').match(/\b(?:19|20)\d\d\b/g) || []) e.years.add(y);
		e.prices.add(price(w.glass));
	};
	for (const w of (house.wines || []).filter((x) => !past(x) && price(x.glass))) {
		const name = String(w.name || '').replace(/\([^)]*\)/g, ' ').replace(/\b(?:19|20)\d\d\b/g, ' ');
		add(fold(name), w);
		const prod = fold(String(w.producer || '').replace(/\([^)]*\)/g, ' ')).split(' ').filter((t) => t && !GENERIC.has(t));
		if (prod.length) add(prod.join(' '), w);
	}
	/* A name that also reaches a wine not poured by the glass (another Pierre Sparr, a Rare Brut bottle) may
	   carry that wine's vintage, so only a name every served wine it reaches pours by the glass is read. */
	const others = (house.wines || []).filter((x) => !past(x) && !price(x.glass)).map((x) => ' ' + fold(x.name) + ' ' + fold(String(x.producer || '').replace(/\([^)]*\)/g, ' ')) + ' ');
	return [...byKey.values()].filter((e) => !others.some((o) => o.includes(' ' + e.key + ' ')));
}
export function glassDriftProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const keyed = glassTable(house, isPast).map((e) => ({ ...e, toks: e.key.split(' ') }));
	if (!keyed.length) return out;
	const tok = (s) => foldName(String(s)).replace(/[^a-z0-9$.]+/g, ' ').replace(/\.(?!\d)/g, ' ').trim().split(/\s+/).filter(Boolean);
	const readSentence = (sentence, label, field) => {
		if (COMPONENT_PAST_MARK.test(sentence)) return;
		const t = tok(sentence);
		const hits = [];
		for (const e of keyed) for (let i = 0; i + e.toks.length <= t.length; i++) if (e.toks.every((x, j) => t[i + j] === x)) hits.push({ e, a: i, b: i + e.toks.length });
		if (!hits.length) return;
		const kept = hits.filter((h) => !hits.some((o) => o !== h && o.a <= h.a && o.b >= h.b && o.b - o.a > h.b - h.a));
		const bottle = /\b(?:bottles?|magnums?|half|large formats?)\b/i.test(sentence);
		const seen = new Set();
		t.forEach((x, i) => {
			const y = /^(?:19|20)\d\d$/.test(x) && !/^(?:january|february|march|april|may|june|july|august|september|october|november|december|in|since|from|until|by|of|after|before|around|founded|established|planted|bought|acquired|purchased)$/.test(t[i - 1] || '') ? x : '';
			const p = /^\$\d+(?:\.\d+)?$/.test(x) ? String(Number(x.slice(1))) : '';
			if (!y && !p) return;
			let best = null;
			for (const h of kept) {
				const after = i - h.b + 1;
				const before = h.a - i;
				const near = y ? (after >= 1 && after <= 5 ? after : before === 1 ? before + 0.5 : 0) : (after >= 1 && after <= 6 ? after : 0);
				if (near && (!best || near < best.near)) best = { h, near };
			}
			if (!best) return;
			const e = best.h.e;
			if (y && !e.years.has(y) && !seen.has(y + e.key)) { seen.add(y + e.key); out.push(`${label}: glass-drift: ${field} says ${y} for ${e.wines[0]}`); }
			if (p && !bottle && !e.prices.has(p) && !seen.has(p + e.key)) { seen.add(p + e.key); out.push(`${label}: glass-drift: ${field} says $${p} a glass for ${e.wines[0]}`); }
		});
	};
	const walk = (v, field, label) => {
		if (typeof v === 'string') { for (const sentence of v.split(/(?<=[.!?])\s+|\n+/)) if (sentence.trim()) readSentence(sentence, label, field); }
		else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${field}.${i}`, label));
		else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (k !== 'by' && k !== 'ts') walk(v[k], field ? `${field}.${k}` : k, label);
	};
	for (const list of Object.keys(house)) {
		if (GLASS_DRIFT_SKIP.includes(list) || !Array.isArray(house[list])) continue;
		for (const r of house[list]) {
			if (!r || typeof r !== 'object' || past(r)) continue;
			const label = `${list} ${r.name || r.title || r.term || r.question || r.id || ''}`.slice(0, 120);
			for (const k of Object.keys(r)) if (!['id', 'house', 'ts', 'kind', 'itemIds', 'items', 'tombstone'].includes(k)) walk(r[k], k, label);
		}
	}
	return out;
}
/* THE KEPT ANSWER LINT (lines 8): the staff answers under a record's kept field are his own notes, and
   he is the sommelier, so a served wine, dish or cocktail's kept answer that names the sommelier
   ("the", "our" or "a sommelier question"; word bounded, Unicode aware; a sommelier's bottle, the
   list's own category, is not read) defers to nobody but himself: code "defers". Stock, vintages, bins and
   house policy are the wine director's and are drawn as a lineup check in his voice. Each as
   "<list> <name>: defers: kept "<q>" names the sommelier; he is the sommelier". The recheck of the eighth edition
   adds the possessive ("the sommelier's call"), kept-age and kept-internal below. A report. */
export const KEPT_CODES = ['defers', 'kept-age', 'kept-internal'];
/* Singular only, and not before a capitalised name: "the sommelier Rajat Parr" is a job title in a
   history line and "master sommeliers" is a body of people; neither sends anyone to him. */
export const KEPT_DEFERS = /(?<!\p{L})[Ss]ommelier(?![\p{L}\u2019']|\s+\p{Lu})/u;
/* The possessive that hands him a decision of his own ("the sommelier's call", "choice", "assessment");
   "a sommelier's bottle", "the sommelier's pairing" and "a sommelier's white" are list categories. */
export const KEPT_DEFERS_OWN = /(?<!\p{L})[Ss]ommelier[\u2019']s\s+(?:call|choice|assessment|judg(?:e)?ment|decision|word|opinion)(?!\p{L})/u;
/* kept-age (lines 8, recheck): the age in words is read in his staff notes, "How do I pour it?", "How do I sell
   it?" and "What should I watch for?", Say lines included. "What do guests ask?" is left alone (the guest's own
   asked question may say an age) and so is "Tell me about it.", the card's tasting page. Same rule as the guest
   and spoken lines; the sentence is the unit. */
export const KEPT_AGE_SKIP = ['What do guests ask?', 'Tell me about it.'];
/* kept-internal (lines 8, recheck): "What do guests ask?" is the reply spoken to a guest, so it names no
   wine director and no lineup; the check is his own act. The staff notes may say both. */
export const KEPT_INTERNAL = /\b(?:wine director|lineup)\b/i;
export function keptProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	for (const [list, label] of [[house.wines, 'wines'], [house.dishes, 'dishes'], [house.cocktails, 'cocktails']]) {
		for (const r of list || []) {
			if (past(r) || !Array.isArray(r.kept)) continue;
			for (const n of r.kept) {
				if (!n || typeof n.a !== 'string') continue;
				if (KEPT_DEFERS.test(n.a) || KEPT_DEFERS_OWN.test(n.a)) out.push(`${label} ${r.name}: defers: kept "${n.q}" names the sommelier; he is the sommelier`);
				if (!KEPT_AGE_SKIP.includes(n.q)) for (const sentence of spokenSentences(n.a)) { const m = /\bvines?\b/i.test(sentence) ? null : (sentence.match(SPOKEN_RULES['age-in-words']) || [])[0]; if (m) out.push(`${label} ${r.name}: kept-age: kept "${n.q}" says "${m}"`); }
				if (n.q === 'What do guests ask?') { const m = n.a.match(KEPT_INTERNAL); if (m) out.push(`${label} ${r.name}: kept-internal: kept "${n.q}" names the ${m[0].toLowerCase()}, which is never said to a guest`); }
			}
		}
	}
	return out;
}
/* THE FIRST PICK LINT (corrections 0c, row 14): a served wine's first pick list is the served dishes whose
   pairing names it first (pairing.value.wineId). Two codes, each as "wines <name>: <code>: ...":
   first-pick-empty, the words "first pick" in the wine's why, profile, guest, serviceNote, kept answers or
   lines where that list is empty (a bottle tier is the value, classic or celebration bottle, never a first
   pick); and first-pick-split, the why or the lines naming a served dish the list does not hold, or the why
   and the forty-five naming different dishes (the why and the lines say the same first pick). A dish is
   named by its whole name, or by its name less the first or the last word when that leaves two words or more,
   and in a line only after "the", "your", "with", "for" or "have" (a flavour that shares a dish's name is no dish);
   the longest name is read first, so a dish whose name holds a shorter one is not read as both. A line may name
   the dish a why names without the words first pick (the printed dessert menu's pair, said as that). A report,
   as the other line lints are. */
export const FIRST_PICK_CODES = ['first-pick-empty', 'first-pick-split'];
export function firstPickProblems(house, isPast) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const kv = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	const fold = (s) => ' ' + foldName(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
	const served = (house.dishes || []).filter((d) => d && d.name && !past(d));
	const keysOf = (name) => {
		const w = fold(name).trim().split(' ').filter((x) => x && x !== 'the');
		const keys = new Set([' ' + w.join(' ') + ' ']);
		if (w.length >= 3) { keys.add(' ' + w.slice(1).join(' ') + ' '); keys.add(' ' + w.slice(0, -1).join(' ') + ' '); }
		return [...keys];
	};
	const named = served.map((d) => ({ d, keys: keysOf(d.name) }));
	const CUE = /(?:^| )(?:your|the|have|with|for|first pick for|first pick with) $/;
	/* The longest name is read first and its words are then blanked, so "New Orleans Shrimp & Grits" is
	   that dish alone and never also the Gulf Shrimp & Grits its last words would name. */
	const keyed = named.flatMap((n) => n.keys.map((k) => ({ id: n.d.id, k }))).sort((a, b) => b.k.length - a.k.length);
	const dishesIn = (text, listed = false) => {
		let f = fold(text);
		const ids = new Set();
		for (const { id, k } of keyed) {
			let at = f.indexOf(k);
			while (at >= 0) {
				if (listed || CUE.test(f.slice(0, at + 1))) { ids.add(id); f = f.slice(0, at + 1) + '#'.repeat(k.length - 2) + f.slice(at + k.length - 1); }
				at = f.indexOf(k, at + 1);
			}
		}
		return ids;
	};
	const FIRST = /\bfirst pick\b/i;
	for (const w of house.wines || []) {
		if (past(w)) continue;
		const at = `wines ${w.name}`;
		const picks = new Set(served.filter((d) => { const p = kv(d.pairing); return p && p.wineId === w.id; }).map((d) => d.id));
		const L = kv(w.lines) || {};
		const fields = [['why', kv(w.why)], ['profile', kv(w.profile)], ['guest', kv(w.guest)], ['serviceNote', w.serviceNote], ['lines.s10', L.s10], ['lines.s20', L.s20], ['lines.s45', L.s45], ['lines.sale', L.sale]];
		for (const n of w.kept || []) if (n && typeof n.a === 'string') fields.push([`kept "${n.q}"`, n.a]);
		if (!picks.size) {
			for (const [k, v] of fields) if (typeof v === 'string' && FIRST.test(v)) out.push(`${at}: first-pick-empty: ${k} says "first pick" but no served dish names this wine first`);
			continue;
		}
		const why = typeof kv(w.why) === 'string' ? kv(w.why) : '';
		const whyDishes = dishesIn(why, true);
		for (const id of whyDishes) if (FIRST.test(why) && !picks.has(id)) out.push(`${at}: first-pick-split: why names ${served.find((d) => d.id === id).name}, which does not have this wine first`);
		const s45 = typeof L.s45 === 'string' ? L.s45 : '';
		const lineDishes = dishesIn(s45);
		if (whyDishes.size && lineDishes.size && ![...whyDishes].some((id) => lineDishes.has(id))) out.push(`${at}: first-pick-split: why and lines.s45 name different dishes`);
		for (const k of ['s10', 's20', 's45']) {
			const ds = dishesIn(typeof L[k] === 'string' ? L[k] : '');
			if (ds.size && ![...ds].some((id) => picks.has(id) || (!FIRST.test(why) && whyDishes.has(id)))) out.push(`${at}: first-pick-split: lines.${k} names ${[...ds].map((id) => served.find((d) => d.id === id).name).join(', ')}, which does not have this wine first`);
		}
	}
	return out;
}
/* The counts by code, every code present (0 where nothing is found). */
export function spokenLineCounts(problems) {
	const out = Object.fromEntries(SPOKEN_CODES.map((c) => [c, 0]));
	for (const p of problems) { const c = (p.match(/: ([a-z-]+): /) || [])[1]; if (c in out) out[c]++; }
	return out;
}
/* THE FOUR KEYS (Wave 6). A served wine may carry keys { sweet, body, oak, fizz }, each from a fixed
   scale, set only where the card's own text says it plainly; a key the card is silent on is left out.
   The phrase each key rests on is kept beside the research, never in the pack's shown fields
   (research/wave6-keys.evidence.json, by wine id). Five codes, each as "wines <name>: <code>: ...":
   keys-scale (an unknown key or a value off the scale), keys-evidence (no phrase, or a phrase the card
   does not hold), keys-fizz (fizz against the kind of wine the card names), keys-sweet (dry where the
   spoken lines say sweet, or sweet where they say dry) and keys-past (a past wine carries keys). */
export const WINE_KEY_SCALES = { sweet: ['dry', 'off dry', 'sweet'], body: ['light', 'medium', 'full'], oak: ['none', 'some', 'marked'], fizz: ['still', 'sparkling'] };
export const KEYS_EVIDENCE = path.join(RESEARCH, 'wave6-keys.evidence.json');
const SPARKLING = /(?<!\p{L})(?:champagne|cr\u00e9mant|sparkling|cava|prosecco|franciacorta|spumante)(?!\p{L})/iu;
export function cardTexts(w) {
	const v = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
	return [w.name, w.section, w.style, v(w.profile), v(w.why), v(w.guest), ...Object.values(v(w.lines) || {}), ...(w.kept || []).map((n) => n && n.a)].filter((t) => typeof t === 'string' && t);
}
export function readKeysEvidence(file = KEYS_EVIDENCE) { return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).wines : {}; }
export function keysProblems(house, isPast, evidence = readKeysEvidence()) {
	const out = [];
	const past = typeof isPast === 'function' ? isPast : (r) => !!r && typeof r.section === 'string' && r.section.trim().indexOf('Past ') === 0;
	const fold = (s) => String(s).replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').toLowerCase();
	for (const w of house.wines || []) {
		if (!w || !w.keys) continue;
		const at = `wines ${w.name}`;
		if (past(w)) { out.push(`${at}: keys-past: a past wine carries no keys`); continue; }
		const card = cardTexts(w).map(fold);
		for (const [k, value] of Object.entries(w.keys)) {
			if (!WINE_KEY_SCALES[k] || !WINE_KEY_SCALES[k].includes(value)) { out.push(`${at}: keys-scale: ${k} "${value}" is off the scale`); continue; }
			const phrase = evidence[w.id] && evidence[w.id][k];
			if (typeof phrase !== 'string' || !phrase.trim()) out.push(`${at}: keys-evidence: ${k} has no evidence phrase`);
			else if (!card.some((t) => t.includes(fold(phrase)))) out.push(`${at}: keys-evidence: ${k} rests on "${phrase}", which the card does not say`);
		}
		/* Sparkling is what the name, the style or a sparkling grape list of the card says; a Champagne
		   region name inside Cognac's Fine Champagne is not. */
		const kind = [w.name, w.style, w.region].join(' ').replace(/fine champagne/gi, '');
		const sparkles = SPARKLING.test(kind);
		if (w.keys.fizz === 'still' && sparkles) out.push(`${at}: keys-fizz: still, where the card names a sparkling wine`);
		if (w.keys.fizz === 'sparkling' && !sparkles) out.push(`${at}: keys-fizz: sparkling, where the card names no sparkling wine`);
		const v = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : undefined);
		const spoken = [v(w.guest), ...Object.values(v(w.lines) || {})].filter((t) => typeof t === 'string').join(' ');
		if (w.keys.sweet === 'dry' && /(?<![\p{L}-])(?:(?:it is|it's|it\u2019s) (?:\p{L}+ly )?sweet(?=[.,;:!]| and)|a (?:\p{L}+ly )?sweet,? (?:\p{L}+,? )?(?:wine|white|red|port|sherry|sauternes|muscat|tokaji|riesling|champagne|madeira)(?![\p{L}-]))/iu.test(spoken)) out.push(`${at}: keys-sweet: dry, where the spoken lines say sweet`);
		if (w.keys.sweet === 'sweet' && /(?<![\p{L}-])(?:bone|very|fully) dry(?![\p{L}-])/iu.test(spoken)) out.push(`${at}: keys-sweet: sweet, where the spoken lines say dry`);
	}
	return out;
}
