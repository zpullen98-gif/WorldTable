/* A producer mark cites no study tool and states no pour (Wave 6c, rows 19 and 20). */
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const engine = await import(/* @vite-ignore */ pathToFileURL(resolve('tools/house/engine.mjs')).href);
const mark = (history: string) => ({ type: 'farm', who: 'A family estate', where: '', founded: '', history, facts: [], notes: [], sayIt: '', askKitchen: [] });

describe('the producer mark lint', () => {
	it('refuses the Codex, our, by the glass and a bottle count', () => {
		for (const bad of ['The Codex dates it to 1864.', 'Our list carries it.', 'Poured by the glass.', 'The list holds four bottles.'])
			expect(engine.producerMarkProblems({ components: [], producers: [{ v: { component: 'x', producer: mark(bad) } }] })).toHaveLength(1);
	});
	it('passes a production figure and the Wachau code’s own name', () => {
		expect(engine.markProblems('The house then made about 9,000 bottles a year.')).toEqual([]);
		expect(engine.markProblems('The words belong to the Codex Wachau.')).toEqual([]);
	});
	it('finds nothing in the shipped fragments', () => {
		const f = engine.readFragments();
		expect(f.producers.length).toBeGreaterThan(100);
		expect(engine.producerMarkProblems(f)).toEqual([]);
	});
});
