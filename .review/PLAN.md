# The plan for The World Table

Written 29 December 2026 from reviews 01 to 04, after checking what this plan leans on against the data and the built pages. No source changed.

## 1. What the Table is now, and what it should be

**Now.** An excellent library with a weak front path. The teaching is strong: 188 Cuisine entries, 400 Cook at home lessons and a complete house pack, with very few errors found. The learner meets it in the wrong order. A new card asks for a line never read. The level page offers 214 terms and the house's file buttons before a lesson. Hollandaise is taught a chapter and a level ahead of how an emulsion holds. Christmas Eve is still in the house tabs five days late, and Cuisine teaches a crab plate that has had no crab since 13 December. The best twenty minutes of study are there, but the learner has to know where to look.

**Should be.** One path for one sommelier with a phone: *read a little, say it, be asked it, cook it or serve it, meet it again when it is due.* Every idea has one full home and short pointers to it. Tonight's facts are right tonight. New Orleans is the deepest shelf, French classics stand behind it, and the rest of the world stays as reference.

**Keep:** the one-screen Home, the four level names, the five tabs and the look; lines first on a dish card; Due today and Quick quiz atop Practise; the Cuisine entry footer (flash, quiz, next); "Study the misses"; Cook at home as it is; the sauce families, roux ladder, larder and history chapters; the later French and Basque recipes as the model for any rewrite.

## 2. The target path of learning

1. **Home**: the level, one due line, one search box.
2. **Level page**, in this order: search; Due today; Next reading; Practise it (Quick quiz); Cook it (next 3 of 25); then closed groups. A review day with nothing due starts at Next reading.
3. **Next reading** follows one authored list of entries that already exist. Commis: mise en place, knife cuts, heat and the pan, seasoning, white stock, roux, the trinity, the roux ladder, the idea of the mother sauces, béchamel, how emulsions hold, hollandaise, béarnaise, mayonnaise, beurre blanc, clarified and brown butter, marchand de vin (stock explained in two lines, linked), gumbo, Creole sauce, then the Gulf larder, eggs, the old houses. Chef de Partie opens with brown stock, fumet, velouté, espagnole, demi-glace.
4. **Every lesson ends the same way**: flash it, quiz it, say it or cook it, next.
5. **New cards** show the answer first, then ask from the front at the next meeting.
6. **Before service**: Brennan's, section, dish: lines, pour, five parts, confirm at lineup. Everything else is closed below.

## 3. The claims checked

| # | Claim | Result |
|---|---|---|
| 1 | Cuisine teaches the old Pecan Gulf Fish: 17 entries, 8 cards, 12 questions | **Holds**, exact (by dish name or "pecan bordelaise"). The Fieldbook also names the old dish 3 times |
| 2 | "Gulf Fish en Papillote": 10 entries, 6 cards, 7 questions | **Holds.** The old name also stands 35 times in the pack; read each, some are history |
| 3 | Rohan duck still has peaches | **Holds**, in `cane-syrup`, `brennans-menu-by-method`, `roast-and-baste` |
| 4 | Two of those ids are cards | **Corrected**: `cz-7zhhbu0e` and `cz-8ryub6d8` are questions |
| 5 | Christmas Eve still live, and a way to retire it exists | **Holds**: 12 dishes, tab, meal chip, level chip. The staged entry needs its tombstone, on edition 27 December 20:00 UTC |
| 6 | First card of day one asks for recall ("Baked Apple") | **Holds**, dealt in the browser |
| 7 | Level page order, admin buttons, 25 rows, search low | **Holds**: 4,487 px, search after row 25 |
| 8 | Search misses "chiffonade" and Cuisine | **Holds** |
| 9 | Stock, espagnole and emulsions sit above the sauces that need them | **Holds**. White stock, brown stock, fumet and `breaking-and-rescuing` are Chef de Partie; hollandaise, béarnaise, mayonnaise, beurre blanc, marchand de vin are Commis |
| 10 | No stock, velouté or mayonnaise technique | **Holds**; choux, flambé, building an emulsion do exist |
| 11 | Practise 11.3 screens and 96 doors; Quizzes 20 doors | **Holds** |
| 12 | Page lengths (producers 748, recipes 562, lexicon 260 screens) | **Holds** |
| 13 | Dish card 18.5 screens, watch-outs at 13 | **Holds** |
| 14 | 80 of 112 technique definitions are the Lexicon's | **Holds** |
| 15 | 30 surplus identical card fronts; 72 twin groups at 0.70 | **Holds** on re-running the script (86 pairs) |
| 16 | "Card time misleads: 433 recipes; 190 overnight" | **Overstated.** The figure means active minutes, and 189 of 198 overnight recipes already print "plus overnight" on their card. The real fault: the recipe page shows a bare "1 h 50 m" with no word "active". A label, not 433 corrections |
| 17 | Red beans: no soak, boil or salt | **Partly corrected**: the ingredient line says "soaked". Missing are discarding the soak water, the hard boil and salt. `rice-and-peas`, `lobio`, `ghormeh-sabzi`, `ash-e-reshteh` also lack the boil; two more need a look at the bean |
| 18 | Foster, king cake 1872, baked beans, cassoulet, coq au vin, crawfish boil | **Hold** as quoted; the text was read. External facts rest on review 04's sources and are checked again when written |
| 19 | Canon gaps "absent everywhere" | **Mostly holds** on a full-text search of every file, cards included. Corrections: brandade, aligot, cochon de lait and lagniappe are words in French for the table; Clemenceau, daube glacée, calas and Marguery have a sentence or more to move. "Carnival" is met in Cuisine history. **Missed by review 03:** no cheese soufflé, no chicken fricassée, no entry on the Sicilian kitchen of the city |
| 20 | "928 films name a living cook" | **Reframed**: these are credits on links, on all 1,844 recipes. See question 3 |

**Conflicts settled.** (a) *Home of an idea*: review 01 and 02 agree on Cuisine first; then Lexicon for an ingredient, Floor Deck for a menu word. The Fieldbook keeps its guest, kitchen and compare lines. The house pack owns every house fact. (b) *Marchand de vin*: keep it Commis, since Eggs Hussarde needs it, and open it with two linked lines on stock. (c) *Quick rewrite or link for the short recipes*: link where a full lesson exists, rewrite where none does. (d) *New dishes*: review 03 put some in Cook at home; it is full at 25 a meal a level, so all go in the library.

**Three limits that shape the work**
- The 970 archive recipes, which include all 20 Cajun, Creole and New Orleans ones and `coq-au-vin`, are sealed. A correction goes in `raw/R.json` with a written record in `tools/authored-divergences.json` (print it, never hand-write it). The number of steps and ingredient lines may not change, so rewrite inside the existing lines. `cassoulet-de-toulouse` and later recipes are edited freely in `recipes-supplement.mjs`.
- The install measures 4.178 MB against a 4.5 MB cap: 0.32 MB left. The canon below costs about 0.17 MB (2.3 KB a recipe, 4.3 KB an entry). It fits; measure after each edition.
- Every new Cuisine entry needs 300 to 750 words, 8 to 12 cards and 6 to 10 questions, so small items are grouped into family entries.

## 4. The editions, most useful first

**How each run works.** Five agents, one at a time: author; second author or builder; checker who did not write it (facts against two publishers, repeats, house rules); test and phone walk at 390 by 844; publisher.
**Gates every time ("the usual gates"):** `npm run build:data`, `verify:data`, `check`, `npm test`, `build:pages`, `verify:build` (cap), the Playwright specs for the pages touched, then the rebuilt copy into `table/` with `inject-shared --from` and `check-all` in the site repo. A pack edition also mirrors `shared/packs/` and passes check-pack.
**Ids every time:** none typed, renamed or reused. Cuisine ids come from the ledger by stem; recipe slugs from an unchanged name. A guard test compares the full id lists before and after: additions only.

### Edition 1. Right at the table (pack and Cuisine facts)
- **Changes:** (a) merge the staged `xmas-past` entry: 12 dishes move to "Past Christmas Eve 2026", the tab, meal and chips go, and joined notes turn past tense. (b) Teach Pecan Redfish as printed: 17 entries, 8 cards, 12 questions. (c) Redfish en Papillote: 10 entries, 6 cards, 7 questions. (d) Satsuma on the duck in 3 entries, `cz-s0gxf2oc`, `cz-7zhhbu0e`. (e) The 3 Fieldbook lines. Keep Agnolotti del Plin, Lamb Shank en Croûte, Cherries Jubilee and The Snickers served. The staged entry's note that Bananas Foster and Turtle Soup go back to everyday wording comes with it.
- **Moved, not lost:** old plates into the past tense, dated "until 13 December 2026"; the crab, bordelaise and purée facts into a "Past plate" entry (the contract already has the form). The slug `pecan-gulf-fish` stays, only its title and body change.
- **Files:** `_staging/xmas-past.overrides.json` into `overrides.json`, `build-brennans.mjs`; `tools/derive/cuisine/{brennans,larder,mother-sauces,butter-emulsions,methods,old-houses,kitchen-french,foundations,safety}.json`; the Fieldbook staging. Routes `/menu`, `/level`, `/cuisine`.
- **Tests:** `brennans-holiday-past`, `brennans-pack`, `study-tastings`, `study-fixed-price`, `thanksgiving.spec`, `cuisine.spec`. **Add:** a guard that no lesson says in the present tense a dish or main component the pack no longer serves, names included.
- **Effort** medium. **Risk** medium: pinned counts move. A grade already given on a rewritten card stays; its next showing teaches the new plate. Do this first: the old lesson puts shellfish on a live plate that no longer prints any.

### Edition 2. Safe and true recipes
- **Changes:** hard boil, fresh water and salt in `red-beans-and-rice`, `rice-and-peas`, `lobio`, `ghormeh-sabzi`, `ash-e-reshteh`; decide `habichuelas-guisadas-con-auyama` and `nevada-basque-chorizo-and-beans`. `cassoulet-de-toulouse` (sausages raw and cold until they go in; remove the stray mince), `coq-au-vin` (reduction in the step, doneness cue), `backyard-crawfish-boil` (discard the dead), `lapin-a-la-moutarde` (one rabbit rule, one home), `bananas-foster`, `king-cake`, `boston-baked-beans`, `bulgogi` (find a second source or leave), the clarified butter row (200 to 250°C, as its own prose says). Raw-egg line on about 7 recipes, hot-oil line on about 40, written once and shown by rule.
- **Also:** the recipe page and card say "Active 1 h 50 m" and "plus overnight" together; correct the few active figures that are plainly wrong (list from review 04, read by hand). Remove "Tempering a custard" from recipes with no custard (about 21) by the tagging rule.
- **Files:** `raw/R.json`, `tools/authored-divergences.json`, `tools/derive/recipes-supplement.mjs`, `films.mjs` or `technique-films.mjs`, `butter-emulsions.json`, `RecipeCard.svelte`, `RecipeDetailView.svelte`. Nothing is moved; a removed myth is replaced by the true reason.
- **Tests:** `verify:data` (its divergence records), `advance.test`, recipe, print and parity specs. **Add:** a gate that a dried red kidney bean recipe states a hard boil.
- **Effort** medium. **Risk** low.

### Edition 3. The path
- **Changes:** (a) a never-seen card opens on its answer, marked "New: read it, say it", and is recorded as met only at the next showing from the front. (b) The level page in the order of section 2; 3 dishes, "All 25" closed; the house's Switch, New house, Import, Export and Rename move to More with their addresses kept; 12 section chips become the one Brennan's door. (c) "Next reading" list of about 24 Commis steps and one for each higher level, data only, pointing at existing entry ids. (d) White stock and "How emulsions hold" become Commis; the emulsion entry goes first in its chapter; marchand de vin gains its two lines. (e) Home shows "4 due, 10 new". (f) "Brennan's: N learnt" beside the level figure.
- **Files:** `today.ts`, `DeckFrame.svelte`, `flashcards/+page.svelte`, `level/[n]/+page.svelte`, `more/+page.svelte`, `Home.svelte`, `tools/cuisine/roster.json`, `tools/derive/cuisine/{foundations,butter-emulsions,mother-sauces}.json`, one new `reading-path.json`.
- **Progress:** a level is not part of an id, so nothing is lost. Cards move with their entries, so the Commis and Chef de Partie counts change; say so in the release note.
- **Tests:** `today.test`, `levels.spec`, `consolidation.spec` 12, 17, 21, 22, 23 (the pinned order is changed on purpose), `navigation.test`. **Add:** a fresh device never sees a front first; every path step resolves, and none rests on a later one.
- **Effort** large. **Risk** medium: owner-pinned screens move, and saved runs must reopen.

### Edition 4. The canon: the New Orleans table
- **12 library recipes** (chapter New Orleans): Calas; Daube Glacée; Oysters en Brochette; Chicken Clemenceau; New Orleans Chicken Bonne Femme; Crabmeat Ravigote (with maison beside it); Oyster Patties; Creole Oyster Dressing; Stuffed Mirliton; Stuffed Artichoke; Oyster and Artichoke Soup; Oyster Loaf.
- **5 Cuisine entries:** *The New Orleans year* (Twelfth Night, Carnival, Lent and its Fridays, St. Joseph's altar, Holy Thursday greens, crawfish and oyster seasons; Réveillon links to its Fieldbook entry); *The other oysters* (en brochette, Foch, patties, each against Rockefeller and Bienville); *Old house chicken* (Clemenceau against bonne femme); *Street food and sweets* (oyster loaf or la médiatrice, calas, sno-ball, lagniappe, with Roman candy, huckabuck and nectar as rows); *The Sicilian kitchen of New Orleans* (red gravy, stuffed artichoke, muffuletta, olive salad).
- **Moved in:** the sentences on calas (`beignets`), daube glacée (`braise-and-daube`), snowballs (`louisiana-hot-sauces`), Clemenceau, crabmeat maison and Marguery stay as one line each with a link. Trout Marguery gets a full paragraph in `trout-at-galatoires`.
- **Also:** retag nothing, but show the ten New Orleans dishes filed under Cajun & Creole on the New Orleans page too (Muffuletta, Beignets, Bananas Foster and the like) by a cross-list, slugs unchanged.
- **Files:** `recipes-supplement.mjs`, `tools/cuisine/roster.json`, `tools/derive/cuisine/{old-houses,history}.json`, ledger (`--mint`), `chapter/[slug]`.
- **Tests:** the usual gates; diet and tagging gates; two sources a fact; a displacement check. **Effort** large. **Risk** low, all additive.

### Edition 5. The dish card, before service
- **Changes:** order: lines, pour, five parts, To confirm at lineup, service note; then closed groups with counts (finished table and folios, more on the pairing and bottles, made of, compare, Go deeper, on the floor, videos, other rooms), and a jump row. Open height from 18.5 screens to about 4. The standing allergen and "at lineup" sentence prints once a screen. The house's tabs and chips fold so that the first dish is on the first screen.
- **Files:** `StudyCard.svelte`, `StudyMenu.svelte`, `menu/+page.svelte`. Pack text is not edited. Nothing is removed; every disclosure keeps its anchor.
- **Tests:** `study.spec` (its order pins, allergen eyebrow and 45-second bounds), `study-components`, `study-bottles`, `study-videos`, `brennans.spec`. **Effort** medium. **Risk** medium: many specs pin this card.

### Edition 6. The canon: country Louisiana, and one word in two kitchens
- **10 library recipes** (chapter Cajun & Creole): Crawfish Bisque; Maque Choux; Crawfish Pie; Natchitoches Meat Pies; Frog Legs Meunière; Couche-Couche; Tarte à la Bouillie; Gâteau de Sirop; Candied Yams; Stuffed Crab.
- **5 Cuisine entries:** *Cochon de lait and the boucherie* (ponce, cracklins, hog's head cheese; links to `boudin`, `tasso`); *Chaurice, pickled pork and the seasoning meats*; *Crawfish bisque*; *Maque choux and Louisiana corn*; *Same word, two kitchens* (bisque, daube, grillade, étouffée, mirliton, shallot, boudin; the already-taught pairs as links).
- **1 Lexicon term:** choupique caviar.
- **Moved in:** the meat pie facts now only inside `past-crawfish-meat-pies` and `crawfish`; the boucherie lines in `grillades`, `tasso` and `boudin` stay as links.
- **Files and tests** as Edition 4, with `larder.json`, `creole-cajun.json`, `kitchen-french.json`, `lexicon-supplement.mjs` and a level placement for the term. **Effort** large. **Risk** low.

### Edition 7. The canon: French savoury
- **16 library recipes** (chapter French): Navarin Printanier; Brandade de Morue; Aligot; Coquilles Saint-Jacques; Canard à l'Orange; Homard Thermidor; Sole Bonne Femme; Steak Diane; Poule au Pot; Tripes à la Mode de Caen; Tartiflette; Vichyssoise; Hachis Parmentier; Poulet Chasseur; Fricassée de Poulet à l'Ancienne; Soufflé au Fromage.
- **6 Lexicon cheeses:** Pont-l'Évêque, Livarot, Cantal (with Salers), Saint-Nectaire, Bleu d'Auvergne, Fourme d'Ambert, linked from the great cheeses plate and the cheese terms.
- Must teach, from review 03: navarin against blanquette; desalting; the aligot ribbon; gratin against dry sear; bigarade and gastrique; the flambé order; New Orleans bonne femme against sole bonne femme. The 2 French word-list items (brandade, aligot) gain a link.
- **Files:** `recipes-supplement.mjs`, `lexicon-supplement.mjs`, `tools/derive/levels/lexicon.json`. **Tests** as Edition 4. **Effort** large. **Risk** low.

### Edition 8. The canon: families, pastry and the old names
- **8 Cuisine entries:** *The potato family* (duchesse, dauphine, lyonnaise, Anna, sarladaise, soufflé, purée); *Puff cases* (vol-au-vent, bouchée à la reine, patty shell, pithiviers); *The cold kitchen* (aspic, chaud-froid, galantine against ballotine); *Three tart doughs* (brisée, sucrée, sablée); *Escoffier's sweets and the soaked cakes* (Melba, Belle Hélène, savarin against baba); *Lobster by name* (thermidor, Newburg, américaine); *Regional French bakes and sweets* (far breton, tropézienne, fougasse, ficelle, pain aux raisins, socca, calissons, religieuse); *Old house names* (Roffignac, Ohan, Suzette, Yvonne, Rochambeau, Pontalba, Eggs St. Charles, Godchaux and sensation salads; Spinach Madeleine as Baton Rouge's).
- Truite au bleu goes in `court-bouillon-and-nage` as a paragraph. No other nice-to-have gets its own home.
- **Files:** `tools/derive/cuisine/{methods,pastry,larder,old-houses,kitchen-french,foundations}.json`, roster, ledger. **Tests** as Edition 4. **Effort** large. **Risk** low; check the cap before the last two.

**Canon totals:** 38 recipes, 18 Cuisine entries (about 180 cards and 140 questions), 7 Lexicon terms. That covers all 25 must-haves and all 43 should-haves, the best of the nice list, and the three gaps review 03 missed.

### Edition 9. One Practise, one search, one name
- **Changes:** `/quizzes` keeps its address and rounds but its 20 doors fold into Practise; every group closes under a one-line count, the level's group second. One search on Home and the level page that adds the 188 Cuisine entries (206 by then) and 400 Cook at home dishes, reads summaries as well as names, and lists the fullest home first. One name each: Cuisine; Kitchen Fieldbook; Lessons; Finished dishes; one Plates row. The six journeys show on Library and at their level. Technique pages and the 27 service modules gain "flash it, quiz it, next". Closed groups on producers (with a find box), Lexicon, Fieldbook, technique and primer; recipes drawn a chapter at a time.
- **Files:** `flashcards`, `quizzes`, `library`, `lexicon`, `foundations`, `technique`, `service` routes, `practise-rows.ts`, `search.ts`, `deck-search.ts`. **Tests:** consolidation chains 1 to 10 (old addresses land), `filters`, `lexicon-deck`, `producers`, `parity`, a11y. The recipe grid is a stated convention (all 970 cards drawn, for find-in-page and print), so draw every chapter on "Show all" and keep print whole. **Effort** large; split search from the page work if a run overruns. **Risk** medium.

### Edition 10. One card a fact
- **Changes:** a `card-twins.json` of the 72 groups at 0.70 and up (80 surplus cards), read by a person; one of a group dealt in a sitting; a grade is written once and read for all. Then judge the 142 pairs from 0.60 to 0.70. For 96 question pairs, re-aim the copy at what only its own entry teaches. Past-plate cards leave Commis decks for a "past" round. Four component names said twice are retitled ("Domaine Leflaive: at the table").
- **Nothing deleted:** both ids stay, and each keeps its own marks; reading them together is a fold at read time.
- **Files:** `today.ts`, `cuisine.ts`, `house-drills.ts`, new map with a build gate that every id is real. The House engine is ported to the other apps, so the fold stays on the Table's side. **Tests:** today, quick-quiz, cuisine tests; **add** "no two twins in one run". **Effort** medium. **Risk** medium.

### Edition 11. One home an idea
- **Changes:** for the 93 names in three or more homes: name the home, add "Full lesson" to the others, first moving facts from the 218-name move sheet (280 rows, `move_before_cut.tsv` from `rep_terms.py`). 80 technique pages show two Lexicon sentences and a link; 47 Fieldbook entries lead with guest, kitchen and compare lines and fold the shared definition. The 115 to 121 Fieldbook entries with Thanksgiving or Christmas lines move those lines under a closed "Past menus" part.
- **Files:** `technique/[slug]`, `foundations`, `tools/foundations` staging, a small `full-lesson.json`. **Tests:** Fieldbook checks, `reference-learning-flow.spec`; **add** a gate that each move-sheet fact is in its home. **Effort** large, in two runs (93 names, then the 303 with two homes). **Risk** low.

### Edition 12. The short recipes, then the tidy
- **Changes:** (a) the 20 Louisiana recipes. Eight have a Cook at home lesson by the same method (gumbo, red beans, étouffée with crawfish, blackened redfish, beignets, Foster, barbecue shrimp, grillades): fix measures and cues and put "Full lesson" at the top. Rewrite jambalaya, dirty rice, shrimp Creole, the shrimp po'boy, muffuletta, Rockefeller, crawfish boil, yakamein, gumbo z'herbes, pralines and king cake inside their existing lines; sazerac needs only a check. Then the other French short ones, then the rest of the 401 stubs, 40 a run, only if wanted. (b) 18 regional twin families gain a "same method as" line. (c) One spelling and one temperature form in prose; names, printed menu words, ids and search aliases untouched. (d) Quiz distractors that can be struck unread: start with the four named in review 04, then a pass over Commis.
- **Files:** `raw/R.json` with a record each, `recipes-supplement.mjs`, `lexicon-supplement.mjs`, the pack only at its next edition. **Tests:** `verify:data`, search tests (old spellings must still find). **Effort** large, repeatable. **Risk** low, but wide diffs: one kind of change a commit.

## 5. What this plan does not claim

Two weeks' use has not been watched; ladder dates were not walked with a moved clock (add that test in Edition 3). Recipes outside the French, Louisiana and Basque chapters were sampled, not read. New canon facts are not yet sourced: each edition finds two publishers before writing.

## 6. Four questions for the owner

1. **What menu follows Christmas Eve?** The Table holds only one line, its year unconfirmed: New Year's Eve à la carte, dinner 6 to 10. *Recommendation:* retire Christmas Eve now, and send any New Year page, which would take the freed tab.
2. **Where should the 38 new dishes live, since Cook at home is full at 25?** *Recommendation:* the library, in full, with a "Louisiana and French" cook list on the level pages. Keep the 400 as they are.
3. **Does "no living person named" cover the film credits and the yakamein cook's trade name?** *Recommendation:* keep credits on film links, since they say whose film it is, and take the name out of the yakamein note.
4. **British or American spelling throughout?** *Recommendation:* British in every sentence the house writes, printed menu words as printed; chilli for the pepper, except in names of dishes.
