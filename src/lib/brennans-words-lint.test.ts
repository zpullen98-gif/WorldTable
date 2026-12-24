import { describe, expect, it } from 'vitest';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
/* Plain .mjs tools, loaded by a computed address so the type check never walks them. */
const tool = (name: string) => import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', name)).href);
const { praiseFaults, praiseHouse } = await tool('praise-lint.mjs');
const { PEOPLE, peopleHouse } = await tool('people-lint.mjs');

const house = (tell: string) => ({ wines: [{ id: 'w-1', name: 'A wine', why: { value: tell } }] });
const clean = 'The oldest and largest estate here, and the most planted grape. Best with oysters.';

describe('no judging superlative in a served body', () => {
	it('passes the measurable superlatives and advice', () => {
		expect(praiseHouse(house(clean))).toEqual([]);
	});

	/* The mutations: each puts one judging word into a clean body and the lint has to name it. */
	it.each(['the finest', 'the greatest', 'the best red', 'the most famous', 'legendary', 'iconic', 'superb', 'world class', 'a cult grower'])(
		'catches %s',
		(word) => {
			expect(praiseHouse(house(`${clean} It is ${word} here.`)).length).toBeGreaterThan(0);
			expect(praiseFaults(`It is ${word}.`).length).toBeGreaterThan(0);
		}
	);
});

describe('no living person in a served body', () => {
	const living = PEOPLE.find((p: { living: boolean; houseName?: boolean }) => p.living && !p.houseName);
	const dead = PEOPLE.find((p: { living: boolean; houseName?: boolean }) => !p.living && !p.houseName);

	it('holds a list with a source on every person', () => {
		expect(PEOPLE.every((p: { what: string; source: string }) => p.what && p.source)).toBe(true);
	});

	it('catches a living name and allows the dead', () => {
		expect(peopleHouse(house(`Made by ${living.name}.`)).length).toBe(1);
		expect(peopleHouse(house(`Founded by ${dead.name}.`))).toEqual([]);
		expect(peopleHouse(house(clean))).toEqual([]);
	});
});
