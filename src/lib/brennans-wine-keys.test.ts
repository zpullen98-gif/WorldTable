/* The four keys of a served wine (Wave 6): tools/house/engine.mjs keysProblems. A fixture wine that
 * states all four passes, each mutation of it trips one code, and the shipped pack stands at 0. */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PACK = join(ROOT, 'static', 'shared', 'packs', 'brennans-new-orleans.v1.oothouse.json');
type Lint = (house: unknown, isPast?: unknown, evidence?: unknown) => string[];
const engine = (await import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', 'engine.mjs')).href)) as { keysProblems: Lint };

const fixture = {
	id: 'w-fixture1',
	name: 'Test Wine',
	section: 'Other whites',
	style: 'Light-bodied dry white, unoaked',
	keys: { sweet: 'dry', body: 'light', oak: 'none', fizz: 'still' },
	lines: { value: { s10: 'A dry white with lemon.' } }
};
const evidence = { 'w-fixture1': { sweet: 'dry white', body: 'Light-bodied', oak: 'unoaked', fizz: 'white' } };
const run = (change: Record<string, unknown>, ev: unknown = evidence) => engine.keysProblems({ wines: [{ ...structuredClone(fixture), ...change }] }, undefined, ev);
const codes = (p: string[]) => p.map((x) => x.split(': ')[1]);

describe('the four keys lint', () => {
	it('passes the fixture', () => expect(run({})).toEqual([]));
	it('refuses a value off the scale', () => expect(codes(run({ keys: { body: 'big' } }))).toEqual(['keys-scale']));
	it('refuses a key with no phrase, or a phrase the card does not say', () => {
		expect(codes(run({ keys: { oak: 'none' } }, {}))).toEqual(['keys-evidence']);
		expect(codes(run({ style: 'A white' }, { 'w-fixture1': { ...evidence['w-fixture1'], sweet: 'A white', fizz: 'A white' } }))).toEqual(['keys-evidence', 'keys-evidence']);
	});
	it('holds fizz to the kind of wine', () => {
		expect(codes(run({ keys: { fizz: 'sparkling' } }))).toEqual(['keys-fizz']);
		expect(codes(run({ style: 'Dry white Champagne', keys: { fizz: 'still' } }, { 'w-fixture1': { fizz: 'white' } }))).toEqual(['keys-fizz']);
	});
	it('holds sweetness to the spoken lines', () => expect(codes(run({ lines: { value: { s10: 'It is sweet.' } }, keys: { sweet: 'dry' } }))).toEqual(['keys-sweet']));
	it('gives a past wine no keys', () => expect(codes(run({ section: 'Past wines' }))).toEqual(['keys-past']));
	it('holds the shipped pack at 0', () => expect(engine.keysProblems(JSON.parse(readFileSync(PACK, 'utf8')).house)).toEqual([]));
});
