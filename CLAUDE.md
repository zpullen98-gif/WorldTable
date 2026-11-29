# The World Table

## Personal use only, 2 November 2026

The owner's rule: Outside Of Time, the World Table with it, is the owner's own
study tool, never sold and used by the owner alone. It carries no privacy
policy, terms, pricing page, legal footer, disclaimer, paywall, subscription,
account or permission gating, and none may be added, whatever the reason given.
The Table's Privacy and Terms links left its footer and More page in 3ab600b.

## A second holiday menu and its day after, 29 November 2026

The Thanksgiving routes carry a second fixed price menu as they stand (the
Christmas Eve Menu of 24 December 2026 beside the Thanksgiving Day menu already
filed as past): nothing in them names a day. Two things were added before the
edition that uses them, and the shipped house still builds to the same bytes.
A lineup ask may say `until`, the name of the fixed price menu its question is
about; the key is the builder's alone. And the op `past` on a fixed price menu
filed with `tasting:+` is the whole day after in one entry, value
`{ tombstone, section, left, sidesLeft?, joined? }`: the menu retires under the
tombstone; every dish filed with `fixedPriceOn` naming it moves to `section`
(a name `isPast` reads) and gains `left` under `LEFT_Q` (engine.mjs, "Why did
it leave the menu?"), `{course}` read as "five appetizers"; its sides move to
`section` and ` sides` with `sidesLeft`; a dish the house serves anyway loses
the menu's meal and, when `joined` names it, has its note of the day replaced
where it stands by the past tense one; the meal leaves `house.meals`; and each
ask that says `until` the menu, and each ask or scenario whose items are all
dishes moved here, is left out with its id in `house.removed` under the same
tombstone. A mix-up stays: the engine deals none with a past side. A staged dry
build may file a menu and file it as past in one run, the menu's id minted in
memory. `brennans-holiday-past.test.ts` covers both, the refusals included.
The Thanksgiving Day menu was filed as past by hand, in 74 entries; the next
day's menu takes one, written beside the menu while its facts are fresh
(`_staging/xmas-past.overrides.json`). A meal is added where it stands: op
`add` with field `meals` on `house` (value `{ name, days, hours }`) or on a
dish or a drink (value the meal's name) appends one and refuses one already
there, so the night's chunk never restates a list another chunk of the same
edition edits (the everyday hours), whatever order they merge in.

## The fixed price menu and the pours, 22 November 2026

The builder's routes for the Thanksgiving edition, added before the edition
that uses them: the shipped house still builds to the same bytes. A fixed
price menu is one more record among the tastings, filed whole by an add on
`tasting:+` with `fixedPrice`: every course a choice, one printed line a
dish in the dishes' order (the sheet's own name and words, so a dish the house
already serves joins under the sheet's wording with no second record). A new
dish it serves files with `fixedPriceOn` (no price, no price ask); a wine
poured only with a tasting files with `tastingPour` (no price, its pours, an
empty vintage where the page prints none). The op `pours` on a tasting writes
every course's pour from one table, each row held verbatim to a page, and puts
the sheet's words on the wine under `SHEET_Q`. The op `answer` on the house
retires a lineup ask a newer page answers, and `retire` now takes a menu
filed with `tasting:+`, so the day's menu leaves by three appended entries.

`engine.mjs menuProblems` is fatal in the builder, validate-pack and
check-pack: nothing served without a price, a menu that prices it or an ask
for the price, and no wine without a vintage unasked. `isSidesSection` names
the sections that carry no pairing: `Sides` and any section ending ` sides`.
None of the three route keys reaches the pack: a wing knows the menu by its
meal. `brennans-fixed-price.test.ts` covers the routes, the refusals and the
re-file as past. The edition's own counts (`countProblems`, `MENU_WINES`)
move in the commit that merges its staged chunks, never before.

## The Professional Pass, 27 October 2026

`teaching-folios-professional-pass.ts` adds four readiness studies and sixteen
views: mise-to-pass, thermometer-placement, allergy-handoff and foster-readiness.
The companion collection now totals 34 studies and 135 views in five groups.
Seven exact Cuisine lesson joins also reach their revealed cards; the Foster
study joins Brennan's `d-w6h1p19m`. No card or progress identities changed.
The Cuisine validator reads all five folio manifests. Run both data derivations.

Images are versioned, lazy and outside the core precache. `docs/teaching-
professional-pass-*` records prompts, master hashes, primary reading and review.
The thermometer image was corrected to show insertion into intact food.
Use the readable keys: the images do not establish temperature, allergy
accommodation, actual house plating or a complete flambé operating procedure.
`professional-pass-studies.spec.ts` covers mobile day/night focus, recall and
lesson/card navigation. `teaching-folios.test.ts` checks assets and exact joins.

## Brennan's answer learning, 26 October 2026

`house-answer-reading.ts` builds answer-side readings from exact house records
and person-kept marks; `AnswerReading.svelte` displays the closed Learn why
disclosure. Menu quizzes, Today's Quick quiz and the house/fall flashcards
share it. Cuisine's MC, ordering and matching rounds link to their exact
full entries immediately after reveal. Reading never grades another attempt.
Menu and Quick quiz snapshots preserve answered state and the open reading
when a learner follows a link and returns. The older dish generator excludes
ambiguous description/ingredient questions and draws distinct names without
an unbounded resampling loop. Keep question, dish and card identities stable.

Run `house-answer-reading.test.ts`, `menu-quiz.test.ts` and the eleven browser
walks in `tests/house-answer-reading.spec.ts` for these flows. The cross-app
review is recorded in `docs/brennans-quiz-review-2026-10-26.txt`.

## Cook's Eye, second collection, 23 October 2026

`teaching-folios-prep-to-pass.ts` adds six studies and 27 views to the existing
Cook's Eye group: blanching, coatings, sugar, choux, panisse/grits/polenta and
beurre blanc. The companion total is now 30 studies and 119 views. Exact Floor
Deck and Cuisine joins carry them into revealed study answers and readings.
Cuisine's folio validator reads this fourth manifest too. Source-backed keys,
prompts, image review and editorial changes are in `docs/teaching-prep-to-pass-*`
and `docs/culinary-prep-to-pass-corrections.txt`.

Run both data derivations after edits. Existing course/card/dish IDs and grades
remain intact. `prep-to-pass-editorial.test.ts` covers the corrected technique
claims; `prep-to-pass-studies.spec.ts` covers the new art's study flow and offline
behaviour. Image assets remain versioned, lazy and outside the core precache.

## Connected visual training and the Cook's Eye, 23 October 2026

Six studies in `teaching-folios-cooks-eye.ts` cover brown butter, custards,
meringue, puff pastry, braise/confit/render and agnolotti shaping. `TeachingFolio`
accepts validated normalised focus rectangles and optional Observe/Explain/Apply
questions. Focus changes the viewport only; zoom retains the whole source.
Recall hides revealing alt text as well as the key. New artwork remains lazy,
versioned and outside the precache. See `docs/teaching-cooks-eye-release.txt` for
scope, prompt records and accuracy boundaries.

`FoundationVisuals` reuses exact card/lexicon joins through `visual-study-links`.
Cuisine lesson `seeAlso.folios` now opens in-place studies, with matching links
on revealed cards. `DishComparisons` displays each distinct final-plate image
only while expanded. Existing grade/card/dish identities are unchanged.

Active lexicon corrections live in `overrides.json` as `lexiconDefinitions`,
applied by `tools/derive/lexicon-definitions.mjs` before technique/search
derivation. Never correct the sealed raw archive. Cuisine folio validation reads
all three manifests, including the Cook's Eye. Run both `build:data` and
`build:cuisine` after authored changes; tests cover the joins and source dates.

## Brennan's compact learning flow, 23 October 2026

The house page now has four linked workspaces: Menu (`/menu`), Kitchen studies
(`?view=learn`), Service rehearsal (`?view=rehearse`), and House reference
(`?view=reference`). This supersedes the older one-page jump-row layout described
below. Fall field notes and Final Plates stay under Menu. Producers is reached
from House reference, and its existing `?view=producers` address remains valid.

Menu sections and individual tasting journeys use native disclosures, closed on
first arrival. Selecting a section or searching reveals its results. The parent
owns disclosure state and includes it in its snapshot, so dish-card Back and a
round trip to practice retain filters, open groups and return focus. Tasting-only
dishes remain in their course journeys and are also found by search. The main
practice button respects the selected meal and section.

`HouseLearning.svelte` holds all Cuisine chapters, Fieldbook subjects, teaching
folios and video resources in four disclosures. `HouseRehearsal.svelte` connects
recall, tableside wording and guest conversation to existing practice modes and
Today's study. `HouseLists` is now in House reference. Session/tools and the
planner remain reachable from both Menu and House reference; old tool hash doors
still work. No house data, grades, deck IDs or dish IDs changed.
Saved study/video fragments now replace into Kitchen studies and open their
disclosure. Mark the redirect with `nav.navReplace()` so cold Back stays inside
the house. Every learning summary contains an h2 above its nested h3 content.

Regression coverage: `brennans-learning-flow.spec.ts` checks every shipped dish
and tasting course, disclosure keyboard behavior, search and scope, return focus,
snapshot restoration, cold Back, lazy resources and narrow day/night layouts.

## Shared service controls, October 2026

`static/service/oot-service.js` is the canonical day/night preference and collection
navigation controller. The Table loads it before paint and its preference store
subscribes to it. The four plain apps carry identical `js/oot-service.js` copies;
the public hub carries `service/oot-service.js`. Its storage key is `oot.service.v1`,
its document attribute is `data-service`, and its event is `oot:servicechange`.
Copy changes to every installation and bump their offline workers together.
The public site's `check-suite-service` gate proves the deployed copies match.
`src/lib/suite-service.test.ts` covers persistence, migrations and cross-tab updates.
The normal-flow toolbar mounts in `#oot-service-slot` after Svelte hydration.

A SvelteKit rewrite of a 1.5MB single-file culinary field guide, grown since:
1,844 recipes across 171 chapters, a 779-term chef's lexicon, 112 techniques,
pantry matching, a ten-semester path of study, a menu-planning worksheet, and
the Floor Deck, a staff-training deck of menu words. Static build, installable
PWA, fully offline, no server. `src/lib/data/totals.json` is the truth for
every one of those figures; a count written in prose goes stale, and several
below already have (the 970 and 94 in older sections are the archive's).

## Commands

```bash
npm run dev            # localhost:5173
npm run build          # static site -> build/  (~2,180 HTML pages)
npm run preview        # serve build/ locally
npm test               # vitest
npm run check          # svelte-check (checkJs is ON: every .mjs needs JSDoc types)
npm run test:e2e       # Playwright, against whatever is in build/ (it never rebuilds)

npm run verify:data    # the sealed raw/ against the archive: counts, round-trip, slugs
npm run build:data     # derive + emit src/lib/data/*.json  (gated, idempotent)
npm run verify:build   # checks against build/, INCLUDING the precache cap
npm run build:pages    # the GitHub Pages build (sets BASE_PATH correctly)
npm run icons          # regenerate PWA icons
npm run report:tech    # technique coverage ledger (--labels, or a chapter name)
```

Deploy to GitHub Pages with `npm run build:pages`, never the raw env prefix.
On Windows cmd it is a syntax error, and in Git Bash MSYS path conversion
rewrites the leading slash to `C:/Program Files/Git/WorldTable`, which SvelteKit
rejects with a message that never mentions your shell. CI does it for you
(.github/workflows/pages.yml); `.nojekyll` is written by postbuild because
Jekyll would otherwise strip `_app/` and serve a blank page.

## The data pipeline

`reference/world-table-v1.html` is the archived original and the **only** source
of truth for content. It is committed byte-identical and pinned `-text` in
`.gitattributes` so git never rewrites its line endings. Do not edit it.

```
reference/world-table-v1.html
  -> tools/extract.mjs        acorn AST-slice + vm, 15 literals -> src/lib/data/raw/*.json
  -> tools/build-data.mjs     + tools/derive/* -> src/lib/data/*.json  (committed)
  -> the app imports only the derived JSON
```

**Every regex that used to run at render time runs at build time now.** Tuning a
keyword table shows up as a reviewable `git diff` over `recipes.index.json`
rather than as a behaviour change nobody can see. Do not move derivation back
into components.

`src/lib/data/overrides.json` merges last and is the single escape hatch. Every
entry needs a written `reason`; if you can't write one, the fix belongs in the
keyword tables.

### Gotchas that already bit once

- **Realm-safe type checks.** Values from `vm.runInNewContext` carry that realm's
  prototypes. `instanceof RegExp` is false for all of them: it silently
  serialized 31 EQUIP rules and 17 NOTE_DEFS to `{}`. Use
  `Object.prototype.toString.call(v)`.
- **Slugs are chapter-qualified on collision.** "Bun Thit Nuong" (Vietnamese) and
  "Bún Thịt Nướng" (Lunch Atlas) are different recipes that fold to the same
  slug. *Both* get qualified, never just the second one, so slugs depend on the
  set of recipes and not on their array order.
- **NFD does not fold every letter, so `slugify` transliterates first.** NFD only
  splits a base letter from its combining marks; a letter that is its own
  codepoint (ø æ å ı ł ð ß þ đ œ) survives the strip and then meets
  `[^a-z0-9]`. That punched holes in 22 slugs: `sm-rrebr-d`, `mant`, `c-lb-r`,
  `bleskiver`. `TRANSLITERATIONS` in tools/slugify.mjs runs ahead of the NFD
  step and is the complete statement of the rule, including the letters that
  already decomposed. The search tokenizer shares the NFD pass only: it indexes
  "mantı", not "manti", because a token is not a URL.
- **Everything user-facing is keyed by slug, never array index.** The original
  keyed the menu and notes by index, so adding one family recipe repointed every
  saved reference.
- **A slug change is a data migration.** Routes move, and every slug-keyed table
  has to move with them: `notes.json`, `overrides.json`, and the mark-id ledger
  at tools/derive/mark-ids.ledger.json, whose ids are `{standardSlug}#{word}`
  and which fails the build on an orphan. build-data gates notes and mark ids;
  nothing gates a stale bookmark, so the diff is the record.
- **`vegetarian` is authored, `vegetarianStrict` is derived.** The corpus is
  inconsistent about "pork (or shiitake for veg)" constructions. The build gates
  only fail on unambiguous errors; see the long note in `tools/derive/diet.mjs`.

## Two bugs fixed by the architecture: do not "re-fix" them

The original bound `addEventListener` to function *values* that were later
reassigned, so two features silently degraded on first interaction:

- **L2506**: typing in the lexicon search stripped every recipe cross-link.
- **L2806**: typing in the pantry filter destroyed the hemisphere toggle.

`$derived` recomputes from state; there is no reference to go stale. Both sites
carry a comment saying so. If you find yourself adding a listener that calls a
render function by name, stop.

## Conventions

- Prerendered pages must not read `url.searchParams`: one file on disk serves
  every query string. Seed filter state from the URL in `onMount`, not reactively
  (the URL write-back effect would chase it).
- The grid ships all 970 DOM nodes with `content-visibility: auto`. No
  virtualisation: it breaks Ctrl+F, print, and the a11y tree for a problem that
  measurement says we don't have.
- Prerendering and precaching are separate decisions. The service worker caches
  the shell + data + fonts and rebuilds pages from the `shell.html` navigation
  fallback. Never precache the prerendered HTML files. The precache has a cap
  (`CAP_MB` in `tools/verify-build.mjs`, 4.5 MB gzipped since 17 October 2026,
  raised step by step by the owner for the Plates' transcriptions, the study
  material and Cuisine; the live figure is what `npm run verify:build`
  prints, never a number in prose), asserted there with its history; every
  emitted `.js` chunk counts against it, lazy import or not. Pictures under
  `static/plates/` are the one thing served on demand and never installed.
- Day/night are full token sets in `src/lib/styles/tokens.css`, not overrides on
  a body class. Service is read synchronously in `src/app.html` before first
  paint: that is the only reason preferences live in localStorage while
  everything else is in IndexedDB.
- One `@media print` block, in `src/lib/styles/print.css`. The original had four
  scattered ones that disagreed.
- Search options live in `src/lib/search-config.mjs`, imported by BOTH the
  build-time indexer and the runtime loader. `MiniSearch.loadJS` silently
  corrupts every lookup if its options drift from what the index was serialized
  with. Never fork them.

## The Family Chapter: how user recipes work

Family recipes carry the full Recipe shape (summary + detail in one object) and
live in IndexedDB, never in the static data. Consequences worth knowing:

- Their pages are `/family/[slug]` with `ssr = false`: there is nothing to
  prerender and no server holding their data. Do NOT move family fallback into
  the prerendered `/recipe/[slug]` route: its server-side 404 fires before any
  browser-only lookup can run (this was tried; it broke direct loads in dev).
- `recipeHref()` in data.ts is the only place that knows about the URL split.
  Generate recipe links through it, never by hand.
- `familySlug()` in authoring.ts refuses collisions with guide slugs so that
  slug-keyed menu/notes resolution can never grab the wrong dish.
- They are not in the static search index; under a query the browser matches
  them by the substring predicate and appends them after ranked results.

## The technique spine: how skills map to recipes

Two systems existed and never met. `raw/TECH.json` tagged recipes by keyword but
was written around DISHES (Khachapuri shaping, Pierogi, Arepas), so it lit up
401 of 970 and rendered nowhere but a YouTube link. Meanwhile the Lexicon holds
45 hand-written technique definitions that reached almost nothing, because
`crosslinks.mjs` caps a term at three recipes: "Braising & Stewing" linked to
ONE recipe while 27 braise.

`tools/derive/technique-table.mjs` marries them:

- **SUPPLEMENT** appends the foundations the original omitted (searing,
  sweating, steaming, blanching, proofing, rendering…). The raw table is deep
  round-trip gated by verify:data, so it is never edited; improvements append.
- **LEXICON_ANCHOR** maps a technique label to the Lexicon term that defines it.
  It is hand-authored, not string-matched: "Tempering a custard" and "Tempering
  chocolate" are one word apart and anchor to different halves of one entry.
- `techniques.json` carries each label with the COMPLETE recipe list and a copy
  of the anchored definition. Pages are `/technique/[slug]`, prerendered.

Coverage is 824 of 970 across 103 live labels, 76 anchored.

The Path of Study joins the same way. `study.json` gains `skills` (derived from
each semester's dishes, never authored, weighted by how many of them drill it)
and `techniques.json` gains `semesters` for the reverse link. The weight is the
point: the semester titled "The Braise" drills searing (4 dishes) above braising
(2), because a braise IS sear-then-simmer, and the curriculum could not say so
before. 48 of the 103 skills are taught somewhere on the Path; the other 55 are
reachable only by browsing. A semester skill pointing at no technique page fails
the build.

**Techniques derive from `linkBlobs`, not `blobs`**: the note-free text, same
as cross-links and for the same reason. Measurement before the change: 111 tags
existed only because of note prose, 62 recipes were tagged solely by their
margin commentary, and the 320-note backfill had silently minted 50 tags. A
recipe braises because its method braises. Removing the note also exposed four
entries (Velveting, Mole, Tempering chocolate, Rolling dolmas) that had only
ever fired on commentary.

`deriveFilms` deliberately still uses the full blob and the ORIGINAL table. Film
links are twelve curated canon URLs plus searches, not a claim about what a
recipe demonstrates; re-cutting them would churn 970 link lists for nothing.

Gates in build-data: a SUPPLEMENT entry tagging nothing fails the build (a
keyword the corpus never says: the near-miss that left "Caramelizing onions"
dead against a corpus that writes "Caramelize onion"). Entries over 150 recipes
fail as too broad to distinguish. Anchor keys or values that resolve to nothing
fail. The original's own dead entries are reported, not failed: Gnocchi and
Boiling bagels never fire because this corpus has no gnocchi and no bagel.

`npm run report:tech` is the ledger; `--labels` gives per-entry counts, a
chapter name dumps its untagged recipes as working material.

## The repertoire: how repetition works

`cookedLog` has stored `{slug, at}` on every cook since the first build, and
until now nothing read the timestamp. `hasCooked()` collapsed the history to a
boolean, the study page drew a tick, and the home band counted log entries. That
is an attendance sheet: it recorded that you turned up, never whether you can
still cook the dish.

`src/lib/repertoire.ts` is the schedule, and it is PURE: same reason
`mergeSessions()` is. A `.svelte.ts` runes module cannot be reached from a unit
test, and scheduling is code that must be tested rather than eyeballed.

- **The ladder is 14 / 35 / 90 / 180 / 365 days.** Kitchen intervals, not
  flashcard ones: the unit of practice is a service or a weekend.
- **The rung is earned, not counted.** Walking a dish's cooks in order, a plate
  that `met` its standard climbs, `close` holds, `missed` drops back one. A
  cook with no grade climbs: having no standard to check against is the guide's
  gap, not the cook's failure. This is why the log must be read chronologically
  and not merely counted.
- **The due queue sorts by overdue-as-a-share-of-interval**, never by `dueAt`.
  A fortnightly dish three weeks late outranks an annual one three weeks late;
  sorting on the date says the opposite every time.
- **The grade comes from cook mode's last screen**, with the dish's marks in
  front of you. Without that, a re-cook queue is just a timer: it would nag
  about a dish you nailed and let a ruined one sit for months.

### Three things that were wrong before anything could read the log

- **`cookedLog.length` is a count of COOKS, not dishes.** `markCooked` appends
  on every finish, so a dish cooked three times counted as three. The home band
  compared that number to the 45-dish curriculum, and compared the WHOLE log,
  so 45 cooks of anything at all reported the ten-semester course complete. Use
  `session.cookedDishes` (a Set) for progress, always.
- **`toggleCooked` deleted every entry for the slug.** Invisible while a dish
  was a boolean; now that repeats carry the schedule, un-ticking a dish cooked
  four times destroyed four years of evidence. It removes the most recent cook
  only: undo the mis-tap, not the history behind it.
- **`mergeSessions` unioned by slug and kept the EARLIEST cook.** Correct while
  nothing read timestamps, data loss the moment something did: importing a
  session collapsed every repeat and backdated the survivor. It keys on
  `slug|at` now, so re-importing your own export is still idempotent.

## The palate: structure over the guide's own prose

The Flavor Atlas already held the whole of this and it reached FIVE recipes.
"The Repair Table: Balancing a Dish" is the seasoning chart every cook works
from; "Tasting Vocabulary & Palate Training" is the protocol for building the
palate that reads it. Both were filed among 479 lexicon terms, and
`crosslinks.mjs` caps a term at three recipes, so the diagnostic chart surfaced
beside a Filipino oxtail stew. Same shape as the technique spine: a good system
nobody could reach.

`tools/derive/palate.mjs` does NOT write a repair table. It parses the entry's
labelled clauses (`TOO FLAT:`, `TOO SALTY:` …) and carries a structure over
them: eight faults, levers ordered gentlest first. Only `symptom` is ours: the
entry names each fault and never says what it tastes like.

**That structure is a claim about the prose, so the build checks it three ways:**

- every fault we carry must still appear as a labelled clause;
- every lever's `token` must appear inside **its own** fault's clause: "TOO
  SOUR" and "TOO SWEET" are one word apart with near-opposite fixes, so a lever
  under the wrong fault is exactly the error that would read as plausible
  forever;
- **and the reverse**: a labelled clause the guide states that nothing carries
  fails the build. If the entry ever gains a ninth fault, nobody has to notice
  by eye.

Rewrite the entry and the build names the levers you just invalidated.
`src/lib/palate.test.ts` covers the other half: palate.mjs edited without
re-running `build:data`, which the build gate cannot see because the app reads
only the JSON.

**Where it is used.** `/palate` is the chart as a page. The one that matters is
cook mode: grade a plate `close` or `missed` and the repair table comes to you,
alongside that dish's own authored `standard.fault`. A plate that `met` its
standard skips it: a screen that appears anyway teaches cooks to tap through
screens. The grade is recorded BEFORE the panel opens, so closing the dialog
cannot lose it.

## The pass: planning backwards, and what it needed first

The Service Timeline was a printout: pinned dishes, total minutes, sorted
longest first, captioned "start at the top and work down". Sorting is not
scheduling. That order only holds for a cook who finishes one dish before
starting the next, the one thing a pass never is, and **one number per dish
cannot say when the cook is free**, so there was nothing to overlap with even in
principle.

### The measurement that was missing

Elapsed time is not work. Coq au vin is 78 minutes elapsed and ~18 of hands;
cacio e pepe is 17 elapsed and 16 of hands. The old timeline sized those two the
same. `tools/derive/service.mjs` splits every step into hands-on and unattended
seconds at build time (`handsOnSec`, `unattendedSec` on `Step`).

- **The unit is the CLAUSE, not the step.** The median recipe has four steps and
  each is compound: *"Deglaze with wine, add stock and herbs; return chicken,
  simmer 45–60 min."*
- **The governing verb is the nearest one BEFORE the duration.** That is how
  these methods are written, and it is what decides
  `"Bake 220°C 15 min or fry until blistered"` (bake governs: a wait) against
  `"Grill or broil hot, 3–4 min per side"` (nothing governs, and 4 < 20: hands).
- **Unstated work still costs time.** Only 34.5% of steps state a duration and
  most of those are waits, so scoring stated time alone gave Kansas City
  barbecue ribs 475 minutes elapsed and ZERO of work. A step earns the guide's
  four-minute default when it holds work no duration was attached to. **550
  recipes score zero hands-on without it**; the build gates on it.
- `durationSec` is untouched. It is the cook-mode TIMER's number (the first
  duration in the step); the split is additive.

### The plan

`src/lib/pass.ts` is pure and unit-tested. Times are **minutes before service**
throughout, because the plan is anchored at its end, the only fixed point a
kitchen has. Collisions are where two DIFFERENT dishes want hands at once; an
unattended simmer is not a demand on anybody, and overlapping clashes merge so
one busy stretch reports once. A dish carrying a wait of 240+ min is flagged to
start the day before rather than given a start time at 05:31 (85 recipes).

The honest limit, stated once on the page rather than as a badge on every row:
**the waits are measured and the work is largely estimated.** A marker that
fires on 15 of 17 rows distinguishes nothing.

## Menu economics: the costing sheet

The starkest instance of the pattern in this file. The guide carries a whole
restaurant-finance curriculum, 43 entries under "Restaurant Finance &
Opening", plus "Menu Economics: Food Cost, Yield & Par" and "Costing Time";
and **fourteen of those 43 link to no recipe at all**, because crosslinks.mjs
scores a term against dish text and "COGS Control: Inventory, Variance & Theft"
has no dish. The least reachable content in the guide is what the paying venue
needs most.

`tools/derive/economics.mjs` carries the bands and the four menu-engineering
quadrants, gated against the prose **in both directions**: the entry must still
state the phrase, AND the numbers are read back out of that phrase and compared
to the ones we ship. The first version only checked the phrase, and the hole was
live: `lowPct` could be edited from 25 to 30 while the entry still said
"25–35%" and the build passed, which would have scored every dish against a band
the guide does not state.

### Yield is not a refinement

`src/lib/costing.ts` divides every line by its yield. The guide is blunt about
why: *"a $12/kg fish at 45% yield is really $26/kg on the plate; costing raw
invoice prices is the classic rookie bankruptcy."* A sheet that multiplies
invoice price by quantity is not a simpler version of this: it is the specific
error that closes restaurants, and it would look completely convincing. The
worked example is a unit test.

Two more things the sheet refuses to fake:

- **An incomplete total is flagged, not silently shipped.** A plate cost that
  drops an uncostable line reads as authority and is wrong in the direction that
  makes a dish look more profitable than it is.
- **Menu engineering leaves out dishes with no price or no sales count.** A dish
  at the origin because nobody typed a number is not a dog. Popularity uses the
  standard 70%-of-fair-share floor, not a median: a median forces half the menu
  to be unpopular however evenly it sells.

`/menu/costing` sits inside `<article class="sheet">`, the same contract as
`/menu/quiz`: inside Outside Of Time this is a PAID surface and the monorepo's
lock masks `article.sheet` children. An overlay alone is not a gate.

`dishCosts` is a SIBLING of `menuDishes`, not a member. Dishes merge by id with
the newer `ts` winning, so folding costs into the dish would let a colleague's
edit to a description silently replace an evening of costing work.

### The allergen screen: thirteen of fourteen

`tools/derive/diet.mjs` screens every statutory allergen except sulphites,
which are concentration-defined and therefore not lexically screenable: the
refusal is documented in `src/lib/allergens.ts` and asserted non-empty by its
test. THE SCRUB RULE: exception phrases ("coconut milk", "vegetable stock")
are blanked before matching for dairy/gluten/fish/shellfish, whose exceptions
are the point, but EGG, NUTS and all seven new allergens match RAW lines,
because an exception written for the vegetarian logic ("peanut butter", "egg
noodles") must never silence the allergen inside it. Nine recipes shipped
containsNuts:false over peanut butter before this was measured. The closure
test in allergens.test.ts forces derivation, display, types and the
family-recipe literal to widen together.

### The firing drill: `src/lib/firing-drill.ts`

Questions are GENERATED from the cook's own pinned menu through buildPass,
never authored: the right answer is the firing order the pass computed. Three
distinct start times per question (ties have no defensible "first"), no
zero-hands steps (a simmer is not a decision), timeout counts as wrong. The
grade goes to the cook's own drillLog and nothing else reads it.

### The item book: `src/lib/items.ts`

`unitCost` was stored per line per dish and `editLine` patched it in place, so
the previous price did not exist anywhere and the guide's own *"reprice
quarterly against invoice creep"* was structurally impossible to follow. The
book is `HouseRecord.items`, keyed by `itemSlugOf(name)`, each holding up to
`HISTORY_CAP` observations of `{ unitCost, unit, at }`.

Four rules, none of them tidy-able:

- **History is UNIONED, never newer-wins-whole**, and the union key is the whole
  observation rather than `at` alone. The losing device's book holds price
  changes the winner never observed. The cap is applied AFTER the union by a
  total sort, so the merge is order-independent.
- **An item-backed line keeps the dish's own `yieldPct`; a prep-backed line is
  locked to 100.** A prep's trim already happened inside it; an item price is a
  raw invoice price. Clearing the dish yield here would price the menu off gross
  weight, the rookie bankruptcy above, reintroduced.
- **Zero is not a price.** `addLine` mints a row at `unitCost: 0`.
- **Usage follows preps AND the line's name**, not only `itemSlug`. Linking is
  opt-in, so counting only linked lines understates the exposure worst on the day
  the book is newest.

Linking is **never mandatory**: a required link turns a ten-minute costing into
an afternoon of master data and the sheet stops being opened. The datalist is
the entire onboarding.

### Technique standards: the threshold is the worklist

`TECHNIQUE_GATE_MIN_RECIPES` in `tools/derive/technique-standards.mjs` is the
load-bearing number: every technique on that many recipes MUST carry a standard
or the build fails, naming each one by slug and count. Lowering it is how the
remaining standards get written: drop it, read what the gate asks for, write
those, commit. It has gone 25 → 15, which produced twenty standards and took the
assessable corpus from 683 to 789 of 970.

Two claims in that module's header are parsed back out of the comment and
checked against the build: the headline paragraph and the ceiling sentence. A
number in either that nobody can re-run is a number already drifting: the
ceiling sentence shipped wrong the first time because it was reasoned from other
figures rather than measured.

**Any field added to SessionState must be NAMED in mergeSessions**, or the
next .wtjson import erases it: a genuine export always carries every key
present-and-empty. This has now bitten four times (cookedLog, shoppingChecks,
stepActuals, planRun); deep-pass.test.ts pins the last two. The same rule
holds for HouseRecord and adoptImport.

**A page number is computed, emitted-and-gated, or absent.** Hardcoded counts
in copy drifted three times in one review (coverage board, service page, the
service-track card). `assessability.json` exists precisely so pages can import
the measured numbers the gates already check.

**A mark must hold for EVERY recipe carrying the tag.** This is the constraint
`standards.mjs` does not have, and it is easy to break by reasoning instead of
checking: blanching demanded salted water when 7 of its 23 recipes never salt
it, and the overnight rest demanded a cover when two of its recipes chill
uncovered on purpose. `technique-standards.test.ts` forbids a mark naming an
ingredient or vessel its own technique does not name; beyond that, check each
mark against the actual recipe set.

### The waste log: `src/lib/waste.ts`, `tools/derive/waste.mjs`

The guide asks for it by name and supplies the taxonomy across three entries, so
the five reason codes are read out of prose rather than chosen: COGS Control
names the leak meter (*"waste, portioning drift, unrecorded comps, or theft"*)
and the villain, Prime Cost decomposes the COGS side, Pour Cost adds spillage.

**The reverse gate is the one that matters.** It parses the guide's own leak
list out of the entry and fails on any leak neither carried by a code nor
declared in `EXCLUDED`: the direction a taxonomy rots in silently, and the half
`economics.mjs` once shipped broken.

Two refusals, both declared rather than omitted so the gate can tell them from
gaps:

- **No THEFT code.** The guide names theft and then answers it: *"systems, not
  suspicion"*, and the goal is *"not a surveillance state"*. Theft is what
  remains in the variance once the log has named everything it can.
- **No vendor creep.** A price that moved, not a thing in a bin. The item book
  has it; logging it here double-counts.

**`WasteEntry` has no field for who binned it**, and `waste.test.ts` reads the
source and fails if one appears. Waste-by-cook is a disciplinary instrument and
the data goes dishonest inside a fortnight. `EightySix` carries `by` (a name,
never a permission) because saying who took the halibut off blames nobody. The
guide's *"not a surveillance state"* is itself gated, so the refusal cannot
outlive its justification unnoticed.

`unitValue` is a **snapshot** taken at log time, never recomputed: revaluing old
bins at today's prices would make last quarter move whenever an item is
repriced. Merged by **union on id and never capped**: the item book caps
because an old price is dead weight, and old waste is the trend.

### House collections in the .wtjson

They ride in a `house` block that is a **sibling of `data`**, never inside it.
`mergeSessions` spreads `...incoming` ahead of its named fields, so anything in
`data` is copied into the per-profile `session::<profileId>` record, and a prep,
a costing and an item price are facts about the VENUE. `menuDishes`/`dishCosts`
sit in `data` only because they have a session-side legacy being absorbed.

`buildExport`'s `house` and `adoptImport`'s `incoming` are **required
arguments**. They were optional, and that is precisely why preps could not travel
for their entire existence: the merge was written and tested, and neither call
site ever passed one, because an omitted optional argument compiles in silence.
`FORMAT_VERSION` stays at 3: the criterion for a bump is a build that would
DESTROY something, and an old build ignores an unknown top-level key.

`lineupLog` (the Floor Deck's pre-shift tally, below) is a house collection for
the same reason: a room answering aloud is a fact about the venue, never about
whoever holds the tablet. It merges by union on `slug|at` and caps at 2,000
AFTER the union, so two full tablets do not lose the newest answers to the cap.

`producers` (Producers on the house's page, `src/lib/producers.ts`, `/menu/producers`)
is the venue's own suppliers: name, place, kind, what they supply, the story a
server can tell, and the dishes they are on. **The dish link lives on the
producer (`dishIds`)**, never on the dish: `saveDish()` in `/menu` rebuilds a
dish field by field, so a dish-side pointer would be dropped by the next edit,
the trap that once lost `Prep.station`. A producer merges WHOLE by newer `ts`,
links included, because a union of `dishIds` would stop an untick from ever
travelling and a stale "From ..." credit told to a guest is the worse failure;
`relinkArrivals` keeps the file's credits on a dish an import brings back.
`removeDish` prunes. Nothing is seeded. Drill the Menu asks about producers
only at four or more (`src/lib/menu-quiz.ts`, `PRODUCER_QUIZ_MIN`).

## The Menu Desk and the Maître d'

The `/menu` import panel (`src/lib/components/MenuImport.svelte`) is The Menu
Desk: a venue's whole menu in once, by paste, photograph or address, read by
an offline reader (`src/lib/desk/`) into ONE desk file of dishes, wines and
cocktails, shown in a review table. Dishes stay here; wines and cocktails go
to the Codex and the Ledger. The Maître d' is a second engine behind the same
desk, online only, on the owner's own Anthropic key. The rules that will bite:

- **The desk file is a DRAFT read into a review table, never a store
  transport.** `oot-menu-desk` v1 (`desk-file.ts`) is what the reader returns,
  what the inbox holds and what "Import a desk file" opens, and the only thing
  any app may do with it is put its rows on the table for a person to adopt
  one by one through `house.addDish`. The page's `doImport` sniffs
  `format === 'oot-menu-desk'` BEFORE `parseImport`, so a desk file can never
  reach `house.adopt`. `.wtjson` stays the one portability contract
  (`FORMAT_VERSION` 3, untouched). "No CSV importer, ever" stands.
- **The reader never produces allergens and never invents a price, a quantity
  or a spelling.** No shape under `src/lib/desk` has an allergen field and the
  key-set tests pin it; `marks` is the (v) and the [GF] the menu PRINTED. A
  price is `DeskPrice.printed`, exactly as printed, and every `parts[].amount`
  is a substring of it; "3/4 oz lime" is one spec part and never "4 oz";
  "glazeover" and "9.S" stay as they arrived. Section names come back as
  printed, capitals and all. Every row keeps `raw` (the verbatim lines) and
  `lines`; a line the reader cannot place goes to `unsorted` with a reason. A
  price that does not occur in `raw` is blanked on the table and flagged in
  words (`priceInRaw`, `desk-share.ts`), whichever engine read it.
  `menu-parse.ts` is a thin adapter over `readMenu`; `menu-parse.test.ts` is
  the regression floor and `desk-reader.test.ts` pins the stacked menus that
  broke the old parser.
- **The inbox slot `oot-menu-desk-v1` is read in `onMount` only and never
  writes a record on load.** It is how the Codex and the Ledger find "9 wines
  waiting": `/table`, `/codex` and `/ledger` share one origin and its
  localStorage. Not in `oot-profiles.js` BASES, never exported, 256 KB cap; a
  draft older than 30 days is deleted on read (a draft, never a record). There
  is no localStorage in the prerender pass, the `ocrPlan()` rule, so read it
  nowhere earlier. Every `desk-inbox.ts` function takes its Storage as an
  argument, so the merge, cap, expiry and taken rules are tested under Node
  with a Map.
- **`src/lib/desk` is the source of truth; `js/menu-desk.js` in the Ledger and
  the Codex is GENERATED.** `node tools/port-desk.mjs` transpiles the seven
  modules into one IIFE for both wings; `node tools/check-port.mjs` runs the
  fixtures through both files and the TypeScript, exits 1 on any difference,
  and proves the two files differ in their first line only. Never hand-edit a
  port: the three hand copies of the old parser drifted on exactly one line (a
  five-figure bare price), and a hand edit is that drift with a generator's
  name on it. Run both after any change under `src/lib/desk`.
- **The client `static/shared/oot-maitre.js` is loaded lazily, never imported,
  and NOT precached.** A classic script that installs `window.OOT.maitre`.
  `src/lib/maitre.ts` is the only thing that fetches it (a script tag, by the
  first door on the page with a key on the device and the network up; a
  device with no key never fetches it on load, and its one chip fetches it
  only to draw her key screen, which still sends nothing to Anthropic:
  `tests/maitre.spec.ts` pins the one fetch and the zero requests) and reads
  `window.OOT.maitre` at call time, never captured. `vite.config.ts`
  `globIgnores` names it and `verify-build.mjs` proves it ships and is not in
  the manifest. An eager import would put it in the `/menu` chunk, counted
  against the cap, and break the page offline for everyone. It is the only
  SHIPPED file allowed to name `api.anthropic.com` (`HOST_ALLOWANCE` in
  verify-build.mjs); a second place is a second place a menu can be sent
  from.
- **The client is mirrored byte for byte to `OutsideOfTime/shared/oot-maitre.js`.**
  `build-integrity.test.ts` fails on drift once that mirror exists (it skips,
  with the reason in its name, while the checkout is absent; the mirror is
  not written yet, it lands with Publish B, and the hub's
  `inject-oot-bar.mjs --check` must fail the same way rather than overwrite).
  Copy the canonical file over; never edit the mirror.
- **The key slot `oot-maitre-v1` is the device's.** One key for the whole
  origin, never namespaced by profile, never in any export or desk file
  (`tests/maitre.spec.ts` "no file this app writes carries the key" proves
  it), never returned by the api (`settings.get()` is the record without its
  key; `hasKey()` in maitre.ts reads the slot for one boolean and nothing
  else). The slot name in maitre.ts is the one coupling to the client.
- **Her marks: kept means `by === 'person'`.** `MenuDish.maitre` is a
  `MaitreBlock` (`persistence/state.ts`): six marks (`ingredientsNamed`,
  `say`, `guest`, `why`, `pairs`, `origin`), each `{ value, by, ts, model? }`,
  plus `kept` notes from the chat. Keep and Edit set `by: 'person'`;
  everything the client hands back arrives `by: 'maitre'` (`maitre-adopt.ts`).
  An unkept mark reaches no drill, no guest menu and no deck: `/menu/guest`
  prints a guest line only when `by === 'person'`, and the drill and the deck
  read no marks at all. Any new reader of the block gates the same way.
  `normaliseMaitre` drops any key the shape does not name, `allergens` above
  all, so no file and no model can smuggle one in through her field.
- **Both merges NAME the block through `mergeMaitre`.** `mergeSessions`
  (state.ts) and `adoptImport` (house.ts) both call
  `withMaitre(winner, mergeMaitre(mine?.maitre, d.maitre))`, pinned by
  `deep-pass.test.ts`. Per field a person's mark beats hers whatever the
  stamps, then the newer `ts`, tie mine; `kept` unions on `ts|q`. The marks
  never ride the dish winner: a colleague's later edit to a description would
  erase an answer somebody kept.
- **`saveDish()` carries `maitre`.** It rebuilds the dish field by field from
  the form and reads `maitre` back off the stored record
  (`/menu/+page.svelte`); leave that out and the next edit drops every mark,
  the trap that once lost `Prep.station`.
- **The precache is nearly full; the live figure is whatever
  `npm run verify:build` prints, never a number in prose.** A new route is
  not affordable. One dated exception: `/cuisine` (12 October 2026), the
  owner's sixth tab. Cuisine is training material that has to open in a
  walk-in with no signal from the first launch (the Floor Deck's argument),
  and the owner's standing instruction is to raise caps rather than thin the
  material, so `CAP_MB` went from 3.5 to 4.0 with the reason written beside
  it in `tools/verify-build.mjs`. It is ONE prerendered page whose screens
  are addresses on it, never a route per entry; see "Cuisine: the sixth
  tab" below. The elastic part is the wine vocabulary in `desk-vocab.ts`
  (`DESK_REGIONS`, `DESK_GRAPES`): it can move to a fetched
  `static/desk-vocab.json` because the reader is correct without it (an
  unread descriptor part stays verbatim and the row is low). Never trim the
  reader or the sorter.
- **Two API combinations the docs do not state; the client carries the
  fallbacks.** `output_config.format` beside `web_fetch` in one request, and
  `web_fetch` on Haiku 4.5 at all. A 400 on the one-step address read sets
  `settings.fetchMode = 'two-step'` (fetch the page, then read the text on the
  reader model); a 400 on the fetch step alone sets `'two-step-sonnet'` (the
  fetch step moves to Sonnet 5). Remembered per device in the key slot; the
  first live run settles them, so record the answer when it does. Nothing
  sends `temperature` (a 400 on Opus 5 and Sonnet 5).
- **Playwright never calls Anthropic.** Every spec that touches her
  `page.route`s `**/api.anthropic.com/**` with a canned SSE stream, or aborts
  it; CI has no key and must never need one. `tests/helpers.ts` `TEST_KEY` has
  the shape of a key and none of its bytes. `src/lib/maitre.test.ts` evaluates
  the client in `node:vm` with a fake fetch, so no unit test reaches the
  network either.

## The four levels: the home, the nav and the ladder

The owner's decision (2026-09-26), shared with the Codex and the Ledger: one
cohesive home in all three apps, four levels as the spine, each level the
same subsections at that level's difficulty, training from there. **Nothing
is locked**: a level guides, it never bars.

- **The ladder is the Floor Deck's brigade ladder** (Commis, Chef de Partie,
  Sous Chef, Chef), now the whole app's. Names and blurbs live ONCE in
  `tools/derive/levels.mjs` (`LEVELS`, gated equal to `DECK_LEVELS`; blurbs
  60 to 160 chars, no digit, no dash) and reach the app as `levels.json`.
- **A level is named, never numbered** (the owner, 27 Sep 2026: "any
  hospitality member would recognize the levels by the names we have given
  them"). The names are the thread the three apps share, and everything a
  reader sees or hears takes the level's name from `levels.json`: the level
  page's title and h1, the crumbs, "The Commis test", "Back to Commis",
  "Today deals from Commis.", "Commis is met. Chef de Partie begins with",
  the `?level=` lines on the Lexicon, the technique index and the drill, the
  plates' meta and eyebrow, the reader's neighbours, the primers' prose. No
  numeral anywhere, painted or hidden: there is no `NUMERAL` in the app and
  no `sr-only` numeral on the home cards (the name is the label). The keys 1
  to 4 stay in the data, the URLs (`/level/2`, `?level=2`), the ids and the
  record. The primer gate refuses "Level II" in prose (`NUMERAL_RE` in
  `tools/derive/primers.mjs`); the numerals in the standard
  (`tools/levels/README.md`) are the placement procedure's shorthand and
  never reach a reader. A calibration rung ("Level 3 cleared") is a rung,
  not a level, and keeps its number.
- **Eight subsections, the same at every level** (`SUBSECTIONS`): Dishes,
  Techniques, The Lexicon, The Floor Deck, The Plates (read, never graded;
  since 27 Sep 2026), The Palate, Food Safety (read, never graded), Service.
  What each holds at each level is an AUTHORED
  placement in `tools/derive/levels/<subsection>.json` (`{slug, level,
  reason}`), machine-written by the procedure in `tools/levels/README.md`
  (the standard, a brief per subsection with every item's signals, an
  assigner, a challenger and a reconciler per chunk, one cross-subsection
  critic with one bounded repair; the run's arguments in
  `tools/levels/audit/`) and hand-editable afterwards. The deck's 281 cards
  are COPIED from the deck index at build, never re-placed; the library's
  1,844 recipes are not placed one by one (the level page's library door uses
  the gated `difficulty` as a proxy); the six calibration tastes follow a
  fixed rule (`PALATE_RUNG`: met at the rung the level names, Chef asks the
  top).
- **The gate** (`buildLevels`, late, `levelProblems` pushed before the mark-id
  ledger commits): every item placed exactly once and real; with
  `LEVELS_COMPLETE` on, an item with no level and a level under its
  `MINIMUMS` fail the build. New content (a technique, a course dish, a
  Lexicon term outside the track, a module, a fault, a safety slice) fails
  the build until it is placed: brief it with `--only`, run the workflow for
  that subsection, write it in with `set-levels.mjs --only`.
- **Met, one rule** (`repertoire.ts metSlugs`): graded met or close on the
  ladder, or cooked ungraded; a miss alone is not met. A dish is met when
  cooked; a technique when a cook on one of its recipes was graded `met` if it
  carries a standard, else any cook; a term or a deck card by `metSlugs`; a
  fault when named on a plate; a taste when its ladder is cleared to the
  level's rung; a module through its terms. The deck's own level and section
  counts (`floor-deck.ts levelProgress`, `sectionProgress`) read the same
  rule, so a card met only by missing it stops counting there too.
- **The figure** (`statOf`): `Untouched`, then `N% met` with N clamped to
  1..99 (never 0% or 100%), then `Met`; a level's N is the MEAN of its
  counted subsections' shares, empty ones excluded, so the Lexicon cannot
  hide the dishes. Never a score, never a streak, on the home. Which level
  you are on is `firstUnmetLevel`, derived on every read and never stored
  (`stores/levels.svelte.ts`, ready only once the session is).
- **The home** (`lib/components/Home.svelte`) is the four level cards and
  nothing else since the consolidation (4 Oct 2026): `section.levels` with
  four `a.level` (`lv-name`, `lv-stat`; the chosen one `on`, `aria-current`,
  and the words "Your level" in `lv-here`). The quiet row of doors went; no
  h2 or h3 on the home, and the regression suite pins it. The chosen level
  is `levels.chosen` (`stores/levels.svelte.ts`, the per-device slot
  `oot-level-table-v1`, read lazily in the browser and never exported),
  falling back to `firstUnmetLevel`; opening a level page chooses it.
- **The nav** in the Table is the four tab words `Home · Brennan’s ·
  Practise · Library`, then More, last and quiet (a ruled box at the bar's
  right end, lit only on a More screen): the owner's choice of 17 October
  2026 (fewer words, Brennan's its own place outside the levels, the cards
  and the rounds under one word; before it the Table read `Home · Flashcards
  · Quizzes · Library · Cuisine · More`, the 12 October departure). The Ledger
  and the Codex still read `Home · Flashcards · Quizzes · Library` and More
  until their own treatment. `Brennan’s` is the literal word in `MODES`
  (U+2019, as the pack's `house.name` prints it) at `/menu`; `Practise` is
  `/flashcards`. `navigation.test.ts` pins the words, the order, More last
  and quiet, and the owner order (`/more`, `/flashcards`, `/library`,
  `/menu`, then Home); the section "Brennan's, the house tab" at the end of
  this file is the rest. `/level` is an old address that
  forwards to the chosen level; `/level/[n]` is the level page (Today's
  study, My restaurant, Search, then a closed What {Level} holds);
  `/level/[n]/test` is the level test (the deck's written test at the level
  with its traps, six service questions with all 186 cards as the field,
  eight Lexicon questions with the whole lexicon as the field; untimed; it
  ends on what you missed with the right answers and no score; the second
  route allowed to name `loadDeckTraps`).
- **`?level=N`** (exact integers, `levelFromSearch`) narrows `/lexicon` (and
  `&start=flash|quiz` opens a mode on the level's terms), `/technique` and
  `/service/drill` (the level's modules as the pool, the whole track as the
  field), seeded in `afterNavigate`, never in `load`. `/study#semester-N` and
  `/safety#numbers|disciplines|entries|gaps` are the read doors.
- **Retired**: `/learn` and `/practise` (the hubs; `practise/firing` and
  `practise/calibrate` stay), `HomeBands.svelte`, the Service hub's house
  tiles and deck block (`/service` is the track's own page). A stale install
  landing on a retired route meets the error page, which names the situation.

## The consolidation: four tabs, Back everywhere, cards and quizzes at the centre

The owner's answers of 4 October 2026 (the plan's "Step 2"), built to
`docs/consolidation-design.md`, which holds the screen map, every old
screen's new home and the copy. What a maintainer needs:

- **Five screens of their own, all prerendered:** `/flashcards` (Due today,
  then the house's decks, the level's Floor Deck sections, Words, Reference
  cards), `/quizzes` (the quick quiz, the house rounds, the level's quizzes,
  Hands on, the level test last), `/library` (reading only), `/more` (the
  record, the tools, backup, the Maître d', the service toggle, About), and
  the level page. Since 17 October 2026 `/flashcards` is the Practise root
  and lists the rounds' doors too (`src/lib/practise-rows.ts`); `/quizzes`
  stays the rounds' own page under Practise, reached by its old addresses. Each loads in `onMount` from files already precached; the
  styles they share are `src/lib/styles/hub.css` (the home's old door, moved).
- **Back is `BackButton.svelte`**, drawn by the layout on every path but `/`,
  sticky under the modebar and moved to x 64 once stuck (one
  IntersectionObserver), clear of the Outside Of Time badge. Depth above 0:
  `history.back()`; at 0: the logical parent with a replace
  (`src/lib/nav.ts parentOf`, pure and tested over every route). The depth
  lives in `stores/nav.svelte.ts`: sessionStorage `oot-nav-table-v1` for full
  entries (SvelteKit owns `history.state`), `page.state.ootd`/`ootb` for
  shallow ones. **Every `goto(..., { replaceState: true })` calls
  `nav.navReplace()` first**, or the depth counts a replace as a push; a
  forwarder may ask for it during the 'enter' because SvelteKit runs a page's
  afterNavigate before the layout's. No `nav.crumbs` and no "Back to" chip
  anywhere: `navigation.test.ts` fails on either. The row publishes its
  height as `--backrow-h`: **anything else sticky under the bar sticks at
  `calc(var(--modebar-h) + var(--backrow-h, 0px))`** (the study view's search
  bar, the Lexicon's group heads, the recipe toolbar, html's
  scroll-padding-top), or it slides under the Back row or over it.
- **The depth counts only what the history holds.** A cold start takes the
  stored depth back only on a reload or a return through the history
  (`restoresDepth`, by `PerformanceNavigationTiming.type`); a fresh arrival
  at the address recorded last is depth 0. A link to the address already on
  show is a replace in the router, so it adds nothing (`historyGrew`), and a
  tap on the lit tab while on its root scrolls to the top and navigates
  nowhere. A run or round with nothing to draw on a reload falls with
  `nav.fallTo`: one step back when the entry beneath is its parent (the
  record keeps that entry's address as `below`), else a replace.
- **Two screens light the tab that opened them**, in the browser only:
  `/lexicon?start=quiz` lights Practise, and a `/menu` drawer More opened
  (`#plan`, `#tools`, `#maitre`) lights More, remembered as `via: 'more'` in
  the entry's state once the hash is cleared; `parentOf` gives both the same
  parent.
- **A screen inside a page is a shallow entry:** the deck screen and the run
  on `/flashcards`, the quick quiz on `/quizzes`, the study card and the
  editing page on `/menu`. Push with `nav.pushShallow` (it stores the leaving
  entry's scroll as `ooty` first), change within a screen with
  `nav.replaceShallow`. The whole run or round rides in its entry's page
  state, results included, so a pop back to it from another page draws it as
  it was; a cold load or a reload of a run with no state falls to its parent.
- **One card style.** `DeckFrame.svelte` is the card screen (position line,
  Front or Answer, Flip, then Got it and Again). `/service/deck/study`,
  `/menu/quiz?mode=cards` and `/lexicon?start=flash` forward to it with a
  replace; `/menu/quiz` has no mode chips, each mode is its own address from
  its Quizzes row. Grades are unchanged: a house card writes `card-item` in
  the house drill slot, a Floor Deck card `close` (Got it) or `missed`
  (Again) once per card per local day, a Lexicon term nothing.
- **Due today is one function**, `src/lib/today.ts dueToday` (pure, tested):
  due cards (the house's Again, the deck's owed at the level, the level's due
  terms, and since 12 October 2026 the Cuisine cards due at or below the
  level, `z:` references, after the terms) then new ones (the house first in
  menu order, then the level's unseen cards; never a Cuisine card, so a fresh
  device counts what it counted before Cuisine), 20 a run, 10 new at most. The pill, the level page's row and
  the Flashcards root all read it through `stores/today.svelte.ts`, which
  waits for `house.booted` so a fresh device counts Brennan's.
- **The quick quiz** deals dish questions from `dealRound` and questions
  from the level (Floor Deck cards by `mcFor` with no traps, Lexicon terms by
  `optionsForTerm`), and since 12 October 2026 two of Cuisine's multiple
  choice questions: four, four and two with a house, eight and two without,
  each side topping up the others (`src/lib/quick-quiz.ts`, pure and
  tested; with no Cuisine to ask it deals five and five as before). Each is
  graded as its engine grades; its results list every miss with `Study this
  card` or `Read about it`, and `Study the misses` deals them all on the
  card screen (`?deck=misses&h=&c=&t=&z=`, a Cuisine miss as the card its
  question teaches). The level page's own Quick quiz door still says five
  and five: the level page is pinned and was left as it was.
- **`tests/consolidation.spec.ts`** walks the back chains (by the button and
  the gesture), the old addresses, the one row of tab words, one Back on
  every screen at scroll 0 and 2000, the owner's morning, one count and the
  first morning. Tabs are tapped there with a dispatched click: Playwright's
  own click scrolls a sticky target into view first, which no phone does.

## The Plates: twenty illustrated reference plates, read and never graded

The owner drew twenty reference posters (27 Sep 2026) and asked for them as
study material: three cut charts (chicken, pork, beef), three fish cases
(Pacific, Atlantic, Gulf Coast), ten regional larders (Northwest, Southwest,
Midwest, Northeastern, Southeastern; vegetables and fruits), a spice plate, a
mushroom plate, the great cheeses and a charcuterie board. They are
GENERATED pictures and they contain real errors (a wrong season, a fish in
the wrong ocean, a cut on the wrong primal), so the app never shows a plate
without its transcription and its corrections under it.

- **The data is authored text, not the picture.** `tools/derive/plates/<slug>.json`
  holds a full transcription of each plate (`groups` of `items` with the
  printed name, an optional `printed` spelling where the poster misspells,
  a `sub` line and labelled `facts`; `panels`, `footer`, `corners`,
  `regionLine`; an `illegible` list for what could not be read; and
  `corrections`, each `{on, says, should, why}` anchored to an item, group,
  panel or part name). They were written by a transcribe, verify, two
  fact-check, judge pipeline (default drop), then read by hand: 463 items, 122
  corrections, 31 illegible notes. `tools/derive/plates.mjs` is the gate
  (`checkPlate`: the shape, the kind's fact labels, Title Case names, no
  duplicate, at least six items, every correction anchored, both picture files
  on disk and in `images.json`) and the build (`buildPlates`), emitted as
  `plates.json` and loaded lazily by `loadPlates()`.
- **Kinds decide the fact labels and the links.** `KINDS`: cuts (Cook), fish
  (Cuts, Flavor, Best prep), produce (Season, Where, Flavor), pantry (Flavor,
  Use, Latin, Best uses), board (Country, Style, Character). Every item is
  matched by folded name (`foldName`: slug plus de-plural) against the deck's
  terms and aliases and the Lexicon's terms, but only within the deck sections
  and Lexicon categories the kind may draw from (`LINKABLE`: the oyster
  mushroom is not the oyster in the fish case), and on the three cut charts a
  card must name the plate's own animal at least as often as another
  (`ANIMAL`, over term, aliases, gist, why, note and origin: so the pork
  plate's Tenderloin does not land on the beef card). Nothing is hand-mapped;
  64 deck links and 196 Lexicon links at the first build. A plate's
  `deckSections` and `lexiconCategories` are the sections it hit twice or
  more (`SECTION_HITS`), and the deck landing ("The plates"), a card's
  `.further` door ("On the plate") and the Lexicon's "Drawn on" line under a
  category heading all read those back.
- **The pictures are on demand, never installed.** `static/plates/<slug>.webp`
  (q65, about 6.8 MB together) and `<slug>.thumb.webp` (360 px, 662 KB) are
  served by the app and kept by a Workbox CacheFirst route (`plates-v1`, 48
  entries, a year) in `vite.config.ts`. The SvelteKit PWA plugin appends its
  own `client/` glob (which names webp) whenever ours does not start with
  `client/`, so the ignore `'**/plates/*.webp'` is what keeps them out of the
  precache; `verify-build` asserts the text chunk is precached, at least 40
  pictures are on disk and none is in the manifest. Transcriptions are
  precached (35 KB gzipped) because the owner raised the cap to 3.0 MB for
  them (see "Conventions" and `CAP_MB`).
- **The eighth level subsection.** `SUBSECTIONS` gained `plates` (counted:
  false, placed: true, after the deck): placed by the standard in
  `tools/derive/levels/plates.json` with reasons (3 / 16 / 1 / 0; Chef has
  none and its line says every plate is read at the levels below), no `MINIMUMS` on purpose, read and never
  graded like Food Safety (`subsectionProgress` returns `NEVER_GRADED`). The
  level page lists the level's plates with doors to the first and to the wall.
- **The routes.** `/plates` is the wall (five rows by kind, thumbnails lazy
  and decorative, each plate's level, count and number of corrections);
  `/plates/[slug]` (prerendered from `entries()`) is the picture with a
  full-size link, "What the plate gets wrong" FIRST, then the transcription
  with its links ("The card" to `/service/deck/study?card=`, "The Lexicon" to
  `/lexicon#slug`), the panels, an eight-question quiz (`src/lib/plates.ts
  plateQuiz`: fact, item and group shapes in turn, four options, every item at
  most once; it RECORDS NOTHING, the e2e proves the drill log stays empty), the
  edge text and the neighbours. Both routes are under Levels in `OWNS`, in
  the a11y, layout and nav suites, and `tests/plates.spec.ts`.
- **Regenerating a plate.** Replace the picture through the scratch sharp
  script's MAP (full at q65, thumb at 360 px q60, both rows in `images.json`),
  rewrite its transcription file, and the gate does the rest. The plates that
  carry the most corrections (southwest-fruits 12, northwest-fruits 11,
  atlantic-fish 10, pacific-fish 9, pork-cuts 9, northeastern-fruits 9) are
  the candidates.

### Teaching folio replacement, 27 September 2026

The preceding Plates notes describe the archived first edition. The current
edition replaces the default twenty posters with twenty six-subject specimen
folios and source-backed HTML teaching guides. See `docs/teaching-folios.md`
for the content, imagery, archive, cache and publication contracts. Quiz answers
now come only from `tools/derive/plates/teaching.json`, never the original
transcriptions or their historical correction notes. All original posters and
463 entries are retained in the explicitly labeled archive. New images use
versioned `-v2` filenames and are still excluded from the offline core install.

## The primers: one reader per level per subsection

A level page says "42 at this level" and lists the items; it did not say what
those forty-two techniques have in common, which to take first, or what the
level above asks of the same subject. The primers do (27 Sep 2026): one
written reader per level per subsection that holds items (31; Chef has
no plates), three to seven paragraphs for the cook standing at that level,
on `/level/[n]/read` with a "Read first" door from each subsection of the
level page and one above the list. Read, never graded: nothing on the page
is recorded, and the e2e proves the store stays empty.

- **Authored, gated, emitted.** `tools/derive/primers/<level>-<subsection>.json`
  is `{level, subsection, lede, paragraphs, cites, next}`, written by the
  procedure in `tools/primers/README.md` (a brief per primer carrying every
  item's OWN text out of the emitted files, the standard, what "met" means
  there, the doors by name and the names at the neighbouring levels; an
  author, three refuters with different lenses, a corrector, and a critic
  per level reading its primers together with one bounded repair) and
  hand-editable afterwards. `tools/derive/primers.mjs` is the gate
  (`checkPrimer`: shape and lengths, the deck contract's `proseProblems` so
  the same dash, verdict, spelling, sanitation-token and temperature rules
  hold, `LOCK_RE` against unlock, score, percent and pass-mark language,
  `NUMERAL_RE` against a level by its numeral ("Level II": a level is
  named), and every cite an item placed at that level in that subsection whose name
  the text carries, `namesItem`) and the build (`buildPrimers`, after
  `buildLevels`, whose `universe` it takes), emitted as `primers.json` with
  each cite's name and href resolved at build so the read page joins
  nothing. `PRIMERS_COMPLETE` makes a missing primer fail the build once all
  are in.
- **The page.** `/level/[n]/read` is prerendered from `entries()`; its load
  returns the primers whole (they ARE the page, unlike the level page whose
  load bakes only counts). A table of contents, then one `li.primer` per
  subsection in the level page's order: h2, "N at this level", the lede, the
  paragraphs, "Named here" as links, "Next", and a `.train` door back to
  `/level/[n]#key`. The level page's load adds `primed` (the subsections
  with a primer) and shows "Read first" as the first door of each, and
  `a.readfirst` above the list. Under Levels in `OWNS`; in the a11y, layout
  and nav suites; `tests/primers.spec.ts` (skips itself until a primer
  exists); `verify-build` asserts the chunk is precached and four reader
  pages are on disk.
- **Re-running one.** `brief.mjs --only 2-deck`, the workflow, `take.mjs
  --only 2-deck`, `npm run build:data`. An item moved by `tools/levels/`
  leaves a cite behind and the gate names it.

## The Floor Deck: a staff-training deck of menu words

The owner brought a hand-filled restaurant training packet (about 159 terms in
ten sections, a dozen of the answers confidently wrong) and asked for it
combined with what the app knows, corrected, widened to each term's neighbours,
and made into the best study material it can be, for a WHOLE staff. The plan,
with the owner's answers verbatim, is `~/.claude/plans/i-want-to-improve-curious-pebble.md`
on the author's machine; what follows is what a maintainer needs.

**It is not Lexicon entries.** The 479 archive terms are sealed, five FOH
categories are pinned to the term by the service track, and the supplement
format is ingredient-shaped (season, choosing, keeping), which does not fit
Hollandaise or Braised. So it is its own generated data set, linked to the
Lexicon both ways.

### Data

- 281 cards in 14 sections (it shipped at 300 in fifteen; the Southern section
  was removed on the owner's decision, five of its words moving with their ids
  and the rest retired in the ledger).
- Authored: `tools/derive/floor-deck/<section>.mjs` (14 files, machine-written
  by `tools/deck/merge.mjs`, hand-editable after), `tools/derive/floor-deck.mjs`
  (`DECK_SECTIONS` in teaching order within a level, `DECK_LEVELS`,
  `PACKET_TERMS`, `PACKET_ERRORS`, `DECK_GZ_CEILING`, `DECK_COMPLETE`), and ONE contract,
  `tools/derive/floor-deck-contract.mjs`, imported by both the build gate and
  the pipeline's validator so they cannot drift.
- Ids are `fd_NNNN`, minted by `tools/deck/mint-ids.mjs` into the committed
  `floor-deck.ledger.json` and never typed. The id IS the drill-log slug.
  `slugify` cannot emit `_`, so an id can never collide with a lexicon slug.
  The build refuses a hand-typed id, a reused id, a deleted card, or a term that
  differs from the ledger (`mint-ids.mjs --accept-rename`).
- Emitted: `floor-deck.json` (cards plus a `frame`), `floor-deck.traps.json`
  (its OWN file, so `DeckCard` has no traps field and only `/service/deck/test`
  may load it; a test scans the routes for `loadDeckTraps`), and
  `floor-deck.index.json` (ids, terms, aliases, section titles, `byLexicon`:
  what the Lexicon and the hubs read without loading the deck).
- **No allergen verdict, structurally.** `madeWith` items are ingredient nouns
  (a pattern refuses contain, free, safe, without, vegan, allerg, suitable,
  "no", "non"); the sentence around them is never authored but emitted once as
  `frame` ("Classically made with ... Recipes vary. Confirm with the
  kitchen."); `VERDICT_RE` runs over every prose string, traps included.
- Length floors AND ceilings per field, a card total, and a section MEAN
  ceiling, all in `LIMITS`. Writers land near whatever ceiling they are given;
  the mean ceiling is what stops a section drifting there.
- Gists and traps are TERM-FREE (the written test's key must not name its
  answer). `leakNames()` is the term plus its ONE-word aliases: a multi-word
  alias is ordinary words ("Beef Short Ribs" must not ban "beef").
- The build simulates the option-length tell through the same
  `wrongAnswersFor()` the page calls (`src/lib/floor-deck-core.mjs`): always
  picking the longest or the shortest option must not beat chance by much.

### Levels

Every card sits at one of four brigade levels: **1 Commis, 2 Chef de Partie,
3 Sous Chef, 4 Chef** (110 / 122 / 35 / 14 at the first placement).

- **The number is the key.** A card, the index and every URL (`?level=1,3`)
  carry the integer; the names live ONLY in `DECK_LEVELS` and reach the app as
  `floorDeck.levels` and `index.levels`. The contract refuses a string, a name
  or a key outside `LEVELS`, and `checkLevels` holds the names to no digit,
  because the test's result screen names each miss's level and holds no
  figure. `levelsFromSearch` takes exact integer strings only: `?level=commis`
  is null. Progress stays keyed on the card id; nothing about a level is
  stored.
- **Guided, nothing locked.** The engine makes the order: `teachingOrder` is a
  stable sort by level over the emitted order, so a new reader meets level 1
  across every section (in `DECK_SECTIONS` order) before any level 2 card, and
  `pickSession` needed no change for it. The EMITTED file stays section then
  authored: level-first gzipped about 4 KB worse, and a contract test pins it.
- **The landing** opens on `firstUnmetLevel` (derived from the log, held until
  `session.ready`, never stored) or All once everything has been met; the
  sections are that level's subsections, counted at the level. "Met" is the
  app's one rule (`repertoire.ts metSlugs`, since the four levels): a card
  graded met or close, never a miss alone, so `seen` in `levelProgress` and
  `sectionProgress` counts what was met, not what was merely answered.
- **What is owed reaches down, never up.** Under a level scope, misses and due
  cards come from every level at or below the highest one chosen, so yesterday's
  Commis misses lead a Chef de Partie sitting; new cards and the top-up stay in
  scope. Section scopes and All behave as before. The landing's owed note counts
  by the same rule (`owedCount`), and says when some of the day's owed cards sit
  outside the choice. The Lineup shares the rule over the venue log. "Only what
  I missed", "keeps slipping" and the look-up stay deck-wide.
- **The written test** is a whole level across its sections or a whole section
  across its levels, never both (`TestScope`); every level holds at least
  `LIMITS.levelMin` = `TEST_MC + MATCH_SIZE` = 14, checked when complete.
  `defaultTestScope`: `?level` (lowest), then `?section`, then the lowest
  unfinished level.
- Placement: agents against the standard in `tools/deck/README.md` ("Levels"),
  written in by `tools/deck/set-levels.mjs`, reasons in
  `tools/deck/audit/levels.json`. A merge keeps an existing card's level.
- The level name stays OUT of the Lexicon's deck haystack ("chef" would open
  every Chef card) and shows on the row: "also called X · Commis · Fish &
  Shellfish". `FloorCard`'s eyebrow is one expression over `[levelName,
  sectionTitle]`, never an `{#if}` per part.

### Modes, and what each may write

| Mode | Route | Writes |
|---|---|---|
| Flip cards | `/flashcards` (the one card screen; `/service/deck/study` forwards there) | `close` (Got it) or `missed` (Again), once per card per local day; self-judged, so it never promotes |
| Written test | `/service/deck/test` | `met` or `missed`; a level or a section; ends on the misses and **no number**, by the owner's decision |
| Say it back | `/service/deck/say` | `met` or `missed`; the ONE deck mode that sends `oot:round-complete` |
| Lineup | `/service/deck/lineup` | ONLY `house.lineupLog`; nothing about a person |

All of it sits on `repertoire.ts` with `{ oneClimbPerDay: true }` (one rung per
card per local day however many modes ask it; OFF everywhere else, pinned by a
legacy test). A miss is owed until a non-miss on a LATER local day. A reader who
only flips must still reach every card, which is why `pickSession` reserves
`NEW_QUOTA` slots for unseen cards: flips record `close`, which holds a rung.

Pages load the deck in `onMount`, never in `load`: a universal load is inlined
into the prerendered HTML. `FloorCard.svelte` is the one place a card's answers
render, as `class="flash"` / `class="def"`, which puts the whole deck under the
paywall contract in `src/lib/navigation.test.ts` (it now scans components).

### The Lexicon link

`.deckref` ("On the floor") sits inside a `.lexcard`, AFTER `.xrefs` and never
in it: "Demonstrated in" is a contract about dishes. `.deckhits` rows show
above the groups while the box holds text, from `src/lib/deck-search.ts`'s own
thin haystack (term, aliases, section title), never the Lexicon's `haystack()`,
so the regression counts (brisket 6, porterhouse 1) do not move.

### Adding content

`tools/deck/README.md` is the procedure: brief, the authoring workflow (authors
in chunks of eight, three refuters with different lenses, a corrector that
answers every finding, a critic), `take.mjs`, `validate.mjs`, `merge.mjs`,
`build:data`, `measure.mjs`, `check-displacement.mjs`, the tests. The refute
pass is not optional. Measure after every section: the deck and the rest of
the app share one precache cap.

Expansion at Levels III and IV is its own procedure there ("Expanding at
Levels III and IV": a roster workflow decides the words, `add-stubs.mjs`
writes the stubs and the intended levels, `author-all.workflow.js` writes
every section at once as child runs, `split-run.mjs` feeds `take.mjs`).

Two things the fifteen sections taught, both now in the code: a menu writes
the plural ("pan-roasted chanterelles"), so dish lines and say-it-back match a
name or its plain -s/-es plural (`nameInText`, `floor-deck-core.mjs`), and
anything irregular goes in `aliases`; and the recipe-link rule
(`recipeProblems` in the contract) runs in the validator as well as the build,
because it ran only in the build and two merged sections failed there. The
redactor matches a word within one letter, so an alias can blank a near-miss
("Fluke" took "flake"); word the gist and why around it rather than weakening
the redactor. `DECK_COMPLETE` is true: a stub, a missing packet term or an
untrapped packet error fails the build.

## Sanitation: the guide's silences, made load-bearing

The fifth and last time the reachability pattern appears, and the only one
where the finding was to build LESS. The substrate is two entries: the
food-safety entry is 701 characters and reached three recipes crosslinks.mjs
picked on keyword score (key lime pie, pretzels, a tomato sauce); the
inspections entry is 1,535 characters and reached nothing at all.

**No per-recipe hazard flag exists, and one must not be added.** Five candidate
rules were written and measured against the corpus, and all five failed across
three adversarial lenses; 0 of 15 verdicts survived:

- stated-temperature: 12 hits, precision **0/12**: every hit is correctly
  cooked rare beef, medium salmon or a rested pork chop
- raw-protein: flags a salmon hot-smoked to a probe-verified 60°C while MISSING
  carbonara, caesar, aioli, hollandaise and lox. Recall ~44%
- live-shellfish: flags shucked oysters going into a 190°C fryer, misses live
  quahogs steamed open
- cook-chill: not reproducible from its own spec; the count moves 6/8/9/11
- preserve-uncooked: 3 of 6 hits vanish when the kill-verb list is widened

**A missed hazard is worse than ten false ones, and these miss in that
direction.** `assertNoRecipes()` in the module walks the shipped object and
fails on any string that is a recipe slug or any field named recipes/hazards.
Do not revive these by tuning a regex: a *corrected* undercooked-protein rule
returns ZERO hits on this corpus. There is no hazard of that shape to find.

### What is gated

Clauses forward and reverse (parseRepairTable is reused, but only because it
was measured on these two entries specifically: exactly 3 labels and 2, no
false positives: it produces junk on other prose). Thirteen literal evidence
substrings. Two numeric facts read back out of their own evidence in BOTH
directions, closing economics.mjs's original hole from the start.

Three gates are unusual enough to name:

- **The disclosed conflict.** The guide states 4–60°C in one entry and
  4.5–54.5°C in another and never reconciles them. The page discloses both
  rather than picking, because picking is a safety judgement this app has no
  standing to make. The gate's first draft was **unreachable**: pinning the
  figures inside the evidence string meant a changed number read as a *deleted*
  statement, so the "these must still differ" branch could never fire. The
  anchor is number-free now and the numbers are read from the window before it.
- **The C/F disagreement.** `4°C` rounds to 39°F; the guide writes 40°F. Safety
  strings are therefore never passed through `convertLine`, which would turn
  "4–60°C (40–140°F)" into a sentence with two different Fahrenheit ranges. The
  DISAGREEMENT is gated, so a corrected guide forces the copy to change.
- **The gaps.** Each asserts the guide still NAMES a practice and still states
  NO figure for it (`ppm`, `critical limit`, `reheat to`, `defrost` must appear
  in zero definitions). That second half makes filling a gap with invented
  regulatory content fail the build rather than pass review.

`readNumbers()` is deliberately NOT economics.mjs's `split(/[^0-9]+/)`, which
reads `4.5–54.5°C` as [4, 5, 54, 5]. economics.mjs is left alone; its integers
gate fine, and re-cutting a working gate to share a helper churns it for nothing.

### The allergen screen

Found while surveying this feature and fixed with it, because a safety-branded
page next to a broken allergen display is worse than neither. The recipe page
rendered `Contains` only when a flag was true, so **101 of 970 recipes showed
nothing at all**, hummus among them, over a line reading "150g good tahini".
Absence read as clearance. diet.mjs's own comment already stated the policy the
display was breaking: an empty list "reads as 'no allergens' rather than 'we
don't know'".

The block now always renders and names both what was screened and what was not
(sesame, soy, celery, mustard, sulphites, lupin, molluscs, peanuts: measured
prevalence 157/95/78/72/40/38/30/0). Closing the vocabulary to all 14 is a
diet.mjs project with its own keyword review and is deferred; `allergens.test.ts`
asserts NOT_SCREENED stays non-empty so the day it lands, the copy must change.

## Known remaining work

- None planned. The content backfill completed 2026-08-08: all 320 thin "from
  the pass" notes rewritten in src/lib/data/notes.json (the overlay keeps the
  raw extraction WORD-identical to the archived original; byte-identity ended
  with the em dash sweep of 29 Aug). Measured: move notes.json aside and
  build:data still exits 0 saying "all gates passed" while those same 320 index
  entries change, so the overlay is a silent dependency. `npm run
  report:notes` is the ledger and reads zero. New authoring goes through the
  same overlay; the parity harness exempts overlaid slugs automatically.
- 143 recipes still carry no technique tag, spread thin (no chapter has more
  than five). Some are correct: a three-ingredient drink demonstrates nothing.
  `npm run report:tech "<chapter>"` is the working material if the table is
  widened further. (This figure was 146 in an earlier version of this note and
  in a draft comment, both times reasoned rather than measured; the build now
  gates it in technique-standards.mjs's ceiling sentence.)

## Fall 2026 training collection

`src/lib/data/fall-menu-2026.json` is a dated, read-only curriculum transcribed
from the owner's eight food sheets and one cocktail sheet. It does not replace
House records or approve Maître d' marks. Background claims cite the collection's
source registry; printed ingredients and dietary wording remain separate from
kitchen questions. No cocktail measures, glassware or production methods are
inferred. `tools/port-fall-menu.mjs` generates the Ledger's `js/data-fall-menu.js`;
run it after editing the JSON and use `--check` before releasing both rooms.

The reader is `/menu?view=fall`, with `kind=dish|cocktail|all` and optional `item`.
Flashcards reuse DeckFrame with `f:` references, the `fall` decks and `f=` misses.
Grades use the bounded local drill log under `curriculum-fall-2026`, never a live
house, menu, professional level or exported training record. Today's fall practice
is a separate ten-card door, prioritising misses, unseen cards and older practice;
it does not change the existing Due today count. `fall-menu.test.ts` pins the
coverage, stable IDs, references, scoped decks, round and latest-verdict behaviour.

The companion `fall-menu-art-2026.json` holds one reviewed, AI-generated ingredient
study per item. These are selected components, never confirmed house plating or
cocktail presentations. The captions, HTML teaching keys and context qualify what
the picture can establish; recipes, portions, glassware and allergy decisions do
not come from an illustration. Exact generation and correction prompts live in
`docs/fall-menu-image-prompts.txt`.

`FallTeachingImage.svelte` reuses the accessible PlateIllustration viewer. Reading
pages show the picture and key; flashcards mount them only after reveal and after
opening a closed disclosure. Modal keyboard input must never grade the card.
`tools/port-fall-menu-art.mjs` generates Ledger metadata and mirrors the full and
thumbnail WebP files byte for byte; use `--check` before release. Immutable `-v1`
paths live under `house/brennans/`, stay out of precache, and use `plates-v1` with
a 160-entry bound. Change filenames when replacing an image. The browser check
`tools/check-fall-art-browser.mjs` covers recall isolation, all studies in both
service themes, small screens, zoom, fallback, and optional production offline
checks (`FALL_ART_OFFLINE=1`).

## Testing

`npm test` (192 unit) · `npm run test:e2e` (45 Playwright: regressions named for
the original's line numbers, offline in real Chromium, axe, print PDFs, and the
parity harness that runs the archived original against our build output).

**Every a11y view was checked with an EMPTY session until 2026-08-27.** Whole
sections were therefore never looked at: the shopping list, the cellar picker,
The Pass, The Repertoire; and an unlabelled `<select>` (axe: CRITICAL) sat on
the menu page for as long as the section existed. `seedSession()` in
tests/helpers.ts puts a session in via `addInitScript` before page scripts run;
the SEEDED block in a11y.spec.ts uses it. Proof it works: reintroduce the
missing `aria-label` and the empty-session menu test still passes while the
seeded one fails. **A page with no user data is not the page users have.**

**One e2e test is currently RED and it is not a flake:** `axe: recipe grid has
no serious violations`. `static/shared/oot-home.css` stacks `opacity: .6–.68`
on top of already-muted text in six rules (`.oot-sec-head span`,
`.oot-today-sub` and four more), which measures 2.32:1 to 3.17:1 against day
service's paper where AA wants 4.5:1. It is a SHARED-layer defect: every wing
renders those bands, so the fix belongs in the Outside Of Time monorepo and
must be re-vendored here, not patched in this copy alone. Dimming already-dim
text is the trap; a border weight or a different token carries "quieter"
without taking the words away.

Hard-won rules the suites encode; do not relearn these:

- **e2e runs against `tools/serve.mjs`, never `vite preview`.** SvelteKit's
  preview middleware serves only route-manifest files: the precached offline
  shell 404s (whatever it is named, 200.html and fallback.html both), the SW
  install fails, and the browser silently discards the registration. serve.mjs
  behaves like the real static host. `npm run preview` uses it too.
- **The offline shell ships as `shell.html`**, a postbuild copy of the adapter's
  fallback, because servers treat the configured fallback file as internal
  config. `404.html` is a third copy, for GitHub Pages.
- **Never reuse a running preview server across a rebuild**: sirv-style
  servers manifest files at startup and 404 new chunk hashes. Playwright always
  starts its own (`reuseExistingServer: false`).
- **Wait for `html[data-hydrated]`** (the layout stamps it from an effect)
  before interacting: prerendered pages look alive long before listeners attach.
- **`paths.relative: false` is load-bearing**; without it the SW registers
  './sw.js', which 404s from any deep link.
- **`navigateFallback` must be RELATIVE (`'shell.html'`).** Workbox resolves
  precache keys against the worker's own location, so under a base path a
  root-absolute `'/shell.html'` points at the domain root, which was never
  precached; `createHandlerBoundToURL` throws `non-precached-url`. The throw
  lands AFTER `precacheAndRoute` and BEFORE `registerRoute(navigationRoute)`,
  which is why this hid so well: the install listener is already attached, all
  75 entries still cache, and only offline NAVIGATION is dead. Every e2e test
  stayed green for months because localhost:4173 serves from the root, where
  both spellings resolve identically. Only a based build can see it, which is
  why verify:build now resolves the fallback against `BASE_PATH` and asserts
  precache membership rather than grepping for the string.

## Study menus: the house's page as a training tool

With a house current that holds dishes, `/menu` opens on the study view
(docs/study-menus-design.md, 2.2), not the editing page. "Edit the menu" shows
today's page unchanged; it is component state, never saved, and decided once
per load (and again only when the device goes from no house to one), so a
house a person is building by hand stays on the editing page as dishes go in.

- **The rules are `src/lib/study.ts`, pure and tested.** The design files them
  as `src/lib/house/house-study.ts` beside the engine, ported to the two vanilla
  wings; that directory is the engine's, so the Table's copy lives here with
  the same names and signatures, and becomes a re-export the day the engine
  module lands. Kept marks only, read through `kept()`; nothing reads, infers
  or shows an allergen. The service note is printed verbatim under the fixed
  eyebrow, and "No service note yet. Ask at lineup." when there is none.
- **The card rides in the history.** Opening a card is SvelteKit's shallow
  `pushState('#d-...', { study })`, so a phone's back gesture closes it; Next
  and Previous replace the entry. A cold `/menu#d-...` (or `#dish-...`) opens
  the card once the house is read. The list's scroll and focus come back on
  close, after the router's own popstate scroll (two frames), and the chip
  row scrolls sideways by `scrollLeft`, never `scrollIntoView`, which moved the
  page and undid the restore.
- **The round trip to the flash cards keeps the place**: the page exports a
  `snapshot` (query, section, meal, scroll), and the cards are a push to the
  Practise tab, so Back returns to the study view where it was.
- **Links in this app are matched, never mapped** (`src/lib/study-links.ts`):
  whole-word hits of the deck's terms and aliases, the Lexicon's terms and the
  techniques in the dish's own text, overlaps to the longest, and a one-word
  name not linked behind a capitalised word that does not open its sentence or
  list item ("Canadian bacon" is loin, the deck's Bacon is belly). The dish's
  name is exempt (menus set names in title case) and so is the kept "how it
  tastes" part ("bright and tart" is sour, not the pastry card). Measured on
  the v1 Brennan's pack, 3 October 2026: 51 of 62 dishes link the Floor Deck,
  32 the Lexicon, 2 a Library recipe (Bananas Foster, Tarte Tatin). The data
  comes through the existing precached loaders, so the block works offline.
- **Cross-room links** (`src/lib/wing-links.ts`) are drawn only on the shared
  origin (`base === '/table'`), for an item in the house, and when the network
  is up or the room's own entry point is in the caches. The standalone build
  the e2e suite runs draws none, by rule; the address shapes are proved in
  wing-links.test.ts.
- **Flash cards** are the Practise tab's (the consolidation, above; Flashcards until 17 October 2026): the
  study view's card buttons open `/flashcards?deck=menu`, `menu:{section}`,
  `menu-weak`, `menu-parts` or `item:{id}`, one card per dish (`itemCards`),
  and `/menu/quiz?mode=cards` with its scope forwards to the same decks. Got
  it and Again appear only after Flip and record `card-item` in the house
  drill slot, which the study header's progress reads back.
  `mode=drill&section=` deals `dealSection`. The study view's meal rides
  along as `meal=` on every round it deals (design 1.1), and the quiz filters
  `dealSection` by `inMeal`, so Dinner never deals a breakfast dish.
- **The first screen at 390 by 844 holds two whole rows**: no lede on the
  study view, the switch on the h1's line, the progress on the facts line,
  the export line at the foot of the list. study.spec asserts it.
- **The offline-ready line** moved out of the dock into normal flow under the
  modebar (`stores/sw-status.svelte.ts`), dismissed by Good or after eight
  seconds; the Reload prompt stays docked.
- Specs that test the editing page with a house on the device open it through
  `gotoEditing()` in tests/helpers.ts. The precache figure is whatever
  `npm run verify:build` prints against `CAP_MB`.

## The components and the comparisons (5 October 2026)

What every dish, drink and wine is made of (its ingredients, techniques and
stories) and what to compare it with. The plan is section "CURRENT WORK (5 Oct
2026)" of the session's plan file; what a maintainer needs:

- **The schema** (`src/lib/house/house-schema.ts`, ported as ever):
  `House.components` is an OPTIONAL list (written only when it holds one) of
  `HouseComponent { id 'c-', kind ingredient|technique|story, name, say?,
  explain?, card?: Mark<{front, back}>, itemIds, termIds, ts }`, ONE card per
  component shared by every item that names it. `ItemBase.compare` is a
  `Mark<CompareEntry[]>` (`{ app table|ledger|codex|classic, ref, label,
  same, different }`, at most `COMPARE_MAX` two), so `isMark` takes a list of
  records as well as a list of strings, never a mix. `HouseVideo.componentIds`
  is written only when it names one. Merge, refresh and the pack treat both
  like every other list and mark: a new edition's components arrive and a
  person's marks survive (house-components.test.ts). The validator's caps are
  `COMPONENT_WORDS` and `COMPARE_WORDS`; the floors (`COMPONENT_FLOORS`, 80
  words of explanation, 20 on a card's back) are the pack builder's only.
  `static/shared/oot-house-ui.js` gained the review steps `compare` and
  `components`.
- **A Table ref is an address**: the builder turns a fragment's recipe or
  technique slug into `recipe/<slug>` or `technique/<slug>`, so every room
  links it without the Table's data (`wing-links.ts compareHref`). A Codex ref
  naming a house wine by its exact name becomes that wine's id; a grape,
  producer or primer stays a name and opens through the Codex's `#ref=` door.
- **The chain**: `tools/house/build-brennans.mjs` reads the fragments
  (`engine.mjs readFragments`: `brennans/components/*.json`, or
  `BRENNANS_COMPONENTS`, or `--components <dir>`); unknown item, term or
  component names fail the build; c- ids come through `ids.ledger.json`
  (`components:<key>`, so `--mint` on the first build). `engine.mjs
  componentProblems` holds the shipped edition to the content rules (80 to
  160 words in paragraphs, the card's caps, no dash, no banned word, no
  allergen verdict, no research provenance (`PROVENANCE`: the research of a
  date, a search, pages read on a day, the pack, an earlier card, Wikipedia;
  the fact is said as its source says it, dated "as of" where a date is due,
  and the source stays in the fragment's sources), names and years in a
  source by `sourceProblems`, the note rule shared); `countProblems` reads its component figures from the
  fragments (`fragmentCounts`). `tools/house/check-compare.mjs` resolves every
  in-app ref against `src/lib/data`, the Ledger's COCKTAILS and the Codex's
  GRAPES, GRAPES_PLUS, WINE_PRODUCERS and PRIMERS (`LEDGER_SRC`, `CODEX_SRC`,
  else the siblings); `--fragments` checks the authors' files before a build.
  The year rule is weak in practice: the Binwise snapshot prints a figure for
  nearly every year, so a year is held only in a source without one.
- **The screens**: `MadeOf.svelte` on the study card (What it's made of,
  Compare with), `study.ts componentBlocks` and `compareRows`; the
  Practise tab deals `components`, `components:{kind}` and
  `item-components:{id}` (k: references, graded `card-component` under the
  component's id); Part by part leaves component cards out.
  `tests/study-components.spec.ts` walks the card and the decks at 390 by 844.
- **Staging, for authors working in parallel (17 October 2026)**: a chunk's
  overrides go in `brennans/_staging/<name>.overrides.json` (`{ entries: [...]
  }` in overrides.json's own shape) and its component fragments in
  `brennans/components/_staging/<name>.json` (a fragment's own shape), never
  in overrides.json or a fragment file, until an integrator merges them.
  `build-brennans.mjs --staging a,b` is a dry build: the base files plus those
  chunks (the staged entries after the base entries, numbered on from them;
  the staged fragments after the edition's), written under
  `brennans/_staging/out/<a+b>.house.json` with its own dash and spelling
  logs, ids minted in memory and the ledger never written.
  `validate-pack.mjs --file <that house> --staging a,b` holds it to every
  gate but prints the edition's fixed counts (`countProblems`) as advisory,
  reading the staged fragments with the edition's (`readFragments` and
  `fragmentCounts` take an `extra` list; `engine.mjs STAGING`,
  `stagingNames`, `stagingOverrideFiles`, `stagingFragmentFiles`).
  `readFragments` never reads `_staging` on its own. A dish a house page
  prints with no price (the Fall 2026 training sheets) files on `dish:+` with
  `priceUnknown: true`, an empty price and no printed prices, and the
  assembly refuses it unless an `ask:+` with `blocksField 'price'` names it.
  The drinks stand in the order the house prints them (18 October 2026): a
  `house` override sets `cocktailOrder`, every drink once by name, and the
  builder orders `cocktails` by it before grouping the sections, refusing a
  name the house lacks, a drink named twice or missed, or an order that splits
  a section; the field never reaches the pack. The ten sections are the menus'
  own headings, from Billboard Songs from 1946 to Luxury Roost Bar Cocktails,
  so the Ledger's Brennan's page, the Table's drink rows and the Codex read
  the menus' order.
- **The five-star card edition, stage one (31 October 2026)**: `Lines` gains
  the optional `sale`, the two sentences a server says under the description
  to sell a wine, capped by `LINE_CAPS.sale` at 45 words and held by
  `SALE_RULE` to a floor of 15 words and at most two sentences
  (`saleProblems` and `sentenceCount` in house-lines.ts, the code `word-cap`),
  written only when it says something (`OPTIONAL_KEYS.Lines`); `TIMED_LINES`
  names the three timed lines the drills deal and grade, which the sale never
  is. A wine's `firstPickIds` is derived by the builder from the dishes whose
  `pairing.wineId` is the wine, in the house's dish order, with the derived
  `secondFor` (the dishes whose `secondId` is) and `offeredWith` (dish and
  bottle tier, `OfferedWith`) beside it; no override sets any of the three
  (a `firstPickFor` list on a wine:+ add fails the build), a pick is changed
  on the dish's side, and the build prints the guide's FIRST PICK FOR
  disagreements by name. `engine.mjs sellingProblems` applies BANNED_WORDS to
  every selling line (the timed lines, the sale, a pairing's sayIt,
  whyThisWine, stepUp, secondWhy, zeroProofWhy and why, and each bottle
  tier's why and sayIt) under the code `banned-line`, fatal in validate-pack
  and check-pack; both print the count of wines with a sale and take
  `--require-sale`, which makes a wine without one fatal (off by default
  until the sale edition fills them).

## Cook at home: the training kitchen (5 October 2026)

The owner asked for training dishes to cook at home on the way to master
chef: 25 each of breakfast, lunch, dinner and dessert at every level, so
Chef ends at 100 of each, step by step at the most detail, with a film for
each, right under Today's study and Due today on the level page.

- **The source** is `src/lib/data/kitchen/`: `curriculum.json` (the ladder,
  400 rungs) and `level<L>-<meal>-<meal>.json` (the full dishes), held to
  the binding entry shape by `tools/kitchen/check-training.mjs` (US measures
  with metric, °F beside °C, no dash, British spelling, no level numeral,
  every Brennan's link an exact pack name, a verified film only with its
  WebSearch evidence). `src/lib/kitchen.ts dishProblems` is the same shape
  at runtime: the loader refuses a level file that breaks it.
- **The emit**: `npm run build:kitchen` (the gate, then
  `tools/derive/kitchen.mjs`) writes `static/kitchen-data/level-<L>.json`
  (one level whole, about 250 KB gzipped each, NEVER precached: fetched
  when a dish opens and kept by the NetworkFirst route
  `oot-table-kitchen-v1` in vite.config.ts) and
  `src/lib/data/kitchen.index.json` (slug, level, meal, n, title, cuisine,
  times, difficulty, serves: about 13 KB gzipped, precached as a lazy
  chunk so the level page's lists, the progress and the Repertoire's names
  work offline from the first launch). `kitchen.test.ts` fails on a stale
  emit; verify-build asserts the four files ship outside the manifest and
  the index chunk inside it. The directory is `kitchen-data`, not
  `kitchen`, because `/kitchen` is the page.
- **The page** is ONE prerendered `/kitchen`: `?d={slug}&level={n}` is a
  dish, nothing is the course overview. The query is read in
  `afterNavigate`, never in load; four hundred prerendered pages were the
  alternative and buy nothing. Its parent is `/level/{n}` from the address
  (`nav.ts parentOf`), under Home in `OWNS`, and it counts as a cooking
  surface for the timer bar. Cook mode is the recipe page's `CookMode` with
  three optional props: `guides` (each step's look, and its mistake and fix
  behind a disclosure), `ratings` (a dish with no standard asked in words
  on the last screen) and `prep` (the mise en place). **Cook mode opens on
  the mise**, ahead of step 1, with its ticks (bound to the page's list) and
  a timer on every line that states a time (timer index `-(k + 1)`, so a
  mise timer never collides with a step's): real cooking sits in the mise
  (maqluba's stock braise, the mooncake dough, the rösti parboil) and a
  cook mode that began at step 1 sent cooks to a step calling for a stock
  nobody made.
- **The level page marks re-cooks**: a cooked dish past its date reads
  "Due again" and a Cook again door names the most overdue in the meal
  (`kitchen.ts recooksDue`: the Repertoire's fold and `dueList` order,
  scoped to the meal's kitchen keys).
- **The grill is the British overhead element**: check-training refuses a
  dish whose first such mention (page reading order) is not glossed
  "grill (broiler)"; "broiler" is otherwise refused as American. A dish
  that needs the broiler never also warms plates in a low oven: one home
  oven cannot be both (plates go in hot water, or after the grill is off).
- **The record**: a cook goes through `session.markCooked` like any recipe,
  under the namespaced slug `kitchen:<slug>`, because more than a hundred
  kitchen slugs are also Library slugs and a bare slug would fold the two
  histories together (`slugify` cannot emit a colon). So it counts as
  cooking everywhere (`cookedDishes`, the Repertoire, More's re-cook count,
  the day studied) and returns on the 14/35/90/180/365 ladder. The rating
  is three words (`RATINGS`: Nailed it, Nearly there, Not yet), each one
  grade, so the word moves the interval; no stars, no number. Notes are
  `session.notes['kitchen:<slug>']`. No SessionState field was added, so
  `mergeSessions` needed nothing.
- **The Brennan's link** is drawn only when the house on the device holds
  an item of that exact name (folded for case and curly quotes): a dish
  opens its study card, a cocktail or wine its room through `roomHref` on
  the shared origin; anything else stays words.
- `tests/kitchen.spec.ts` walks the section, a dish, cook mode (mise
  first, a mise timer), marking cooked, Due again, the notes, Back and a
  level cooking offline at 390 by 844. Offline is proved from the cache,
  never with `context.setOffline`, which in this Chromium does not stop the
  service worker's own fetches: the spec asserts `oot-table-kitchen-v1`
  holds exactly `level-1.json`, aborts `/kitchen-data/*` with
  `context.route` (it sees worker traffic), opens another level 1 dish and
  asserts a level never opened says so.

## Cuisine: the sixth tab (12 October 2026)

The owner, training at Brennan's, asked as master chef and trainer for a deep
dive into French and Creole cooking, "expansive and in depth", in a tab of
its own, drillable and learning focused: the stocks and the five mother
sauces, the holy trinity, the methods, the larder, the old houses, every
Brennan's dish on its foundations, pastry, kitchen French, the history and
food safety. The plan is the session plan's section "NOW (12 Oct 2026)".
What a maintainer needs:

- **A tab from 12 to 17 October 2026, now a shelf of Brennan's.** Cuisine
  was the Table's sixth tab word for five days; since 17 October it is
  reached from the Brennan's page ("The cooking": a lead door and the twelve
  chapter doors) and from the Library's Cuisine door, lights the `Brennan’s`
  word (`OWNS` lists `/cuisine` under `/menu`) and its root's parent is
  `/menu`; every `/cuisine` address and screen is unchanged (the section
  "Brennan's, the house tab" at the end of this file).
- **The phone CSS, measured.** The rules that fit six words in one row at
  390 and 375 stay for five, every box at least 44 by 44: `.modetab` pads 2
  px a side, `min-width: 44px`, `.64rem`, no tracking; `.modebar-inner` gaps
  4 px with a 6 px right gutter; under 400 px the words are `.6rem` and the
  gaps 3 px; and the due pill is a corner badge (`position: absolute; top:
  2px; right: -2px`). Measured in Chromium on the built copy, 17 October:
  Home 44, Brennan’s 61, Practise 51, Library 44, More 44 px wide, 46 tall
  (More 47), one row, 56 px open between Library and More at 375 and 71 at
  390 (the six-word figures of 12 October were 44/68/46/44/44/44 with 4 px
  to spare). The numbers are in the CSS comment; `tests/consolidation.spec.ts`
  test 9 and `tests/brennans.spec.ts` decide, not the arithmetic.
- **The pipeline.** `tools/cuisine/roster.json` plans the entries (about 165
  in twelve chapters); `node tools/cuisine/brief.mjs <chapter>` prints an
  author's brief (the roster rows, the contract's rules in words, the pack's
  dishes and components, candidate see-also references, an exemplar);
  authors write parts to `tools/cuisine/out/<chapter>/*.json`;
  `node tools/cuisine/validate.mjs --draft <chapter>` holds a draft to the
  contract inside the whole set; `node tools/cuisine/merge.mjs <chapter>`
  (or `tree`, `ladder`) writes `tools/derive/cuisine/<chapter>.json`; and
  `npm run build:cuisine` (`node tools/derive/cuisine.mjs`, `--mint` when
  there are new stems) writes `src/lib/data/cuisine/index.json` (chapters,
  entry heads, card and question tuples `[id, entryId, level]`, steps and
  match heads, the tree, the ladder, the reverse maps, and `dishes`, every
  linked dish's name from the pack, so a reader whose house is not Brennan's
  still reads the dish) and `ch-<key>.json` (one chapter's bodies, cards,
  questions, steps, matches and `labels`, the names of its see-also
  references). ONE contract, `tools/derive/cuisine-contract.mjs`, is read by
  the build, the validator and `src/lib/cuisine-contract.test.ts`, so they
  cannot drift; `CUISINE_COMPLETE` turns on the floors once every chapter is
  written. A field the screens need goes into the build's output, never into
  the authored contract.
- **Ids.** `cz-` and eight base36 characters of a sha1 of the stem key,
  minted once into `tools/derive/cuisine.ledger.json` and looked up by stem
  ever after, so an entry that moves chapter keeps its id and the reader's
  progress with it; the build refuses an unminted, colliding or retired id
  (`--retire <kind>:<key> --reason <text>`). Never type an id.
- **Installed, not fetched.** The store (`src/lib/stores/cuisine.svelte.ts`)
  loads the index as a lazy chunk and each chapter through
  `import.meta.glob`, so a page loads only the chapters it draws, and every
  one of those chunks is precached: Cuisine opens offline from the first
  launch. `verify-build` "Cuisine installs with the app" finds the index by
  its `byDish` key and each chapter by its first card's id, asserts each is
  in the precache and prints Cuisine's cost in KB and KB per entry, the
  figure any later raise is argued from. Whole, on 17 October 2026, it
  cost 718 KB gzipped (4.35 KB an entry) at 165 entries, and 781 KB at
  179 once the larder grew that evening, past the 0.6 MB the plan had
  set for moving the chapter bodies to `static/cuisine-data/` behind an
  `oot-table-cuisine-v1` NetworkFirst route (the Cook at home pattern).
  It stays precached by the owner's rule (raise the cap, never thin the
  material, offline from the first launch), and `CAP_MB` went to 4.5 with
  the reason beside it. The fetched route stays the fallback, never the
  default.
- **One prerendered page, every screen an address.** `/cuisine` is the root
  (the level, In Cuisine today, Next unread at {Level}, the chapter doors,
  the drills, the two diagrams in words); `?ch=` a chapter, `?ch=&e=` an
  entry, `?deck=` a deck screen (`all`, `lv:<n>`, `ch:<key>`, `e:<entryId>`)
  and `&run=1` its run, `?deck=misses&z=` the misses, `?due=1` In Cuisine
  today, `?quiz=<scope>&kind=mc|steps|match` a round, `?view=tree` and
  `?view=ladder`. The query is read in `afterNavigate`, never at load; a run
  or a round rides in `PageState.cz` (pushed with `nav.pushShallow`,
  changed with `nav.replaceShallow`) and falls to its parent on a cold load;
  `nav.ts parentOf` walks entry, chapter, Cuisine, Home. A chapter with
  nothing written is a "coming" row (`.door.coming`), never a link. Built
  only from what exists (tokens, `hub.css` doors, chips and groups,
  `DeckFrame`, `ScopeChip`, `BackButton`): no new colour, font, picture or
  icon; the tree and the ladder are typography.
- **The record.** Every grade is `session.markDrilled('cuisine:<id>')` (the
  `kitchen:` precedent: `slugify` cannot emit a colon, so no Cuisine slug
  can fold into a recipe's or a term's), so no SessionState field was added
  and `mergeSessions` needed nothing. A card: Got it `met`, Again `missed`
  and sent round once more in the run, on the term ladder
  (`TERM_LADDER_DAYS`) with one climb a day. A round's item: right `close`,
  wrong `missed` (a quiz answer holds a rung, it never climbs one). Each at
  most once per item per local day (`cuisine.ts recordable`), from any
  screen. Every reader scopes the log to the ids it knows (`czLog`), never by
  the prefix, so a retired card can never be promised in a count. "I have
  read this" is per device, `oot-cuisine-read-table-v1`
  (`src/lib/cuisine-read.ts`), never exported.
- **Elsewhere in the app.** Flashcards has a Cuisine group: a deck per
  chapter holding cards at the chosen level (`cz:ch:<key>`, every level
  under Show all or Narrow this deck) and Every Cuisine card (`cz:all`),
  dealt in place by `dealCards` as `z:<cardId>` references through
  `deckName`, `members`, `deal`, `resolveRef`, the grade and the learnt
  count, the misses as `z=`. Quizzes has a Cuisine group whose rows open
  `/cuisine?quiz=<scope>&kind=...` (so they light Brennan's and Back
  returns to Quizzes). The quick quiz asks two Cuisine questions and Due
  today appends due Cuisine cards (both in "The consolidation" above);
  `stores/today.svelte.ts` waits for Cuisine's index once and counts an
  index that failed as no cards. The level page is untouched.
- **The name collision.** "Cuisine" the tab is neither
  `CuisineRail.svelte` (the Library's rail of the world's cuisines, its
  chapters) nor `kitchen.ts`'s `cuisine` field (a Cook at home dish's
  national cuisine). The tab's code says `cz` throughout (`Cz*` components,
  `cz-` ids, `PageState.cz`, `z:` references, the `cz:` deck ids on
  Flashcards) so a search for one never lands in the others.
- **Tests.** `cuisine.test.ts` (the engines, the read marks, the shipped
  seed, and a scan of the Cuisine page, its components and its modules for
  dashes, American spellings and a level by its number, with the contract's
  own detectors), `cuisine-contract.test.ts` (the contract re-derived and
  each rule broken once), `today.test.ts`, `quick-quiz.test.ts`,
  `nav.test.ts` (every `/cuisine` form) and `navigation.test.ts` (the five
  words). The e2e suites pinned to the bar hold five words since 17 October
  (`tests/nav.spec.ts`, the consolidation test 9, `tests/brennans.spec.ts`);
  the Cuisine walk is `tests/cuisine.spec.ts`, which reaches Cuisine from
  the Brennan's page.

## Brennan's, the house tab (17 October 2026)

The owner, as master chef and trainer at Brennan's, asked for fewer tabs and
one cohesive flow, Brennan's information in one place, the tableside
descriptions at the very top of every dish, the fall menu under Brennan's
and expanded, and every ingredient and aspect expanded and detailed. The
plan is the session plan's section "NOW (17 Oct 2026)". What a maintainer
needs:

- **The bar** is `Home · Brennan’s · Practise · Library` and More (see "The
  nav" above). `OWNS`, first match wins: More's prefixes, then Practise
  (`/flashcards`, `/quizzes`, `/menu/quiz`, `/service/deck`, `/service/drill`,
  `/practise`), then the Library's, then Brennan's (`/menu`, `/cuisine`,
  `/foundations`), then Home (`/level`, `/kitchen`). The layout's `onTab`
  treats any `/menu` search, hash or editing state as off the root, so a
  tap on the lit `Brennan’s` word from a card, the fall or producers view or
  a section returns to the bare page, and a tap on the bare page only
  scrolls. `parentOf` (`src/lib/nav.ts`): the bare `/menu` to `/` as every
  tab root; the fall and producers views to `/menu`; a card to its view;
  `/cuisine`'s root and `/foundations`' list to `/menu`; `/quizzes`, the
  level test, every `/menu/quiz` mode and `/lexicon?start=quiz` to
  `/flashcards`.
- **The Brennan's page** (`src/routes/menu/+page.svelte`, the study view):
  the house's name as the title and h1 on every view (`My restaurant` with
  no house; "My Menu" is retired); the collection chips `The menu` and
  `Fall field notes`; a jump row of `button.chip` entries (`nav.jumps`) that
  scroll to and focus a `tabindex="-1"` heading with no hash and no history
  (The menu, Fall 2026 which also sets the section filter, The cooking, Your
  terms, The lists, Studies, Videos; Producers is an `a.chip` to
  `?view=producers`; a chip whose target is absent is hidden); then
  `StudyMenu` (the `Fall 2026` section group drawn right after the tastings
  when the house is Brennan's), `HouseLists`, **The cooking** (`#cooking-h`:
  a lead door to `/cuisine` and one `a.door` per chapter of the Cuisine
  index, `cuisine.load()` in `onMount`, the precached chunk) and **Your
  culinary terms** (`#terms-h`: the Fieldbook door, the nine category chips
  to `/foundations?category=`, a go chip to the `foundations:today` deck),
  the drawers and Edit the menu as before. The level page keeps Today's
  study (five doors) and offers one door, `data-door="house"`, to the page;
  the Library lists Cuisine after the Lexicon. ChatGPT's `/foundations` and
  fall screens are untouched.
- **The dish card** (`StudyCard.svelte`): the ten, twenty and forty-five
  second lines open at the top with no buttons (`section.lines`, `#l10`,
  `#l20`, `#l45`; `.fortyfive` takes the display face at the old `.ten`
  size), then the guest line where it differs, the pour line, About it, the
  folios, the pairing and the bottles, the five parts, Who makes it, What
  it's made of and Compare with, Tell the dishes apart, **Go deeper** (the
  Cuisine entries for the dish from `index.json byDish`, grouped by chapter,
  only when the house is Brennan's), **Fall 2026 field notes** (ChatGPT's
  sheet item joined by name through `fall-menu.ts fallItemForDish` and
  `FALL_NAME_ALIASES`, for the Brennan's house alone since the sheet is its
  own, drawn with `FallTeachingImage compact` and closed disclosures; the
  sheet's dietary notes are never drawn on the card), then
  the coaching, the service note, the videos, the links and the drills.
  `tests/study.spec.ts` pins `#l45`'s type and place and `#deeper-h`.
- **Practise** is `/flashcards` relabelled, its root in this order: Due
  today, Quick quiz (a link to `/quizzes?quick=1`, so the round still runs
  there and Back returns), the house (its decks, then the five drill doors,
  then Fall 2026's decks, What it's made of, Your culinary terms), Cuisine
  (decks and the three quizzes), the level (the Floor Deck sections, the
  Words rows, the four rounds), Hands on, the level test, Reference cards;
  the rows the two pages share are `src/lib/practise-rows.ts`. The due pill
  stays on this word.
- **The pack** gains the section `Fall 2026` (the eight fall dishes filed
  on `dish:+` with `priceUnknown`, their pairings from the house list, their
  components and ChatGPT's photos joined by name), the polished lines of
  every dish, and an ingredient component for every printed ingredient: see
  "The components and the comparisons" (staging) and the edition's own
  history in `engine.mjs`.
- **Tests.** `tests/brennans.spec.ts` walks the bar at 390 and 375, the page,
  the jump row, The cooking, Your terms, the Fall 2026 section (conditional
  on the pack), a fall card, Go deeper, the Back chains and the Practise
  root; `nav.test.ts`, `navigation.test.ts`, `fall-menu.test.ts` and
  `study.test.ts` pin the engines and the words.

## The past: served, read and never dealt (15 November 2026)

A dish, wine or cocktail the house no longer serves keeps its record, its id,
its marks and its notes, and is filed under a section whose name begins
`Past ` (`Past menu items`, `Past wines by the glass`). That is the whole
rule: no field says it and no tombstone is written.

- **The rule lives in `src/lib/house/house-schema.ts`**: `PAST_PREFIX`,
  `isPast(item)` (the section is a string and, trimmed, begins `Past `,
  capital P and one space) and `liveHouse(house)`, the house as it is served.
  `liveHouse` hands back the very object when nothing is past; otherwise a
  copy with the past items off the three lists, and off `lexicon` and
  `components` any record whose `itemIds` names only past items. The port
  carries them as `OOT.houseLib.isPast`, `OOT.houseLib.liveHouse` and
  `OOT.houseLib.constants.PAST_PREFIX`. Never a second regex.
- **The engine deals the live house.** `dealQuestion`, `dealRound`,
  `drillableCounts`, `drillableCount`, `readyKinds`, `buildFlashcards` and
  `sayable` (`house-drills.ts`) read through `liveHouse`, so no wing narrows
  the house for a drill. A tasting course still prints what the tasting names,
  and `gradeSaid`, `gradeScenario`, `findItem`, the merge, the sync and the
  pack take the whole house: a past dish opened from its list is still read
  and graded by id.
- **An app shows the whole house and deals the live one.** In the Table the
  Menu list draws every section, so `Past menu items` is the last chip and
  group because the pack files it last, and its cards open. What deals or
  counts asks `isPast` or `liveHouse`: the section deck doors and My weak ones
  (`flashcards/+page.svelte`), Due today (`stores/today.svelte.ts`), the dishes
  quiz, the guest menu, the menu the Maître d' is told about (`herHouse`), the
  level page's count line and chips, the house bar's counts and the Menu
  list's facts line and progress.
- **The whole menu deck keeps every dish** (ChatGPT's
  `tests/learning-flow.spec.ts` pins its count) and deals the past ones last
  through `shufflePastLast` (`house-drill-round.ts`), so a short sitting holds
  none.
- **`tastingOnlyIds`** (`study.ts`): a course dish with no printed price that
  one of the house's own meals serves too stays a row in its section.
- **The one edge.** On a device where the person edited a plain field of a
  dish before the edition that files it as past, the edition rule keeps their
  record, section included, so it is still dealt until they re-file it in
  Edit the menu.
