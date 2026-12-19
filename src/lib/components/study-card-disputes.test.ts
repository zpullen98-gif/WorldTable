/**
 * The study card, rendered on the server, draws a dispute the pack has settled
 * once, under "Settled", as its resolution sentence and nothing else; an open
 * dispute is drawn with both sides under "Two sources disagree", as before;
 * and an item whose disputes are all settled carries no such heading. These
 * read every disputed item of the shipped pack, then made up houses for the
 * cases the pack does not hold today (an item with both kinds, an item whose
 * only floor note is a settled dispute).
 */
import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import { readFileSync } from 'node:fs';
import StudyCard from './StudyCard.svelte';
import fixture from '$lib/house/fixtures/house-min.json';
import type { Dispute, House, HouseItem } from '$lib/house/house-schema';
import { findItem, studyRows } from '$lib/study';

const PACK: House = JSON.parse(readFileSync('static/shared/packs/brennans-new-orleans.v1.oothouse.json', 'utf8')).house;
const noop = () => {};

/** The card's markup with Svelte's hydration markers and scoped class hashes taken out. */
function card(house: House, item: HouseItem): string {
	const body = render(StudyCard, {
		props: { current: house, dish: item, list: studyRows(house, 'dish'), onOpen: noop, onStep: noop, onEdit: noop, onGo: noop }
	}).body;
	return body.replace(/<!--[^]*?-->/g, '').replace(/ ?svelte-[a-z0-9]+/g, '').replace(/ class=""/g, '');
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const heading = (body: string, word: string) => body.includes(`<h4 class="eyebrow">${word}</h4>`);
/** A side drawn as one half of an open question. */
const asSide = (body: string, text: string) => body.includes(`<span class="sub">${esc(text)} <span class="soft">`);
const settledItem = (body: string, resolution: string) => body.includes(`<li>${esc(resolution)}</li>`);
const floor = (body: string) => body.match(/<section class="block" aria-labelledby="floor-h">[^]*?<\/section>/)?.[0] ?? '';

const disputed = (PACK.disputes ?? []).filter((d) => d.itemId);
const settled = disputed.filter((d) => d.resolution?.trim());
const open = disputed.filter((d) => !d.resolution?.trim());

describe('the study card on every disputed item of the shipped pack', () => {
	it('holds ten settled disputes and one open one on an item, the three dishes among the settled, the Rare vintage settled by the pages of 29 November and the glasses settled for the page of 13 December', () => {
		expect(settled.map((d) => d.id).sort()).toEqual(
			['u-7z3wdwop', 'u-94yjueao', 'u-dtedaglr', 'u-jha10xh0', 'u-mj4whzqq', 'u-rerivon9', 'u-s7tjkcg5', 'u-sdexoyjl', 'u-ve1fnzpp', 'u-wtrfoxb5'].sort()
		);
		expect(open.map((d) => d.id).sort()).toEqual(['u-gdp0zlse']);
	});

	for (const d of settled) {
		it(`draws ${d.id} once under Settled as its resolution, never as an open question`, () => {
			const body = floor(card(PACK, findItem(PACK, d.itemId!)!));
			expect(heading(body, 'Settled')).toBe(true);
			expect(heading(body, 'Two sources disagree')).toBe(false);
			expect(body.split(`<li>${esc(d.resolution!)}</li>`)).toHaveLength(2);
			expect(asSide(body, d.a.text)).toBe(false);
			expect(asSide(body, d.b.text)).toBe(false);
		});
	}

	for (const d of open) {
		it(`draws ${d.id} with both sides under Two sources disagree and no Settled heading`, () => {
			const body = floor(card(PACK, findItem(PACK, d.itemId!)!));
			expect(heading(body, 'Two sources disagree')).toBe(true);
			expect(heading(body, 'Settled')).toBe(false);
			expect(asSide(body, d.a.text)).toBe(true);
			expect(asSide(body, d.b.text)).toBe(true);
		});
	}

	it('draws neither heading on a dish with no dispute', () => {
		const ids = new Set(disputed.map((d) => d.itemId));
		const plain = PACK.dishes.find((x) => !ids.has(x.id))!;
		const body = card(PACK, plain);
		expect(heading(body, 'Settled')).toBe(false);
		expect(heading(body, 'Two sources disagree')).toBe(false);
	});
});

describe('the study card on made up disputes', () => {
	const base = fixture as unknown as House;
	/* A dish with no kept notes, so a dispute is the only thing the floor section could hold. */
	const dish = { ...base.dishes[0], kept: [] } as HouseItem;
	const side = (text: string) => ({ text, source: 'a source', date: '2026-10-03' });
	const dispute = (id: string, a: string, b: string, resolution?: string): Dispute => ({
		id,
		itemId: dish.id,
		field: 'glass',
		a: side(a),
		b: side(b),
		...(resolution ? { resolution } : {}),
		ts: 1
	});
	const house = (disputes: Dispute[]): House => ({ ...base, dishes: [dish as House['dishes'][number], ...base.dishes.slice(1)], askAtLineup: [], mixUps: [], disputes });

	it('draws an item with both kinds: the open one with its sides first, then the settled one as its sentence alone', () => {
		const body = floor(card(house([dispute('u-open0001', '$17', '$18'), dispute('u-done0001', '$28', '$30', 'The list won: $30.')]), dish));
		expect(heading(body, 'Two sources disagree')).toBe(true);
		expect(heading(body, 'Settled')).toBe(true);
		expect(body.indexOf('Two sources disagree')).toBeLessThan(body.indexOf('>Settled<'));
		expect(asSide(body, '$17') && asSide(body, '$18')).toBe(true);
		expect(settledItem(body, 'The list won: $30.')).toBe(true);
		expect(asSide(body, '$28') || asSide(body, '$30')).toBe(false);
	});

	it('leaves the floor section of a card with no dispute byte for byte as it was before settled disputes were drawn', () => {
		const ask = { id: 'a-ask00001', itemIds: [dish.id], question: 'Is it on tonight?', askWhom: 'chef', ts: 1 };
		const withAsk = { ...house([]), askAtLineup: [ask] } as House;
		const body = render(StudyCard, {
			props: { current: withAsk, dish, list: studyRows(withAsk, 'dish'), onOpen: noop, onStep: noop, onEdit: noop, onGo: noop }
		}).body.replace(/svelte-[a-z0-9]+/g, 'svelte-x');
		/* Measured on the card of f4af953, hydration markers included: one empty marker for the dispute block, as then. */
		expect(body.match(/<section class="block svelte-x" aria-labelledby="floor-h">[^]*?<\/section>/)?.[0]).toBe(
			'<section class="block svelte-x" aria-labelledby="floor-h"><h3 class="blockhead svelte-x" id="floor-h">On the floor</h3> <!--[--><!--]--> ' +
				'<!--[0--><h4 class="eyebrow svelte-x">To confirm at lineup</h4> <ul class="plain svelte-x"><!--[--><li class="svelte-x">Is it on tonight? ' +
				'<span class="soft svelte-x">Ask the chef<!--[-1--><!--]--></span></li><!--]--></ul><!--]--> <!--[-1--><!--]--> <!--[-1--><!--]--> <!--[-1--><!--]--> <!--[-1--><!--]--></section>'
		);
	});

	it('opens the floor section for an item whose only note there is a settled dispute', () => {
		expect(floor(card(house([]), dish))).toBe('');
		const body = floor(card(house([dispute('u-done0002', '$28', '$30', 'The list won: $30.')]), dish));
		expect(heading(body, 'Settled')).toBe(true);
		expect(settledItem(body, 'The list won: $30.')).toBe(true);
		expect(heading(body, 'Two sources disagree')).toBe(false);
	});
});
