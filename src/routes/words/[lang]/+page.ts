/**
 * A language tab: one page, the language as data (tools/languages/build-languages.mjs
 * writes src/lib/data/languages/<lang>.json). Every language with a data file
 * is prerendered, so French needs its research and its build, never a new route.
 * The words are inlined into the page, so it reads offline and before hydration.
 */
import { error } from '@sveltejs/kit';
import type { LanguageData } from '$lib/language-quiz';

export const prerender = true;

const FILES = import.meta.glob<{ default: LanguageData }>('../../../lib/data/languages/*.json');
const byLang = new Map(Object.entries(FILES).map(([path, load]) => [path.replace(/^.*\//, '').replace(/\.json$/, ''), load]));

export function entries() {
	return [...byLang.keys()].map((lang) => ({ lang }));
}

export async function load({ params }) {
	const file = byLang.get(params.lang);
	if (!file) error(404, `No language named “${params.lang}”`);
	return { language: (await file()).default };
}
