import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	AMERICAN_RE,
	ALLERGEN_CLASS,
	ALLERGEN_POINTER,
	BANNED_WORDS,
	CHAPTER_KEYS,
	CUISINE_COMPLETE,
	DASH_RE,
	GENERATED,
	IZE_OK,
	IZE_RE,
	LIMITS,
	METRIC_AFTER_RE,
	NUMERAL_RE,
	SEE_ALSO_KEYS,
	US_QTY_RE,
	VERDICT,
	checkSet,
	entryTitles,
	pastToldProblems,
	foldSauce,
	measureProblems,
	motherName,
	proseProblems,
	rosterRows,
	safetyFigures,
	temperatureProblems,
	treeNodes,
	type CuisineSet,
	type Loose,
	type Problem,
	type Refs,
	PAST_PLATE_PREFIX,
	PAST_PLATES_OWED,
	pastPlateEntryProblems,
	renamedDishProblems,
	servedToldPastProblems
} from '../../tools/derive/cuisine-contract.mjs';
import {
	ID_RE,
	assignIds,
	build,
	derive,
	emptyLedger,
	loadRefs,
	loadSet,
	mintId,
	readFolios,
	readLedger,
	readRoster,
	stale
} from '../../tools/derive/cuisine.mjs';
import { TEACHING_FOLIOS } from './teaching-folios';
import { SEE_KEYS } from './cuisine';
import { foundationEntryById } from './foundations';

/**
 * Cuisine's contract, proved able to fail.
 *
 * The shipped set passes every rule; the emitted files are what a fresh
 * derivation writes, byte for byte; and each major rule is broken once, on a
 * clone of a real entry, beside a control that breaks nothing. A gate nobody
 * has seen fail is a gate nobody knows works.
 */

const ROOT = join(__dirname, '..', '..');
const TODAY = '2026-12-29';
const seed = loadSet();
const refs: Refs = loadRefs({ roster: false });

const clone = (set: CuisineSet): CuisineSet => ({
	meta: structuredClone(set.meta),
	files: new Map([...set.files].map(([k, v]) => [k, structuredClone(v)])),
	tree: structuredClone(set.tree),
	ladder: structuredClone(set.ladder)
});
const run = (set: CuisineSet, opts: { draft?: boolean; complete?: boolean; refs?: Refs } = {}): Problem[] =>
	checkSet(set, opts.refs ?? refs, { draft: opts.draft, complete: opts.complete, today: TODAY }).problems;
const text = (ps: Problem[]) => ps.map((p) => `${p.path}: ${p.message}`).join('\n');

/** A clone of the set with the Hollandaise entry changed by `fn`. */
function breakHollandaise(fn: (e: Loose) => void): Problem[] {
	const set = clone(seed);
	const ch = set.files.get('mother-sauces') as Loose;
	fn(ch.entries.find((e: Loose) => e.stem === 'hollandaise'));
	return run(set);
}
/** A clone with the chapter file of `key` changed by `fn`. */
function breakChapter(key: string, fn: (c: Loose) => void): Problem[] {
	const set = clone(seed);
	fn(set.files.get(key) as Loose);
	return run(set);
}

describe('the shipped set', () => {
	it('declares the twelve chapters and passes every rule, complete', () => {
		expect(seed.meta.map((m) => m.key).sort()).toEqual([...CHAPTER_KEYS].sort());
		expect(text(run(seed))).toBe('');
		expect(CUISINE_COMPLETE).toBe(true);
	});

	it('writes every chapter the roster plans, in roster order, with the seed among it', () => {
		const planned = rosterRows(readRoster());
		for (const key of CHAPTER_KEYS) {
			const stems = ((seed.files.get(key) as Loose | undefined)?.entries ?? []).map((e: Loose) => e.stem);
			expect(stems, key).toEqual(planned.filter((r) => r.chapter === key).map((r) => r.stem));
		}
		const ms = seed.files.get('mother-sauces') as Loose;
		expect(ms.entries.map((e: Loose) => e.title)).toEqual(expect.arrayContaining(['Hollandaise', 'Béarnaise']));
		expect(ms.steps.map((s: Loose) => s.stem)).toContain('build-a-hollandaise');
		expect(ms.match.length).toBeGreaterThan(0);
		const cc = seed.files.get('creole-cajun') as Loose;
		expect(cc.entries.map((e: Loose) => e.title)).toContain('The holy trinity and the mirepoix');
		expect(cc.steps.map((s: Loose) => s.stem)).toContain('build-a-gumbo');
	});

	it("uses the pack's respellings for the terms the pack carries", () => {
		const say = (term: string) => refs.terms.get(term.toLowerCase())?.say;
		const ms = seed.files.get('mother-sauces') as Loose;
		const entry = (stem: string) => ms.entries.find((e: Loose) => e.stem === stem);
		expect(entry('hollandaise').say).toBe(say('Hollandaise'));
		expect(entry('bearnaise').say).toBe(refs.terms.get('bearnaise')?.say);
	});

	it('links only real dishes through components that name them', () => {
		for (const { e } of seed.meta.flatMap((m) => ((seed.files.get(m.key) as Loose)?.entries ?? []).map((e: Loose) => ({ e })))) {
			for (const b of e.brennans ?? []) {
				expect(refs.dishes.has(b.dish), b.dish).toBe(true);
				for (const c of b.components) expect(refs.components.get(c)?.itemIds.has(b.dish), `${c} on ${b.dish}`).toBe(true);
			}
		}
	});
});

describe('the emitted files', () => {
	const result = build({ today: TODAY, refs, ledger: readLedger() });

	it('are what a fresh derivation writes, byte for byte, with nothing extra on disk', () => {
		expect(text(result.problems)).toBe('');
		expect(stale(result.files)).toEqual([]);
	});

	it('are byte-identical on a rebuild', () => {
		const again = build({ today: TODAY, refs, ledger: readLedger() });
		expect([...again.files.keys()]).toEqual([...result.files.keys()]);
		for (const [p, t] of again.files) expect(t, p).toBe(result.files.get(p));
	});

	it('carry the index shape the screens read', () => {
		const index = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/cuisine/index.json'), 'utf8'));
		expect(index.chapters).toHaveLength(12);
		expect(index.levels).toEqual({ 1: 'Commis', 2: 'Chef de Partie', 3: 'Sous Chef', 4: 'Chef' });
		for (const h of index.entries) expect(Object.keys(h)).toEqual(['id', 'slug', 'chapter', 'title', 'say', 'level', 'kind', 'summary']);
		const ids = new Set(index.entries.map((h: Loose) => h.id));
		for (const [cardId, entryId, level] of index.cards) {
			expect(cardId).toMatch(ID_RE);
			expect(ids.has(entryId)).toBe(true);
			expect([1, 2, 3, 4]).toContain(level);
		}
		for (const [qid, entryId] of index.questions) {
			expect(qid).toMatch(ID_RE);
			expect(ids.has(entryId)).toBe(true);
		}
		expect(Object.keys(index.byTechnique)).toEqual(Object.keys(index.byTechnique).sort());
		// byDish is every entry whose Brennan's links name the dish, in chapter order
		const linked = (dish: string) =>
			index.entries.filter((h: Loose) => ((seed.files.get(h.chapter) as Loose).entries.find((e: Loose) => e.slug === h.slug).brennans ?? []).some((b: Loose) => b.dish === dish)).map((h: Loose) => h.id);
		expect(index.byDish['d-1q0xk7jv']).toContain(index.entries.find((h: Loose) => h.slug === 'hollandaise').id);
		for (const [dish, ids] of Object.entries(index.byDish)) expect(ids, dish).toEqual(linked(dish));
		const ms = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/cuisine/ch-mother-sauces.json'), 'utf8'));
		const holl = ms.entries.find((e: Loose) => e.slug === 'hollandaise');
		const cardIds = new Set(holl.cards.map((c: Loose) => c.id));
		for (const q of holl.questions) expect(cardIds.has(q.teaches)).toBe(true);
	});

	it('generate the matches from the tree and the Brennan\'s links, one to one and true', () => {
		const made = result.generated.made;
		expect(made.map((m) => m.stem)).toEqual(GENERATED.map((g) => g.stem));
		const tree = made.find((m) => m.from === 'tree');
		expect(tree?.pairs.length).toBe(LIMITS.mothers);
		const nodes = treeNodes(seed.tree, entryTitles(seed));
		for (const [small, mother] of tree?.pairs ?? []) {
			const node = nodes.find((n) => n.name === small);
			expect(node?.ancestors, small).toContain(mother);
		}
		const ladder = made.find((m) => m.from === 'ladder');
		const rungs = (seed.ladder?.rungs ?? []) as Loose[];
		for (const [rung, dish] of ladder?.pairs ?? []) {
			const r = rungs.find((x) => x.name === rung) as Loose;
			const on = [...r.uses.map((u: string) => entryTitles(seed).get(u)), ...r.dishes.map((d: Loose) => refs.dishes.get(d.dish))];
			expect(on, rung).toContain(dish);
		}
		const brennans = made.find((m) => m.from === 'brennans');
		expect(brennans).toBeDefined();
		const dishId = new Map([...refs.dishes].map(([id, name]) => [name, id]));
		const sauces = new Set((brennans?.pairs ?? []).map(([, s]) => foldSauce(s)));
		/* What a dish carries, by every link the generator reads: a sauce or
		   emulsion entry's Brennan's links, a tree node's dishes, and the pack
		   components named as a sauce is. */
		const links = [
			...[...seed.files.values()].flatMap((f: Loose) => f.entries).filter((e: Loose) => e.kind === 'sauce' || e.kind === 'emulsion').flatMap((e: Loose) => (e.brennans ?? []).map((b: Loose) => [b.dish, foldSauce(e.title)])),
			...nodes.flatMap((n) => (n.node.dishes ?? []).map((d: Loose) => [d.dish, foldSauce(n.name)]))
		];
		for (const [dish, sauce] of brennans?.pairs ?? []) {
			const id = dishId.get(dish) as string;
			const carried = [
				...new Set([
					...links.filter(([d]) => d === id).map(([, s]) => s),
					...[...refs.components.values()].filter((c) => c.itemIds.has(id)).map((c) => foldSauce(c.name))
				])
			];
			expect(carried, dish).toContain(foldSauce(sauce));
			// no dish carries a second sauce of the set, so no pair can be swapped and stay true
			expect(carried.filter((c) => sauces.has(c)), dish).toEqual([foldSauce(sauce)]);
		}
		for (const s of result.generated.skipped) expect(s.pairs).toBeLessThan(LIMITS.pairs[0]);
	});

	it('From your sheets: every link is one of the owner\'s terms, labelled by its own name, and the screens know the key', () => {
		expect([...SEE_KEYS]).toEqual(SEE_ALSO_KEYS);
		expect(refs.foundations.size).toBe(foundationEntryById.size);
		let links = 0;
		for (const m of seed.meta) {
			const shipped = JSON.parse(readFileSync(join(ROOT, `src/lib/data/cuisine/ch-${m.key}.json`), 'utf8'));
			const labels = shipped.labels?.terms ?? {};
			const linked = new Set<string>();
			for (const e of shipped.entries as Loose[]) {
				const terms: string[] = e.seeAlso.terms ?? [];
				expect(terms.length, e.slug).toBeLessThanOrEqual(LIMITS.sheetTerms);
				for (const id of terms) {
					linked.add(id);
					expect(foundationEntryById.get(id)?.term, `${e.slug} ${id}`).toBe(labels[id]);
				}
				links += terms.length;
			}
			// the chapter labels exactly the terms its entries link, no more
			expect(Object.keys(labels).sort(), m.key).toEqual([...linked].sort());
		}
		expect(links).toBeGreaterThan(0);
	});
});

describe('the ids', () => {
	it('are minted from the chapter path and looked up by stem after', () => {
		const ledger = readLedger();
		expect(ledger.entries.hollandaise).toBe(mintId('mother-sauces/hollandaise'));
		expect(ledger.cards['hollandaise/ratio']).toBe(mintId('mother-sauces/hollandaise/ratio'));
		for (const g of GENERATED) expect(ledger.matches[g.stem]).toBe(mintId(`${g.chapter}/${g.stem}`));
		// an entry that moves chapter keeps its id
		const set = clone(seed);
		const cc = (set.files.get('creole-cajun') as Loose).entries as Loose[];
		const [trinity] = cc.splice(cc.findIndex((e) => e.stem === 'the-holy-trinity'), 1);
		(set.files.get('mother-sauces') as Loose).entries.push(trinity);
		(set.files.get('creole-cajun') as Loose).steps[0].entry = 'the-holy-trinity';
		const moved = assignIds(set, [], ledger);
		expect(moved.ids.entries.get('the-holy-trinity')).toBe(ledger.entries['the-holy-trinity']);
		expect(moved.problems).toEqual([]);
	});

	it('refuse an unminted key, a collision, a retired id and an orphan', () => {
		const unminted = assignIds(seed, [], emptyLedger());
		expect(text(unminted.problems)).toMatch(/no id: ids are minted, never typed/);
		const ledger = readLedger();
		const twice = structuredClone(ledger);
		twice.cards['hollandaise/ratio'] = twice.entries.hollandaise;
		expect(text(assignIds(seed, [], twice).problems)).toMatch(/one id, one key/);
		const retired = structuredClone(ledger);
		delete retired.entries.bearnaise;
		retired.retired['entries:old-bearnaise'] = { id: mintId('mother-sauces/bearnaise'), reason: 'test' };
		expect(text(assignIds(seed, [], retired, { mint: true }).problems)).toMatch(/was retired .* may never be reused/);
		const orphan = structuredClone(ledger);
		orphan.cards['hollandaise/gone'] = 'cz-zzzzzzzz';
		expect(text(assignIds(seed, [], orphan).problems)).toMatch(/names nothing in the chapters/);
	});
});

describe('every major rule fails once', () => {
	it('the control breaks nothing', () => {
		expect(breakHollandaise(() => {})).toEqual([]);
	});

	it.each<{ name: string; mutate: (e: Loose) => void; expected: RegExp }>([
		{ name: 'an em dash in summary prose', mutate: (e) => (e.summary = e.summary.replace('. It is', ' \u2014 it is')), expected: /a dash/ },
		{ name: 'a double dash in a source title', mutate: (e) => (e.sources[0].title += ' -- reprint'), expected: /sources\[0\].*a dash/ },
		{ name: 'an encoded dash in a card answer', mutate: (e) => (e.cards[0].back += ' &mdash; always'), expected: /a dash/ }
	])('rejects $name', ({ mutate, expected }) => {
		expect(text(breakHollandaise(mutate))).toMatch(expected);
	});

	it('American spelling, but not in a name that keeps its own', () => {
		expect(text(breakHollandaise((e) => (e.sections[0].paras[0] = e.sections[0].paras[0].replace('flavour', 'flavor'))))).toMatch(/American spelling "flavor"/);
		expect(text(breakHollandaise((e) => (e.cards[1].back += ' It will emulsify and stabilize.')))).toMatch(/American -ize spelling "stabilize"/);
		expect(proseProblems("Steen's cane syrup is poured at the National Center for Home Food Preservation.")).toEqual([]);
	});

	it.each<{ name: string; mutate: (e: Loose) => void; expected: RegExp; absent?: boolean }>([
		{ name: 'requires a source for every entry', mutate: (e) => (e.sources = []), expected: /at least 1 source/ },
		{ name: 'accepts the existing multiple sources for a history entry', mutate: (e) => (e.kind = 'history'), expected: /at least 2/, absent: true },
		{
			name: 'requires two sources for history',
			mutate: (e) => { e.kind = 'history'; e.sources = e.sources.slice(0, 1); },
			expected: /at least 2 source\(s\) for a history entry/
		},
		{ name: 'requires HTTPS source addresses', mutate: (e) => (e.sources[1].url = 'http://www.webexhibits.org/butter/'), expected: /full https address/ },
		{ name: 'rejects a source review after the build date', mutate: (e) => (e.sources[2].asOf = '2099-01-01'), expected: /after the build date/ }
	])('$name', ({ mutate, expected, absent }) => {
		const result = text(breakHollandaise(mutate));
		if (absent) expect(result).not.toMatch(expected);
		else expect(result).toMatch(expected);
	});

	it('a bad dish id, or a component that does not name the dish', () => {
		expect(text(breakHollandaise((e) => (e.brennans[0].dish = 'd-zzzzzzzz')))).toMatch(/not a dish in the Brennan's pack/);
		expect(text(breakHollandaise((e) => (e.brennans[0].dish = 'hussarde')))).toMatch(/is not a dish id/);
		expect(text(breakHollandaise((e) => (e.brennans[0].components = ['Béarnaise'])))).toMatch(/does not name d-1q0xk7jv/);
		expect(text(breakHollandaise((e) => (e.brennans[0].components = ['Hollandaise sauce'])))).toMatch(/not a component of the Brennan's pack/);
	});

	it('a duplicate distractor, or one that is the answer', () => {
		expect(text(breakHollandaise((e) => (e.questions[0].distractors = ['Reduced cream', 'reduced cream', 'Flour cooked in butter'])))).toMatch(/two distractors are the same/);
		expect(text(breakHollandaise((e) => (e.questions[0].distractors[2] = 'Egg yolk.')))).toMatch(/a distractor is the answer/);
		expect(text(breakHollandaise((e) => e.questions[0].distractors.pop()))).toMatch(/exactly 3/);
		expect(text(breakHollandaise((e) => (e.questions[0].distractors[0] = 'All of the above')))).toMatch(/all of the above/);
	});

	it('an answer that gives itself away by length', () => {
		expect(text(breakHollandaise((e) => (e.questions[5].answer = 'Béarnaise, which is hollandaise built on a sharp tarragon and shallot reduction')))).toMatch(/the longest option is a tell past 1.8 times/);
	});

	it('a level by number, in data or in prose', () => {
		expect(text(breakHollandaise((e) => (e.level = 'Commis')))).toMatch(/integer key 1 to 4/);
		expect(text(breakHollandaise((e) => (e.level = 5)))).toMatch(/integer key 1 to 4/);
		expect(text(breakHollandaise((e) => (e.summary = e.summary.replace('quick to make', 'learnt at level 1'))))).toMatch(/a level by its number/);
	});

	it('an unpaired match, or one that is not one to one', () => {
		expect(text(breakChapter('mother-sauces', (c) => (c.match[0].pairs[1] = ['Choron'])))).toMatch(/a pair is \[left, right\]/);
		expect(text(breakChapter('mother-sauces', (c) => (c.match[0].pairs[2][1] = c.match[0].pairs[1][1])))).toMatch(/on the right twice/);
		expect(text(breakChapter('mother-sauces', (c) => (c.match[0].pairs = c.match[0].pairs.slice(0, 3))))).toMatch(/4 to 8/);
		// a pair that names tree nodes must agree with the tree: swap what two siblings add
		const nodes = treeNodes(seed.tree, entryTitles(seed));
		const sibling = (a: string, b: string) => {
			const [x, y] = [nodes.find((n) => n.name === a), nodes.find((n) => n.name === b)];
			return !!x && !!y && x !== y && !x.ancestors.includes(y.name) && !y.ancestors.includes(x.name);
		};
		expect(
			text(
				breakChapter('mother-sauces', (c) => {
					const pairs = c.match[0].pairs as string[][];
					const i = pairs.findIndex((p, k) => pairs.some((q, j) => j > k && sibling(p[0], q[0])));
					const j = pairs.findIndex((q, j) => j > i && sibling(pairs[i][0], q[0]));
					expect(i, 'two siblings in the first match').toBeGreaterThanOrEqual(0);
					[pairs[i][1], pairs[j][1]] = [pairs[j][1], pairs[i][1]];
				})
			)
		).toMatch(/not of one family in tree.json/);
	});

	it('steps out of shape', () => {
		expect(text(breakChapter('mother-sauces', (c) => (c.steps[0].steps = c.steps[0].steps.slice(0, 3))))).toMatch(/4 to 9 stages/);
		expect(text(breakChapter('mother-sauces', (c) => (c.steps[0].distractor = c.steps[0].steps[2])))).toMatch(/the distractor is one of the stages/);
		expect(text(breakChapter('mother-sauces', (c) => (c.steps[0].distractor = ['a', 'b'])))).toMatch(/ONE string/);
	});

	it("a respelling that is not the pack's", () => {
		expect(text(breakHollandaise((e) => (e.say = 'hol-un-DAYZ')))).toMatch(/say must be exactly that/);
	});

	it('a temperature without its other scale, wrong arithmetic, or a US measure without metric', () => {
		expect(temperatureProblems('Hold it at 60°C.')).not.toEqual([]);
		expect(temperatureProblems('Hold it at 60°C (150°F).')[0]).toMatch(/60°C is 140°F/);
		expect(temperatureProblems('Hold it at 60°C (140°F) or 140°F (60°C).')).toEqual([]);
		expect(measureProblems('Use 8 oz of butter.')).not.toEqual([]);
		expect(measureProblems('Use 8 oz (225 g) or 225 g (8 oz) of butter.')).toEqual([]);
		const c0 = ((seed.files.get('mother-sauces') as Loose).entries.find((e: Loose) => e.stem === 'hollandaise').temps[0] as Loose).c as number;
		expect(text(breakHollandaise((e) => (e.temps[0].f = 160)))).toContain(`${c0}°C is ${Math.round((c0 * 9) / 5 + 32)}°F, not 160°F`);
		expect(text(breakHollandaise((e) => (e.guest = 'Hollandaise is held at 60°C (140°F) and thickened with egg yolk, brightened with lemon for the table.')))).toMatch(/no temperatures at the table/);
	});

	it('a verdict, a superlative, an allergen named without the kitchen', () => {
		expect(text(breakHollandaise((e) => (e.guest = 'Hollandaise is a warm butter sauce that is safe for most guests, thickened with yolk and brightened with lemon.')))).toMatch(/verdict/);
		expect(text(breakHollandaise((e) => (e.summary = e.summary.replace('quick to make', 'perfect to make'))))).toMatch(/banned word "perfect"/);
		expect(text(breakHollandaise((e) => (e.sections[4].paras[0] += ' It holds gluten in no form.')))).toMatch(/names an allergen/);
		expect(proseProblems('Questions about gluten go to the kitchen.')).toEqual([]);
	});

	it.each<{ name: string; mutate: (e: Loose) => void; expected: RegExp }>([
		{ name: 'an unknown technique reference', mutate: (e) => e.seeAlso.techniques.push('not-a-technique'), expected: /not in techniques/ },
		{ name: 'an unknown folio reference', mutate: (e) => e.seeAlso.folios.push('not-a-folio'), expected: /not in folios/ },
		{ name: 'an unknown Floor Deck reference', mutate: (e) => e.seeAlso.deck.push('fd_9999'), expected: /not in deck/ },
		{ name: 'an unwritten Cuisine entry reference', mutate: (e) => e.seeAlso.entries.push('sauce-nobody-wrote'), expected: /"sauce-nobody-wrote" is not a written Cuisine entry/ },
		{ name: 'a question with no corresponding teaching card', mutate: (e) => (e.questions[0].teaches = 'nowhere'), expected: /teaches "nowhere" is the stem of a card/ }
	])('rejects $name', ({ mutate, expected }) => {
		expect(text(breakHollandaise(mutate))).toMatch(expected);
	});

	it('a sheet term that is not on the owner\'s sheets, or a Brennan\'s pack term in its place', () => {
		// the control: a real sheet term on Hollandaise breaks nothing
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = ['methods-poached'])))).toBe('');
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = ['not-a-sheet-term'])))).toMatch(/"not-a-sheet-term" is not a term of your culinary sheets/);
		// the pack's lexicon term is a respelling, never a sheet term: its folded name does not resolve here
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = ['hollandaise'])))).toMatch(/"hollandaise" is not a term of your culinary sheets/);
	});

	it('sheet terms repeated, more than five, or not a list', () => {
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = ['methods-poached', 'methods-poached'])))).toMatch(/terms repeats a reference/);
		const six = ['methods-poached', 'methods-simmered', 'methods-boiled', 'vegetables-shallot', 'vegetables-chives', 'dairy-buttermilk'];
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = six)))).toMatch(/6 sheet terms; at most 5/);
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = 'methods-poached')))).toMatch(/terms is an array/);
	});

	it('five sheet terms pass, and with no sheets to read nothing resolves', () => {
		const five = ['methods-poached', 'methods-simmered', 'methods-boiled', 'vegetables-shallot', 'vegetables-chives'];
		expect(five).toHaveLength(LIMITS.sheetTerms);
		expect(text(breakHollandaise((e) => (e.seeAlso.terms = five)))).toBe('');
		// the refs, not the shape, decide
		const bare: Refs = { ...refs, foundations: new Map() };
		const set = clone(seed);
		((set.files.get('mother-sauces') as Loose).entries.find((e: Loose) => e.stem === 'hollandaise').seeAlso as Loose).terms = ['methods-poached'];
		expect(text(run(set, { refs: bare }))).toMatch(/"methods-poached" is not a term of your culinary sheets/);
	});

	it('draft mode accepts a slug planned in the roster, and only then, and never once complete', () => {
		const set = clone(seed);
		((set.files.get('mother-sauces') as Loose).entries.find((e: Loose) => e.stem === 'hollandaise').seeAlso.entries as string[]).push('sauce-still-planned');
		const planned: Refs = { ...refs, roster: [{ chapter: 'mother-sauces', stem: 'sauce-still-planned', slug: 'sauce-still-planned', title: 'A sauce still planned' }] };
		expect(text(run(set, { refs: planned }))).toMatch(/planned in the roster: validate with --draft/);
		expect(run(set, { refs: planned, draft: true, complete: false })).toEqual([]);
		expect(text(run(set, { refs: planned, draft: true, complete: true }))).toMatch(/CUISINE_COMPLETE is true: draft mode is refused/);
		expect(text(run(set, { draft: true, complete: false }))).toMatch(/draft mode needs tools\/cuisine\/roster.json/);
	});

	it('the safety chapter: two sources, and every figure in their evidence', () => {
		const set = clone(seed);
		const entry = structuredClone((seed.files.get('mother-sauces') as Loose).entries.find((e: Loose) => e.stem === 'hollandaise'));
		Object.assign(entry, { stem: 'holding-sauces', slug: 'holding-sauces', title: 'Holding warm sauces', say: 'As it reads: holding warm sauces.', kind: 'safety', brennans: [] });
		entry.seeAlso = {};
		// the figures the hollandaise states, split between two sources' own words
		const figures = safetyFigures(entry);
		expect(figures.length).toBeGreaterThan(1);
		const last = figures[figures.length - 1];
		entry.sources = [
			{ title: 'Kitchen note one', url: 'https://example.org/one', evidence: `The figures are ${figures.slice(0, -1).join(' and ')}.` },
			{ title: 'Kitchen note two', url: 'https://example.org/two', evidence: `Hold at ${last}.` }
		];
		((set.files.get('safety') as Loose).entries as Loose[]).push(entry);
		expect(text(run(set))).toBe('');
		entry.sources[1].evidence = 'Hold it warm.';
		expect(text(run(set))).toMatch(new RegExp(`the figure ${last.replace('.', '\\.')} stands in no source's evidence`));
		entry.sources = entry.sources.slice(0, 1);
		expect(text(run(set))).toMatch(/at least 2 source\(s\) in the safety chapter/);
	});

	it('once complete: every chapter written and fifteen entries a level', () => {
		expect(text(run(seed, { complete: true }))).toBe('');
		const set = clone(seed);
		set.files.delete('history');
		// leave Sous Chef one short of the floor, however many it holds
		const sous = [...set.files.values()].flatMap((f: Loose) => f.entries as Loose[]).filter((e) => e.level === 3);
		for (const e of sous.slice(0, sous.length - (LIMITS.levelMin - 1))) e.level = 2;
		const mother = (set.tree as Loose).mothers[0];
		mother.name = motherName(mother, entryTitles(seed));
		delete mother.entry;
		const problems = text(run(set, { complete: true }));
		expect(problems).toMatch(/history: CUISINE_COMPLETE: every chapter is written/);
		expect(problems).toContain(`Sous Chef holds ${LIMITS.levelMin - 1} entries; every level holds at least ${LIMITS.levelMin}`);
		expect(problems).toMatch(/every mother links its entry/);
	});

	it('a chapter with no Commis entry', () => {
		expect(text(breakChapter('mother-sauces', (c) => c.entries.forEach((e: Loose) => (e.level = 2))))).toMatch(/holds no Commis entry/);
	});

	it('a duplicate stem or slug across chapters', () => {
		const set = clone(seed);
		const copy = structuredClone((seed.files.get('mother-sauces') as Loose).entries.find((e: Loose) => e.stem === 'bearnaise'));
		(set.files.get('creole-cajun') as Loose).entries.push(copy);
		const problems = text(run(set));
		expect(problems).toMatch(/the stem "bearnaise" is also mother-sauces\/bearnaise/);
		expect(problems).toMatch(/the slug "bearnaise" is also/);
	});
});

describe('the borrowed rules have not drifted from their sources', () => {
	const training = readFileSync(join(ROOT, 'tools/kitchen/check-training.mjs'), 'utf8');
	const engine = readFileSync(join(ROOT, 'tools/house/engine.mjs'), 'utf8');
	/* Our copies spell a dash as \u2014 so this repository's tools carry no dash character;
	   the comparison reads both spellings as the one code point. */
	const unescape = (s: string | undefined) => s?.replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
	const literal = (src: string, name: string) => unescape(src.match(new RegExp(`^(?:export )?const ${name} = (/.+/[a-z]*);$`, 'm'))?.[1]);

	it('matches tools/kitchen/check-training.mjs', () => {
		const ours: Record<string, RegExp> = { DASH_RE, NUMERAL_RE, AMERICAN_RE, IZE_RE, US_QTY_RE, METRIC_AFTER_RE };
		for (const [name, re] of Object.entries(ours)) expect(literal(training, name), name).toBe(unescape(re.toString()));
		const ize = training.match(/^const IZE_OK = new Set\((\[.*\])\);$/m)?.[1] ?? '[]';
		expect(JSON.parse(ize.replace(/'/g, '"'))).toEqual([...IZE_OK]);
	});

	it('matches tools/house/engine.mjs', () => {
		const ours: Record<string, RegExp> = { BANNED_WORDS, ALLERGEN_CLASS, ALLERGEN_POINTER, VERDICT };
		for (const [name, re] of Object.entries(ours)) expect(literal(engine, name), name).toBe(unescape(re.toString()));
	});

	it('reads the teaching folio ids the app ships', () => {
		expect(readFolios().map((f) => f.id)).toEqual(TEACHING_FOLIOS.map((f) => f.id));
		expect(readFolios().map((f) => f.title)).toEqual(TEACHING_FOLIOS.map((f) => f.title));
	});
});

/**
 * A past plate told as served (the pack's records in a section starting "Past ").
 * The guard uses the engine's own test (isPast, PAST_NAME_ALIASES, PAST_NAME_MARK), so
 * a clause that names a plate the house no longer serves, without a past mark,
 * fails; a past mark in the same clause, or the served plate, passes.
 */
describe('a past plate told as served', () => {
	const EGGS_OWEN = 'd-44jfmkdb';
	const HUSSARDE = 'd-1q0xk7jv';
	const told = (set: CuisineSet) => text(pastToldProblems(set, refs));
	const withPara = (para: string): Problem[] => {
		const set = clone(seed);
		const e = ((set.files.get('mother-sauces') as Loose).entries as Loose[]).find((x) => x.stem === 'hollandaise') as Loose;
		e.sections[e.sections.length - 1].paras.push(para);
		return pastToldProblems(set, refs);
	};

	it('the shipped sources tell no past plate as served', () => {
		expect(told(seed)).toBe('');
		expect(refs.past.has(EGGS_OWEN)).toBe(true);
		expect(refs.past.has(HUSSARDE)).toBe(false);
		expect(refs.past.has('d-5wcuejdy')).toBe(true);
		expect(refs.past.has('d-8onx3lq1')).toBe(false);
	});

	it('a Brennan\'s sentence that names a past plate without a past mark is caught', () => {
		const bad = withPara("At Brennan's the hollandaise goes over the Eggs Hussarde and the Eggs Owen.");
		expect(text(bad)).toMatch(/past-told: a clause names Eggs Owen, a past plate, as served/);
		// the controls: the served plate alone, a past mark in the clause, and history with no Brennan's in the sentence
		expect(withPara("At Brennan's the hollandaise goes over the Eggs Hussarde.")).toEqual([]);
		expect(withPara("At Brennan's the hollandaise went over the Eggs Owen, which is no longer on the menu.")).toEqual([]);
		expect(withPara('Escoffier named his sauces for the houses and the people that made them famous.')).toEqual([]);
		// the open reading: a clause that names a past plate by its own name is caught even with no Brennan's in the sentence
		expect(text(withPara('Eggs Owen takes its name from a story the menu never printed.'))).toMatch(/names Eggs Owen/);
	});

	it('the past mark must stand in the same clause as the name', () => {
		const bad = withPara("At Brennan's the Eggs Owen is on the menu; the Eggs Hussarde is no longer cheap.");
		expect(text(bad)).toMatch(/names Eggs Owen/);
	});

	it('a past plate told by an alias, the old Chateaubriand\'s sauce Foyot and squash, is caught as well', () => {
		expect(text(withPara("At Brennan's the Roasted Chateaubriand comes with sauce Foyot."))).toMatch(/names Roasted Chateaubriand/);
		expect(withPara("At Brennan's the Roasted Chateaubriand comes with sauce Espagnole.")).toEqual([]);
		expect(withPara("At Brennan's the Roasted Chateaubriand once came with sauce Foyot.")).toEqual([]);
	});

	it('a past plate told by a short name with no past mark is caught, one mutation per rule', () => {
		const hit = (p: string) => text(withPara(p));
		const ok = (p: string) => expect(withPara(p)).toEqual([]);
		expect(hit("At Brennan's the oyster sauce is served with the Jewels, raw on the half shell.")).toMatch(/Grande Isle Jewel Oysters/);
		ok("At Brennan's the oyster sauce was served with the past Jewels, raw on the half shell.");
		ok('Candy the jewels of the rice with orange peel.');
		expect(hit('Sell the tostada as a light first course.')).toMatch(/Creole Tomato Tostada/);
		ok('The past tostada was a light first course.');
		expect(hit("On the Véronique it makes the butter sauce bright.")).toMatch(/Redfish Véronique/);
		ok('On the past Véronique it made the butter sauce bright.');
		expect(hit('Describe the house mignonette on the oyster as made with preserved Fresno chilli.')).toMatch(/Grande Isle Jewel Oysters/);
		ok('Describe the house mignonette on the past oyster as made with preserved Fresno chilli.');
		expect(hit('Ours is crisp, never slippery, and the tostada keeps its crunch.')).toMatch(/Creole Tomato Tostada/);
		ok('A guest who fears slime can be told that ours is crisp, never slippery.');
		expect(hit('Béarnaise made richer with a reduced beef glaze is served on the Chateaubriand.')).toMatch(/Roasted Chateaubriand/);
		ok('Béarnaise made richer with a reduced beef glaze was once served on the past Chateaubriand.');
	});

	it('a dish link to a past record must say it is past; a served record needs no mark', () => {
		const link = (dish: string, how: string) => {
			const set = clone(seed);
			const e = ((set.files.get('mother-sauces') as Loose).entries as Loose[]).find((x) => x.stem === 'hollandaise') as Loose;
			e.brennans = [{ dish, components: ['Hollandaise'], how }];
			return pastToldProblems(set, refs);
		};
		const how = 'Hollandaise is the rich, lemony layer over the egg and under a dark red wine sauce at the table today.';
		expect(link(HUSSARDE, how)).toEqual([]);
		expect(text(link(EGGS_OWEN, how.replace('Hollandaise', 'Hollandaise')))).toMatch(/past-told: the dish link names Eggs Owen/);
		expect(link(EGGS_OWEN, how.replace('at the table today', 'on a plate that is no longer served')).filter((p) => /dish link/.test(p.message))).toEqual([]);
	});

	it('a tree node or a ladder rung may not link a past plate', () => {
		const set = clone(seed);
		const rung = (set.ladder as Loose).rungs.find((r: Loose) => Array.isArray(r.dishes));
		rung.dishes = [...rung.dishes, { dish: EGGS_OWEN, components: ['Roux'] }];
		expect(text(pastToldProblems(set, refs))).toMatch(/ladder\/rungs.*past-told: the dish link names Eggs Owen/);
	});

	it('the generated Brennan\'s dish to sauce match uses served dishes only', () => {
		const result = checkSet(seed, refs, { today: TODAY });
		const m = result.generated.made.find((g) => g.stem === 'brennans-dish-to-sauce');
		expect(m).toBeTruthy();
		const pastNames = new Set([...refs.past].map((id) => refs.dishes.get(id)));
		for (const [dish] of m?.pairs ?? []) expect(pastNames.has(dish), dish).toBe(false);
	});

	it('every chapter entry that names a past plate by its Brennan\'s link says it is past', () => {
		for (const [key, file] of seed.files) {
			for (const e of (file as Loose).entries as Loose[]) {
				for (const b of (e.brennans ?? []) as Loose[]) {
					if (refs.past.has(b.dish)) expect(b.how, `${key}/${e.stem}`).toMatch(/past|no longer|until|once|left the menu/i);
				}
			}
		}
	});
});

/**
 * A past plate cannot vanish. Telling a plate as past is a move into its own entry, never a cut: each past dish the
 * chapters taught before the November 2026 recut keeps an entry titled "Past plate: ..." that links its record.
 */
describe('a past plate keeps its entry', () => {
	const brennans = () => seed.files.get('brennans') as Loose;
	const problems = (set: CuisineSet) => pastPlateEntryProblems(set, refs);

	it('every owed past plate has its entry, and the shipped set has no finding', () => {
		expect(problems(seed)).toEqual([]);
		for (const name of PAST_PLATES_OWED) {
			const rows = (refs.house.dishes as Loose[]).filter((r) => r.name === name);
			expect(rows.length, name).toBeGreaterThan(0);
			const ids = rows.filter((r) => refs.past.has(r.id)).map((r) => r.id);
			/* A plate the house serves again (the Crawfish Meat Pies, December 2026) owes no past entry. */
			if (!ids.length) continue;
			const held = (brennans().entries as Loose[]).some((e) => String(e.title).startsWith(PAST_PLATE_PREFIX) && (e.brennans ?? []).some((b: Loose) => ids.includes(b.dish)));
			expect(held, name).toBe(true);
		}
	});

	it('the served Chateaubriand and the past Chateaubriand with Foyot are two entries that point at each other', () => {
		const entries = brennans().entries as Loose[];
		const served = entries.find((e) => e.stem === 'roasted-chateaubriand') as Loose;
		const past = entries.find((e) => e.stem === 'chateaubriand-foyot') as Loose;
		expect(past.title).toBe('Past plate: the Chateaubriand with Foyot');
		expect(served.title).toBe('The Roasted Chateaubriand');
		expect(served.brennans.every((b: Loose) => b.dish === 'd-8onx3lq1')).toBe(true);
		expect(past.brennans.every((b: Loose) => b.dish === 'd-5wcuejdy')).toBe(true);
		expect(served.seeAlso.entries).toContain('chateaubriand-foyot');
		expect(past.seeAlso.entries).toContain('roasted-chateaubriand');
	});

	it('a past plate that loses its entry is a finding', () => {
		const set = clone(seed);
		const file = set.files.get('brennans') as Loose;
		file.entries = file.entries.filter((e: Loose) => e.stem !== 'past-blackberry-trifle');
		expect(text(problems(set))).toMatch(/past-plate: no entry titled "Past plate: \.\.\." links the past plate Blackberry Trifle/);
	});

	it('a past plate entry may be short, and a served entry may not', () => {
		const shortBody = (title: string) => {
			const set = clone(seed);
			const e = ((set.files.get('brennans') as Loose).entries as Loose[]).find((x) => x.stem === 'past-petite-filet-mignon') as Loose;
			e.title = title;
			e.sections = e.sections.slice(0, 3).map((s: Loose) => ({ ...s, paras: [s.paras[0].split(' ').slice(0, 25).join(' ') + '.'] }));
			return text(run(set));
		};
		expect(shortBody('Past plate: Petite Filet Mignon')).not.toMatch(/the body is \d+ words/);
		expect(shortBody('Petite Filet Mignon, a served plate')).toMatch(/the body is \d+ words; the limits are 300 to 750/);
	});
});

/**
 * A renamed dish keeps its id, so the past-plate rule never sees its old name: the renames are read from the
 * pack's staged name changes, and a lesson that says an old name in the present fails the build.
 */
describe('a renamed dish told by its old name', () => {
	const lesson = (guest: string) => {
		const set = clone(seed);
		const e = ((set.files.get('brennans') as Loose).entries as Loose[]).find((x) => x.stem === 'pecan-gulf-fish') as Loose;
		e.guest = guest;
		return set;
	};

	it('reads the renames, and the shipped lessons say no old name', () => {
		expect(refs.renames).toContainEqual(['Pecan Gulf Fish', 'Pecan Redfish']);
		expect(renamedDishProblems(seed, refs)).toEqual([]);
	});

	it('an old name in the present fails the build', () => {
		const set = lesson('Our Pecan Gulf Fish is the catch of the day.');
		expect(text(renamedDishProblems(set, refs))).toMatch(/renamed-dish: "Pecan Gulf Fish" is now Pecan Redfish/);
		expect(text(run(set))).toMatch(/renamed-dish: "Pecan Gulf Fish"/);
	});

	it('the new name, a dated past telling and a longer served name pass', () => {
		for (const guest of ['Our Pecan Redfish is the catch of the day.', 'The earlier Pecan Gulf Fish carried lump crab.', 'The Pecan Gulf Fish carried lump crab until 13 December 2026.', 'The Roost Burger is served in the Roost Bar.']) {
			expect(renamedDishProblems(lesson(guest), refs), guest).toEqual([]);
		}
	});

	it('the mark must stand in the same clause as the old name', () => {
		const set = lesson('The crab plate is past; our Pecan Gulf Fish is the catch of the day.');
		expect(text(renamedDishProblems(set, refs))).toMatch(/renamed-dish/);
	});

	it('a served dish told as past in a question fails the build, and the shipped set holds none', () => {
		expect(servedToldPastProblems(seed, refs)).toEqual([]);
		const set = clone(seed);
		const q = (set.files.get('butter-emulsions') as Loose).entries.flatMap((e: Loose) => e.questions ?? []).find((x: Loose) => x.answer === 'The Crawfish Meat Pies');
		q.q = "Which Brennan's snack, now off the menu, came with a chive rémoulade?";
		expect(text(servedToldPastProblems(set, refs))).toMatch(/served-told-past: Crawfish Meat Pies/);
		expect(text(run(set))).toMatch(/served-told-past/);
	});

	it('mutation: with no renames handed in, nothing is caught', () => {
		expect(renamedDishProblems(lesson('Our Pecan Gulf Fish is the catch.'), { ...refs, renames: [] })).toEqual([]);
	});
});

describe('derive', () => {
	it('emits a chapter file only for a chapter that holds something', () => {
		const result = build({ today: TODAY, refs, ledger: readLedger() });
		const names = (set: CuisineSet) => [...derive(set, result.generated.made, result.ids).keys()].map((p) => p.split(/[\\/]/).pop());
		expect(names(result.set).sort()).toEqual(['index.json', ...CHAPTER_KEYS.map((k) => `ch-${k}.json`)].sort());
		const emptied = clone(result.set);
		emptied.files.set('safety', { ...(emptied.files.get('safety') as Loose), entries: [], steps: [], match: [] });
		const files = names(emptied);
		expect(files).toContain('index.json');
		expect(files).toContain('ch-mother-sauces.json');
		expect(files).not.toContain('ch-safety.json');
	});
});
