import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
/* Plain .mjs tools, loaded by a computed address so the type check never walks them. */
const tool = (name: string) => import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', name)).href);
const { PRODUCER_FILES, mergeProducerFiles } = await tool('build-winelist.mjs');
const { tellFaults, tellReport } = await tool('tell-lint.mjs');

const good = 'Lois is a fresh, peppery Grüner Veltliner. Pour it with oysters.';

describe('the producer tells end on a fact or a bridge and defer to nobody', () => {
	it('passes a fact and a bridge, and reads only the last sentence for a verdict', () => {
		expect(tellFaults(good)).toEqual({ verdict: '', deferral: '' });
		expect(tellFaults('It is a lovely choice of site. The soil is chalk.').verdict).toBe('');
		expect(tellFaults('Ideal with oysters and shellfish.').verdict).toBe('');
	});

	/* The mutations: each puts one fault back into a clean tell and the lint has to name it. */
	it.each([
		'A wonderful choice.',
		'A friendly, fairly priced Napa choice.',
		'The half bottle is a lovely treat for two.',
		'Crisp and good value.',
		'A great pick for a guest who loves Burgundy.'
	])('catches the verdict closer: %s', (closer) => {
		expect(tellFaults(`${good} ${closer}`).verdict).toBe(closer);
	});

	it('catches a deferral in any sentence', () => {
		expect(tellFaults(`Ask the sommelier about the grapes. ${good}`).deferral).toContain('sommelier');
	});

	it('holds the producer files to the count left by the first half of Wave 6d', () => {
		const merged = mergeProducerFiles(PRODUCER_FILES.map((file: string) => ({ file, data: JSON.parse(readFileSync(file, 'utf8')) }))).producers;
		const r = tellReport(merged);
		expect(r.verdicts.length).toBeLessThanOrEqual(164);
		expect(r.deferrals.length).toBeLessThanOrEqual(56);
	});
});
