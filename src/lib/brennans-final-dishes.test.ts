import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { brennansFinalDishes, finalDishKey, finalDishFor, filterFinalDishes, houseDishIdForFinal, isUnplated, UNPLATED_SECTIONS, UNPLATED_DISHES, FINAL_DISH_HOUSE_TO_FALL, FINAL_DISH_CAPTION, type BrennanFinalDish } from './brennans-final-dishes';
import data from './data/brennans-final-dishes.json';
import { BRENNANS_HOUSE_ID } from './teaching-folios';
import { fallMenu } from './fall-menu';
import { plateArtworkUrl } from './plate-artwork';
import { parentOf } from './nav';

/* OOT_TG_PACK names another pack file to read in place of the shipped one (a scratch build of the staged edition). */
const OTHER = process.env.OOT_TG_PACK ?? '';
const house = JSON.parse(readFileSync(OTHER && existsSync(OTHER) ? OTHER : resolve('static/shared/packs/brennans-new-orleans.v1.oothouse.json'), 'utf8')).house;

/* The dishes that were plated: every dish of the pack but the holiday menus' own, the Thanksgiving Day
   menu's sixteen and the Christmas Eve Menu's twelve, which were filed from the printed page with no
   plate (UNPLATED_SECTIONS). The 73 and the plate check hold for every plated dish, before either menu
   is in the pack, while it is served and once it is past. */
const plated: Array<{ id: string; name: string; section: string }> = house.dishes.filter((dish: { section: string }) => !isUnplated(dish));
const unplated: Array<{ id: string; name: string; section: string }> = house.dishes.filter((dish: { section: string }) => isUnplated(dish));

describe('Brennan final presentations', () => {
	it('covers all 68 plated dishes and their eight legacy fall routes with 68 unique presentations', () => {
		const expected = [
			...plated.filter((dish: { id: string }) => !FINAL_DISH_HOUSE_TO_FALL[dish.id]).map((dish: { id: string }) => `house:${dish.id}`),
			...fallMenu.items.filter(item => item.kind === 'dish').map(item => `fall:${item.id}`)
		].sort();
		expect(brennansFinalDishes.map(finalDishKey).sort()).toEqual(expected);
		expect(new Set(brennansFinalDishes.map(finalDishKey)).size).toBe(expected.length);
		expect(brennansFinalDishes).toHaveLength(73);
		expect(FINAL_DISH_CAPTION).toContain('AI-generated');
		expect(FINAL_DISH_CAPTION).toContain('chef-informed examples');
		expect(plated).toHaveLength(73);
		expect(Object.keys(FINAL_DISH_HOUSE_TO_FALL)).toHaveLength(8);
		expect(new Set(Object.values(FINAL_DISH_HOUSE_TO_FALL)).size).toBe(8);
		for (const dish of plated) expect(finalDishFor(house.id, dish.id), dish.name).toBeDefined();
		for (const [dishId, fallId] of Object.entries(FINAL_DISH_HOUSE_TO_FALL)) {
			expect(house.dishes.some((dish: { id: string }) => dish.id === dishId), dishId).toBe(true);
			expect(fallMenu.items.some(item => item.id === fallId && item.kind === 'dish'), fallId).toBe(true);
			expect(finalDishFor(house.id, dishId)).toBe(finalDishFor('', fallId, 'fall'));
		}
		for (const art of brennansFinalDishes) {
			expect(art.name).toBe(art.collection === 'house' ? house.dishes.find((dish: { id: string }) => dish.id === art.itemId)?.name : fallMenu.items.find(item => item.id === art.itemId)?.name);
			expect(art.category.length).toBeGreaterThan(0);
			expect(art.alt.length, art.name).toBeGreaterThan(50);
			expect(art.platingNote.length, art.name).toBeGreaterThan(25);
			expect(art.ingredientCues.length, art.name).toBeGreaterThan(0);
		}
	});

	it('keeps the two fish preparations distinct after the dinner change', () => {
		const parcel = finalDishFor(house.id, 'd-szzugxzi')!;
		expect(parcel.src).toContain('-v2.webp');
		expect(JSON.stringify(parcel)).not.toMatch(/almond/i);
		expect(finalDishFor(house.id, 'd-px8l7owr')?.ingredientCues.join(' ')).toMatch(/almond/i);
		expect(finalDishFor(house.id, 'd-hc5kkjlm')?.ingredientCues).toEqual(['Beef fillet']);
	});

	it('draws no plate for the holiday menus, filed from their pages alone: Thanksgiving Day’s sixteen dishes, then Christmas Eve’s twelve', () => {
		expect(UNPLATED_SECTIONS).toEqual(['Thanksgiving Day', 'Thanksgiving Day sides', 'Past Thanksgiving Day 2026', 'Past Thanksgiving Day 2026 sides', 'Christmas Eve', 'Past Christmas Eve 2026']);
		expect(UNPLATED_DISHES).toEqual(['d-6cd05wmq', 'd-eu6ifrrp', 'd-ere67w3c', 'd-nbgv2z2c', 'd-st0joi28', 'd-zglricjh', 'd-yjlwebtn', 'd-1bvercoh', 'd-jxnlnzdi']);
		for (const id of UNPLATED_DISHES) expect(house.dishes.some((dish: { id: string }) => dish.id === id), id).toBe(true);
		expect([16, 28]).toContain(unplated.filter((dish: { id: string }) => !UNPLATED_DISHES.includes(dish.id)).length);
		expect(unplated.filter((dish: { id: string }) => UNPLATED_DISHES.includes(dish.id))).toHaveLength(9);
		for (const dish of unplated) {
			expect(finalDishFor(house.id, dish.id), dish.name).toBeUndefined();
			expect(FINAL_DISH_HOUSE_TO_FALL[dish.id], dish.name).toBeUndefined();
		}
		expect(house.dishes).toHaveLength(plated.length + unplated.length);
	});

	it('keeps the two plates the menu replaced on 13 December 2026, and draws neither', () => {
		const past = (data as { past: Array<BrennanFinalDish & { until: string }> }).past;
		expect(past.map((art) => art.itemId).sort()).toEqual(['d-1bvercoh', 'd-jxnlnzdi']);
		for (const art of past) {
			expect(finalDishFor(house.id, art.itemId)).toBeUndefined();
			expect(art.until).toBe('13 December 2026');
			for (const path of [art.src, art.thumbnailSrc]) expect(existsSync(resolve('static', path)), path).toBe(true);
		}
	});

	it('resolves house art only for Brennan’s exact identity and keeps fall ids in their own namespace', () => {
		const art = brennansFinalDishes.find(art => art.collection === 'house')!;
		expect(finalDishFor(BRENNANS_HOUSE_ID, art.itemId)).toBe(art);
		expect(finalDishFor('another-restaurant', art.itemId)).toBeUndefined();
		expect(finalDishFor('', art.itemId)).toBeUndefined();
		expect(finalDishFor(BRENNANS_HOUSE_ID, 'unknown-dish')).toBeUndefined();
		expect(finalDishFor(BRENNANS_HOUSE_ID, art.itemId, 'fall')).toBeUndefined();
		const fall = brennansFinalDishes.find(art => art.collection === 'fall')!;
		expect(finalDishFor('', fall.itemId, 'fall')).toBe(fall);
		expect(finalDishFor(BRENNANS_HOUSE_ID, fall.itemId, 'house')).toBeUndefined();
		expect(houseDishIdForFinal(art)).toBe(art.itemId);
		const canonicalFall = houseDishIdForFinal(fall);
		expect(finalDishFor(BRENNANS_HOUSE_ID, canonicalFall)).toBe(fall);
		expect(finalDishFor('another-restaurant', canonicalFall)).toBeUndefined();
		expect(finalDishFor('', canonicalFall)).toBeUndefined();
		expect(finalDishFor(BRENNANS_HOUSE_ID, canonicalFall, 'fall')).toBeUndefined();
	});

	it('ships one unique bounded WebP pair per presentation, admitted to the loaded-art cache', () => {
		const paths = brennansFinalDishes.flatMap(art => [art.src, art.thumbnailSrc]);
		expect(new Set(paths).size).toBe(146);
		for (const art of brennansFinalDishes) {
			expect(art.width / art.height).toBe(1.5);
			expect(art.thumbnailWidth / art.thumbnailHeight).toBe(1.5);
			for (const path of [art.src, art.thumbnailSrc]) {
				expect(path).toMatch(/^house\/brennans\/final-plates\/[a-z0-9-]+-v[1-9]\d*(?:\.thumb)?\.webp$/);
				const file = resolve('static', path);
				expect(readFileSync(file).subarray(8, 12).toString()).toBe('WEBP');
				expect(statSync(file).size).toBeLessThan(path.includes('.thumb.') ? 90 * 1024 : 512 * 1024);
				expect(plateArtworkUrl(`/table/${path}`, '/table', 'https://example.test/table/menu')).toBe(`https://example.test/table/${path}`);
			}
		}
	});

	it('searches names and ingredient cues without changing order, folding accents and combining filters', () => {
		const make = (name: string, collection: 'house' | 'fall', category: string, ingredientCues: string[]) =>
			({ name, collection, category, ingredientCues } as BrennanFinalDish);
		const rows = [make('Château Espagnole', 'fall', 'Mains', ['Frascarelli pasta']), make('Eggs Hussarde', 'house', 'Breakfast', ['Hollandaise']), make('Fish', 'fall', 'Mains', ['Hollandaise'])];
		expect(filterFinalDishes(rows, 'CHATEAU pasta')).toEqual([rows[0]]);
		expect(filterFinalDishes(rows, 'hollandaise', 'fall', 'Mains')).toEqual([rows[2]]);
		expect(filterFinalDishes(rows, '', '', 'Breakfast')).toEqual([rows[1]]);
		expect(filterFinalDishes(rows, 'unlisted ingredient')).toEqual([]);
		expect(filterFinalDishes(rows)).toEqual(rows);
	});

	it('gives the gallery and a cold dish link sensible logical parents', () => {
		expect(parentOf({ path: '/menu', search: '?view=plates' })).toBe('/menu');
		expect(parentOf({ path: '/menu', search: '?view=plates', hash: '#d-1q0xk7jv' })).toBe('/menu?view=plates');
	});
});
