/**
 * The study view's rules: what /menu shows when a house is current and the
 * person is learning it rather than editing it (docs/study-menus-design.md,
 * section 1.2). PURE: no DOM, no storage, no clock, no Svelte. Every function
 * takes what it needs, so the rules are tested under plain Node and the
 * components only draw.
 *
 * WHY HERE AND NOT IN src/lib/house. The design files these rules as
 * house-study.ts beside the engine and ports them to the two vanilla wings as
 * OOT.houseLib.study. The engine directory is another hand's to change, so
 * the Table's copy lives here with the same names and the same signatures;
 * when the engine module lands, this file becomes a re-export of it and the
 * components do not move.
 *
 * KEPT MARKS ONLY. Every mark read here is read through `kept()`, which
 * returns a value only when `by === 'person'`. A mark of hers that nobody
 * kept is never the house's word; the card says in one line that there is
 * something to look over behind Edit, and nothing more.
 *
 * NO ALLERGEN IS READ, INFERRED OR SHOWN HERE. The service note is a
 * person's own words and the card prints it verbatim under the fixed eyebrow.
 */
import { isMark, isPast, DISH_PARTS, COCKTAIL_PARTS, WINE_PARTS, KEYS, BOTTLE_TIERS, PRODUCER_GROUPS, foldSize, wineListOf, videoGroups, videoMeta, videosFor, componentGroups, componentVideos, componentsFor } from './house/house-schema';
import { compareHref, roomHref, type Room } from './wing-links';
import { holidayViewId } from './nav';
import type { CzIndex } from './cuisine';
import type {
	AskAtLineup,
	BottleTier,
	CompareEntry,
	ComponentCard,
	ComponentKind,
	Dispute,
	FormulaParts,
	House,
	HouseCocktail,
	HouseDish,
	HouseItem,
	HouseVideo,
	HouseWine,
	ItemKind,
	LexiconTerm,
	Lines,
	Mark,
	MixUp,
	Note,
	Pairing,
	ProducerProfile,
	ProducerType,
	Scenario,
	Tasting,
	TastingCourse
} from './house/house-schema';

/* -------------------------------------------------------------------------
 * The fixed questions and the words
 * ---------------------------------------------------------------------- */

export const ABOUT_Q = 'Tell me about it.';
export const SELL_Q = 'How do I sell it?';
export const ASK_Q = 'What do guests ask?';
export const WATCH_Q = 'What should I watch for?';
export const POUR_Q = 'How do I pour it?';
export const COACH_ORDER = [SELL_Q, ASK_Q, WATCH_Q, POUR_Q] as const;
export const FIXED_QS = [ABOUT_Q, ...COACH_ORDER] as const;

/**
 * Every string the study view prints, in one place (the design's section 9).
 * `{name}` placeholders are filled by `say()`. No dash of any kind and no
 * codepoint at or above U+2190 in any of them; the ellipsis and the middle
 * dot are below it. study.test.ts walks the lot.
 */
export const STUDY_WORDS = {
	back: 'Back to the menu',
	position: '{i} of {n} in {section}',
	found: '{i} of {n} found',
	findDish: 'Find a dish',
	all: 'All {n}',
	showing: 'Showing {section}: {n} {unit}',
	searchHits: '{n} found for {query}',
	searchNone: 'Nothing matches {query}.',
	clear: 'Clear the search',
	read: 'Menus read {date}',
	progress: '{studied} of {total} studied · {got} got it last time · {again} again',
	progressNone: 'nothing studied yet',
	cards: 'Flash cards',
	weak: 'My weak ones ({n})',
	weakNone: 'My weak ones: none yet',
	editOff: 'Edit the menu',
	editOn: 'Edit the menu: on',
	edit: 'Edit',
	lines: 'The lines',
	ten: 'In ten seconds',
	twenty: 'In twenty seconds',
	fortyFive: 'In forty-five seconds',
	say: 'Say it',
	deeper: 'Go deeper',
	deeperLine: 'The cooking behind this plate, read in Cuisine.',
	fallNotes: 'Fall 2026 field notes',
	fallFrom: "From the Fall 2026 training sheet, {file}: the sheet's words, never the kitchen's spec.",
	fallSheet: 'On the training sheet',
	fallIngredients: 'Explore the ingredients',
	fallOrigins: 'Origins and traditions',
	fallConfirm: 'Confirm at lineup',
	fallPointer: 'Allergens: read the service note and confirm at lineup.',
	fallPage: 'The field notes in full',
	fallDrill: 'Drill this item',
	asPrinted: 'Prices as printed on {date}. Confirm before quoting.',
	allDay: 'All day',
	elsewhere: 'Elsewhere in the house',
	inRoom: '{name}, in the {room}',
	alsoHouse: 'Also in the house: {drinks} in the Ledger, {wines} in the Codex',
	nextOnly: 'Next',
	drillWhole: 'Drill the whole menu',
	tooSmall: '{section} is too small to drill alone.',
	deckHere: 'In the Floor Deck',
	linksWait: 'Finding links in this app…',
	libRecipe: "The Library's {name}: a recipe to cook, not the house's",
	libPour: 'What the Library would pour (not on our list)',
	about: 'About it',
	parts: 'The five parts',
	partsShow: 'Show the five parts',
	partsHide: 'Hide the five parts',
	pour: 'Pour with it',
	byBottle: 'By the bottle',
	tierValue: 'Value, under $100',
	tierClassic: 'Sweet spot, $100 to $250',
	tierSplurge: 'Celebration, over $250',
	tierHalf: 'Half-bottle',
	bin: 'Bin {bin}',
	pairMore: 'More on the pairing',
	floor: 'On the floor',
	confirm: 'To confirm at lineup',
	disagree: 'Two sources disagree',
	settled: 'Settled',
	mixUp: 'Not to be confused with',
	more: 'More notes',
	earlier: 'Earlier answers',
	eyebrow: 'Your words. Allergens: confirm at lineup.',
	noteNone: 'No service note yet. Ask at lineup.',
	here: 'In this app',
	rooms: 'In the other rooms',
	offlineRoom: '(open the {room} once online and it stays with you offline)',
	cardsThis: 'Flash cards for this',
	sayBack: 'Say it back',
	drillSection: 'Drill this section',
	hers: 'Lizzy has written lines here that nobody has kept yet. Edit to look them over.',
	prev: 'Previous: {name}',
	next: 'Next: {name}',
	got: 'Got it',
	again: 'Again',
	count: 'Got it {g} · Again {a}',
	done: 'Deck complete',
	againDeck: 'Again: the {n} you marked',
	shuffle: 'Shuffle again',
	close: 'Close the deck',
	front: 'Say the ten second line aloud, then flip.',
	flip: 'Flip',
	opening: 'Opening the house…',
	watch: 'Watch',
	videos: 'Videos',
	videosCount: 'Videos ({n})',
	videoNote: 'Each video opens on YouTube or Vimeo in a new tab, and needs a connection.',
	newTab: '(opens in a new tab)',
	videoFor: 'For {names}',
	madeOf: "What it's made of",
	flashThese: 'Flash these components',
	compareWith: 'Compare with',
	same: 'The same',
	different: 'What differs',
	classic: 'A classic, for comparison',
	cardFront: 'On the card',
	cardBack: 'The answer',
	inTheRoom: 'in the {room}',
	deckIngredients: 'Ingredients',
	deckTechniques: 'Techniques',
	deckStories: 'Stories',
	deckItem: '{name}: what it is made of',
	tastings: 'Tasting menus',
	choiceOf: 'choice of',
	pairedWith: 'Paired with',
	drinksIn: 'Every drink listed is included in the price.',
	flashCourses: 'Flash the courses',
	tastingNotes: 'Notes for the floor',
	deckTastings: 'Tasting courses',
	deckTasting: '{name}: the courses',
	courseCount: '{n} courses',
	onTasting: 'On the {name}: {course}',
	onFixedPrice: 'On the {meal} menu, {n} courses for {price}: {course}',
	fixedSides: 'Sides for the table',
	fixedSidesNote: 'Ordered for the table and priced on their own, outside the courses.',
	fixedIntro: 'One choice a course. Open a dish to learn it, then practise the day’s dishes alone.',
	fixedFlash: 'Flash the {n} dishes',
	fixedQuiz: 'Quiz these dishes',
	fixedSheet: 'On the sheet',
	fixedNote: 'Notes for the floor',
	firstPick: 'First pick',
	noAlcohol: 'Without alcohol',
	sheetSays: 'The pairing sheet says',
	sheetSaysOf: 'The pairing sheet on {pour}',
	pouredOn: 'Poured on the {name}: {course}',
	pouredWith: '{course}, poured with {dishes}',
	noPairing: 'The menu prints no pairing for this course.',
	pourCarte: 'Pour with it, à la carte',
	inGlass: 'In the glass',
	theWine: 'The wine',
	offerNext: 'Offer next',
	whoMakes: 'Who makes it',
	flashProducers: 'Flash these producers',
	allProducers: 'All producers',
	producers: 'The producers',
	producersLine: '{n} producers behind {m} items on the menu',
	producersNone: 'No producers written for this house yet.',
	producerWhere: 'Where',
	producerFounded: 'Founded',
	producerFacts: 'Facts',
	producerHistory: 'The story',
	producerNotes: 'Notes for the floor',
	askKitchen: 'Ask the kitchen',
	askBar: 'Ask the bar',
	askSommelier: 'Ask the sommelier',
	onTheMenu: 'On the menu',
	onTheList: 'On the wine list',
	producersAtBar: 'At the bar',
	producersInCellar: 'In the cellar',
	producersJump: 'Jump to a group',
	cellarRegions: 'Jump to a region ({n})',
	regionNotGiven: 'Region not given',
	quizProducers: 'Quiz the producers behind the dishes',
	flashAllProducers: 'Flash the producers behind the dishes',
	deckProducers: 'Producers',
	deckItemProducers: '{name}: who makes it',
	typeMaker: 'Maker',
	typeFarm: 'Farm',
	typeFishery: 'Fishery',
	typeOrigin: 'Origin',
	typeHouse: 'Made in house',
	typeEstate: 'Estate',
	typeWineHouse: 'Wine house'
} as const;
export type StudyWordKey = keyof typeof STUDY_WORDS;

/** A word from STUDY_WORDS with its placeholders filled; an unfilled placeholder is left as written so a test sees it. */
export function say(key: StudyWordKey, vars: Record<string, string | number> = {}): string {
	return STUDY_WORDS[key].replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/* -------------------------------------------------------------------------
 * Small readers
 * ---------------------------------------------------------------------- */

/** The value of a mark a person kept, else undefined. The one gate. */
export function kept<T>(m: Mark<T> | undefined): T | undefined {
	if (!isMark(m) || m.by !== 'person') return undefined;
	return m.value as T;
}

function keptText(m: Mark | undefined): string {
	const v = kept<string>(m);
	return typeof v === 'string' ? v.trim() : '';
}

function plain(v: unknown): string {
	return typeof v === 'string' ? v.trim() : '';
}

/** Every item of the house, dishes then wines then cocktails, the order the record keeps. */
export function allItems(house: House): HouseItem[] {
	return ([] as HouseItem[]).concat(house.dishes ?? [], house.wines ?? [], house.cocktails ?? []);
}

export function itemsOfKind(house: House, kind: ItemKind): HouseItem[] {
	if (kind === 'dish') return house.dishes ?? [];
	if (kind === 'wine') return house.wines ?? [];
	return house.cocktails ?? [];
}

export function findItem(house: House, id: string): HouseItem | undefined {
	return allItems(house).find((it) => it.id === id);
}

/** True when any mark on the item is a person's. */
function anyKept(item: HouseItem): boolean {
	const rec = item as unknown as Record<string, unknown>;
	for (const v of Object.values(rec)) if (isMark(v) && v.by === 'person') return true;
	return false;
}

/** True when any mark on the item is hers and nobody kept it: the card's one line about Edit. */
export function hasUnkept(item: HouseItem): boolean {
	const rec = item as unknown as Record<string, unknown>;
	for (const v of Object.values(rec)) if (isMark(v) && v.by === 'maitre') return true;
	return false;
}

/* -------------------------------------------------------------------------
 * Folding and whole-word matching
 * ---------------------------------------------------------------------- */

/* The letters NFD does not split, as tools/slugify.mjs transliterates them. */
const TRANSLIT: Record<string, string> = {
	ø: 'o', Ø: 'o', æ: 'ae', Æ: 'ae', œ: 'oe', Œ: 'oe', ß: 'ss', ł: 'l', Ł: 'l',
	đ: 'd', Đ: 'd', ð: 'd', Ð: 'd', þ: 'th', Þ: 'th', ı: 'i', å: 'a', Å: 'a'
};
const TRANSLIT_RE = new RegExp('[' + Object.keys(TRANSLIT).join('') + ']', 'g');

/**
 * Fold for comparison: the untransliterable letters first, then NFD with the
 * combining marks removed, curly quotes straightened, lower case, `&` read as
 * "and", every run outside a to z and 0 to 9 one space, and one space at each
 * end so a whole-word test is a plain `includes`. Empty text folds to one space.
 */
export function fold(s: string): string {
	const t = String(s ?? '')
		.replace(TRANSLIT_RE, (c) => TRANSLIT[c] ?? c)
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[‘’‚‛]/g, "'")
		.replace(/[“”„‟]/g, '"')
		.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
	return t ? ' ' + t + ' ' : ' ';
}

/**
 * Where a name first sits in a folded hay as a whole word, or -1: the name,
 * its -s plural or its -es plural (the Floor Deck's rule, nameInText). A
 * name under four characters never matches: "rum", "egg" and "ice" would
 * light up half the menu.
 */
export function nameIn(hay: string, name: string): number {
	const n = fold(name).trim();
	if (n.length < 4) return -1;
	let best = -1;
	for (const form of [n, n + 's', n + 'es']) {
		const i = hay.indexOf(' ' + form + ' ');
		if (i >= 0 && (best < 0 || i < best)) best = i;
	}
	return best;
}

/* -------------------------------------------------------------------------
 * Prices
 * ---------------------------------------------------------------------- */

/**
 * The one rule for a printed price. Each printed string exactly as the house
 * holds it; once when every meal prints the same string; else "meal printed"
 * joined by a middle dot. A wine's "By the glass" label is never printed,
 * because its printed string already names its measure. A wine with no price
 * and a pour on a tasting reads where it is poured. No price reads nothing.
 */
export function priceLine(item: HouseItem, house?: House): string {
	const prices = (item.prices ?? []).filter((p) => plain(p.printed));
	if (prices.length) {
		const strings = prices.map((p) => plain(p.printed));
		if (strings.every((s) => s === strings[0])) return strings[0];
		return prices
			.map((p) => {
				const meal = plain(p.meal);
				const label = item.kind === 'wine' && fold(meal) === ' by the glass ' ? '' : meal;
				return label ? label + ' ' + plain(p.printed) : plain(p.printed);
			})
			.join(' · ');
	}
	if (plain(item.price)) return plain(item.price);
	if (item.kind === 'wine' && house) {
		const on = tastingsFor(house, item.id).filter((t) => t.as === 'pour');
		if (on.length) {
			const names = [...new Set(on.map((t) => plain(t.tasting.name)).filter(Boolean))];
			const pour = (item as HouseWine).pours?.find((p) => plain(p)) ?? '';
			return 'Poured on the ' + names.join(' and the ') + (pour ? ', ' + plain(pour) : '');
		}
	}
	return '';
}

/* -------------------------------------------------------------------------
 * The rows
 * ---------------------------------------------------------------------- */

export interface StudyRow {
	id: string;
	kind: ItemKind;
	name: string;
	section: string;
	price: string;
	line: string;
	signature: boolean;
	hasKept: boolean;
}

function raise(s: string): string {
	const t = s.trim();
	return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

function firstSentence(s: string): string {
	const t = s.trim();
	const m = /^(.+?[.!?])(\s|$)/.exec(t);
	return m ? m[1] : t;
}

const WINE_FILLER = new Set(['the', 'a', 'an', 'our', 'from', 'by', 'in']);

/**
 * The short line under a row's name: the kept ten second line with a leading
 * copy of the name taken off; else the first sentence of the kept guest line;
 * else the menu's own words (a dish's description, a drink's spec, a wine's
 * style). Never cut here: the row clamps it to two lines in CSS.
 */
export function shortLine(item: HouseItem): string {
	const lines = kept<Lines>(item.lines);
	const s10 = plain(lines?.s10);
	if (s10) {
		const cut = s10.search(/[:,]/);
		if (cut > 0) {
			const head = fold(s10.slice(0, cut));
			const rest = s10.slice(cut + 1).trim();
			const name = fold(item.name);
			let drop = head === name || head === ' the' + name;
			if (!drop && item.kind === 'wine') {
				const w = item as HouseWine;
				const known = fold([w.name, w.producer, w.wine, w.region, ...(w.grapes ?? [])].join(' '));
				const words = head.trim().split(' ').filter(Boolean);
				drop = words.length > 0 && words.every((x) => WINE_FILLER.has(x) || known.includes(' ' + x + ' '));
			}
			if (drop && rest) return raise(rest);
		}
		return s10;
	}
	const guest = keptText(item.guest);
	if (guest) return firstSentence(guest);
	if (item.kind === 'dish') return plain((item as HouseDish).description);
	if (item.kind === 'cocktail') return ((item as HouseCocktail).spec ?? []).map(plain).filter(Boolean).join(', ');
	return plain((item as HouseWine).style);
}

/** One item as a row; the section is the item's own unless the caller names the list it sits in. */
function rowFor(house: House, it: HouseItem, section?: string): StudyRow {
	return {
		id: it.id,
		kind: it.kind,
		name: plain(it.name),
		section: section ?? (plain(it.section) || 'The menu'),
		price: priceLine(it, house),
		line: shortLine(it),
		signature: it.kind === 'dish' ? !!(it as HouseDish).signature : false,
		hasKept: anyKept(it)
	};
}

/** One row per named item of the kind, in the house's own order. */
export function studyRows(house: House, kind: ItemKind): StudyRow[] {
	const out: StudyRow[] = [];
	for (const it of itemsOfKind(house, kind)) {
		if (!plain(it.name)) continue;
		out.push(rowFor(house, it));
	}
	return out;
}

/** The sections in order of first appearance, each with its count. */
export function studySections(rows: readonly StudyRow[]): Array<{ section: string; count: number }> {
	const order: string[] = [];
	const counts = new Map<string, number>();
	for (const r of rows) {
		if (!counts.has(r.section)) order.push(r.section);
		counts.set(r.section, (counts.get(r.section) ?? 0) + 1);
	}
	return order.map((section) => ({ section, count: counts.get(section) ?? 0 }));
}

/* -------------------------------------------------------------------------
 * Search
 * ---------------------------------------------------------------------- */

function searchHay(item: HouseItem): string {
	const lines = kept<Lines>(item.lines);
	const bits: string[] = [item.name, item.section, plain(lines?.s10)];
	if (item.kind === 'dish') {
		const d = item as HouseDish;
		bits.push(d.description, ...(d.ingredients ?? []));
	} else if (item.kind === 'cocktail') {
		const c = item as HouseCocktail;
		bits.push(...(c.spec ?? []), c.family, c.spirit);
	} else {
		const w = item as HouseWine;
		bits.push(w.producer, w.wine, w.vintage, w.region, ...(w.grapes ?? []), w.style);
	}
	return fold(bits.map(plain).join(' '));
}

function matches(item: HouseItem, query: string): boolean {
	const tokens = fold(query).trim().split(' ').filter(Boolean);
	if (!tokens.length) return true;
	const hay = searchHay(item);
	return tokens.every((t) => hay.includes(t));
}

/** The rows whose item holds every folded word of the query, in order. An empty query keeps every row. */
export function searchRows(house: House, rows: readonly StudyRow[], query: string): StudyRow[] {
	if (!fold(query).trim()) return rows.slice();
	const byId = new Map(allItems(house).map((it) => [it.id, it]));
	return rows.filter((r) => {
		const it = byId.get(r.id);
		return it ? matches(it, query) : false;
	});
}

/** The same match over the house's other two kinds: at most five, in the record's order. */
export function searchElsewhere(house: House, kind: ItemKind, query: string): Array<{ kind: ItemKind; id: string; name: string }> {
	if (!fold(query).trim()) return [];
	const out: Array<{ kind: ItemKind; id: string; name: string }> = [];
	for (const k of ['dish', 'wine', 'cocktail'] as const) {
		if (k === kind) continue;
		for (const it of itemsOfKind(house, k)) {
			if (out.length >= 5) return out;
			if (plain(it.name) && matches(it, query)) out.push({ kind: k, id: it.id, name: plain(it.name) });
		}
	}
	return out;
}

/* -------------------------------------------------------------------------
 * The shift filter
 * ---------------------------------------------------------------------- */

/** The house's meals by name, each once, in the card's order: the shift chips. */
export function mealsOf(house: House): string[] {
	const out: string[] = [];
	for (const m of house.meals ?? []) {
		const n = plain(m?.name);
		if (n && !out.includes(n)) out.push(n);
	}
	return out;
}

/** True when the item is served at that meal; an item nobody tagged is kept under every meal, and '' is all day. */
export function inMeal(item: HouseItem, meal: string): boolean {
	if (!meal) return true;
	const meals = (item.meals ?? []).map(plain).filter(Boolean);
	return !meals.length || meals.includes(meal);
}

/* -------------------------------------------------------------------------
 * Notes, lines, parts
 * ---------------------------------------------------------------------- */

export interface ItemNotes {
	about: Note | null;
	coaching: Array<{ q: string; note: Note }>;
	more: Note[];
	earlier: Note[];
}

/** The kept notes sorted under the fixed questions, the newest answer to each; the older ones are earlier answers. */
export function notesFor(item: HouseItem): ItemNotes {
	const notes = (item.kept ?? []).filter((n) => n && typeof n.q === 'string' && typeof n.a === 'string' && n.a.trim());
	const newestFirst = notes.slice().sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
	const fixed = new Set<string>(FIXED_QS);
	const newest = new Map<string, Note>();
	const earlier: Note[] = [];
	const more: Note[] = [];
	for (const n of newestFirst) {
		const q = n.q.trim();
		if (fixed.has(q)) {
			if (newest.has(q)) earlier.push(n);
			else newest.set(q, n);
		} else more.push(n);
	}
	const coaching: Array<{ q: string; note: Note }> = [];
	for (const q of COACH_ORDER) {
		const n = newest.get(q);
		if (n) coaching.push({ q, note: n });
	}
	return { about: newest.get(ABOUT_Q) ?? null, coaching, more, earlier };
}

/** The kept three lines, and whether the kept guest line says anything the twenty second line does not. */
export function linesShown(item: HouseItem): { s10: string; s20: string; s45: string; guest: string; guestShown: boolean } {
	const l = kept<Lines>(item.lines);
	const s20 = plain(l?.s20);
	const guest = keptText(item.guest);
	return { s10: plain(l?.s10), s20, s45: plain(l?.s45), guest, guestShown: !!guest && guest !== s20 };
}

export const PART_LABELS = { dish: DISH_PARTS, cocktail: COCKTAIL_PARTS, wine: WINE_PARTS } as const;

/**
 * The kept five parts with the kind's labels, empty ones left out. For a
 * wine, "the profile" goes when its fold is contained in the kept profile's,
 * and "what it goes with" when contained in the kept goes-with, because the
 * card prints those fields in their own blocks.
 */
export function partsShown(item: HouseItem): Array<[string, string]> {
	const parts = kept<FormulaParts>(item.parts);
	if (!parts) return [];
	const labels = PART_LABELS[item.kind];
	const out: Array<[string, string]> = [];
	for (const key of KEYS.FormulaParts) {
		const text = plain(parts[key]);
		if (!text) continue;
		if (item.kind === 'wine') {
			const w = item as HouseWine;
			if (key === 'sauce' && fold(keptText(w.profile)).includes(fold(text))) continue;
			if (key === 'sides' && fold(keptText(w.goesWith)).includes(fold(text))) continue;
		}
		out.push([labels[key], text]);
	}
	return out;
}

/* -------------------------------------------------------------------------
 * What the house says about the item elsewhere
 * ---------------------------------------------------------------------- */

export function tastingsFor(house: House, itemId: string): Array<{ tasting: Tasting; course: TastingCourse; as: 'dish' | 'pour' }> {
	const out: Array<{ tasting: Tasting; course: TastingCourse; as: 'dish' | 'pour' }> = [];
	for (const t of house.tastings ?? []) {
		for (const c of t.courses ?? []) {
			if ((c.dishIds ?? []).includes(itemId)) out.push({ tasting: t, course: c, as: 'dish' });
			if (c.pourId === itemId) out.push({ tasting: t, course: c, as: 'pour' });
		}
	}
	return out;
}

/* -------------------------------------------------------------------------
 * The tasting menus, as printed
 * ---------------------------------------------------------------------- */

/** A dish or a drink a tasting names, resolved to the house's item. */
export interface TastingItemRef {
	id: string;
	name: string;
	kind: ItemKind;
}

/** One course, ready to draw in the order the menu prints it. */
export interface TastingCourseShown {
	n: number;
	/** The course's heading as printed ('Eye Opener Cocktail', 'Third Course'). */
	label: string;
	/** True when the menu prints 'choice of' over the course's dishes. */
	choice: boolean;
	/** The course's dishes in printed order, each a house dish; an id the house lacks is left out. */
	dishes: TastingItemRef[];
	/** The lines printed under the course's dishes, or under its drink on a course that is a drink. */
	printed: string[];
	/** The pour as printed (else the house item's name), and the house item it opens; null when the course prints none. */
	pour: { text: string; item: TastingItemRef | null } | null;
	/** The words printed over the pour; Paired with when a course with dishes prints none; '' on a drink course. */
	pourLabel: string;
	/** True when the course is its drink and nothing else (the eye opener). */
	drinkCourse: boolean;
}

/** One tasting menu, ready to draw: what it prints above its courses, then the courses. */
export interface TastingShown {
	id: string;
	name: string;
	price: string;
	meal: string;
	line: string;
	supplement: string;
	includesDrinks: boolean;
	note: string;
	courses: TastingCourseShown[];
}

function itemRef(house: House, id: string): TastingItemRef | null {
	const it = id ? findItem(house, id) : undefined;
	const name = it ? plain(it.name) : '';
	return it && name ? { id: it.id, name, kind: it.kind } : null;
}

/**
 * A fixed price menu, known by its shape alone (the pack carries no flag for
 * it): it has courses, every course is a choice of two or more dishes, and
 * no course has a pour. The house files it among the tastings (a holiday's
 * menu, three courses for one price: Thanksgiving Day of 26 November 2026,
 * Christmas Eve of 24 December 2026); the Table draws each one in a tab of
 * its own (fixedPriceMenus and holidayViews below) and keeps it out of the
 * Tasting menus block and the Tasting courses deck, where a guest who
 * orders a tasting is served every course.
 */
export function isFixedPrice(t: Pick<Tasting, 'courses'>): boolean {
	const courses = t.courses ?? [];
	return courses.length > 0 && courses.every((c) => c.choice === true && (c.dishIds ?? []).length > 1 && !plain(c.pourId) && !plain(c.pourText));
}

/** True when the tasting is served at that meal; a tasting nobody gave a meal is kept under every meal, and '' is all day. */
export function tastingInMeal(t: Tasting, meal: string): boolean {
	return !meal || !plain(t.meal) || plain(t.meal) === meal;
}

/**
 * The house's tasting menus at a meal, each separate and in the house's
 * order, every course in the order the menu prints it: its label, the
 * choice of, its dishes (named as the house names them), the lines printed
 * under them, and the pour under the words printed over it. A course with
 * no dish and a pour is the drink itself and carries no label. The menus'
 * own words, never hers: nothing here needs keeping.
 */
export function tastingsShown(house: House, meal = ''): TastingShown[] {
	const out: TastingShown[] = [];
	for (const t of house.tastings ?? []) {
		const name = plain(t.name);
		/* A fixed price menu is filed among the tastings and is not one: it is drawn once, in its own tab. */
		if (!name || !tastingInMeal(t, meal) || isFixedPrice(t)) continue;
		const courses: TastingCourseShown[] = [];
		for (const c of t.courses ?? []) {
			const dishes = (c.dishIds ?? []).map((id) => itemRef(house, id)).filter((r): r is TastingItemRef => !!r && r.kind === 'dish');
			const item = itemRef(house, plain(c.pourId));
			const text = plain(c.pourText) || (item ? item.name : '');
			const pour = text ? { text, item } : null;
			const drinkCourse = !dishes.length && !!pour;
			courses.push({
				n: c.n,
				label: plain(c.label),
				choice: c.choice === true && dishes.length > 1,
				dishes,
				printed: (c.printed ?? []).map(plain).filter(Boolean),
				pour,
				pourLabel: drinkCourse || !pour ? '' : plain(c.pourLabel) || say('pairedWith'),
				drinkCourse
			});
		}
		out.push({
			id: t.id,
			name,
			price: plain(t.price),
			meal: plain(t.meal),
			line: plain(t.line),
			supplement: plain(t.supplement),
			includesDrinks: t.includesDrinks === true,
			note: plain(t.note),
			courses
		});
	}
	return out;
}

/**
 * The dishes only a tasting serves: named on a course of some tasting,
 * carrying no printed price of their own and on none of the house's own
 * meals. The study list leaves them to their course in the Tasting menus
 * block; their cards open from there. A course dish the dinner menu serves
 * too, its price still to ask, stays a row in its section.
 */
export function tastingOnlyIds(house: House): Set<string> {
	const on = new Set<string>();
	for (const t of house.tastings ?? []) for (const c of t.courses ?? []) for (const id of c.dishIds ?? []) on.add(id);
	const own = mealsOf(house);
	const out = new Set<string>();
	for (const d of house.dishes ?? []) {
		if (!on.has(d.id)) continue;
		const priced = plain(d.price) || (d.prices ?? []).some((p) => plain(p.printed));
		/* On one of the house's own meals (Dinner beside Dinner tasting): the menu serves it too, its price still to ask. */
		const onMenu = (d.meals ?? []).some((m) => own.includes(plain(m)));
		if (!priced && !onMenu) out.add(d.id);
	}
	return out;
}

/**
 * The section the Tasting menus block answers to: the one section every
 * tasting-only dish shares (so a level page's chip for it lands on the
 * block), else the study view's own words. Empty when the house prints no
 * tasting.
 */
export function tastingSection(house: House): string {
	if (!(house.tastings ?? []).some((t) => plain(t.name) && !isFixedPrice(t))) return '';
	const only = tastingOnlyIds(house);
	const sections = new Set((house.dishes ?? []).filter((d) => only.has(d.id)).map((d) => plain(d.section) || 'The menu'));
	return sections.size === 1 ? [...sections][0] : say('tastings');
}

/**
 * A tasting's dishes and drinks as rows, in printed order, each once, every
 * row filed under the tasting's name: the list a card opened from the
 * tasting walks with Previous and Next, so Next is the next thing served.
 */
export function tastingRows(house: House, t: TastingShown): StudyRow[] {
	const out: StudyRow[] = [];
	const seen = new Set<string>();
	const add = (id: string) => {
		if (seen.has(id)) return;
		const it = findItem(house, id);
		if (!it || !plain(it.name)) return;
		seen.add(id);
		out.push(rowFor(house, it, t.name));
	};
	for (const c of t.courses) {
		for (const d of c.dishes) add(d.id);
		if (c.pour?.item) add(c.pour.item.id);
	}
	return out;
}

/** A pour under the words printed over it: a label that leads into it ('Paired with') runs on, any other takes a colon. */
export function pourPhrase(label: string, pour: string): string {
	const l = plain(label) || say('pairedWith');
	return l + (/\b(with|by|alongside)$/i.test(l) ? ' ' : ': ') + plain(pour);
}

/**
 * Where an item sits on the tastings, as its card says it, once per course:
 * a dish 'On the Dinner Tasting Menu: Third Course. Suggested Pairing: ...'
 * with the course's pour as printed, a drink 'Poured on the Traditional
 * Breakfast at Brennan's: Fourth Course'.
 */
export function tastingPlaces(house: House, itemId: string): string[] {
	const out: string[] = [];
	for (const t of tastingsFor(house, itemId)) {
		const name = plain(t.tasting.name);
		if (!name) continue;
		const course = plain(t.course.label) || 'course ' + t.course.n;
		let line = say(t.as === 'dish' ? 'onTasting' : 'pouredOn', { name, course });
		/* A fixed price menu is said by its meal and its price, never as a tasting: 'On the Thanksgiving Day menu, three courses for $80: Appetizers'. */
		const meal = plain(t.tasting.meal);
		const price = plain(t.tasting.price);
		if (t.as === 'dish' && isFixedPrice(t.tasting) && meal && price) line = say('onFixedPrice', { meal, n: countWord(t.tasting.courses.length), price, course });
		if (t.as === 'dish') {
			const pour = plain(t.course.pourText) || nameById(house, plain(t.course.pourId));
			if (pour) line += '. ' + pourPhrase(plain(t.course.pourLabel), pour);
		}
		if (!out.includes(line)) out.push(line);
	}
	return out;
}

const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A small count as a word, as a server says it; past ten, the figure. */
function countWord(n: number): string {
	return COUNT_WORDS[n] ?? String(n);
}

/* -------------------------------------------------------------------------
 * The pairing sheet's words for a tasting's pour
 * ---------------------------------------------------------------------- */

/** The question the builder files a pairing sheet's words under, on the wine (tools/house/engine.mjs SHEET_Q). */
export const SHEET_Q = 'What does the pairing sheet say?';

/**
 * What the house's pairing sheet prints of a wine for one tasting, word for
 * word: the quoted words of the wine's kept note under SHEET_Q that names
 * the tasting ('... prints this for the second course of the Dinner Tasting
 * Menu: “Ripe pear with green notes and a lush texture.”'). The newest such
 * note; '' when the wine has none for that tasting. The sheet's words, never
 * reworded here.
 */
export function sheetWords(house: House, wineId: string, tastingName: string): string {
	const wine = wineId ? findItem(house, wineId) : undefined;
	const name = plain(tastingName);
	if (!wine || !name) return '';
	const notes = (wine.kept ?? [])
		.filter((n) => n && typeof n.q === 'string' && typeof n.a === 'string' && n.q.trim() === SHEET_Q && n.a.includes(' of the ' + name + ':'))
		.sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
	for (const n of notes) {
		const m = /\u201C([^\u201C\u201D]+)\u201D\s*$/.exec(n.a.trim());
		if (m) return m[1].trim();
	}
	return '';
}

/**
 * The sheet's words a card opened from a tasting shows under its course: for
 * the pour itself, its own words; for a dish, the words for its course's
 * pour, with the pour named as the menu prints it.
 */
export function sheetHere(house: House, section: string, itemId: string): Array<{ pour: string; words: string }> {
	const name = plain(section);
	const t = name ? tastingsShown(house).find((m) => m.name === name) : undefined;
	const out: Array<{ pour: string; words: string }> = [];
	if (!t) return out;
	for (const c of t.courses) {
		const wine = c.pour?.item;
		if (!wine || wine.kind !== 'wine') continue;
		const mine = wine.id === itemId;
		if (!mine && !c.dishes.some((d) => d.id === itemId)) continue;
		const words = sheetWords(house, wine.id, t.name);
		if (words && !out.some((o) => o.words === words)) out.push({ pour: mine ? '' : c.pour!.text, words });
	}
	return out;
}

/* -------------------------------------------------------------------------
 * A fixed price menu, as printed: the holiday tabs
 * ---------------------------------------------------------------------- */

/**
 * The meal of the first fixed price menu the house held (the Thanksgiving Day
 * sheet of 22 November 2026). The page no longer asks for it by name: it draws
 * every fixed price menu the house holds (fixedPriceMenus, holidayViews); the
 * fixtures that graft a menu for one meal still name it.
 */
export const HOLIDAY_MEAL = 'Thanksgiving Day';

/** One dish of a fixed price menu: its row, the sheet's own line for it, and what the house pours with it. */
export interface FixedPriceDish {
	row: StudyRow;
	/** The line the menu prints for this dish (the sheet's name, a colon, the sheet's words); '' when it prints none. */
	printed: string;
	/** The dish's kept first pick and its pour without alcohol, as its card says them; empty when it has no kept pairing. */
	pairs: Array<[string, string]>;
}

/** A fixed price menu ready to draw: what it prints above its courses, the courses, the sides sold beside it. */
export interface FixedPriceShown {
	id: string;
	name: string;
	price: string;
	meal: string;
	line: string;
	/** What the menu prints under its line about a charge on top of the one price (the Christmas Eve page's '*$5 upcharge for Bananas Foster'); '' when it prints none. */
	supplement: string;
	note: string;
	/** When the meal is served, from the house's own card: its days and its hours, each '' when the card has none. */
	days: string;
	hours: string;
	courses: Array<{ n: number; label: string; dishes: FixedPriceDish[] }>;
	/** The dishes of the section '<meal> sides', in the house's order, each with its printed price. */
	sides: StudyRow[];
	/** Every dish above in the menu's order, the courses then the sides, each filed under its course: the list a card walks. */
	rows: StudyRow[];
	/** How many dishes the house serves at the meal: what the meal's deck and quiz deal. */
	served: number;
}

/**
 * The house's fixed price menu for a meal, or null when it holds none (the
 * tab and its door are then not drawn). Read from the record alone: its
 * name, price and printed line, each course's dishes in printed order with
 * the line printed for each (printed[i] is the line of dishIds[i], so a dish
 * the house lacks takes its line with it), then the sides, which are no
 * course: the dishes filed under '<meal> sides'. A past dish is left out,
 * as it is from every list of what is served.
 */
export function fixedPriceMenu(house: House, meal: string): FixedPriceShown | null {
	const want = plain(meal);
	const t = want ? (house.tastings ?? []).find((x) => plain(x.name) && plain(x.meal) === want && isFixedPrice(x)) : undefined;
	return t ? fixedPriceShown(house, t) : null;
}

/**
 * Every fixed price menu the house holds, in the house's order, each as
 * fixedPriceMenu draws it: a tasting with the shape, a name and a meal. A
 * menu that serves nothing now is left out (every dish of it filed as past,
 * or the record itself named Past), as the day after leaves it; on a house
 * with none this is empty and no holiday tab is drawn.
 */
export function fixedPriceMenus(house: House): FixedPriceShown[] {
	const out: FixedPriceShown[] = [];
	for (const t of house.tastings ?? []) {
		if (!plain(t.name) || !plain(t.meal) || !isFixedPrice(t) || /^Past /.test(plain(t.name))) continue;
		if (out.some((m) => m.id === t.id)) continue;
		const shown = fixedPriceShown(house, t);
		if (shown.rows.length) out.push(shown);
	}
	return out;
}

/** One holiday tab of the Brennan's page: its view id, its label (the menu's meal), its address and the menu it draws. */
export interface HolidayView {
	id: string;
	label: string;
	href: string;
	menu: FixedPriceShown;
}

/**
 * The Brennan's page's holiday tabs, one for each fixed price menu the house
 * holds, in its order. The first keeps the view id 'thanksgiving', so
 * /menu?view=thanksgiving stays an address that works whichever holiday the
 * house holds now (a bookmark, a card's Back, the specs); a second held at
 * once is 'holiday-2' (nav.ts holidayViewId is the one statement of the rule).
 */
export function holidayViews(house: House): HolidayView[] {
	return fixedPriceMenus(house).map((menu, i) => {
		const id = holidayViewId(i);
		return { id, label: menu.meal, href: '/menu?view=' + id, menu };
	});
}

/** A fixed price menu record ready to draw (fixedPriceMenu and fixedPriceMenus). */
function fixedPriceShown(house: House, t: Tasting): FixedPriceShown {
	const want = plain(t.meal);
	const sidesLabel = say('fixedSides');
	const rows: StudyRow[] = [];
	const seen = new Set<string>();
	const courses: FixedPriceShown['courses'] = [];
	for (const c of t.courses ?? []) {
		const label = plain(c.label) || 'Course ' + c.n;
		const dishes: FixedPriceDish[] = [];
		(c.dishIds ?? []).forEach((id, i) => {
			const it = findItem(house, id);
			if (!it || it.kind !== 'dish' || !plain(it.name) || isPast(it) || seen.has(it.id)) return;
			seen.add(it.id);
			const row = rowFor(house, it, label);
			dishes.push({ row, printed: plain((c.printed ?? [])[i]), pairs: pairsFor(house, it) });
			rows.push(row);
		});
		courses.push({ n: c.n, label, dishes });
	}
	const sideSection = want + ' sides';
	const sides: StudyRow[] = [];
	for (const d of house.dishes ?? []) {
		if (plain(d.section) !== sideSection || !plain(d.name) || seen.has(d.id)) continue;
		seen.add(d.id);
		const row = rowFor(house, d, sidesLabel);
		sides.push(row);
		rows.push(row);
	}
	const card = (house.meals ?? []).find((m) => plain(m?.name) === want);
	const served = (house.dishes ?? []).filter((d) => plain(d.name) && !isPast(d) && (d.meals ?? []).map(plain).includes(want)).length;
	return {
		id: t.id,
		name: plain(t.name),
		price: plain(t.price),
		meal: want,
		line: plain(t.line),
		supplement: plain(t.supplement),
		note: plain(t.note),
		days: plain(card?.days),
		hours: plain(card?.hours),
		courses,
		sides,
		rows,
		served
	};
}

/** A card opened from one tasting's menu: what that tasting says about the item, drawn under its name. */
export interface TastingHere {
	id: string;
	name: string;
	price: string;
	/** Where the item sits on the menu, once per course it is on. */
	lines: string[];
	/** What the menu prints about its drinks: every drink included, or the pairing supplement; '' when neither. */
	terms: string;
}

/**
 * The tasting a card was opened from, as the card's first screen says it.
 * tastingRows files every row under its menu's name, so the section of the
 * row a card was opened on names the tasting; any other section names none
 * and this is null, as it is when the tasting does not name the item. Each
 * line is a course the item is on, as printed: for a dish, the course, the
 * other dishes of a choice of, and the course's pour under the words printed
 * over it ('Third Course. Paired with Charles Lafitte Brut Champagne FR NV
 * [4oz]'), or, on a menu that pours with other courses, that this one prints
 * none; for the drink a course is, the course ('Eye Opener Cocktail'); for a
 * pour on a dish's course, the course and its dishes ('Third Course, poured
 * with Eggs Hussarde'). So a server walking the tasting reads the tasting's
 * pour first, never the dish's pour off the list.
 */
export function tastingHere(house: House, section: string, itemId: string): TastingHere | null {
	const name = plain(section);
	const t = name ? tastingsShown(house).find((m) => m.name === name) : undefined;
	if (!t) return null;
	const pours = t.courses.some((c) => c.pour);
	const lines: string[] = [];
	for (const c of t.courses) {
		const course = c.label || 'Course ' + c.n;
		const dishes = c.dishes.map((d) => d.name).join(' or ');
		let line = '';
		if (c.dishes.some((d) => d.id === itemId)) {
			line = course + (c.choice ? ', ' + say('choiceOf') + ' ' + dishes : '');
			if (c.pour) line += '. ' + pourPhrase(c.pourLabel, c.pour.text);
			else if (pours) line += '. ' + say('noPairing');
		} else if (c.pour?.item?.id === itemId) {
			line = c.drinkCourse || !dishes ? course : say('pouredWith', { course, dishes });
		}
		if (line && !lines.includes(line)) lines.push(line);
	}
	if (!lines.length) return null;
	return { id: t.id, name: t.name, price: t.price, lines, terms: t.includesDrinks ? say('drinksIn') : t.supplement };
}

/**
 * An item's disputes, split by whether the pack has settled them. A dispute
 * whose resolution holds words is settled: the card draws that sentence alone,
 * never the two old figures. One with no resolution, or one of spaces only,
 * is still open and is drawn with both sides, as before.
 */
export function splitDisputes(disputes: readonly Dispute[]): { open: Dispute[]; settled: Dispute[] } {
	const open: Dispute[] = [];
	const settled: Dispute[] = [];
	for (const d of disputes) (d.resolution?.trim() ? settled : open).push(d);
	return { open, settled };
}

export function lineupFor(
	house: House,
	itemId: string
): {
	asks: AskAtLineup[];
	disputes: Dispute[];
	settled: Dispute[];
	mixUps: MixUp[];
	terms: LexiconTerm[];
	scenarios: Scenario[];
	tastings: Array<{ tasting: Tasting; course: TastingCourse; as: 'dish' | 'pour' }>;
} {
	const { open, settled } = splitDisputes((house.disputes ?? []).filter((d) => d.itemId === itemId));
	return {
		asks: (house.askAtLineup ?? []).filter((a) => (a.itemIds ?? []).includes(itemId)),
		disputes: open,
		settled,
		mixUps: (house.mixUps ?? []).filter((m) => m.aId === itemId || m.bId === itemId),
		terms: (house.lexicon ?? []).filter((t) => (t.itemIds ?? []).includes(itemId)),
		scenarios: (house.scenarios ?? []).filter((s) => (s.itemIds ?? []).includes(itemId)),
		tastings: tastingsFor(house, itemId)
	};
}

/* -------------------------------------------------------------------------
 * The flash cards
 * ---------------------------------------------------------------------- */

export type StudyScope = { all: true } | { section: string } | { itemIds: readonly string[] };

export interface CardBack {
	s10: string;
	price: string;
	parts: Array<[label: string, text: string]>;
	pairs: Array<[label: string, text: string]>;
	say: string;
}
export interface ItemCard {
	itemId: string;
	kind: ItemKind;
	name: string;
	section: string;
	back: CardBack;
}

function nameById(house: House, id: string): string {
	return id ? plain(findItem(house, id)?.name) : '';
}

/** What a card's back says to pour or offer next, by kind, from kept marks only. */
export function pairsFor(house: House, item: HouseItem): Array<[string, string]> {
	const out: Array<[string, string]> = [];
	if (item.kind === 'dish') {
		const p = kept<Pairing>((item as HouseDish).pairing);
		if (p) {
			const wine = findItem(house, p.wineId);
			if (wine) {
				const price = priceLine(wine, house);
				out.push(['First pick', plain(wine.name) + (price ? ', ' + price : '')]);
			}
			const zero = nameById(house, p.zeroProofId);
			if (zero) out.push(['Without alcohol', zero]);
		}
	} else if (item.kind === 'cocktail') {
		const ids = kept<string[]>((item as HouseCocktail).upsells) ?? [];
		const names = ids.map((id) => nameById(house, id)).filter(Boolean);
		if (names.length) out.push(['Offer next', names.join(', ')]);
	} else {
		const ids = kept<string[]>((item as HouseWine).firstPickIds) ?? [];
		const names = ids.map((id) => nameById(house, id)).filter(Boolean);
		if (names.length) out.push(['First picks', names.join(', ')]);
	}
	return out;
}

/* -------------------------------------------------------------------------
 * By the bottle: a dish's bottle tiers
 * ---------------------------------------------------------------------- */

/** The word over each tier, in the order a server offers them. */
export const TIER_WORDS: Readonly<Record<BottleTier, StudyWordKey>> = {
	value: 'tierValue',
	classic: 'tierClassic',
	splurge: 'tierSplurge',
	half: 'tierHalf'
};

/** One bottle offered with a dish, ready to draw: the tier, the wine and everything the row prints. */
export interface BottleRow {
	tier: BottleTier;
	label: string;
	wineId: string;
	bin: string;
	name: string;
	vintage: string;
	price: string;
	/** The size as printed, only when it is not the standard 750ml. */
	size: string;
	why: string;
	sayIt: string;
}

/**
 * The bottles offered with a dish, one row per tier in BOTTLE_TIERS order,
 * from the KEPT pairing only. A tier whose wine is not a house wine on the
 * bottle list is left out, so a row always opens a real card. The name is
 * the producer and the wine when both are there (the vintage is its own
 * field), else the house's name for it; the price is the printed bottle
 * price, else the item's price line.
 */
export function bottlesFor(house: House, dish: HouseItem): BottleRow[] {
	if (dish.kind !== 'dish') return [];
	const p = kept<Pairing>((dish as HouseDish).pairing);
	const tiers = p && p.bottles;
	if (!tiers) return [];
	const out: BottleRow[] = [];
	for (const tier of BOTTLE_TIERS) {
		const pick = tiers[tier];
		if (!pick) continue;
		const w = findItem(house, pick.wineId);
		if (!w || w.kind !== 'wine' || wineListOf(w) !== 'bottle') continue;
		const wine = w as HouseWine;
		const both = plain(wine.producer) && plain(wine.wine);
		const size = plain(wine.size);
		out.push({
			tier,
			label: say(TIER_WORDS[tier]),
			wineId: wine.id,
			bin: plain(wine.bin),
			/* The producer once: a wine named for its estate (Opus One, Château Latour Pauillac) is not doubled. */
			name: both ? (plain(wine.wine).toLowerCase().startsWith(plain(wine.producer).toLowerCase()) ? plain(wine.wine) : plain(wine.producer) + ' ' + plain(wine.wine)) : plain(wine.name),
			vintage: both ? plain(wine.vintage) : '',
			price: plain(wine.bottle) || priceLine(wine, house),
			size: size && foldSize(size) !== '750ml' ? size : '',
			why: plain(pick.why),
			sayIt: plain(pick.sayIt)
		});
	}
	return out;
}

/** True when the item is in the scope. */
export function inScope(item: { id: string; section: string }, scope: StudyScope): boolean {
	if ('all' in scope) return true;
	if ('section' in scope) return plain(item.section) === scope.section;
	return scope.itemIds.includes(item.id);
}

/** One card per item in scope that has a kept ten second line or kept parts, in the menu's order. */
export function itemCards(house: House, kind: ItemKind, scope: StudyScope): ItemCard[] {
	const out: ItemCard[] = [];
	for (const it of itemsOfKind(house, kind)) {
		const name = plain(it.name);
		if (!name || !inScope(it, scope)) continue;
		const s10 = linesShown(it).s10;
		const parts = partsShown(it);
		if (!s10 && !parts.length) continue;
		out.push({
			itemId: it.id,
			kind,
			name,
			section: plain(it.section) || 'The menu',
			back: { s10, price: priceLine(it, house), parts, pairs: pairsFor(house, it), say: keptText(it.say) }
		});
	}
	return out;
}

/* -------------------------------------------------------------------------
 * Progress
 * ---------------------------------------------------------------------- */

export type Verdict = 'got' | 'again';
export interface StudyProgress {
	total: number;
	studied: number;
	got: number;
	again: number;
	againIds: string[];
}

/** The header's progress over the items in the menu's order, from each item's latest verdict. */
export function studyProgress(itemIds: readonly string[], latest: ReadonlyMap<string, Verdict>): StudyProgress {
	let got = 0;
	let again = 0;
	const againIds: string[] = [];
	for (const id of itemIds) {
		const v = latest.get(id);
		if (v === 'got') got++;
		else if (v === 'again') {
			again++;
			againIds.push(id);
		}
	}
	return { total: itemIds.length, studied: got + again, got, again, againIds };
}

/**
 * The Table's own records read as verdicts: the newest entry in the house
 * drill slot for `house:<houseId>:<itemId>:` of any kind; met or close is
 * got, missed is again. The entries come in as the slot holds them (oldest
 * first), so the last one seen per item wins.
 */
export function latestVerdicts(houseId: string, entries: ReadonlyArray<{ k: string; v: string; at: number }>): Map<string, Verdict> {
	const head = 'house:' + houseId + ':';
	const best = new Map<string, { at: number; v: Verdict }>();
	for (const e of entries) {
		if (!e.k.startsWith(head)) continue;
		const itemId = e.k.slice(head.length).split(':')[0];
		if (!itemId) continue;
		const v: Verdict = e.v === 'missed' ? 'again' : 'got';
		const prev = best.get(itemId);
		if (!prev || e.at >= prev.at) best.set(itemId, { at: e.at, v });
	}
	return new Map([...best].map(([id, x]) => [id, x.v]));
}

/** The menu's date as the header prints it, or the ISO string when the locale call throws. */
export function readOnWords(iso: string): string {
	if (!iso) return '';
	try {
		const d = new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : ''));
		if (Number.isNaN(d.getTime())) return iso;
		return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
	} catch {
		return iso;
	}
}

/* -------------------------------------------------------------------------
 * The videos: a link out, never a player
 * ---------------------------------------------------------------------- */

/** One video as a card or the study view draws it: the record, the small line, and the items it teaches by name. */
export interface VideoRow {
	video: HouseVideo;
	meta: string;
	items: Array<{ id: string; name: string; kind: ItemKind }>;
}

function videoRow(house: House, v: HouseVideo): VideoRow {
	const items: VideoRow['items'] = [];
	for (const id of v.itemIds) {
		const it = findItem(house, id);
		if (it && plain(it.name)) items.push({ id, name: plain(it.name), kind: it.kind });
	}
	return { video: v, meta: videoMeta(v), items };
}

/** The Watch block on an item's card: the videos naming the item, then those naming a term that reaches it. */
export function cardVideos(house: House, item: { id: string }): VideoRow[] {
	return videosFor(house, item.id).map((v) => videoRow(house, v));
}

/** The Videos entry in the study view: every video by topic, the house's own first. */
export function studyVideos(house: House): Array<{ topic: string; rows: VideoRow[] }> {
	return videoGroups(house).map((g) => ({ topic: g.topic, rows: g.videos.map((v) => videoRow(house, v)) }));
}

/* -------------------------------------------------------------------------
 * The components and the comparisons
 * ---------------------------------------------------------------------- */

/** One component as a card draws it: its kept say, its kept explanation in paragraphs, its kept card and its videos. */
export interface ComponentRow {
	id: string;
	kind: ComponentKind;
	name: string;
	say: string;
	paragraphs: string[];
	card: ComponentCard | null;
	videos: VideoRow[];
}

/**
 * "What it's made of" on an item's card: its components grouped Ingredients,
 * Techniques, Stories (the schema's order), each with only what a person
 * kept. A component with nothing kept still names itself, so the list is
 * whole; its explanation and card wait behind Edit like every other mark.
 */
export function componentBlocks(house: House, itemId: string): Array<{ kind: ComponentKind; label: string; rows: ComponentRow[] }> {
	return componentGroups(house, itemId).map((g) => ({
		kind: g.kind,
		label: g.label,
		rows: g.components.map((c) => {
			const card = kept<ComponentCard>(c.card);
			const explain = plain(kept<string>(c.explain));
			return {
				id: c.id,
				kind: c.kind,
				name: plain(c.name),
				say: plain(kept<string>(c.say)),
				paragraphs: explain ? explain.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : [],
				card: card && plain(card.front) && plain(card.back) ? { front: plain(card.front), back: plain(card.back) } : null,
				videos: componentVideos(house, c.id).map((v) => videoRow(house, v))
			};
		})
	}));
}

/** One comparison as a card draws it: the words, and the link when it may be drawn. */
export interface CompareRow {
	app: CompareEntry['app'];
	label: string;
	same: string;
	different: string;
	href: string;
	/** The room a cross-room link needs (installed or online); null inside this app. */
	room: Room | null;
}

/** "Compare with" on an item's card: its kept comparisons, each with the address it opens (wing-links.ts compareHref), a classic as words. */
export function compareRows(house: House, item: HouseItem, base: string): CompareRow[] {
	const entries = kept<CompareEntry[]>(item.compare);
	if (!Array.isArray(entries)) return [];
	return entries
		.filter((e) => e && plain(e.label))
		.map((e) => {
			const { href, room } = e.app === 'classic' ? { href: '', room: null } : compareHref(e, base, house);
			return { app: e.app, label: plain(e.label), same: plain(e.same), different: plain(e.different), href, room };
		});
}

/* -------------------------------------------------------------------------
 * Go deeper: a dish's entries in Cuisine
 * ---------------------------------------------------------------------- */

/** One Cuisine entry as a card links it: its title, its summary and the address that opens it. */
export interface DeeperEntry {
	id: string;
	title: string;
	summary: string;
	href: string;
}

/** One chapter's entries under its title, in the chapter's own order. */
export interface DeeperGroup {
	key: string;
	title: string;
	entries: DeeperEntry[];
}

/**
 * "Go deeper" on a dish's card: the Cuisine entries the index links to the
 * dish (`byDish`, built by tools/derive/cuisine.mjs), grouped by chapter in
 * the index's chapter order and within a chapter in the index's entry order,
 * each with the address the Cuisine page opens an entry by,
 * `{base}/cuisine?ch=<chapter>&e=<slug>`. An id the index no longer heads is
 * left out; a dish the index does not link draws no block. `index` is null
 * until the lazy chunk lands, and then there is nothing to draw yet.
 */
export function deeperGroups(index: Pick<CzIndex, 'chapters' | 'entries' | 'byDish'> | null, dishId: string, base: string): DeeperGroup[] {
	const ids = index?.byDish?.[dishId];
	if (!index || !Array.isArray(ids) || !ids.length) return [];
	const want = new Set(ids);
	const out: DeeperGroup[] = [];
	for (const ch of index.chapters) {
		const entries: DeeperEntry[] = [];
		for (const h of index.entries) {
			if (h.chapter !== ch.key || !want.has(h.id)) continue;
			entries.push({
				id: h.id,
				title: plain(h.title),
				summary: plain(h.summary),
				href: `${base}/cuisine?ch=${encodeURIComponent(ch.key)}&e=${encodeURIComponent(h.slug)}`
			});
		}
		if (entries.length) out.push({ key: ch.key, title: plain(ch.title), entries });
	}
	return out;
}

/* -------------------------------------------------------------------------
 * The producers
 * ---------------------------------------------------------------------- */

/** How a producer's type is said on a screen. */
export const PRODUCER_TYPE_WORDS: Readonly<Record<ProducerType, StudyWordKey>> = {
	maker: 'typeMaker',
	farm: 'typeFarm',
	fishery: 'typeFishery',
	origin: 'typeOrigin',
	house: 'typeHouse'
};

/**
 * How a type is said for a producer In the cellar, where the words for the
 * kitchen's suppliers mislead: a wine estate that grows its own grapes is an
 * Estate, not a Farm, and a wine house (a Beaune or a Port house) is a Wine
 * house, never Made in house, which is the restaurant's own kitchen or bar.
 */
const CELLAR_TYPE_WORDS: Readonly<Partial<Record<ProducerType, StudyWordKey>>> = { farm: 'typeEstate', house: 'typeWineHouse' };

/** One producer as a card and the Producers view draw it: its kept profile, its component and the items that use it. */
export interface ProducerRow {
	/** The component's id: one profile per component. */
	id: string;
	/** What it supplies: the component's name. */
	supplies: string;
	/** What it supplies as the row beside the who shows it: empty when the who already says it ('Tien Dat tofu' beside 'Tien Dat tofu'). */
	suppliesShown: string;
	type: ProducerType;
	typeLabel: string;
	who: string;
	where: string;
	founded: string;
	sayIt: string;
	facts: string[];
	/** The history in paragraphs. */
	paragraphs: string[];
	notes: string[];
	askKitchen: string[];
	/** The named items that use it, in the order the component lists them. */
	items: Array<{ id: string; name: string; kind: ItemKind }>;
	/**
	 * The items the Table's own card opens, in the same order: the Producers
	 * view's chips. Every item but a drink, and none for a producer In the
	 * cellar, whose wines open in the Codex.
	 */
	chips: Array<{ id: string; name: string; kind: ItemKind }>;
	/**
	 * The drinks that use it, in the same order, each with the address that
	 * opens it in the Ledger (wing-links.ts roomHref): '' off the shared
	 * origin, where it is words. A screen draws the link only while the
	 * Ledger can be reached (installed here, or the network up).
	 */
	drinks: Array<{ id: string; name: string; href: string }>;
	/**
	 * The wines of a producer In the cellar (inTheCellar), in the same order,
	 * each with the address that opens its card in the Codex (roomHref, the
	 * drinks' rule): '' off the shared origin, where it is words. Empty for
	 * every other producer, whose wines are chips.
	 */
	wines: Array<{ id: string; name: string; href: string }>;
}

/** Whether a component's name only repeats its producer's who: the same words, or the who and one more word ('Creekstone Farms beef'). */
function echoes(who: string, supplies: string): boolean {
	const f = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
	const w = f(who);
	const s = f(supplies);
	if (!s || !w) return false;
	return s === w || w.includes(s) || s.startsWith(w + ' ');
}

function producerRow(house: House, c: { id: string; name: string; producer?: Mark<ProducerProfile>; itemIds: string[] }, base: string): ProducerRow | null {
	const p = kept<ProducerProfile>(c.producer);
	const who = p ? plain(p.who) : '';
	if (!p || !who) return null;
	const list = (v: unknown) => (Array.isArray(v) ? v.map(plain).filter(Boolean) : []);
	const history = plain(p.history);
	const type = (PRODUCER_TYPE_WORDS as Record<string, StudyWordKey>)[p.type] ? p.type : 'maker';
	const items: ProducerRow['items'] = [];
	for (const id of c.itemIds) {
		const it = findItem(house, id);
		if (it && plain(it.name) && !items.some((x) => x.id === id)) items.push({ id, name: plain(it.name), kind: it.kind });
	}
	const cellar = inTheCellar({ items });
	return {
		id: c.id,
		supplies: plain(c.name),
		suppliesShown: echoes(who, plain(c.name)) ? '' : plain(c.name),
		type,
		typeLabel: say((cellar && CELLAR_TYPE_WORDS[type]) || PRODUCER_TYPE_WORDS[type]),
		who,
		where: plain(p.where),
		founded: plain(p.founded),
		sayIt: plain(p.sayIt),
		facts: list(p.facts),
		paragraphs: history ? history.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) : [],
		notes: list(p.notes),
		askKitchen: list(p.askKitchen),
		items,
		chips: cellar ? [] : items.filter((i) => i.kind !== 'cocktail'),
		drinks: items.filter((i) => i.kind === 'cocktail').map((i) => ({ id: i.id, name: i.name, href: roomHref('ledger', i.id, base, house) })),
		wines: cellar ? items.map((i) => ({ id: i.id, name: i.name, href: roomHref('codex', i.id, base, house) })) : []
	};
}

/**
 * "Who makes it" on an item's card: the item's components that carry a kept
 * producer profile, in the house's order. A profile nobody kept is not the
 * house's word and is left out, as componentBlocks leaves out an unkept card.
 * `base` is the app's base path, for the drinks' Ledger addresses.
 */
export function producersFor(house: House, itemId: string, base = ''): ProducerRow[] {
	const out: ProducerRow[] = [];
	for (const c of componentsFor(house, itemId)) {
		const row = producerRow(house, c, base);
		if (row) out.push(row);
	}
	return out;
}

/** Whether a producer belongs At the bar: it reaches a drink and no dish (a wine alone is the cellar's, not the bar's). */
export function atTheBar(row: Pick<ProducerRow, 'items'>): boolean {
	return row.items.some((i) => i.kind === 'cocktail') && !row.items.some((i) => i.kind === 'dish');
}

/** Whether a producer belongs In the cellar: it reaches a wine and no dish or drink, whatever its type. */
export function inTheCellar(row: Pick<ProducerRow, 'items'>): boolean {
	return row.items.some((i) => i.kind === 'wine') && !row.items.some((i) => i.kind === 'dish' || i.kind === 'cocktail');
}

/**
 * Whether a producer is the Table's to drill: it reaches a dish. A producer
 * At the bar or In the cellar belongs to its own room's deck and questions,
 * and one that reaches nothing on the menu to none.
 */
export function behindADish(row: Pick<ProducerRow, 'items'>): boolean {
	return row.items.some((i) => i.kind === 'dish');
}

/**
 * The component ids of the producers the Table's own Producers deck and
 * producer questions deal: every kept profile behind a dish (behindADish),
 * in the house's order. The engine deals every profile; the Table's callers
 * narrow it with this, and the shared engine is left as it is.
 */
export function tableProducerIds(house: House): Set<string> {
	const out = new Set<string>();
	for (const c of house.components || []) {
		const row = producerRow(house, c, '');
		if (row && behindADish(row)) out.add(c.id);
	}
	return out;
}

/** One region of the cellar: its heading, a key for its anchor, and its producers in the order of their names. */
export interface ProducerRegion {
	key: string;
	label: string;
	rows: ProducerRow[];
}

/** One group of the Producers view; In the cellar alone carries its rows again by region. */
export interface ProducerGroup {
	key: string;
	label: string;
	rows: ProducerRow[];
	regions?: ProducerRegion[];
}

/**
 * The names a wine list prints for a region that the cellar heads under one
 * name: the same place in another tongue (Piemonte is Piedmont, Val de Loire
 * the Loire Valley) and an appellation inside the region that holds it
 * (Côtes de Provence in Provence, Rías Baixas in Galicia), keyed folded.
 * Each is a fact of geography, so two wines of one region never stand under
 * two headings; nothing else is renamed.
 */
const REGION_ONE_NAME: Readonly<Record<string, string>> = {
	piemonte: 'Piedmont',
	'val de loire': 'Loire Valley',
	'cotes de provence': 'Provence',
	'rias baixas': 'Galicia'
};

/** A place folded for comparison: lower case, no accents, every other mark a space. */
function foldPlace(s: string): string {
	return s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/**
 * The heading a wine's printed region files under: its last two places, so
 * 'Meursault, Côte de Beaune, Burgundy, France' heads as 'Burgundy, France'
 * and 'Oakville, Napa Valley, California' as 'Napa Valley, California'. A
 * place the list prints by another of its names reads as the cellar's one
 * name (REGION_ONE_NAME), a place said twice so is said once ('Rías Baixas,
 * Galicia, Spain' heads as 'Galicia, Spain'), and a place given as a
 * direction ('near Arles') is no region and is passed over, so 'Camargue,
 * near Arles, France' heads as 'Camargue, France'. A region of one or two
 * places is its own heading, its first letter raised. Nothing is added to
 * what the list prints; '' when it prints no region.
 */
export function regionHead(region: string): string {
	const places: string[] = [];
	for (const raw of plain(region).split(',')) {
		const p = raw.trim();
		if (!p || /^near\s/i.test(p)) continue;
		const named = REGION_ONE_NAME[foldPlace(p)] ?? p;
		if (places.length && foldPlace(places[places.length - 1]) === foldPlace(named)) continue;
		places.push(named);
	}
	const head = places.slice(-2).join(', ');
	return head ? head.charAt(0).toUpperCase() + head.slice(1) : '';
}

/** A region's heading as an anchor's key: lower case ASCII words joined by hyphens. */
function regionKey(label: string): string {
	return (
		label
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '') || 'region'
	);
}

/**
 * In the cellar, by region: each producer under the heading its wines print
 * (regionHead) that its own where names closest (the earliest named, a
 * where running from the village to the country), so Duckhorn of St.
 * Helena, Napa Valley stands under Napa Valley though its first wine is a
 * North Coast Sauvignon Blanc; else the first its wines print, in the order
 * its component lists them. Its where's own heading is a candidate too when
 * another wine of the cellar prints it, so an estate whose wine says only
 * the Rhône Valley stands under the Southern Rhône its where names. The regions in the order of their headings and the producers in
 * each by name, so a server finds a house by where it is and what it is
 * called; a producer whose wines print no region last, under Region not
 * given.
 */
function cellarRegions(house: House, rows: ProducerRow[]): ProducerRegion[] {
	const wines = new Map((house.wines ?? []).map((w) => [w.id, w]));
	const order = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' });
	const printed = new Set((house.wines ?? []).map((w) => regionHead(w.region ?? '')).filter(Boolean));
	/* where in the producer's where a heading's leading place is named, -1 when it is not: a where runs
	   from the most particular place to the widest, so the earliest named is the closest heading */
	const named = (where: string, head: string) => {
		const lead = foldPlace(head.split(',')[0]);
		return lead ? (' ' + foldPlace(where) + ' ').indexOf(' ' + lead + ' ') : -1;
	};
	const by = new Map<string, ProducerRow[]>();
	for (const r of rows) {
		const theirs: string[] = [];
		for (const w of r.wines) {
			const h = regionHead(wines.get(w.id)?.region ?? '');
			if (h && !theirs.includes(h)) theirs.push(h);
		}
		/* the where up to its first semicolon: after it a profile says more than where the house is */
		const where = r.where.split(';')[0];
		const own = regionHead(where);
		const heads = own && printed.has(own) && !theirs.includes(own) ? theirs.concat(own) : theirs;
		let head = theirs[0] ?? '';
		let closest = Infinity;
		for (const h of heads) {
			const at = named(where, h);
			if (at >= 0 && at < closest) {
				closest = at;
				head = h;
			}
		}
		const list = by.get(head) ?? [];
		list.push(r);
		by.set(head, list);
	}
	const heads = [...by.keys()].filter(Boolean).sort(order);
	if (by.has('')) heads.push('');
	const taken = new Set<string>();
	return heads.map((head) => {
		const label = head || say('regionNotGiven');
		let key = regionKey(label);
		for (let n = 2; taken.has(key); n++) key = regionKey(label) + '-' + n;
		taken.add(key);
		return { key, label, rows: (by.get(head) ?? []).slice().sort((a, b) => order(a.who, b.who)) };
	});
}

/**
 * The Producers view: every kept profile in four groups, Makers and farms
 * (a maker, a farm, the house itself), Where it comes from (a fishery, an
 * origin), At the bar (one that reaches a drink and no dish, whatever its
 * type) and In the cellar (one that reaches a wine and no dish or drink,
 * whatever its type), the first three in the house's order and the cellar
 * by region (cellarRegions); a group with none left out. A producer behind a
 * dish and a drink stays in its food group, its drinks after the dish chips.
 * `base` is the app's base path, for the drinks' Ledger addresses and the
 * wines' Codex addresses.
 */
export function producerRows(house: House, base = ''): ProducerGroup[] {
	const all: ProducerRow[] = [];
	for (const c of house.components || []) {
		const row = producerRow(house, c, base);
		if (row) all.push(row);
	}
	const food = all.filter((r) => !atTheBar(r) && !inTheCellar(r));
	const regions = cellarRegions(house, all.filter(inTheCellar));
	const groups: ProducerGroup[] = [
		...PRODUCER_GROUPS.map((g) => ({ key: g.key as string, label: g.label as string, rows: food.filter((r) => (g.types as readonly string[]).includes(r.type)) })),
		{ key: 'bar', label: say('producersAtBar'), rows: all.filter(atTheBar) },
		{ key: 'cellar', label: say('producersInCellar'), rows: regions.flatMap((r) => r.rows), regions }
	];
	return groups.filter((g) => g.rows.length);
}

/** The one line under the Producers door: how many producers, behind how many items. Empty when there are none. */
export function producersLine(house: House): string {
	const rows = producerRows(house).flatMap((g) => g.rows);
	if (!rows.length) return '';
	const items = new Set(rows.flatMap((r) => r.items.map((i) => i.id)));
	return say('producersLine', { n: rows.length, m: items.size }).replace(/^1 producers/, '1 producer').replace(/ 1 items /, ' 1 item ');
}
