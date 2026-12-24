/* One respelling for a word said (Wave 6c, row 33): tools/house/say.json and its lint. */
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const engine = await import(/* @vite-ignore */ pathToFileURL(resolve('tools/house/engine.mjs')).href);
const house = (name: string, value: string) => ({ wines: [{ name, say: { value } }] });

describe('the say dictionary', () => {
	it('refuses a say field that disagrees, in both forms', () => {
		expect(engine.sayProblems(house('Pétrus Pomerol 1980', 'Pétrus: pay-TROOS; Pomerol: poh-muh-ROL.'))).toHaveLength(1);
		expect(engine.sayProblems(house('Müller', 'MOO-ler'))).toHaveLength(1);
		expect(engine.sayRespell('J.J. Prüm', 'J.J. Prüm: YOH-han YO-sef PROOM')).toBe('J.J. Prüm: YOH-han YO-sef PREWM');
	});
	it('passes the dictionary’s own respelling and leaves a misaligned word alone', () => {
		expect(engine.sayProblems(house('Pétrus Pomerol 1980', 'Pétrus: pay-TREWSS.'))).toEqual([]);
		expect(engine.sayProblems(house('Domaine Raspail-Ay', 'rah-SPY ah-EE'))).toEqual([]);
		expect(engine.sayProblems(house('Bollinger', 'BOL-in-jer (boh-lan-ZHAY in French)'))).toEqual([]);
	});
});
