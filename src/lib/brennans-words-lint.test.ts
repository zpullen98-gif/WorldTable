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

	/* The mutations: the relative forms that name someone by first name alone. */
	it.each(['His son Doug runs it.', 'Her daughter Abbey helps.', 'He runs it with his wife Sophie.', 'She took over with her brother, Bernard.', 'It went to Angelo’s daughter Gaia.'])(
		'catches the relative form in %s',
		(line) => {
			expect(peopleHouse(house(`${clean} ${line}`)).length).toBe(1);
		}
	);

	it('passes an unnamed relative and a historic one', () => {
		expect(peopleHouse(house(`${clean} A son runs it. His son Serge made it known. It is Salon’s sister house.`))).toEqual([]);
	});

	it('catches a living name and allows the dead', () => {
		expect(peopleHouse(house(`Made by ${living.name}.`)).length).toBe(1);
		expect(peopleHouse(house(`Founded by ${dead.name}.`))).toEqual([]);
		expect(peopleHouse(house(clean))).toEqual([]);
	});
});

/* The two prose histories are served bodies (a producer's page, the house card): the lints read both. */
const bodies = {
	'a producer history': (text: string) => ({ components: [{ id: 'c-1', name: 'A maker', producer: { value: { history: text } } }] }),
	'the house history': (text: string) => ({ history: { value: text, by: 'person', ts: 1 } })
};

describe.each(Object.entries(bodies))('the lints read %s', (_, make) => {
	const living = PEOPLE.find((p: { living: boolean; houseName?: boolean }) => p.living && !p.houseName);

	it('catches a judging word and a living name, and passes a clean one', () => {
		expect(praiseHouse(make(clean))).toEqual([]);
		expect(peopleHouse(make(clean))).toEqual([]);
		expect(praiseHouse(make(`${clean} A great Burgundy house.`)).length).toBeGreaterThan(0);
		expect(peopleHouse(make(`${clean} Made by ${living.name}.`)).length).toBe(1);
	});
});

describe('a great place or kind of thing', () => {
	it.each(['a great Morey-Saint-Denis estate', 'a great Port house', 'a great Meursault name', 'great white-wine estates'])('catches %s', (phrase) => {
		expect(praiseFaults(`It is ${phrase}.`).length).toBeGreaterThan(0);
	});
});
