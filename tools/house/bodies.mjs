/* The served bodies the word lint and the people gate read: every string of a house (or a pack) and
   of a bottle list, each with its body and where it stands. A body is a top level list of the house
   (kept answers and producer marks are bodies of their own) or the list's producers and places.
   No dash of any spelling in this file. */

/* Not prose we write: web addresses and titles quoted from a source, the removals, and ids. */
const SKIP = new Set(['id', 'url', 'sources', 'source', 'channel', 'removed', 'build', 'began', 'by', 'itemIds', 'termIds', 'componentIds']);

function walk(v, at, out, body, who) {
	if (typeof v === 'string') { out.push({ body, who, at, text: v }); return; }
	if (!v || typeof v !== 'object') return;
	for (const [k, x] of Object.entries(v)) {
		/* The prose histories (a producer's, the house's) are served and read; only a change history,
		   which would be a list of past states, is not prose we write. */
		if (SKIP.has(k) || (k === 'history' && Array.isArray(x))) continue;
		const b = k === 'kept' ? 'kept answers' : k === 'producer' && x && typeof x === 'object' ? 'producer marks' : body;
		walk(x, `${at}.${k}`, out, b, who);
	}
}

export function houseStrings(house) {
	const out = [];
	for (const [key, list] of Object.entries(house || {})) {
		if (SKIP.has(key) || !Array.isArray(list)) continue;
		for (const r of list) walk(r, key, out, key, (r && (r.name || r.term || r.title || r.question || r.id)) || '');
	}
	if (house && house.history) walk(house.history, 'history', out, 'house history', 'house');
	return out;
}

export function listStrings(list) {
	const out = [];
	for (const [k, p] of Object.entries((list && list.producers) || {})) walk(p, 'producers', out, 'list producers', k);
	for (const [k, p] of Object.entries((list && list.places) || {})) walk(p, 'places', out, 'list places', k);
	return out;
}
