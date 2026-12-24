/* The producer tells: a tell ends on the fact or on a bridge to the plate, never on a verdict, and it
   never hands the question to someone else. Programme N of Wave 6d. Report only until both halves of
   the producers have been rewritten: check-winelist and build-winelist print the count.

   A VERDICT CLOSER is a last sentence that judges the bottle ("a lovely choice", "good value",
   "a treat for two", "ideal for a guest who ..."). A bridge ("good with duck", "lovely with rich
   fish") is not one. A DEFERRAL is any sentence that sends the reader to the sommelier.
   No dash of any spelling in this file. */

const PRAISE = '(?:good|great|fine|fun|nice|lovely|smart|safe|strong|friendly|handy|easy|sure|clever|thoughtful|reliable|wonderful|beautiful|adventurous|rare|happy|grand)';
const NOUN = '(?:choice|pick|option|recommendation|talking point|conversation bottle|introduction|discovery|alternative|surprise|treat|find|bridge|way (?:to|into))';

export const VERDICT_CLOSERS = [
	new RegExp(`\\b${PRAISE}\\b[^.;:]{0,45}?\\b${NOUN}\\b`, 'i'),
	new RegExp(`\\b(?:is|are) (?:a|the) [^.;:]{0,30}?\\b(?:choice|pick|option|talking point|treat)\\b`, 'i'),
	/\b(?:good|great|fair|remarkable|excellent)[- ]value\b/i,
	/\bvalue (?:bottles?|choice|pick|red|white|option)\b|\bat a value price\b|\bare value\b/i,
	/\b(?:ideal|perfect|great|good) for (?:a )?(?:guests?|celebrations?|big celebrations?|a (?:big )?table|a table|big table)\b/i,
	/\bfor a guest who (?:knows|already)\b/i,
	/\b(?:a|the) (?:must|crowd[- ]pleaser)\b/i,
	/\b(?:safe|reliable),? (?:recognisable name|recommendations|quality)/i,
	/\bfriendly, food[- ]ready\b|\bfar above the usual\b|\bfar beyond\b/i,
	/\b(?:a|is the) (?:celebration bottle|collector's (?:bottle|choice))\b|\bcelebration bottles\b/i,
	/\bfinesse\.$/i,
];
export const DEFERRAL = /\bsommelier\b/i;

export const sentencesOf = (s) => String(s || '').trim().split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"'‘“])/u);

/** The faults of one tell: { verdict: the closing sentence or '', deferral: the sentence or '' }. */
export function tellFaults(tell) {
	const all = sentencesOf(tell);
	const last = all[all.length - 1] || '';
	return {
		verdict: VERDICT_CLOSERS.some((re) => re.test(last)) ? last : '',
		deferral: all.find((x) => DEFERRAL.test(x)) || '',
	};
}

/** Every producer of the list with a fault: { verdicts: [keys], deferrals: [keys] }. */
export function tellReport(producers) {
	const verdicts = [];
	const deferrals = [];
	for (const [k, p] of Object.entries(producers || {})) {
		const f = tellFaults(p && p.tell);
		if (f.verdict) verdicts.push(k);
		if (f.deferral) deferrals.push(k);
	}
	return { verdicts, deferrals };
}

export const tellNote = (producers) => {
	const r = tellReport(producers);
	return `tells: ${r.verdicts.length} end on a verdict, ${r.deferrals.length} defer to the sommelier (of ${Object.keys(producers || {}).length})`;
};
