/**
 * The language builder (tools/languages/build-languages.mjs): each language's
 * shipped file and frozen ids are what the research builds, byte for byte, so
 * generalising the tool for French left Spanish's two files as they were; and
 * the French fields (gender, lexicon, the Louisiana form or use) ship as the
 * page reads them.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildLanguage, assignIds, fold, LANGS } from '../../tools/languages/build-languages.mjs';

const ROOT = join(__dirname, '..', '..');
const json = (v: unknown) => JSON.stringify(v, null, '\t') + '\n';
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

describe('build-languages', () => {
	for (const lang of ['spanish', 'french']) {
		it(`builds ${lang} clean and byte for byte as shipped, ids frozen`, () => {
			const { data, records, problems } = buildLanguage(lang);
			expect(problems).toEqual([]);
			expect(json(data)).toBe(read(`src/lib/data/languages/${lang}.json`));
			expect(json(records)).toBe(read(`tools/languages/${lang}.ids.json`));
		});
	}

	it('keeps Spanish’s file free of the keys French adds', () => {
		const es = JSON.parse(read('src/lib/data/languages/spanish.json'));
		expect(Object.keys(es)).toEqual(['lang', 'code', 'name', 'title', 'voice', 'regional', 'lede', 'sides', 'groups', 'entries']);
		expect(es.entries.some((e: Record<string, unknown>) => 'fr' in e || 'gender' in e || 'lexicon' in e || 'usage' in e)).toBe(false);
	});

	it('ships French in its order, with its registers, voices and the Lexicon slugs that exist', () => {
		const fr = JSON.parse(read('src/lib/data/languages/french.json'));
		expect(fr.sides.map((s: { key: string }) => s.key)).toEqual(['kitchen', 'menu', 'ingredients', 'table']);
		expect(fr.voice[0]).toBe('fr-FR');
		expect(fr.regional).toBe('in Louisiana');
		expect(fr.registers).toEqual(['tu', 'vous']);
		const slugs = new Set(JSON.parse(read('src/lib/data/lexicon.json')).map((t: { slug: string }) => t.slug));
		for (const e of fr.entries) {
			expect(typeof e.fr).toBe('string');
			if (e.lexicon) expect(slugs.has(e.lexicon)).toBe(true);
			if (e.gender) expect(['m', 'f']).toContain(e.gender);
			if (e.register) expect(['tu', 'vous']).toContain(e.register);
		}
		expect(fr.entries.find((e: { fr: string }) => e.fr === 'la chayote').alt).toBe('mirliton');
	});

	it('keeps a French id when only the English changes, and never hands a retired id on', () => {
		const frozen = [{ id: 'french-sauces-roux', group: 'sauces', fr: 'roux', en: 'roux' }];
		const a = assignIds('french', [{ group: 'sauces', fr: 'roux', en: 'flour cooked in fat' }], frozen);
		expect(a.ids).toEqual(['french-sauces-roux']);
		const b = assignIds('french', [{ group: 'sauces', fr: 'roux', en: 'x' }, { group: 'sauces', fr: 'roux', en: 'y' }], frozen);
		expect(new Set(b.ids).size).toBe(2);
		const c = assignIds('french', [{ group: 'sauces', fr: 'liaison', en: 'liaison' }], frozen);
		expect(c.records.map((r: { id: string }) => r.id)).toContain('french-sauces-roux');
	});

	it('folds œ for ids and search, and knows both languages', () => {
		expect(fold('le bœuf')).toBe('le boeuf');
		expect(Object.keys(LANGS)).toEqual(['spanish', 'french']);
	});
});
