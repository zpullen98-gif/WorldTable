import data from './data/brennans-final-dishes.json';
import houseToFall from './data/brennans-final-dish-links.json';
import { BRENNANS_HOUSE_ID } from './teaching-folios';

export interface BrennanFinalDish {
	itemId: string;
	collection: 'house' | 'fall';
	name: string;
	category: string;
	src: string;
	thumbnailSrc: string;
	width: number;
	height: number;
	thumbnailWidth: number;
	thumbnailHeight: number;
	alt: string;
	platingNote: string;
	ingredientCues: string[];
}

export const FINAL_DISH_CAPTION = 'Illustrative final presentation • AI-generated. Ingredients follow the saved menu; plating and portions are chef-informed examples.';
export const brennansFinalDishes = data.items as BrennanFinalDish[];
/**
 * The sections whose dishes have no final presentation. The Thanksgiving Day
 * menu of 26 November 2026 and the Christmas Eve Menu of 24 December 2026
 * were filed from the printed page alone: nothing was plated for them and
 * nothing invents a plate, so their dishes (sixteen, then twelve) draw their
 * cards with no picture and stay out of the gallery. The Past sections are
 * the same dishes once the day is over and they are filed as past. The two
 * everyday dishes the Christmas Eve Menu joins (the Turtle Soup and the
 * Foster) keep their own sections and their plates.
 */
export const UNPLATED_SECTIONS: readonly string[] = ['Thanksgiving Day', 'Thanksgiving Day sides', 'Past Thanksgiving Day 2026', 'Past Thanksgiving Day 2026 sides', 'Christmas Eve', 'Past Christmas Eve 2026'];
/**
 * The everyday dishes with no final presentation: the four the regular menus of
 * 29 November 2026 first print (the Brûléed Grapefruit, the Gulf Shrimp & Grits,
 * the Satsuma Pancakes and the Shrimp à la Plancha), filed from the pages alone,
 * and the three the menus of 13 December 2026 first print (the Fried Artichokes,
 * the Bloody Bull Oysters and the Fig & Prosciutto French Toast).
 * Nothing was plated for them and nothing invents a plate; a dish leaves this
 * list in the commit that adds its plate. The Pecan Redfish and the Rohan duck
 * join them: their pictures show the plates served until 13 December 2026 (the
 * crab and pecan bordelaise, the peaches). Those two records are kept whole in
 * the data file's `past` list with their images, and drawn on no card.
 */
export const UNPLATED_DISHES: readonly string[] = ['d-6cd05wmq', 'd-eu6ifrrp', 'd-ere67w3c', 'd-nbgv2z2c', 'd-st0joi28', 'd-zglricjh', 'd-yjlwebtn', 'd-1bvercoh', 'd-jxnlnzdi'];
export const isUnplated = (dish: { id?: string; section?: string }) => UNPLATED_SECTIONS.includes((dish.section ?? '').trim()) || UNPLATED_DISHES.includes(dish.id ?? '');
export const finalDishKey = (art: Pick<BrennanFinalDish, 'collection' | 'itemId'>) => `${art.collection}:${art.itemId}`;
const byKey = new Map(brennansFinalDishes.map(art => [finalDishKey(art), art]));
/** Fall dishes now also live in the canonical House pack. Keep the original
 *  field-note ids and immutable image URLs while both lesson routes resolve. */
export const FINAL_DISH_HOUSE_TO_FALL: Readonly<Record<string, string>> = houseToFall;
const fallToHouse = new Map(Object.entries(FINAL_DISH_HOUSE_TO_FALL).map(([dishId, fallId]) => [fallId, dishId]));

export function houseDishIdForFinal(art: Pick<BrennanFinalDish, 'collection' | 'itemId'>): string {
	return art.collection === 'house' ? art.itemId : fallToHouse.get(art.itemId) ?? '';
}

/** House identity is essential: an imported restaurant can reuse a dish id. */
export function finalDishFor(houseId: string, itemId: string, collection: 'house' | 'fall' = 'house'): BrennanFinalDish | undefined {
	if (collection === 'house' && houseId !== BRENNANS_HOUSE_ID) return undefined;
	if (collection === 'house' && FINAL_DISH_HOUSE_TO_FALL[itemId]) {
		return byKey.get(`fall:${FINAL_DISH_HOUSE_TO_FALL[itemId]}`);
	}
	return byKey.get(`${collection}:${itemId}`);
}

const searchable = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function filterFinalDishes(
	items: readonly BrennanFinalDish[],
	query = '',
	collection = '',
	category = ''
): BrennanFinalDish[] {
	const words = searchable(query.trim()).split(/\s+/).filter(Boolean);
	return items.filter(art => (!collection || art.collection === collection) &&
		(!category || art.category === category) &&
		words.every(word => searchable([art.name, art.category, ...art.ingredientCues].join(' ')).includes(word)));
}
