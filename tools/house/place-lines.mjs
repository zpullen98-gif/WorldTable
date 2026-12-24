/* place-lines.mjs: the split of a place line of the bottle list into two fields (programme L):
   guest, one sentence he can say aloud to a guest, and note, the rest of the line, to him. The old
   line stays beside them. The rules, each a problem with its code:
     half-split   one of guest and note without the other;
     dropped      a fact word or figure of the old line that is in neither half;
     added        a figure or a capitalised name in either half that the line and title do not hold;
     guest-long   more than one sentence, or more than GUEST_CAP words;
     guest-rule   what a spoken line never says: a temperature, a glass name, a tier word, a price, an
                  age in words, Coravin, a sommelier, a past dish, a dash, a judging word;
     guest-person a guest sentence with no I, we, our or you in it.
   The count of flavours (three at most) is the writer's to hold; no rule here reads it.
   No dash of any spelling in this file. */

import { SPOKEN_RULES, PAST_FORMS } from './engine.mjs';

export const GUEST_CAP = 25;
/* Words that carry no fact. Everything else in the old line must be in one half or the other. */
const STOP = new Set(('a an the and or of to in on at by for from with as is are was be it its this that these those than then ' +
	'them they their there here some any each both also too very more most into over under up one if so but not no nor ' +
	'who whom which what how when where whether can may will would should has have had do does is him her his she he ' +
	'll s t').split(' '));
const SPELT = { flavour: 'flavor', flavours: 'flavors', colour: 'color', colours: 'colors', savoury: 'savory' };
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const factWords = (s) => [...new Set((fold(s).replace(/(\d),(\d)/g, '$1$2').match(/[a-z0-9]+/g) || []).map((w) => SPELT[w] || w).filter((w) => !STOP.has(w)))];
/** The figures, and the capitalised words that do not open a sentence. */
function names(s) {
	const out = [];
	for (const sentence of String(s || '').replace(/(\d),(\d)/g, '$1$2').split(/(?<=[.!?:;])\s+/)) {
		sentence.split(/[^\p{L}\p{N}]+/u).filter(Boolean).forEach((w, i) => {
			if (/\d/.test(w) || (i > 0 && /^\p{Lu}/u.test(w) && w !== 'I')) out.push(fold(w));
		});
	}
	return out;
}
const GUEST_RULES = [
	['a temperature', SPOKEN_RULES.degree],
	['a glass name', SPOKEN_RULES.glass],
	['a tier word', SPOKEN_RULES['tier-word']],
	['an age in words', SPOKEN_RULES['age-in-words']],
	['a sommelier', SPOKEN_RULES.sommelier],
	['a price', /\$|\bdollars?\b/i],
	['Coravin', /coravin/i],
	['a dash', /[\u2012-\u2015]|\s-{1,2}\s|--/],
	['a judging word', /\b(?:best|finest|greatest|great|grandest|famous|legendary|iconic|superb|outstanding|exceptional|splurge|treasure)\b/i]
];

/** Every problem with the split places, one sentence each, opening "place <key>: <code>: ". */
export function placeSplitProblems(places, { pastNames = [] } = {}) {
	const out = [];
	const past = [...PAST_FORMS, ...pastNames].map((n) => ({ name: n, key: fold(n).trim() })).filter((p) => p.key);
	for (const [key, p] of Object.entries(places || {})) {
		const guest = typeof p.guest === 'string' ? p.guest.trim() : '';
		const note = typeof p.note === 'string' ? p.note.trim() : '';
		if (p.guest === undefined && p.note === undefined) continue;
		const say = (code, msg) => out.push(`place ${key}: ${code}: ${msg}`);
		if (!guest || !note) { say('half-split', 'guest and note come together'); continue; }
		const have = new Set(factWords(guest + ' ' + note));
		const lost = factWords(p.line).filter((w) => !have.has(w));
		if (lost.length) say('dropped', lost.join(', '));
		const held = new Set(factWords(`${p.title} ${p.line}`));
		const added = [...new Set([...names(guest), ...names(note)].flatMap((w) => factWords(w)))].filter((w) => !held.has(w) && !(w.length > 5 && [...held].some((h) => h.slice(0, 6) === w.slice(0, 6))));
		if (added.length) say('added', added.join(', '));
		const words = guest.split(/\s+/).length;
		if (words > GUEST_CAP) say('guest-long', `${words} words, the cap is ${GUEST_CAP}`);
		if (/[.!?]\s+\S/.test(guest.replace(/\b(?:J\.J|St|Sta|Dr)\./g, 'x'))) say('guest-long', 'more than one sentence');
		for (const [what, re] of GUEST_RULES) { const m = guest.match(re); if (m) say('guest-rule', `${what}, "${m[0]}"`); }
		for (const d of past) if (fold(guest).includes(d.key)) say('guest-rule', `a past dish, "${d.name}"`);
		if (!SPOKEN_RULES.person.test(guest)) say('guest-person', 'no I, we, our or you');
	}
	return out;
}
