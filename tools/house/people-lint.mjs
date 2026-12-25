/* Living people (row 30 of the Wave 6 review): no served body names a living person listed in
   people.json. A house or wine that carries a person's name keeps it (houseName), and the dead are
   named freely. The list is the gate: a new name in a body is added there with its source.
   Read by validate-pack, check-winelist and build-winelist.
   No dash of any spelling in this file. */

import fs from 'node:fs';
import { houseStrings, listStrings } from './bodies.mjs';

export const PEOPLE = JSON.parse(fs.readFileSync(new URL('./people.json', import.meta.url), 'utf8')).people;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gate = (people) => people.filter((p) => p.living && !p.houseName).map((p) => [p.name, new RegExp(`(?<![\\p{L}])${p.name === 'Parker' ? '(?<!Reginald )' : ''}${esc(p.name)}(?![\\p{L}])`, 'u')]);

/* A company that carries a family's name, and a founder of 1626 who shares a living man's. */
const NOT_THEM = /an ancestor, Antoine Paillard,|Ralph Brennan Restaurant Group|1626,? by Jean Trimbach|by Jean Trimbach at Riquewihr|1626 by Jean Trimbach|Trimbach was founded in 1626 by Jean Trimbach/g;

/* The relative forms name a person without a full name the list could hold: "his son X", "X's
   daughter Y". The names here are the dead and the historic ones the bodies may keep; any other
   name after such a form is a fault, and the sentence says "a son" or "the next generation". */
const KIN = '(?:sons?|daughters?|wife|husband|sisters?|brothers?|nephews?|nieces?)';
const RELATIVE = new RegExp(`(?<![\\p{L}])(?:(?:[Hh]is|[Hh]er|[Tt]heir) |\\p{Lu}[\\p{L}-]+['’]s )${KIN},? (\\p{Lu}[\\p{Ll}-]+)`, 'gu');
const HISTORIC_KIN = new Set([
	'her husband Jacques', 'her husband Léon', 'her son Bernard', 'his nephew Christian', 'his nephew, Bernard', 'his sister Ella', 'his son Charles',
	'his son Gaston', 'his son Hippolyte', 'his son Joseph', 'his son Serge', 'his sons Maurice', 'his sons Vincent', 'his wife Anna', 'his wife Lucie',
	'his wife Maria', 'his wife, Maria', 'Nicolò’s wife', 'Vincent’s daughter, Anne', 'his brother Johnny', 'his brother Nicolò', 'their son Gaston',
	/* The Codex's bodies: all dead. */
	'their son Emanuele', 'his sons Paul', 'his son, Gaston', 'his son, Franz', 'his son, Alois', 'his wife, Hana', 'his wife Diana', 'his son Dan', 'his daughter, Baroness', 'his daughter, Maria', 'his wife Mary'
]);

export function relativeReport(strings) {
	const out = [];
	for (const s of strings) if (s.at !== 'videos.title') for (const m of s.text.matchAll(RELATIVE)) if (!HISTORIC_KIN.has(m[0].replace(/^[HT]/, (c) => c.toLowerCase()).replace(/'/g, '’').replace(/-$/, ''))) out.push(`${s.body}: ${s.who} (${s.at}): "${m[0]}" names a relative; say a son, a daughter or the family`);
	return out;
}

export function peopleReport(strings, people = PEOPLE) {
	const res = gate(people);
	const out = [];
	for (const s of strings) for (const [name, re] of s.at === 'videos.title' ? [] : res) if (re.test(s.text.replace(NOT_THEM, ' '))) out.push(`${s.body}: ${s.who} (${s.at}): names ${name}, who is living; say the family, the estate or the company`);
	return [...out, ...relativeReport(strings)];
}
export const peopleHouse = (house, people) => peopleReport(houseStrings(house), people);
export const peopleList = (list, people) => peopleReport(listStrings(list), people);
