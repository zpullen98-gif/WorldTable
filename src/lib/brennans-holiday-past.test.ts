/**
 * A second holiday menu through the Brennan's chain, and its day after in one
 * entry (the Christmas Eve edition, 29 November 2026). The Thanksgiving routes
 * (tasting:+ with fixedPrice, fixedPriceOn) carry a second fixed price menu as
 * they stand, beside the Thanksgiving Day menu already filed as past; what is
 * new in tools/house/build-brennans.mjs is the op past on such a menu and the
 * key until on a lineup ask. The op is the whole day after: the menu retired
 * under its tombstone, its own dishes under a past section each with a note
 * under engine.mjs LEFT_Q, its sides under that section and ' sides', the
 * dishes the house serves anyway back to their own meals with their note of
 * the day put in the past tense, the day off the house's meals, and the asks
 * and the scenarios about the day alone out under the same tombstone.
 *
 * Each build runs on a copy of the tool tree in a scratch folder, so the
 * worktree's house.json, the ledger and the logs are never touched. The tree
 * holds the overrides as they stand, the past Thanksgiving Day menu among
 * them, with the fixtures after: a test menu for a test night that Turtle Soup
 * joins. Such a tree carries no shipped pack and no component fragments.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { execFile, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const made: string[] = [];
afterAll(() => {
	for (const d of made) rmSync(d, { recursive: true, force: true });
}, 60_000);

type Entry = Record<string, any>;
const BASE = JSON.parse(readFileSync(join(ROOT, 'tools', 'house', 'brennans', 'overrides.json'), 'utf8')).entries as Entry[];
const engine = () => import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', 'engine.mjs')).href);

/** A copy of tools/house beside the shipped engine, the component fragments and the shipped pack left out, the overrides as they stand with the entries appended. */
function tree(extra: Entry[]): string {
	const dir = mkdtempSync(join(tmpdir(), 'oot-yule-'));
	made.push(dir);
	cpSync(join(ROOT, 'tools', 'house'), join(dir, 'tools', 'house'), { recursive: true, filter: (src) => !/[\\/]_staging([\\/]|$)/.test(src) });
	rmSync(join(dir, 'tools', 'house', 'brennans', 'components'), { recursive: true, force: true });
	mkdirSync(join(dir, 'static', 'shared', 'packs'), { recursive: true });
	cpSync(join(ROOT, 'static', 'shared', 'oot-house.js'), join(dir, 'static', 'shared', 'oot-house.js'));
	const parsed = spawnSync(process.execPath, [join(dir, 'tools', 'house', 'parse-guide.mjs'), '--quiet'], { cwd: dir, encoding: 'utf8' });
	expect(parsed.status, parsed.stderr || parsed.stdout).toBe(0);
	append(dir, extra);
	return dir;
}
function append(dir: string, extra: Entry[]): void {
	const file = join(dir, 'tools', 'house', 'brennans', 'overrides.json');
	const o = JSON.parse(readFileSync(file, 'utf8'));
	o.entries.push(...extra);
	writeFileSync(file, JSON.stringify(o));
}
function build(dir: string): Promise<{ status: number; stdout: string; stderr: string }> {
	return new Promise((done) => {
		execFile(process.execPath, [join(dir, 'tools', 'house', 'build-brennans.mjs'), '--mint'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
			done({ status: err ? (typeof (err as any).code === 'number' ? (err as any).code : 1) : 0, stdout, stderr });
		});
	});
}
const built = (dir: string) => JSON.parse(readFileSync(join(dir, 'tools', 'house', 'brennans', 'house.json'), 'utf8'));

/* ---- the fixtures: a night, its menu, three dishes of its own, a side, the soup that joins ---- */
const MENU = 'Test Yule Menu';
const MEAL = 'Test Yule';
const NOW_Q = 'What changes on Test Yule?';
const THEN_Q = 'What changed on Test Yule 2026?';
/* The base carries the real Christmas Eve Menu from the edition of 30 November 2026, so the soup and the
   house already list that night; the test night comes after it. */
const XMAS = { name: 'Christmas Eve', days: 'Thursday, December 24, 2026', hours: '5:30 pm to 9:00 pm' };
const SOUP_MEALS = ['Breakfast & lunch', 'Dinner', 'Breakfast tasting', XMAS.name];
const dishBase = () => JSON.parse(JSON.stringify(BASE.find((e) => e.target === 'dish:+')!.value));
function dish(name: string, more: Entry = {}): Entry {
	const v = dishBase();
	delete v.price; delete v.prices; delete v.priceUnknown;
	Object.assign(v, { name, section: MEAL, meals: [MEAL], fixedPriceOn: MENU, say: 'Say ' + name + '.', lines: { s10: name + ' one.', s20: name + ' two.', s45: name + ' three.' } }, more);
	v.parts = Object.assign({}, v.parts, { sauce: '', sides: '' });
	return { target: 'dish:+', op: 'add', reason: 'test', value: v };
}
function side(name: string): Entry {
	const e = dish(name, { section: MEAL + ' sides', price: '$7', prices: [{ meal: MEAL, printed: '$7' }] });
	delete e.value.fixedPriceOn;
	return e;
}
const MEALS: Entry = { target: 'house', field: 'meals', reason: 'test', value: [
	{ name: 'Breakfast & lunch', days: 'Monday to Friday', hours: '9 am to 2 pm' }, { name: 'Dinner', days: 'Nightly', hours: '6 pm to 10 pm' }, XMAS, { name: MEAL, days: 'One night', hours: '5:30 pm to 9:00 pm' }
] };
const SOUP: Entry = { target: 'dish:Turtle Soup', field: 'meals', reason: 'test', value: [...SOUP_MEALS, MEAL] };
const SOUP_NOTE: Entry = { target: 'dish:Turtle Soup', op: 'add', field: 'kept', reason: 'test', value: { q: NOW_Q, a: 'On the night it is one of two appetizers.' } };
function menu(more: Entry = {}): Entry {
	return { target: 'tasting:+', op: 'add', reason: 'test', value: Object.assign({
		name: MENU, price: '$85', meal: MEAL, includesDrinks: false, fixedPrice: true, line: '3 Courses $85', supplement: '*$5 upcharge for Bananas Foster', note: '',
		courses: [
			{ label: 'Appetizers', choice: true, dishes: ['Turtle Soup', 'Test Yule Puff'], printed: ['Turtle Soup: Brown Butter Spinach, Grated Egg, Aged Sherry', 'Test Yule Puff: Pickled Pear'] },
			{ label: 'Entrées', choice: true, dishes: ['Test Yule Roast', 'Test Yule Pie'], printed: ['Test Yule Roast: Red Wine Sauce', 'Test Yule Pie: Salted Caramel'] }
		]
	}, more) };
}
const ask = (question: string, items: string[], until?: string): Entry => ({ target: 'ask:+', op: 'add', reason: 'test', value: Object.assign({ question, askWhom: 'chef', items }, until ? { until } : {}) });
const scene = (title: string, items: string[]): Entry => ({ target: 'scenario:+', op: 'add', reason: 'test', value: { title, guest: 'A test guest asks about ' + title + '.', you: 'A test answer about ' + title + '.', principle: 'A test principle.', items } });
const ASKS = [
	ask('Test Yule: are the hours of the night as printed?', [], MENU),
	ask('Test Yule: is the soup the everyday soup that night?', ['Turtle Soup'], MENU),
	ask('Test Yule: how is the puff built?', ['Test Yule Puff']),
	ask('Test Yule: how are the roast and the greens plated?', ['Test Yule Roast', 'Test Yule Greens']),
	ask('Test: does the soup and the puff share a spoon?', ['Turtle Soup', 'Test Yule Puff']),
	ask('Test: an everyday question about the soup?', ['Turtle Soup'])
];
const SCENES = [scene('Test Yule: the puff alone', ['Test Yule Puff']), scene('Test Yule: the soup or the puff', ['Turtle Soup', 'Test Yule Puff'])];
const WHOLE = [MEALS, dish('Test Yule Puff'), dish('Test Yule Roast'), dish('Test Yule Pie'), side('Test Yule Greens'), SOUP, menu(), SOUP_NOTE, ...ASKS, ...SCENES];
const STAMP = '2026-12-25T00:00:00.001Z';
function past(more: Entry = {}, target = 'tasting:' + MENU): Entry {
	const value: Entry = Object.assign({
		tombstone: STAMP, section: 'Past Test Yule 2026',
		left: 'It was one of the {course} on the Test Yule Menu, served on one night only.',
		sidesLeft: 'It was a side for the table beside the Test Yule Menu.',
		joined: [{ dish: 'Turtle Soup', from: NOW_Q, q: THEN_Q, a: 'On the night it was one of two appetizers.' }]
	}, more);
	for (const k of Object.keys(value)) if (value[k] === undefined) delete value[k];
	return { target, op: 'past', reason: 'test', value };
}

describe("the Brennan's builder: a second holiday menu, and its day after in one entry", () => {
	it('names the question a past dish says why under, and reads a second holiday’s past sides as sides', async () => {
		const e = await engine();
		expect(e.LEFT_Q).toBe('Why did it leave the menu?');
		expect(e.FIXED_QS).not.toContain(e.LEFT_Q);
		for (const s of ['Christmas Eve sides', 'Past Christmas Eve 2026 sides']) expect(e.isSidesSection(s), s).toBe(true);
		for (const s of ['Christmas Eve', 'Past Christmas Eve 2026']) expect(e.isSidesSection(s), s).toBe(false);
	});

	it('files a second fixed price menu beside the past Thanksgiving Day menu, then files it as past with one entry', async () => {
		const dir = tree(WHOLE);
		const first = await build(dir);
		expect(first.status, first.stderr).toBe(0);
		const a = built(dir);
		const named = (h: Entry, name: string) => h.dishes.find((d: Entry) => d.name === name);
		const asked = (h: Entry, start: string) => h.askAtLineup.find((x: Entry) => x.question.startsWith(start));
		/* The edition: a third record among the tastings, with the upcharge it prints as its supplement; the night a meal of the house. */
		expect(a.tastings.map((t: Entry) => t.name)).toEqual(['Traditional Breakfast at Brennan’s', 'Dinner Tasting Menu', 'Christmas Eve Menu', MENU]);
		const menuId = a.tastings[3].id;
		expect(a.tastings[3]).toMatchObject({ price: '$85', meal: MEAL, supplement: '*$5 upcharge for Bananas Foster' });
		expect(a.tastings[3].courses.map((c: Entry) => c.dishIds.length)).toEqual([2, 2]);
		expect(a.meals.map((m: Entry) => m.name)).toEqual(['Breakfast & lunch', 'Dinner', XMAS.name, MEAL]);
		/* The past Thanksgiving Day dishes stand as they were, last, and the new section sits before every past one. */
		const sections: string[] = [];
		for (const d of a.dishes) if (!sections.includes(d.section)) sections.push(d.section);
		expect(sections.slice(-5)).toEqual([MEAL, MEAL + ' sides', 'Past menu items', 'Past Thanksgiving Day 2026', 'Past Thanksgiving Day 2026 sides']);
		expect(named(a, 'Turtle Soup').meals).toEqual([...SOUP_MEALS, MEAL]);
		/* No key of a route reaches the house. */
		for (const x of a.askAtLineup) expect('until' in x || 'moot' in x).toBe(false);
		expect('fixedPrice' in a.tastings[3]).toBe(false);
		const ids = { asks: ASKS.map((e) => asked(a, e.value.question).id), scenes: SCENES.map((e) => a.scenarios.find((s: Entry) => s.title === e.value.title).id) };
		const puffId = named(a, 'Test Yule Puff').id;

		/* The day after: one entry, none of the edition's own touched. */
		append(dir, [past()]);
		const second = await build(dir);
		expect(second.status, second.stderr).toBe(0);
		const b = built(dir);
		const at = Date.parse(STAMP);
		expect(b.tastings.map((t: Entry) => t.name)).toEqual(['Traditional Breakfast at Brennan’s', 'Dinner Tasting Menu', 'Christmas Eve Menu']);
		expect(b.removed[menuId]).toBe(at);
		expect(b.meals.map((m: Entry) => m.name)).toEqual(['Breakfast & lunch', 'Dinner', XMAS.name]);
		/* Its own dishes: the id, the meal they were served at and no price, under the past section, each saying why with its course counted. */
		const puff = named(b, 'Test Yule Puff');
		expect(puff).toMatchObject({ id: puffId, section: 'Past Test Yule 2026', meals: [MEAL], price: '', prices: [] });
		expect(puff.kept.filter((k: Entry) => k.q === 'Why did it leave the menu?').map((k: Entry) => k.a)).toEqual(['It was one of the two appetizers on the Test Yule Menu, served on one night only.']);
		expect(named(b, 'Test Yule Pie').kept.find((k: Entry) => k.q === 'Why did it leave the menu?').a).toBe('It was one of the two entrées on the Test Yule Menu, served on one night only.');
		expect(named(b, 'Test Yule Greens')).toMatchObject({ section: 'Past Test Yule 2026 sides', meals: [MEAL], price: '$7' });
		expect(named(b, 'Test Yule Greens').kept.find((k: Entry) => k.q === 'Why did it leave the menu?').a).toBe('It was a side for the table beside the Test Yule Menu.');
		expect(b.dishes.slice(-4).map((d: Entry) => d.section)).toEqual(['Past Test Yule 2026', 'Past Test Yule 2026', 'Past Test Yule 2026', 'Past Test Yule 2026 sides']);
		/* The dish the house serves anyway: its own section, price and meals, and its note of the night in the past tense where the other stood. */
		const soup = named(b, 'Turtle Soup');
		expect(soup).toMatchObject({ section: 'Soups', price: '$13', meals: SOUP_MEALS });
		expect(soup.kept.some((k: Entry) => k.q === NOW_Q)).toBe(false);
		expect(soup.kept.filter((k: Entry) => k.q === THEN_Q).map((k: Entry) => k.a)).toEqual(['On the night it was one of two appetizers.']);
		/* The asks about the night alone are gone under the tombstone: the two that say until, and the two that name only its dishes. The two that an everyday dish shares stay. */
		const gone = (id: string) => expect(b.removed[id], id).toBe(at);
		ids.asks.slice(0, 4).forEach(gone);
		expect(b.askAtLineup.map((x: Entry) => x.id)).toEqual(expect.arrayContaining(ids.asks.slice(4)));
		expect(b.askAtLineup.some((x: Entry) => ids.asks.slice(0, 4).includes(x.id))).toBe(false);
		/* The scenario about its dish alone goes the same way; one an everyday dish shares stays to be played. */
		gone(ids.scenes[0]);
		expect(b.scenarios.some((s: Entry) => s.id === ids.scenes[0])).toBe(false);
		expect(b.scenarios.some((s: Entry) => s.id === ids.scenes[1])).toBe(true);
		/* Nothing else moved: every other dish as it was. */
		const rest = (h: Entry) => h.dishes.filter((d: Entry) => !/^Test Yule/.test(d.name) && d.name !== 'Turtle Soup').map((d: Entry) => [d.id, d.section, d.meals.join('|')].join(' '));
		expect(rest(b).sort()).toEqual(rest(a).sort());
		const e = await engine();
		const isPast = (r: Entry) => typeof r?.section === 'string' && r.section.trim().indexOf('Past ') === 0;
		expect(e.pastProblems(b, isPast)).toEqual([]);
		expect(e.menuProblems(b, isPast)).toEqual([]);
	}, 300_000);

	it('adds the night to the house’s meals and to a dish’s meals where they stand, so no chunk restates a list another edits', async () => {
		/* The same edition with the two sets replaced by adds, and an everyday edit of the meals filed first, as another chunk would. */
		const EVERYDAY: Entry = { target: 'house', field: 'meals', reason: 'test', value: MEALS.value.slice(0, 3).map((m: Entry) => Object.assign({}, m, m.name === 'Dinner' ? { hours: '5 pm to 10 pm' } : {})) };
		const ADD_MEAL: Entry = { target: 'house', op: 'add', field: 'meals', reason: 'test', value: MEALS.value[3] };
		const ADD_SOUP: Entry = { target: 'dish:Turtle Soup', op: 'add', field: 'meals', reason: 'test', value: MEAL };
		const whole = WHOLE.map((e) => (e === MEALS ? ADD_MEAL : e === SOUP ? ADD_SOUP : e));
		const dir = tree([EVERYDAY, ...whole]);
		const r = await build(dir);
		expect(r.status, r.stderr).toBe(0);
		const a = built(dir);
		expect(a.meals).toEqual([...EVERYDAY.value, MEALS.value[3]]);
		expect(a.dishes.find((d: Entry) => d.name === 'Turtle Soup').meals).toEqual([...SOUP_MEALS, MEAL]);
		/* The day after takes the night off both, as it does from a list set whole. */
		append(dir, [past()]);
		const s = await build(dir);
		expect(s.status, s.stderr).toBe(0);
		const b = built(dir);
		expect(b.meals).toEqual(EVERYDAY.value);
		expect(b.dishes.find((d: Entry) => d.name === 'Turtle Soup').meals).toEqual(SOUP_MEALS);
		/* A meal the list already holds is refused, on the house and on a dish. */
		const twice = await Promise.all([[...whole, ADD_MEAL], [...whole, ADD_SOUP]].map((x) => build(tree(x))));
		expect(twice[0].status).toBe(1);
		expect(twice[0].stderr).toMatch(/the house already lists Test Yule on One night/);
		expect(twice[1].status).toBe(1);
		expect(twice[1].stderr).toMatch(/dish:Turtle Soup is already served at Test Yule/);
	}, 300_000);

	it('refuses what the day after could get wrong, each with the entry named', async () => {
		const cases: Array<[string, Entry[], RegExp]> = [
			['past on a tasting menu of the house', [...WHOLE, past({}, 'tasting:Dinner Tasting Menu')], /past goes on a fixed price menu filed with tasting:\+/],
			['a section the past rule does not read', [...WHOLE, past({ section: 'Test Yule 2026' })], /past needs value\.section, the section the menu's dishes are filed under, beginning "Past "/],
			['a note that does not say the course', [...WHOLE, past({ left: 'It was on the Test Yule Menu.' })], /past needs value\.left, the note each dish gains under "Why did it leave the menu\?", with \{course\}/],
			['sides and no note for them', [...WHOLE, past({ sidesLeft: undefined })], /Test Yule Menu has sides \(Test Yule Greens\); past needs value\.sidesLeft/],
			['a joined dish the menu does not share', [...WHOLE, past({ joined: [{ dish: 'Seafood Gumbo', from: NOW_Q, q: THEN_Q, a: 'It was.' }] })], /joined names Seafood Gumbo, which is not a dish Test Yule Menu shares with another meal/],
			['a joined note that is not there', [...WHOLE, past({ joined: [{ dish: 'Turtle Soup', from: 'What changes on another night?', q: THEN_Q, a: 'It was.' }] })], /joined: Turtle Soup keeps no note under "What changes on another night\?"/],
			['no tombstone', [...WHOLE, past({ tombstone: 'the day after' })], /past needs value\.tombstone, an ISO time/],
			['an ask until a menu that is not there', [ask('Test: until what?', [], 'No Such Menu')], /the ask says until No Such Menu, which is not a fixed price menu among the tastings/]
		];
		const results: Array<{ status: number; stdout: string; stderr: string }> = [];
		let next = 0;
		await Promise.all([0, 1, 2, 3].map(async () => {
			while (next < cases.length) {
				const i = next++;
				results[i] = await build(tree(cases[i][1]));
			}
		}));
		results.forEach((r, i) => {
			expect(r.status, cases[i][0] + ': ' + r.stdout.slice(-300)).toBe(1);
			expect(r.stderr, cases[i][0]).toMatch(cases[i][2]);
		});
	}, 600_000);
});
