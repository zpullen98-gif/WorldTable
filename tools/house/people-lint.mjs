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

export function peopleReport(strings, people = PEOPLE) {
	const res = gate(people);
	const out = [];
	for (const s of strings) for (const [name, re] of s.at === 'videos.title' ? [] : res) if (re.test(s.text.replace(NOT_THEM, ' '))) out.push(`${s.body}: ${s.who} (${s.at}): names ${name}, who is living; say the family, the estate or the company`);
	return out;
}
export const peopleHouse = (house, people) => peopleReport(houseStrings(house), people);
export const peopleList = (list, people) => peopleReport(listStrings(list), people);
