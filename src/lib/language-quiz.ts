/**
 * The language drill: words both ways, remembered per word.
 *
 * Pure, and outside the component, for the reason lexicon-quiz.ts is: a runes
 * module cannot be reached from a unit test.
 *
 * The rules, each held by a test in language-quiz.test.ts:
 *
 *   A question offers four options from the target's own section, the target
 *   once among them, shuffled, so its slot tells nothing.
 *
 *   One right answer, always. A word can share its prompt with another (nuez
 *   is both walnut and pecan), so an option whose prompt reads the same as the
 *   target's, or whose answer reads the same as another option's, is never
 *   offered. A round never deals two targets with the same prompt.
 *
 *   English to Spanish asks the English and offers Spanish; Spanish to English
 *   the reverse. The word lives in the language's own field, es or fr, and
 *   wordOf reads whichever is there, so French drills with the same rules
 *   (the direction names en-es and es-en stand for English to the language
 *   and back, whatever the language).
 *
 *   Each word has a box on a short ladder (BOX_DAYS). A right answer climbs one
 *   box and sets the next date; a wrong one sends it to the bottom, due now. A
 *   round deals the due words first, then words never asked, then the rest.
 *
 *   The record is one localStorage slot per language, `oot-words-<lang>-v1`,
 *   keyed by the word's frozen id (tools/languages/<lang>.ids.json), so an edit
 *   to a word's English keeps its history. A damaged slot reads as empty.
 */
import { shuffle, type Rand } from './drill';

export interface WordEntry {
	id: string;
	group: string;
	en: string;
	/** The word: es for Spanish, fr for French; one of the two is set. */
	es?: string;
	fr?: string;
}

/** The word in the language, whichever field holds it. */
export const wordOf = (e: WordEntry): string => e.es ?? e.fr ?? '';

export type Direction = 'en-es' | 'es-en';

export interface WordQuestion<T extends WordEntry = WordEntry> {
	target: T;
	options: T[];
	direction: Direction;
}

export interface WordState {
	/** 0 is the bottom; BOX_DAYS.length - 1 the top. */
	box: number;
	/** When it is next due, ms since the epoch. */
	due: number;
	right: number;
	wrong: number;
}

export type WordRecord = Record<string, WordState>;

export const ROUND_LENGTH = 10;
export const OPTION_COUNT = 4;
/** Days until a word is due again, by the box it has climbed to. */
export const BOX_DAYS = [0, 1, 3, 7, 14, 30, 60];
const DAY = 86_400_000;

/** Lower case, accents off, œ and æ spelt out, the Spanish marks and punctuation off. */
export function fold(s: string): string {
	return s
		.replace(/œ/g, 'oe')
		.replace(/Œ/g, 'OE')
		.replace(/æ/g, 'ae')
		.replace(/Æ/g, 'AE')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[¿¡?!.,;:'"“”‘’()]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

export const promptOf = (e: WordEntry, d: Direction) => (d === 'en-es' ? e.en : wordOf(e));
export const answerOf = (e: WordEntry, d: Direction) => (d === 'en-es' ? wordOf(e) : e.en);

/**
 * Four options for a target, from its own section. Shuffle and take, never a
 * rejection loop. An option is refused when its prompt reads as the target's
 * (it would be right too) or its answer reads as one already offered (two
 * buttons the same). A section too thin after that is topped up from `field`.
 */
/**
 * The English senses of an entry: brackets dropped, split on " or " only (never on commas), and a leading the, a, an
 * or to taken off, so "the menu" and "menu" are one sense and "lime or lemon" holds both. Two entries that share a
 * sense are never offered side by side, whichever way the drill runs, so no question has two right answers.
 */
export function sensesOf(en: string): string[] {
	return fold(String(en).replace(/\([^)]*\)/g, ' '))
		.split(/\s+or\s+/)
		.map((x) => x.trim().replace(/^(the|a|an|to)\s+/, '').trim())
		.filter(Boolean);
}

export function optionsFor<T extends WordEntry>(
	target: T,
	field: readonly T[],
	direction: Direction,
	rand: Rand
): WordQuestion<T> {
	const prompt = fold(promptOf(target, direction));
	const answers = new Set([fold(answerOf(target, direction))]);
	const picked: T[] = [];
	const senses = new Set(sensesOf(target.en));
	const take = (from: readonly T[]) => {
		for (const e of shuffle(from, rand)) {
			if (picked.length >= OPTION_COUNT - 1) return;
			if (e.id === target.id) continue;
			if (fold(promptOf(e, direction)) === prompt) continue;
			const a = fold(answerOf(e, direction));
			if (answers.has(a)) continue;
			const own = sensesOf(e.en);
			if (own.some((x) => senses.has(x))) continue;
			answers.add(a);
			own.forEach((x) => senses.add(x));
			picked.push(e);
		}
	};
	take(field.filter((e) => e.group === target.group));
	if (picked.length < OPTION_COUNT - 1) take(field.filter((e) => e.group !== target.group));
	return { target, options: shuffle([target, ...picked], rand), direction };
}

/** Is it due: never asked, or its date has come. */
export const isDue = (rec: WordRecord, id: string, now: number) => !rec[id] || rec[id].due <= now;

/**
 * A round's targets: the due words first (the longest overdue first), then the
 * never asked in a shuffled order, then the rest by the soonest due. No two
 * targets share a prompt in this direction.
 */
export function dealRound<T extends WordEntry>(
	pool: readonly T[],
	record: WordRecord,
	direction: Direction,
	now: number,
	rand: Rand,
	length = ROUND_LENGTH
): T[] {
	const seenOverdue = pool.filter((e) => record[e.id] && record[e.id].due <= now).sort((a, b) => record[a.id].due - record[b.id].due);
	const fresh = shuffle(pool.filter((e) => !record[e.id]), rand);
	const later = pool.filter((e) => record[e.id] && record[e.id].due > now).sort((a, b) => record[a.id].due - record[b.id].due);
	const out: T[] = [];
	const prompts = new Set<string>();
	for (const e of [...seenOverdue, ...fresh, ...later]) {
		if (out.length >= length) break;
		const p = fold(promptOf(e, direction));
		if (prompts.has(p)) continue;
		prompts.add(p);
		out.push(e);
	}
	return out;
}

/** The word's state after an answer. */
export function review(prev: WordState | undefined, correct: boolean, now: number): WordState {
	const box = correct ? Math.min((prev?.box ?? 0) + 1, BOX_DAYS.length - 1) : 0;
	return {
		box,
		due: now + BOX_DAYS[box] * DAY,
		right: (prev?.right ?? 0) + (correct ? 1 : 0),
		wrong: (prev?.wrong ?? 0) + (correct ? 0 : 1)
	};
}

/** The device slot for a language. */
export const recordKey = (lang: string) => `oot-words-${lang}-v1`;

/** Read a stored record; anything damaged is dropped, never thrown. */
export function parseRecord(raw: string | null | undefined): WordRecord {
	if (!raw) return {};
	let v: unknown;
	try {
		v = JSON.parse(raw);
	} catch {
		return {};
	}
	if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
	const out: WordRecord = {};
	for (const [id, s] of Object.entries(v as Record<string, unknown>)) {
		const w = s as Partial<WordState> | null;
		if (!w || typeof w !== 'object') continue;
		const { box, due, right, wrong } = w;
		if (!Number.isInteger(box) || (box as number) < 0 || (box as number) >= BOX_DAYS.length) continue;
		if (!Number.isFinite(due)) continue;
		out[id] = {
			box: box as number,
			due: due as number,
			right: Number.isInteger(right) && (right as number) >= 0 ? (right as number) : 0,
			wrong: Number.isInteger(wrong) && (wrong as number) >= 0 ? (wrong as number) : 0
		};
	}
	return out;
}

/** Load a language's record from a Storage, quietly empty when there is none. */
export function loadRecord(storage: Pick<Storage, 'getItem'> | undefined, lang: string): WordRecord {
	try {
		return parseRecord(storage?.getItem(recordKey(lang)));
	} catch {
		return {};
	}
}

/** Keep a language's record; false when the browser would not keep it. */
export function saveRecord(storage: Pick<Storage, 'setItem'> | undefined, lang: string, rec: WordRecord): boolean {
	try {
		if (!storage) return false;
		storage.setItem(recordKey(lang), JSON.stringify(rec));
		return true;
	} catch {
		return false;
	}
}

/** What tools/languages/build-languages.mjs writes for a language. */
export interface LanguageEntry extends WordEntry {
	say: string;
	/** The regional form, where it differs: Spain's word, Louisiana's. */
	alt?: string;
	/** A regional use told in an English sentence (French: a New Orleans dish). */
	usage?: string;
	/** A noun's gender (French). */
	gender?: 'm' | 'f';
	register?: 'tu' | 'usted' | 'vous';
	region?: string;
	note?: string;
	/** The slug of the matching Chef's Lexicon term (French). */
	lexicon?: string;
}

export interface LanguageData {
	lang: string;
	code: string;
	name: string;
	title: string;
	/** The phone's voices to try, in order. */
	voice: string[];
	/** How the second form is introduced, "in Spain", "in Louisiana". */
	regional: string;
	/** The line under the title, after the count. */
	lede: string;
	/** The entries' word field; absent for Spanish, whose field is es. */
	field?: 'es' | 'fr';
	/** The two registers; absent for Spanish, which has tu and usted. */
	registers?: string[];
	/** The search box's example; absent for Spanish. */
	hint?: string;
	sides: { key: string; label: string }[];
	groups: { key: string; label: string; side: string; count: number }[];
	entries: LanguageEntry[];
}
