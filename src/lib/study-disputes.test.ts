/**
 * A dispute the pack has settled is drawn on a study card as its resolution
 * sentence under "Settled", never as an open question with both old figures.
 * An open dispute is drawn as before. The rule lives in splitDisputes and
 * lineupFor; these pin it on made-up disputes and on the three dish cards of
 * the shipped pack that carry a settled one.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import fixture from './house/fixtures/house-min.json';
import type { Dispute, House } from './house/house-schema';
import { STUDY_WORDS, lineupFor, splitDisputes } from './study';

const PACK: House = JSON.parse(readFileSync('static/shared/packs/brennans-new-orleans.v1.oothouse.json', 'utf8')).house;

const side = (text: string) => ({ text, source: 'a source', date: '2026-10-03' });
const dispute = (id: string, itemId: string, resolution?: string): Dispute => ({
	id,
	itemId,
	field: 'glass',
	a: side('$28'),
	b: side('$30'),
	...(resolution === undefined ? {} : { resolution }),
	ts: 1
});
const houseWith = (disputes: Dispute[]): House => ({ ...(fixture as unknown as House), disputes });

describe('splitDisputes and lineupFor', () => {
	it('keeps a dispute with no resolution open', () => {
		const d = dispute('x1', 'i1');
		expect(splitDisputes([d])).toEqual({ open: [d], settled: [] });
		const l = lineupFor(houseWith([d]), 'i1');
		expect(l.disputes).toEqual([d]);
		expect(l.settled).toEqual([]);
	});

	it('settles a dispute that carries a resolution', () => {
		const d = dispute('x2', 'i1', 'Settled by the list, which prints $30.');
		expect(splitDisputes([d])).toEqual({ open: [], settled: [d] });
		const l = lineupFor(houseWith([d]), 'i1');
		expect(l.disputes).toEqual([]);
		expect(l.settled.map((s) => s.resolution)).toEqual(['Settled by the list, which prints $30.']);
	});

	it('splits an item with both, in pack order, and leaves other items alone', () => {
		const a = dispute('x3', 'i1');
		const b = dispute('x4', 'i1', 'The list won.');
		const c = dispute('x5', 'i1');
		const other = dispute('x6', 'i2', 'Elsewhere.');
		const l = lineupFor(houseWith([a, b, other, c]), 'i1');
		expect(l.disputes.map((d) => d.id)).toEqual(['x3', 'x5']);
		expect(l.settled.map((d) => d.id)).toEqual(['x4']);
	});

	it('gives an item whose disputes are all settled no open dispute, so no disagree heading', () => {
		const l = lineupFor(houseWith([dispute('x7', 'i1', 'One.'), dispute('x8', 'i1', 'Two.')]), 'i1');
		expect(l.disputes).toEqual([]);
		expect(l.settled).toHaveLength(2);
	});

	it('treats a resolution of spaces only as open', () => {
		const d = dispute('x9', 'i1', '   ');
		expect(splitDisputes([d])).toEqual({ open: [d], settled: [] });
		expect(lineupFor(houseWith([d]), 'i1').disputes).toEqual([d]);
	});

	it('words the heading Settled', () => {
		expect(STUDY_WORDS.settled).toBe('Settled');
	});
});

describe('the three dish cards of the shipped pack with a settled dispute', () => {
	const cases = [
		['Eggs Hussarde', 'd-1q0xk7jv', 'u-s7tjkcg5'],
		['Tuna Crudo', 'd-0m4q3e52', 'u-sdexoyjl'],
		['Roasted Rohan Duck Breast', 'd-jxnlnzdi', 'u-ve1fnzpp']
	] as const;
	for (const [name, itemId, disputeId] of cases) {
		it(`draws the ${name} dispute as settled, never as an open question`, () => {
			expect(PACK.dishes.find((d) => d.id === itemId)?.name).toContain(name.split(' ')[0]);
			const shipped = (PACK.disputes ?? []).find((d) => d.id === disputeId)!;
			expect(shipped.itemId).toBe(itemId);
			expect(shipped.resolution?.trim()).toBeTruthy();
			const l = lineupFor(PACK, itemId);
			expect(l.settled.map((d) => d.id)).toEqual([disputeId]);
			expect(l.settled[0].resolution).toBe(shipped.resolution);
			expect(l.disputes.map((d) => d.id)).not.toContain(disputeId);
			const openTexts = l.disputes.flatMap((d) => [d.a.text, d.b.text]);
			expect(openTexts).not.toContain(shipped.a.text);
			expect(openTexts).not.toContain(shipped.b.text);
		});
	}

	it('keeps the open dispute of the pack open', () => {
		const shipped = (PACK.disputes ?? []).find((d) => d.id === 'u-gdp0zlse')!;
		expect(shipped.resolution).toBeUndefined();
		expect(lineupFor(PACK, shipped.itemId!).disputes.map((d) => d.id)).toEqual(['u-gdp0zlse']);
	});
});
