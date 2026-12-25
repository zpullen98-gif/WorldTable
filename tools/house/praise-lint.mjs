/* Judging superlatives (row 31 of the Wave 6 review): a served body says the fact that earned the
   praise, never the praise. MEASURABLE superlatives stand (oldest, largest, highest, most planted,
   first): they are not on this list. Advice about serving ("best with oysters", "at its best") is not
   praise of anything and stands too. A guest's own words (the question put to him) are not ours.
   One word list, read by validate-pack, check-winelist and build-winelist.
   No dash of any spelling in this file. */

import { houseStrings, listStrings } from './bodies.mjs';

const JUDGED = '(?:famous(?:ly)?|sought(?:[- ]after)?|prized|admired|celebrated|revered|respected|prestigious|coveted|legendary|serious|elegant|refined|thrilling|important|influential|iconic|loved|exciting|distinguished|esteemed|compelling|beautiful|complete|renowned|acclaimed|collected|collectable|highly)';

export const PRAISE_WORDS = [
	/\bfinest\b/i,
	/\bgreatest\b/i,
	/\b(?<!\b(?:at|past) )(?:the|its|their|his|her|our|my|your|of|among|[\p{L}]+['’]s) (?:very )?best\b(?!(?:[- ]selling| (?:with|served|before|at|to|by|on|in|from|if|when|as|for|drunk|chilled|cold|young|way|not))\b)/iu,
	/\bbest[- ](?:of[- ]the[- ]best|producers?|growers?|estates?|houses?|vineyards?|sites?|vintages?|wines?|bottles?|plots?|parcels?|slopes?|names?)\b/i,
	new RegExp(`\\bmost[- ]${JUDGED}\\b`, 'i'),
	/\blegendary\b|\blegend (?:among|of Valpolicella)\b|\bBank(?:['’]s)? (?:silkiest )?legend\b/i,
	/\biconic\b|\bicons?\b/i,
	/\bsuperb(?:ly)?\b/i,
	/\bworld[- ]class\b/i,
	/\bcult\b/i,
	/\b(?:renowned|acclaimed|famed|revered|prestigious|illustrious|exceptional(?:ly)?|outstanding|magnificent|exquisite|sublime|unrivall?ed|unmatched|unparallell?ed|peerless|benchmark|masterpiece)\b/i,
	/\b(?:the|one of the|of the) great\b(?! (?:with|for|deal|fire|frost|war|depression|hall|room|flood|freeze|lakes?|plague|exhibition|comet|outdoors)\b)/i,
	/\bgreat (?:wine|estate|vintage|name|producer|house|vineyard|grower|champagne)s?\b/i,
	/* "a great Burgundy house", "a great Morey-Saint-Denis estate": a place or a kind between. */
	/(?<![\p{L}])great (?:(?!(?:deal|many|number|part|with|for|of|and|or|in|on|at|to)\b)[\p{L}\p{N}'’-]+ ){1,3}?(?:wine|estate|vintage|name|producer|house|vineyard|grower|champagne|domaine|ch[aâ]teau|family|firm|cellar|red|white)s?(?![\p{L}])/iu,
	/(?<!\bworld[- ])\bcelebrated (?=[\p{L}-]+(?:ly)? ?(?:wine|estate|producer|grower|vineyard|house|name|chef|red|white|bottl))/iu,
];

/* The printed names a house gives its own things: read as names, not as praise. */
const NAMES = /World Famous Bananas Foster|World[- ]Famous|Great Western|Great Terraced Vineyard|great loggerhead|Great Pyrenees|Great Depression|Icons? of|Court of Master|(?:La Grande Année means |Answer: )[Tt]he great year/g;

export function praiseFaults(text) {
	const t = String(text || '').replace(NAMES, ' ');
	const out = [];
	for (const re of PRAISE_WORDS) {
		const m = t.match(re);
		if (m) out.push(m[0]);
	}
	return out;
}

/* A guest speaking, and a video's own title. */
const SPEECH = /^(?:scenarios\.guest|videos\.title)$/;

export function praiseReport(strings) {
	const out = [];
	for (const s of strings) {
		if (SPEECH.test(s.at)) continue;
		for (const w of praiseFaults(s.text)) out.push(`${s.body}: ${s.who} (${s.at}): "${w}" judges; say the fact that earned it`);
	}
	return out;
}
export const praiseHouse = (house) => praiseReport(houseStrings(house));
export const praiseList = (list) => praiseReport(listStrings(list));
