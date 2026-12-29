import { describe, it, expect } from 'vitest';
import {
	optionsFor,
	dealRound,
	review,
	parseRecord,
	loadRecord,
	saveRecord,
	recordKey,
	fold,
	sensesOf,
	answerOf,
	promptOf,
	BOX_DAYS,
	ROUND_LENGTH,
	wordOf,
	type WordEntry,
	type WordRecord
} from './language-quiz';
import spanish from './data/languages/spanish.json';
import french from './data/languages/french.json';

/** A deterministic RNG, as lexicon-quiz.test.ts uses. */
function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2147483648;
		return s / 2147483648;
	};
}

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 29);
const W = (n: number, group = 'a', en = `word ${n}`, es = `palabra ${n}`): WordEntry => ({ id: `w${n}`, group, en, es });
const ENTRIES = (spanish as { entries: WordEntry[] }).entries;
const SHIPPED = [
	['Spanish', ENTRIES],
	['French', (french as { entries: WordEntry[] }).entries]
] as const;

describe('optionsFor', () => {
	it('offers four options, the target once among them', () => {
		const field = Array.from({ length: 12 }, (_, i) => W(i));
		const q = optionsFor(field[3], field, 'en-es', seeded(1));
		expect(q.options).toHaveLength(4);
		expect(q.options.filter((o) => o.id === 'w3')).toHaveLength(1);
		expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
	});

	it('draws options from the target’s own section', () => {
		const field = [...Array.from({ length: 8 }, (_, i) => W(i, 'fish')), ...Array.from({ length: 40 }, (_, i) => W(100 + i, 'meat'))];
		for (let s = 0; s < 50; s++) {
			const q = optionsFor(field[0], field, 'en-es', seeded(s));
			expect(q.options.every((o) => o.group === 'fish')).toBe(true);
		}
	});

	it('tops a thin section up from the field rather than offering fewer', () => {
		const field = [W(1, 'thin'), W(2, 'thin'), ...Array.from({ length: 10 }, (_, i) => W(10 + i, 'wide'))];
		const q = optionsFor(field[0], field, 'en-es', seeded(3));
		expect(q.options).toHaveLength(4);
		expect(q.options.some((o) => o.id === 'w2')).toBe(true);
	});

	it('never offers a second right answer: a shared prompt is refused', () => {
		/* nuez is walnut and pecan: asked Spanish to English, both would be right. */
		const field = [W(1, 'p', 'walnut', 'nuez'), W(2, 'p', 'pecan', 'nuez'), W(3, 'p', 'almond', 'almendra'), W(4, 'p', 'hazelnut', 'avellana'), W(5, 'p', 'pistachio', 'pistache')];
		for (let s = 0; s < 50; s++) {
			const q = optionsFor(field[0], field, 'es-en', seeded(s));
			expect(q.options.map((o) => o.id)).not.toContain('w2');
		}
	});

	it('never offers two buttons that read the same, accents and case aside', () => {
		const field = [W(1, 'p', 'shrimp', 'camarón'), W(2, 'p', 'prawn', 'Camaron'), W(3, 'p', 'crab', 'jaiba'), W(4, 'p', 'lobster', 'langosta'), W(5, 'p', 'clam', 'almeja')];
		for (let s = 0; s < 50; s++) {
			const q = optionsFor(field[2], field, 'en-es', seeded(s));
			const shown = q.options.map((o) => fold(answerOf(o, 'en-es')));
			expect(new Set(shown).size).toBe(shown.length);
		}
	});

	it('asks the English and offers Spanish one way, and the reverse the other', () => {
		const e = W(1, 'a', 'shrimp', 'camarón');
		expect(promptOf(e, 'en-es')).toBe('shrimp');
		expect(answerOf(e, 'en-es')).toBe('camarón');
		expect(promptOf(e, 'es-en')).toBe('camarón');
		expect(answerOf(e, 'es-en')).toBe('shrimp');
		const q = optionsFor(e, [e, W(2), W(3), W(4)], 'es-en', seeded(2));
		expect(q.direction).toBe('es-en');
	});

	it('does not leak the answer through its position', () => {
		const rand = seeded(7);
		const field = Array.from({ length: 40 }, (_, i) => W(i));
		const at = [0, 0, 0, 0];
		const N = 4000;
		for (let i = 0; i < N; i++) {
			const q = optionsFor(field[i % field.length], field, 'en-es', rand);
			at[q.options.findIndex((o) => o.id === q.target.id)]++;
		}
		for (const c of at) {
			expect((100 * c) / N).toBeGreaterThan(22);
			expect((100 * c) / N).toBeLessThan(28);
		}
	});

	it('reads senses: brackets dropped, split on " or " only, a leading the, a, an or to taken off', () => {
		expect(sensesOf('lime or lemon')).toEqual(['lime', 'lemon']);
		expect(sensesOf('the menu')).toEqual(['menu']);
		expect(sensesOf('to boil (water)')).toEqual(['boil']);
		expect(sensesOf('salt, fine')).toEqual(['salt fine']);
	});

	it('never offers two entries that share a sense, either way (lime and lime or lemon, menu and the menu)', () => {
		const field = [
			W(1, 'f', 'lime', 'lima'), W(2, 'f', 'lime or lemon', 'limón'), W(3, 'f', 'lemon', 'limón amarillo'),
			W(4, 'f', 'boil', 'hervir'), W(5, 'f', 'boil or cook', 'cocer'), W(6, 'f', 'menu', 'el menú'),
			W(7, 'f', 'the menu', 'la carta'), W(8, 'f', 'pear', 'pera'), W(9, 'f', 'plum', 'ciruela'), W(10, 'f', 'fig', 'higo')
		];
		for (let seed = 1; seed < 60; seed++) {
			for (const dir of ['en-es', 'es-en'] as const) {
				for (const t of field) {
					const q = optionsFor(t, field, dir, seeded(seed));
					const all = q.options.flatMap((o) => sensesOf(o.en));
					expect(new Set(all).size).toBe(all.length);
				}
			}
		}
	});

	for (const [name, entries] of SHIPPED) {
		it(`holds on the shipped ${name}: every word, both ways, one right answer from its section`, () => {
			const rand = seeded(5);
			for (const dir of ['en-es', 'es-en'] as const) {
				for (const e of entries) {
					const q = optionsFor(e, entries, dir, rand);
					expect(q.options).toHaveLength(4);
					const right = q.options.filter((o) => fold(promptOf(o, dir)) === fold(promptOf(e, dir)));
					expect(right.map((o) => o.id)).toEqual([e.id]);
					const shown = q.options.map((o) => fold(answerOf(o, dir)));
					expect(new Set(shown).size).toBe(shown.length);
					const all = q.options.flatMap((o) => sensesOf(o.en));
					expect(new Set(all).size).toBe(all.length);
					expect(q.options.every((o) => o.group === e.group)).toBe(true);
				}
			}
		});
	}

	it('reads the word from whichever field holds it, es or fr', () => {
		const fr: WordEntry = { id: 'f1', group: 'g', en: 'cream', fr: 'crème' };
		expect(wordOf(fr)).toBe('crème');
		expect(promptOf(fr, 'es-en')).toBe('crème');
		expect(answerOf(fr, 'en-es')).toBe('crème');
		expect(wordOf(W(1, 'a', 'shrimp', 'camarón'))).toBe('camarón');
	});

	it('folds French for search: accents off, œ spelt out', () => {
		expect(fold('Crème brûlée')).toBe('creme brulee');
		expect(fold('le bœuf')).toBe('le boeuf');
		expect(fold('l’œuf')).toBe('loeuf');
	});
});

describe('dealRound', () => {
	it('deals ten different words when the pool allows', () => {
		const pool = Array.from({ length: 30 }, (_, i) => W(i));
		const r = dealRound(pool, {}, 'en-es', NOW, seeded(1));
		expect(r).toHaveLength(ROUND_LENGTH);
		expect(new Set(r.map((e) => e.id)).size).toBe(ROUND_LENGTH);
	});

	it('never deals two targets with the same prompt', () => {
		const pool = [W(1, 'p', 'walnut', 'nuez'), W(2, 'p', 'pecan', 'nuez'), W(3), W(4)];
		for (let s = 0; s < 30; s++) {
			const r = dealRound(pool, {}, 'es-en', NOW, seeded(s));
			expect(r.filter((e) => e.es === 'nuez')).toHaveLength(1);
		}
		/* English to Spanish, the prompts differ, so both may come. */
		expect(dealRound(pool, {}, 'en-es', NOW, seeded(1))).toHaveLength(4);
	});

	it('deals the due words first, the longest overdue first, then the never asked', () => {
		const pool = Array.from({ length: 20 }, (_, i) => W(i));
		const rec: WordRecord = {
			w5: { box: 2, due: NOW - 2 * DAY, right: 2, wrong: 0 },
			w9: { box: 1, due: NOW - 5 * DAY, right: 1, wrong: 0 },
			w0: { box: 3, due: NOW + 9 * DAY, right: 3, wrong: 0 }
		};
		const r = dealRound(pool, rec, 'en-es', NOW, seeded(4));
		expect(r.slice(0, 2).map((e) => e.id)).toEqual(['w9', 'w5']);
		expect(r.slice(2).every((e) => !rec[e.id])).toBe(true);
	});

	it('falls back to words not yet due, soonest first, once the rest are spent', () => {
		const pool = [W(1), W(2), W(3)];
		const rec: WordRecord = {
			w1: { box: 2, due: NOW + 3 * DAY, right: 2, wrong: 0 },
			w2: { box: 1, due: NOW + 1 * DAY, right: 1, wrong: 0 }
		};
		expect(dealRound(pool, rec, 'en-es', NOW, seeded(1)).map((e) => e.id)).toEqual(['w3', 'w2', 'w1']);
	});
});

describe('review', () => {
	it('climbs one box on a right answer and sets the next date by it', () => {
		const a = review(undefined, true, NOW);
		expect(a).toEqual({ box: 1, due: NOW + BOX_DAYS[1] * DAY, right: 1, wrong: 0 });
		const b = review(a, true, NOW);
		expect(b.box).toBe(2);
		expect(b.due).toBe(NOW + BOX_DAYS[2] * DAY);
	});

	it('stops at the top box', () => {
		let s = review(undefined, true, NOW);
		for (let i = 0; i < 20; i++) s = review(s, true, NOW);
		expect(s.box).toBe(BOX_DAYS.length - 1);
	});

	it('sends a wrong answer to the bottom, due now', () => {
		const s = review({ box: 4, due: NOW + 9 * DAY, right: 4, wrong: 0 }, false, NOW);
		expect(s).toEqual({ box: 0, due: NOW, right: 4, wrong: 1 });
	});
});

describe('the device record', () => {
	it('is one slot per language', () => {
		expect(recordKey('spanish')).toBe('oot-words-spanish-v1');
		expect(recordKey('french')).not.toBe(recordKey('spanish'));
	});

	it('reads back what it kept, keyed by id', () => {
		const store = new Map<string, string>();
		const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
		const rec: WordRecord = { 'spanish-meat-res': review(undefined, true, NOW) };
		expect(saveRecord(storage, 'spanish', rec)).toBe(true);
		expect(loadRecord(storage, 'spanish')).toEqual(rec);
		expect(loadRecord(storage, 'french')).toEqual({});
	});

	it('reads a damaged slot as empty and drops a damaged word, never throwing', () => {
		expect(parseRecord('{not json')).toEqual({});
		expect(parseRecord('[1,2]')).toEqual({});
		expect(parseRecord(null)).toEqual({});
		const r = parseRecord(JSON.stringify({ a: { box: 1, due: NOW, right: 1, wrong: 0 }, b: { box: 99, due: NOW }, c: { box: 1, due: 'soon' }, d: null }));
		expect(Object.keys(r)).toEqual(['a']);
		const throws = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
		expect(loadRecord(throws, 'spanish')).toEqual({});
		expect(saveRecord(throws, 'spanish', {})).toBe(false);
	});
});

describe('the shipped languages', () => {
	for (const [name, entries] of SHIPPED) {
		it(`gives every ${name} word a unique id and a word`, () => {
			expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
			expect(entries.every((e) => wordOf(e).trim().length > 0)).toBe(true);
		});
	}
	it('keeps the two languages’ ids apart', () => {
		const es = new Set(ENTRIES.map((e) => e.id));
		expect(SHIPPED[1][1].some((e) => es.has(e.id))).toBe(false);
	});
});
