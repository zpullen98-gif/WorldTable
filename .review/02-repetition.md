# 02. Repetition and tidiness

Review only, no source changed. Counts come from the scripts in `.review/scripts/` (run from the repo root, `WTREVIEW_OUT=<dir> python3 .review/scripts/rep_*.py`; they read `src/lib/data` and the Brennan's pack). Text likeness is TF-IDF cosine (cards, recipes) or shared 6-word runs (definitions). "Facts only one holds" is a heuristic (numbers and capitalised words), so it is a checklist for a person, not proof.

Rule for every cut below: one home tells it in full, the others link to it, any fact found only in a copy moves to the home first, and every id stays with its saved progress.

## Keep as it is

- No name is defined twice inside the Lexicon (797) or the Fieldbook (214), apart from one alias collision (Snapper). The 188 Cuisine entries all open with different paragraphs, and the 31 primers have 31 different ledes. The library has one repeated recipe name in 1,844.
- Most data boilerplate is not seen stacked on one screen. The Louisiana Oysters dish page, every disclosure open (5,942 words), says "lineup" 6 times and repeats only 3 sentences.
- One fact asked at two levels, or once as recall and once as a table scenario, is good practice (for example `cz-7gcuqf7q`, what to do when a guest wants firmer Hussarde eggs, beside the plain "how do the eggs come" card).

## Ranked findings

### 1. Two copies of one fact now disagree: the lessons teach the pre-13-December fish plate
The pack has `d-1bvercoh` **Pecan Redfish** (carrot emulsion, braised chicory, pecan chermoula, $41). Its service note says the lump crab, bordelaise and cauliflower purée are gone, "so no shellfish is printed now". Cuisine still teaches the "Pecan Gulf Fish" with Louisiana lump crab and pecan bordelaise in the present tense: **17 entries, 8 cards, 12 questions** (`cuisine/ch-brennans.json` entry `pecan-gulf-fish`, card `cz-76z0wqpo` under `amandine`, `cz-b747l14x`, `cz-a89m33cq`). Component card `c-rs1yzg72` asks "Does the Pecan Redfish still carry the earlier pecan bordelaise?" and answers "No". A learner can be dealt both in one week.
Related: "Gulf Fish en Papillote" (10 entries, 6 cards, 7 questions) is now **Redfish en Papillote** (`d-szzugxzi`); cards `cz-s0gxf2oc` and `cz-7zhhbu0e` still glaze **peaches** on the Rohan duck, which now carries brûléed satsuma (`tools/house/brennans/research/menu-2026-12-13-changes.json`).
Home: the pack's dish record. Change: rewrite these to the printed plate; keep the old plate's facts in the past tense ("until 13 December 2026"), as the past-plate pass of 20 December did; card ids stay. Extend that guard to renames and changed components, not only past dishes. **Fix first: it is wrong at the table, on an allergen.**

### 2. The same question dealt twice: Cuisine card and dish-component card
3,486 card fronts and backs compared (2,129 Cuisine, 957 component, 400 Floor Deck). **30 surplus cards have a front identical to another** (28 distinct fronts; 23 pair a component card with a Cuisine card; none has a word-for-word identical back).
Threshold, by reading samples: cosine 0.70 and up is the same fact every time I looked (86 pairs; **72 groups, 80 surplus cards**). 0.60 to 0.70 is mostly the same fact (142 pairs; with 0.70 up, 168 groups, 209 surplus). Below 0.60 siblings creep in (Burrata and Stracciatella, brown stock and fumet), so leave those.
Examples: "What is sauce Espagnole?" `cz-bxkl2371` = `c-zwi2qpnt`; frascarelli `cz-6qq8ai4u` = `c-u0fc01zl` (0.98); "green and yellow flecks in our turtle soup" `cz-t86qdj8x` = `c-ax79n81d`.
Home: the component card for a house fact (it is tied to the dish), the Cuisine card for a general culinary fact. Change: keep both ids, mark them as twins, deal one per fact in a sitting and let its grade count for both.

### 3. The same fact three to six times inside Cuisine
Across entries, not across levels. Poached Hussarde eggs: `cz-tvmthyh2`, `cz-p1dj1ppy`, `cz-nljrhlvo`, `c-zwc8buy9`. Nappe: `cz-gvtezf0r`, `cz-atselwyr`, `cz-pn2q3t18` (two have the same front), `cz-ddf36f27`. Past Jewels mignonette: `cz-jiukx1gm`, `cz-12tusxbq`, `cz-8ryub6d8`, `cz-l1msfh8e` (0.91). Café brûlot, tasso said aloud, Eggs Sardou at Antoine's and crawfish pies with rémoulade repeat likewise.
Questions (1,593): **96 pairs at 0.70 and up**, 174 at 0.50 to 0.70; 6 identical stems. Examples `cz-b9eevsgc` = `cz-0t3slo33`, `cz-7lhh0dck` = `cz-no37171x`.
Home: the entry for the subject (nappe in `finishing-a-sauce`, eggs in `eggs-hussarde`, tasso in `larder/tasso`). Change: in the other entry re-aim the card at what only that entry teaches, or twin it as in 2. Past-dish trivia (four Jewels mignonette cards) goes to "past" rounds only.

### 4. One subject with five to seven homes and no front door
3,043 records compared by name and alias: **396 names live in two or more places, 93 in three or more, 30 in four or more.** Confit has 7 (Lexicon, Fieldbook, Floor Deck, Cuisine, technique, component, house word); beurre blanc 6; hollandaise, andouille, tasso, gumbo 5.
Largest overlaps (names): Floor Deck and Fieldbook 113, component and house word 65, technique and standard 60 (these two are complements, keep), component and Fieldbook 54, Fieldbook and Lexicon 52. Apart from 5 and 6 below, the texts are in their own words.
Home, in order: Cuisine entry if one exists; else Lexicon for an ingredient; else Floor Deck for a menu word. Change: the others keep their one line and gain "Full lesson". **Move first:** in 218 of the 396 a shorter copy has a number or name the home lacks (`move_before_cut.tsv`, written by `rep_terms.py`, 280 rows): the Fieldbook alone ties andouille to the Christmas Cassoulet and Toulouse; the Fieldbook and Floor Deck beurre blanc notes hold "Loire Valley".

### 5. Technique pages print the Lexicon word for word
**80 of 112 technique definitions are verbatim Lexicon definitions** (48 distinct texts; the other 32 have none). The four frying pages (`churros`, `deep-frying`, `falafel`, `the-coat-before-the-fry-dredge-crumb-batter`) show the same essay. Home: the Lexicon. Change: technique page shows the first two sentences and "Read the full entry", then what is its own (good tells, faults, film, recipes). `lamination` and `confit` are the clearest.

### 6. The Fieldbook repeats the Floor Deck and the Lexicon
85 Fieldbook entries point at a Floor Deck card; 47 carry its `why` whole (39 names share long runs), for example `methods-boiled` = `fd_0025`, `meats-sweetbreads` = `fd_0054`, `cured-prosciutto` = `fd_0074`. 19 vegetables copy the Lexicon (`parsnip`, `broccolini`, `salsify`, about 0.8). The Fieldbook's own value is its guest, kitchen and compare lines. Change: lead with those three, fold the shared definition under a link to its home. Data may stay generated by reference.

### 7. Components that are two records for one thing
4 names twice: The espresso martini `c-z6msz1xz` / `c-y9d2pmzk`; Domaine Leflaive `c-ilbhcyzn` / `c-g2w2fpac`; Ridge `c-8ryuo2zp` / `c-wfsooc8w`; Duckhorn `c-4evonsyw` / `c-y3jec5zm`. Each pair is story plus "how to introduce", so both cards are useful but a list shows the name twice. Change: retitle the second "Domaine Leflaive: at the table"; merge the two espresso martini explanations into the longer one and point the other at it.

### 8. Boilerplate in the pack and in the decks' sources
67,852 distinct sentences of 7 words or more; 2,021 stored twice or more. Top: "Allergens: read the service note and confirm at lineup." x453; "Confirm at lineup that it is in stock." x139; the cellar-allergen sentence x109; "Ice bucket, half ice and half water." x56; "Ask the kitchen and confirm at lineup before..." x34; "Dietary questions go to the service note and the kitchen." x31. "At lineup" appears 1,349 times, "until November 2026" 403 times.
Change: say the standing rule once per screen (a single service-note line at the foot), wine service steps once on a "Pouring" page per glass type with a link, and replace the 403 dates with one "Past" badge where the screen already knows the item is past. Also stored twice, check on screen before touching: `wines.goesWith` = `wines.pairs` (119), `dishes.guest` = `dishes.s20` (35), component card back = `sayIt` (34), Fieldbook `kitchen` = Lexicon `prep` (8). Lowest priority where not both shown.

### 9. Regional twins in the recipe library
38 pairs at 0.70 and up; at 0.80, **18 families, 41 recipes**: Blueberry Buckle (NH, MN, MI: `blueberry-buckle`, `minnesota-blueberry-buckle`, `michigan-wild-blueberry-buckle`), Fried Pies (AR, KS, OK), Pecan Pie (GA, TX, OK), Brunswick Stew (NC, GA, AL), Indian and Navajo Taco. 117 identical steps. Keep every recipe and id (they are the state collections); add one line, "Same method as X; here the difference is ...", and fold the twins in search results. `bun-thit-nuong-vietnamese` and `bun-thit-nuong-lunch-atlas` share a name: rename the second's display "Bún Thịt Nướng bowl" and cross-link. Cook at home: 178 of 400 titles match a library recipe and all those carry `libraryRef`, so that link is already right.

### 10. One word, several spellings
| What | Counts | Make it |
|---|---|---|
| colour / color | 1,072 / 577 | British in the house's prose (Cuisine and kitchen already are); the pack, Lexicon, Floor Deck and plates are American |
| flavour / flavor | 753 / 1,539 | same |
| chile, chili, chilli, chillies | 937, 450, 797, 443; the pack mixes chili 172 and chilli 79; Cuisine uses chilli | chilli, except names (chili con carne, chiles rellenos, printed menu words) |
| yoghurt / yogurt; mould / mold; caramelise / caramelize | 225 / 122; 156 / 151; 155 / 138 | British |
| 100°C (212°F) / 100 C (212 F) / °F first | 572 / 94 (Lexicon 55, recipes 29, deck 6) / 1,326 (all Cook at home) | one form, "100°C (212°F)"; add the degree sign to the 94 |
| puree 167, jalapeno 33, remoulade 18, saute 15, creme 16, bechamel 5, pate 5, bearnaise 4 | against the accented form | accent them (`fd_0093` Bearnaise, `fd_0134` remoulade, Lexicon `black-trumpet`, `chanterelle` "saute") |
| courtbouillon / court-bouillon | 47 / 56 | not a slip if one is the Creole dish and one the poaching liquid; check each |
| po-boy / po' boy | 40 / 12 | po-boy |

Creole, Cajun and "holy trinity" are already consistent. Spelling changes must not touch ids, slugs or search aliases.

## Order of work
1. Finding 1 (content that is wrong now). 2. Twins for cards (2, 3). 3. "Full lesson" links with the move-first sheet (4, 5, 6). 4. Spelling sweep (10). 5. Boilerplate and recipe notes (8, 9, 7).

## Not checked
Whether each data-level duplicate in finding 8 renders twice (only one dish page was walked); questions against cards (a question that `teaches` a card is by design); Cook at home's 400 lessons against Cuisine for repeated teaching paragraphs.
