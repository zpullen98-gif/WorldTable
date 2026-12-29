# 01. The flow of learning

Walked the built Table at 390 by 844 (served under /table/, service worker blocked) as a new cook on day one, the sommelier with ten minutes before service, and someone returning. Heights are document heights; a "screen" is 844 px; "doors" counts visible links, buttons and summaries in main. Review only: no source changed. The sandbox date was 29 December 2026. "Returning after a week" was walked as a return after a graded run (the pill and the due line), not with a moved clock, so ladder dates are not verified here.

## Keep as it is

- Home is one screen: 39 words, 6 doors, four named levels, nothing locked.
- Practise opens with Due today and Quick quiz above the fold, with a "Find a deck or round" box.
- The dish card puts the 10, 20 and 45 second lines first (0.5 screen down).
- A Cuisine entry is the model lesson: read, say it, At Brennan's, related, "Flash this entry", "Quiz this entry", "I have read this", next entry. A Fieldbook entry has "Practise this term".
- The card back offers "Read this dish" and "Learn why"; "Deck done" offers "Study the misses". Practice leads back to lessons well.
- Menu filters and Back behave; a graded run shows at once as "4 due and 10 new".

## The five main jobs, from Home

| Job | Shortest way found | Taps | What gets in the way |
|---|---|---|---|
| Learn a sauce family | Library, Cuisine, The mother sauces, entry | 4 | The level page, the taught starting point, has no Cuisine door at all. Via Brennan's it is 5 (Kitchen studies, Cooking lessons, chapter, entry). |
| Prepare tonight's dishes | Brennan's, Dinner, open a section, dish | 4 | Five workspace tabs, three sub-chips, daypart chips, two practice buttons, search and 16 section chips come before the first dish (55 doors). |
| Review what is due | Practise, Start today's cards | 2, then 2 a card | Home itself never says anything is due. |
| Look up a word | Library, Lexicon, type | 2 | No search on Home or the bar. The "menu and the app" search is 4.9 screens down a level page. |
| Cook a lesson | Commis, dish under Cook at home, Cook mode | 3 | Fine. The dish list starts 2.4 screens down. |

## Findings, ranked by what helps the learner most

### 1. New cards ask for recall before anything has been read
`/flashcards?deck=due&run=1` on a fresh device: card 1 is "Baked Apple. Say the ten second line aloud, then flip." The learner has never seen the line. Day one is ten of these.
Change: a never-seen card opens on its answer side marked "New: read it, say it, then carry on"; it is asked from the front the next time. Ids, grades and the ladder are unchanged.

### 2. The level page is not yet the one path
`/level/1` (5.3 screens, 59 doors) reads in this order: Today's study (Your culinary terms, 214 terms; Due today; Quick quiz; Next reading; Fall menu practice), My restaurant (with Switch, New house, Import a pack, Export, Rename and twelve section chips that copy `/menu`), 25 breakfast dishes, then Search. Its own text says "Start with Due today" but the first door is the 214-term Fieldbook. It has no door to Cuisine, the Lexicon or a technique outside the closed "Show what Commis holds". Levels 1, 2 and 4 are the same page apart from the counts and the dish list.
Change: order it 1 Due today, 2 Next reading, 3 Practise it (Quick quiz), 4 Cook it; search at the top; "Next reading" and a "The foundations, in order" door (knife, heat, stocks, roux, mother sauces, emulsions, then the Brennan's sauces) pointing at existing Cuisine entries; show the next 3 dishes with "All 25" behind a disclosure; move the house buttons to More; replace the chips with the one Brennan's door; fold the two terms doors into the list below.

### 3. Some things are taught before what they rest on
Cuisine levels (`src/lib/data/cuisine/index.json`):
- Marchand de vin is Commis; Brown stock, Espagnole and Demi-glace, which it rests on, are Chef de Partie.
- Hollandaise, Béarnaise, Beurre blanc and Mayonnaise are Commis; "How emulsions hold, break and come back" is Chef de Partie and last in its chapter.
- White stock, Brown stock and Fumet are Chef de Partie, after Béchamel and "The idea of the mother sauces" at Commis, which asks for each mother's liquid.
- The technique spine disagrees: `hollandaise`, `building-an-emulsion`, `bechamel-the-mother-sauce` and `beurre-blanc` are Chef de Partie (`levels.json`), while the Cuisine entries of the same names are Commis.
- `techniques.json` (112) has no lesson for making a stock, a velouté, an espagnole or demi-glace, a tomato sauce, mayonnaise or a vinaigrette. Searched labels for stock, broth, velouté, espagnole, demi, consommé, mayonnaise, vinaigrette, mother: only Béchamel, Ramen broth, Skimming and two reduction lessons answer. The knowledge is in Cuisine and the Library recipes, not in the spine.
Change: move the emulsion entry and White stock to Commis (level is not part of the id; progress survives); either move marchand de vin up or open it with a two-line "stock and demi first" link; give the technique spine a stock lesson or link its sauce lessons to the Cuisine entries.

### 4. An expired menu sits in the house navigation
On 29 December "Christmas Eve" is still one of the five house tabs (its address is `/menu?view=thanksgiving`), a section chip "Christmas Eve 12" and a chip on every level page. The 24 December menu is over.
Change: file it as past by the route that already exists (`_staging/xmas-past.overrides.json`, the `past` op). Everything moves to Past sections; nothing is deleted. Rename the tab for whatever holiday menu is current and hide it when none is.

### 5. The dish card buries what matters before service
`/menu` then Entrées then Eggs Hussarde: 15,647 px (18.5 screens), 47 links. Lines 0.5 screen, the picture 2.3, Pour 3.9, By the bottle 4.7, The five parts 5.9, Go deeper 8.7 (19 entries), "To confirm at lineup" 13, Watch 14.7.
Change: lines, pour, the five parts, To confirm at lineup, then everything else in closed disclosures (bottles, made of, compare, Go deeper, videos, rooms). A small jump row at the top. Nothing removed.

### 6. Quizzes repeats Practise door for door
All 20 doors on `/quizzes` are also on `/flashcards`. Practise is 9,517 px (11.3 screens, 96 doors); a Commis cook's own level starts at screen 8, after Brennan's, Fall 2026, part-by-part decks (3,676 cards), the Fieldbook decks and Cuisine.
Change: stop offering `/quizzes` as a second page (keep the address; it runs the rounds and can show Practise's list). On Practise, keep Due today and Quick quiz open and close every group under a one-line summary, the level's group second after Brennan's.

### 7. Six ways of saying "what next"
Levels; The Path of Study (ten semesters, 12.6 screens); Cook at home (400 dishes); Cuisine's own levels; six study journeys; the service track (27 modules). They do not agree: Cacio e Pepe is in Semester 1 but placed at Chef de Partie.
The six journeys (More, "How to use the Table", a closed disclosure) are the best read, then see, then practise sequences in the app, each linking term, lesson, menu dish and deck. A learner will not find them.
Change: the level is the one path. Surface the matching journeys on the level page and in Library. Keep the Path of Study, Cook at home and the track as courses listed under it, and say on the Path of Study which level each semester serves.

### 8. Lessons that do not lead to practice
- Technique pages (112), e.g. `/technique/making-a-roux` (8,455 px): good tells and faults, then 30 recipe links; no drill, no card, no link to Cuisine's Roux entry or the roux ladder.
- Service modules (27), e.g. `/service/srv-room`: the only button is Back; links go to the Lexicon and the next module. The drill is elsewhere.
- Recipe pages (e.g. `/recipe/ratatouille`): techniques and words, no card or quiz.
Change: copy the Cuisine footer. Technique: "Flash its words" and the Cuisine entry (`byTechnique` already maps them). Module: "Drill this module" (the drill already takes a pool). Recipe can stay as it is; marking it cooked is its practice.

### 9. Search misses most of the teaching, and the word lists overlap
- Level search covers menu, Fieldbook, Lexicon, Floor Deck, technique, plate and module names. It leaves out the 188 Cuisine entries and 400 Cook at home dishes, and reads names only: "chiffonade" finds "Nothing found" though the Lexicon text uses it; "mirepoix" does not offer Cuisine's "The holy trinity and the mirepoix"; "beurre blanc" offers no Cuisine entry.
- 207 names appear in two or more of Fieldbook (214), Lexicon (797), Floor Deck (400), technique labels and Cuisine titles; beurre blanc, hollandaise, andouille, tasso, confit, crawfish and vinaigrette are in three or more.
Change: one search, reachable from the header or Home, including Cuisine and Cook at home, each hit labelled by where it goes, the fullest lesson first. For repeats, do not merge data (ids and marks must live): name one home per idea (Cuisine for a sauce, method or Louisiana ingredient; Fieldbook for your sheet terms) and have the others open with "Full lesson". Any fact only in a shorter copy moves to the home first.

### 10. One thing under several names
- Cuisine is "Cooking lessons" on Brennan's and "Cuisine" in Library and Practise.
- The Fieldbook is "The Kitchen Fieldbook" (Library), "Your culinary terms" (level, Practise), "Culinary terms" (Brennan's).
- "Kitchen studies" is a Brennan's workspace that contains "Illustrated kitchen studies"; Library lists that beside "The Plates" (same `/plates` page); Brennan's also has "Final Plates".
- "Service rehearsal" (house talk), "Service" (the track) and "Today's study" (which is just the level page at `#today`).
Change: "Cuisine" everywhere; "Kitchen Fieldbook" everywhere; rename the workspace "Lessons"; rename "Final Plates" to "Finished dishes"; one Plates row in Library.

### 11. Pages too long to use
| Route | Height | Screens | Note |
|---|---|---|---|
| `/menu?view=producers` | 630,953 px | 748 | no search box, four groups, all open |
| `/recipes` | 474,771 | 562 | 1,892 doors |
| `/lexicon` | 219,007 | 260 | searchable, every category open |
| `/level/1/read` | 22,620 | 27 | 4,897 words, eight subjects, 191 doors |
| `/plates` | 20,086 | 24 | |
| `/foundations` | 18,915 | 22 | 230 doors |
| dish card | 15,647 | 18.5 | see 5 |
| `/technique` | 12,881 | 15 | |
| `/study` | 10,622 | 13 | |
Change: closed groups with counts (the Menu page already does this well) for producers, Lexicon, Fieldbook, primer and technique index; a find box on producers. Recipes: render by chapter on demand.

### 12. Returning, and progress
- Home says only "Today's study · Commis". The due count is a small pill on Practise. Add the count line to the Home door ("4 due, 10 new").
- After grading ten menu cards the level still reads "Untouched": house cards count towards no level. A sommelier who studies only Brennan's will always look like a beginner. Show a separate "Brennan's: N learnt" line beside the level figure.
- `/repertoire` for a new user is a clean empty state with one door. Good.

### 13. Commis is a very large first step
42 of 112 techniques, 268 of 797 Lexicon terms (a long run of produce among them), 110 deck cards, 10 dishes. Nothing says which to take first except the 27 screen primer. Give each subsection a "Start with these five" row drawn from its primer's own "take first" advice. No re-placing needed.

## The one clear path (smallest set of changes)

Five tabs and the look stay.
1. **Home**: four levels, plus the due line and one search box.
2. **Level**: search, Due today, Next reading (a journey or foundations step), Practise it, Cook it (3 dishes), then the closed holdings. House admin moves to More.
3. **Brennan's**: unchanged workspaces; Kitchen studies becomes Lessons; the holiday tab appears only while its menu is live; dish card reordered.
4. **Practise**: absorbs Quizzes; groups closed.
5. **Library**: reading only; one Plates row; journeys on top; long lists closed by default.
6. **Every lesson** ends: flash it, quiz it, cook it or say it, next.

Order of work: 1 (new cards), 4 (expired menu), 2 (level page), 3 (levels of stocks and emulsions), 5 (dish card), 6 to 10, then the long pages.
