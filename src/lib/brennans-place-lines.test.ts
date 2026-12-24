import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
/* Plain .mjs tools, loaded by a computed address so the type check never walks them. */
const tool = (name: string) => import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', name)).href);
const { PRODUCER_FILES, mergeProducerFiles } = await tool('build-winelist.mjs');
const { placeSplitProblems } = await tool('place-lines.mjs');
type Places = Record<string, { title: string; line: string; guest?: string; note?: string }>;
const merged: Places = mergeProducerFiles(PRODUCER_FILES.map((file: string) => ({ file, data: JSON.parse(readFileSync(file, 'utf8')) }))).places;

const good = {
	title: 'Loire reds',
	line: 'Mostly Cabernet Franc, $60 to $95, lovely slightly cool.',
	guest: 'Our Loire reds are mostly Cabernet Franc, and they are lovely.',
	note: '$60 to $95; slightly cool.'
};
const codes = (p: Record<string, unknown>) => placeSplitProblems({ x: { ...good, ...p } }).map((s: string) => s.split(': ')[1]);

describe('the place lines split into a guest sentence and a note', () => {
	it('passes a whole split, and every split written in the producer files', () => {
		expect(codes({})).toEqual([]);
		expect(placeSplitProblems(merged)).toEqual([]);
	});

	it('splits every place the shipped list prints', () => {
		const shipped = JSON.parse(readFileSync(join(ROOT, 'static', 'shared', 'packs', 'brennans-new-orleans.winelist.v1.json'), 'utf8'));
		expect(Object.keys(shipped.places).filter((k) => !merged[k]?.guest || !merged[k]?.note)).toEqual([]);
	});

	it('refuses a split that drops a fact of the old line, adds one, or comes in half', () => {
		expect(codes({ note: '$60; slightly cool.' })).toEqual(['dropped']);
		expect(codes({ note: '$60 to $95; slightly cool; from 1847.' })).toEqual(['added']);
		expect(codes({ note: undefined })).toEqual(['half-split']);
	});

	it('refuses a guest sentence that breaks the spoken rules', () => {
		for (const tail of ['at $60.', 'at 55 degrees.', 'through Coravin.', 'as our first pick.', 'and the best.']) {
			expect(codes({ guest: `Our Loire reds are mostly Cabernet Franc, lovely ${tail}`, note: good.note + ' ' + good.guest })).toContain('guest-rule');
		}
		expect(codes({ guest: 'Loire reds are mostly Cabernet Franc, and lovely.' })).toContain('guest-person');
		expect(codes({ guest: `${good.guest} ${good.guest}` })).toContain('guest-long');
	});
});
