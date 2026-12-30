import { describe, it, expect } from 'vitest';
import { distinctFacts, rotate, rememberAnswer, recentCorrect } from './study-flow';
import { nextUnread, readingPath, dealCards, askOrder, type CzHead, type CzTuple } from './cuisine';
import index from './data/cuisine/index.json';
import groups from './study-facts.json';
import { checkBeans, tempersCustard, coaching } from '../../tools/derive/recipe-coaching.mjs';

const entries = index.entries as CzHead[];
describe('A sitting in the World Table', () => {
	it('reaches every lesson exactly once, with a foundation before each opening application', () => {
		const ids = new Set<string>();
		for (const level of [1,2,3,4] as const) {
			const path = readingPath(entries, level);
			expect(path[0].slug).toBe(['mise-en-place','brown-stock','glaces','clarifying'][level-1]);
			for (const h of path) {
				expect(nextUnread(entries, ids, level)?.id).toBe(h.id);
				ids.add(h.id);
			}
			expect(nextUnread(entries, ids, level)).toBeNull();
		}
		expect(ids.size).toBe(entries.length);
		const first = readingPath(entries,1).map(h => h.slug);
		for (const [a,b] of [['white-stock','roux'],['roux','bechamel'],['breaking-and-rescuing','hollandaise']]) {
			expect(first.indexOf(a)).toBeGreaterThanOrEqual(0);
			expect(first.indexOf(a)).toBeLessThan(first.indexOf(b));
		}
	});
	it('skips finished lessons, wraps to gaps and never names the current lesson', () => {
		const path = readingPath(entries, 1);
		expect(nextUnread(entries, new Set([path[1].id]), 1, path[0].id)).toBe(path[2]);
		expect(nextUnread(entries, new Set(), 1, path.at(-1)!.id)).toBe(path[0]);
		expect(nextUnread([path[0]],new Set(),1,path[0].id)).toBeNull();
	});
	it('keeps the first matching prompt and its own grade identity', () => {
		expect(new Set(groups.flat()).size).toEqual(groups.flat().length);
		const live = new Set([...index.cards,...index.questions].map(t=>t[0]));
		for (const id of groups.flat()) if(id.startsWith('cz-')) expect(live.has(String(id))).toBe(true);
		const twins = ['cz-atselwyr','cz-pn2q3t18','other'];
		const cards = twins.map(id => [id,'entry',1] as CzTuple);
		expect(dealCards(cards,[],0).refs).toEqual([twins[0],'other']);
		expect(distinctFacts(['cz-bxkl2371','c-zwi2qpnt'])).toEqual(['cz-bxkl2371']);
		expect(askOrder(['cz-b9eevsgc','cz-0t3slo33'],[],Math.random)).toHaveLength(1);
	});
	it('rotates correct prompts and removes the deferral on a miss', () => {
		rememberAnswer('a',true);
		expect(rotate(['a','b','c'],x=>x)).toEqual(['b','c','a']);
		rememberAnswer('a',false);
		expect(recentCorrect()).not.toContain('a');
	});
});
describe('Cooking checks', () => {
	it('checks dried beans but permits cooked or tinned beans', () => {
		for (const name of ['red kidney beans','dried white kidney beans','cannellini','rajma']) {
			expect(()=>checkBeans([name],['Soak, drain and simmer in fresh water.'])).toThrow();
			expect(()=>checkBeans([name],['Soak, drain, cover with fresh water and boil hard for 30 minutes.'])).not.toThrow();
			expect(()=>checkBeans(['tinned '+name.replace('dried ','')],[])).not.toThrow();
		}
	});
	it('does not turn unrelated tempering into a custard lesson', () => {
		expect(tempersCustard(['eggs','cream'],['Temper the spices.'])).toBe(false);
		expect(tempersCustard(['eggs','sour cream'],['Temper the sour cream with soup.'])).toBe(false);
		expect(tempersCustard(['yolks','milk'],['Temper in the milk.'])).toBe(true);
		expect(coaching('sauce-bearnaise',[],[]).join()).toContain('pasteurised');
		expect(coaching('test',['Fry at 180°C.'],[]).join()).toContain('oil fire');
	});
});
