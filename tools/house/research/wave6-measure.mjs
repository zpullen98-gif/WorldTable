/* wave6-measure.mjs: today's counts for Wave 6 of the Codex review. Reads only, writes nothing.
   Usage: node tools/house/research/wave6-measure.mjs  (CODEX_SRC names the Codex checkout).
   The living names, superlative, closer and deferral counts are regex proxies: candidates for a
   reader, not verdicts. */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const CODEX = process.env.CODEX_SRC || path.resolve(ROOT, '../codex74');
const PACK = 'static/shared/packs/brennans-new-orleans.v1.oothouse.json';
const BASE = '5f82d19'; /* the pack before the first tableside edition (the pours) */
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const house = read(PACK).house;
const list = read('static/shared/packs/brennans-new-orleans.winelist.v1.json');
const base = JSON.parse(execFileSync('git', ['show', `${BASE}:${PACK}`], { cwd: ROOT, maxBuffer: 1 << 28 })).house;

const box = { window: {} };
vm.createContext(box);
for (const f of ['data-champagne', 'data-grapes-table', 'data-producers', 'data-cellar-compass', 'data-flagships', 'data-master', 'data-advanced', 'data-intro', 'data-grid'])
	vm.runInContext(fs.readFileSync(path.join(CODEX, 'js', f + '.js'), 'utf8'), box);
const g = (name) => vm.runInContext(`typeof ${name}==='undefined'?null:${name}`, box);
const regions = fs.readdirSync(path.join(CODEX, 'js/regions')).filter((f) => f.endsWith('.json')).flatMap((f) => Object.values(JSON.parse(fs.readFileSync(path.join(CODEX, 'js/regions', f), 'utf8')).records || {}));
const layers = fs.readdirSync(path.join(CODEX, 'js')).filter((f) => /^codex\d+\.js$/.test(f)).map((f) => fs.readFileSync(path.join(CODEX, 'js', f), 'utf8')).join('\n');

const past = (r) => /^Past /.test(r.section || '');
const val = (m) => (m && typeof m === 'object' && 'value' in m ? m.value : m);
const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out); return out; };
const nWords = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
const wines = house.wines.filter((w) => !past(w));
const out = {};

/* programmes done, and F */
const baseBy = new Map(base.wines.map((w) => [w.id, w]));
const same = (a, b, k) => JSON.stringify((val(a.lines) || {})[k] || '') === JSON.stringify((val(b.lines) || {})[k] || '');
const unchanged = wines.filter((w) => baseBy.has(w.id) && ['s10', 's20', 's45'].every((k) => same(w, baseBy.get(w.id), k)));
out.servedWines = wines.length;
out.rewritten = wines.filter((w) => baseBy.has(w.id) && !unchanged.includes(w)).length;
out.F_untouched = unchanged.length;
out.F_new = wines.filter((w) => !baseBy.has(w.id)).length;
out.F_noLines = wines.filter((w) => !val(w.lines)).length;
out.F_s10under20 = wines.filter((w) => val(w.lines) && nWords(val(w.lines).s10) < 20).length;
out.F_s20under40 = wines.filter((w) => val(w.lines) && nWords(val(w.lines).s20) < 40).length;
out.tastingCourses = house.tastings.reduce((n, t) => n + t.courses.length, 0);
const dishes = house.dishes.filter((d) => !past(d));
out.G_tierOpenings = dishes.flatMap((d) => strings(val(d.pairing))).filter((s) => /^(first pick|value|classic|celebration|sweet spot)\b/i.test(s)).length;
const sells = []; const walk = (v, k) => { if (k === 'sell' && typeof v === 'string') sells.push(v); else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) walk(b, a); };
for (const n of fs.readFileSync(path.join(CODEX, 'js/data-grid.js'), 'utf8').matchAll(/^(?:var|const) ([A-Z_0-9]+)/gm)) walk(g(n[1]));
out.J_sell = sells.length; out.J_over30 = sells.filter((s) => nWords(s) > 30).length;

/* H */
const compass = g('CODEX_CELLAR_COMPASS');
out.H_workshops = compass.workshops.length;
out.H_requestWorkshops = compass.workshops.filter((w) => !w.dishId).length;
const wineIds = new Set(house.wines.map((w) => w.id));
const wineGuests = (h) => h.scenarios.filter((s) => (s.itemIds || []).some((i) => wineIds.has(i))).length;
out.H_scenarios = house.scenarios.length; out.H_wineScenarios = wineGuests(house); out.H_wineScenariosBase = wineGuests(base);

/* I */
const champ = g('CHAMPAGNE_HOUSES').houses;
const closes = champ.map((h) => (String(h.table.sale).match(/[^.?!]*\?\s*$/) || [''])[0].trim()).filter(Boolean);
out.I_houses = champ.length; out.I_yesNo = closes.filter((c) => /^(Shall|May|Would|Can|Could)\b/.test(c) && !/ or /.test(c)).length;

/* K */
const grapes = Object.values(g('GRAPE_TABLE'));
out.K_grapes = grapes.length;
out.K_lines = grapes.reduce((n, x) => n + ['sale', 's20'].filter((k) => x.lines && x.lines[k]).length, 0);
const long = (s) => String(s || '').split(/[.?!]+\s/).some((t) => nWords(t) > 25);
out.K_s20outside = grapes.filter((x) => x.lines && (nWords(x.lines.s20) < 40 || nWords(x.lines.s20) > 55)).length;
out.K_longSentence = grapes.reduce((n, x) => n + ['sale', 's20'].filter((k) => x.lines && long(x.lines[k])).length, 0);

/* L, N, O */
const places = Object.values(list.places);
out.L_places = places.length; out.L_split = places.filter((p) => p.guest || p.note).length;
const prods = Object.values(list.producers);
const last = (s) => String(s || '').trim().split(/(?<=[.?!])\s+/).pop();
const VERDICT = /\b(great|perfect|ideal|excellent|terrific|lovely|wonderful|superb|worth|a must|a (good|fine|classic|safe|smart|strong|natural) (choice|comparison|pick|bet|option|bottle|place)|good (for|choice|value)|reward)/i;
const DEFER = /\b(read the (cuv|label|bottle)|check (the|with|which|what)|confirm|ask (the )?(sommelier|kitchen|wine)|verify|before (naming|promising|quoting))/i;
out.N_tells = prods.filter((p) => p.tell).length;
out.N_verdict = prods.filter((p) => VERDICT.test(last(p.tell))).length;
out.N_defer = prods.filter((p) => DEFER.test(p.tell || '')).length;
const carded = new Set(Object.keys(list.cards));
out.O_rows = list.entries.length; out.O_noCard = list.entries.filter((e) => !carded.has(String(e[0]))).length;
out.O_layer = (layers.match(/assembled line|assembledLine/gi) || []).length;

/* M */
const entries = regions.flatMap((r) => r.wines || []);
out.M_entries = entries.length; out.M_withLines = entries.filter((e) => e.lines || e.s10 || e.s20).length;

/* P */
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(champagne|domaine|chateau|maison) /, '').trim();
const flags = Object.values(g('FLAGSHIPS'));
const poured = new Set(wines.map((w) => fold(w.producer)));
out.P_flagships = flags.length; out.P_poured = flags.filter((f) => poured.has(fold(f.producer))).length;

/* rows */
const marks = house.components.filter((c) => c.producer);
const said = (c) => strings(val(c.producer)).join(' | ');
out.r19_marks = marks.length; out.r19_codex = marks.filter((c) => /the Codex/i.test(said(c))).length;
const vt = g('WINE_PRODUCERS').find((p) => p.id === 'p-vieux-telegraphe');
out.r19_vieux = vt && vt.founded; out.r19_typedFounded = g('WINE_PRODUCERS').filter((p) => p.founded && typeof p.founded === 'object').length + marks.filter((c) => typeof (val(c.producer) || {}).founded === 'object').length;
const OURS = /\b[Oo]ur\b|by the glass|\b(one|two|three|four|five|six|\d+) bottles?\b/;
out.r20_marks = marks.filter((c) => OURS.test(said(c))).length;
const lef = marks.find((c) => c.id === 'c-g2w2fpac');
out.r20_leflaiveMark = lef ? OURS.test(said(lef)) : 'absent';
out.r20_leflaiveList = OURS.test(strings(list.producers['domaine-leflaive']).join(' '));
const noGrape = wines.filter((w) => !(w.grapes || []).length);
out.r21_noGrape = noGrape.length;
out.r21_noGrapeByGlass = noGrape.filter((w) => w.glass || /glass/i.test(w.section)).length;
out.r21_lambruscoMarani = Object.keys(g('GRAPE_TABLE_ALIASES')).includes('lambrusco marani');

const bodies = {
	packMarks: marks.map(said),
	packWines: house.wines.map((w) => strings([val(w.lines), val(w.profile), val(w.why), val(w.parts), val(w.guest), w.kept]).join(' ')),
	listProducers: prods.map((p) => `${p.line || ''} ${p.tell || ''}`),
	listPlaces: places.map((p) => p.line || ''),
	library: g('WINE_PRODUCERS').map((p) => strings(p).join(' ')),
	regions: regions.map((r) => strings(r).join(' ')),
	intro: ['INTRO_QUESTIONS'], advanced: ['ADV_QUESTIONS'], master: ['MASTER_QUESTIONS'],
};
for (const k of ['intro', 'advanced', 'master']) {
	const q = g(bodies[k][0]) || [];
	bodies[k] = q.map((x) => strings(x).join(' '));
	out['rows_' + k] = q.length;
}
const ROLE = /\b([Ww]inemaker|[Oo]wner|[Oo]enologist|[Cc]hef de cave|[Cc]ellar [Mm]aster|[Cc]ritic|[Pp]roprietor|run by|led by|made by|managed by)\s+(?!the\b)\p{Lu}[\p{L}'\u2019]+ \p{Lu}[\p{L}'\u2019]+/u;
const SUP = /\b(finest|greatest|most (famous|celebrated|prestigious|legendary|admired|coveted|sought[ -]after|iconic|elegant|revered|respected|acclaimed)|legendary|iconic|unrivalled|unmatched|world[ -]class|magnificent|superb|the best (producer|estate|house|wine|vineyard)s?)\b/gi;
for (const [k, list_] of Object.entries(bodies)) {
	out['r30_' + k] = list_.filter((s) => ROLE.test(s)).length;
	const hits = list_.map((s) => (s.match(SUP) || []).length);
	out['r31_' + k] = `${hits.filter(Boolean).length}/${hits.reduce((a, b) => a + b, 0)}`;
}

/* 33 */
const says = [];
const pair = (term, say) => { if (typeof term === 'string' && typeof say === 'string' && say) says.push([term, say]); };
for (const k of ['wines', 'dishes', 'cocktails']) for (const x of house[k]) pair(x.name, val(x.say));
for (const x of house.lexicon) pair(x.term, val(x.say));
for (const f of flags) { pair(f.producer, f.say); pair(f.wine && f.wine.name, f.wine && f.wine.say); }
for (const h of champ) pair(h.house, h.say);
for (const x of grapes) pair(x.name, x.say);
const words = new Map();
for (const [term, say] of says) {
	const t = term.split(/\s+/); const s = say.split(/\s+/);
	if (t.length !== s.length) continue;
	t.forEach((w, i) => {
		const key = w.replace(/[^\p{L}'\u2019]/gu, '').toLowerCase();
		if (key.length < 4) return;
		if (!words.has(key)) words.set(key, new Set());
		words.get(key).add(s[i].replace(/[^\p{L}]/gu, '').toLowerCase());
	});
}
out.r33_pairs = says.length; out.r33_conflicts = [...words].filter(([, v]) => v.size > 1).length;
out.r33_sample = [...words].filter(([, v]) => v.size > 1).map(([k]) => k).join(' ');
out.r34_stem = g('MASTER_QUESTIONS').some((q) => q.id === 'm-web6mt5j' && /cult biodynamic estate/.test(q.q));

/* the four keys: what a served wine's own words state */
const KEY = {
	sweetness: /\b(bone[ -]dry|dry|off[ -]dry|sweet|sweetness|medium[ -]sweet|demi[ -]sec|brut|doux)\b/i,
	body: /\b((light|medium|full)[ -]bod(y|ied)|body|bodied)\b/i,
	bodyLoose: /\b(body|bodied|light|medium|full|rich|weight|weighty|heavy)\b/i,
	oak: /\b(oak|oaked|oaky|unoaked|barrels?|barriques?|casks?|foudres?|steel)\b/i,
	fizz: /\b(sparkling|bubbles?|mousse|fizz|fizzy|bead|still|p[e\u00e9]tillant|frizzante|cr[e\u00e9]mant|champagne)\b/i,
};
const own = wines.map((w) => strings([val(w.profile), w.style, val(w.why), val(w.lines)]).join(' '));
for (const [k, re] of Object.entries(KEY)) out['key_' + k] = own.filter((s) => re.test(s)).length;
out.key_allFour = own.filter((s) => ['sweetness', 'body', 'oak', 'fizz'].every((k) => KEY[k].test(s))).length;
out.key_packField = house.wines.filter((w) => w.keys).length;

for (const [k, v] of Object.entries(out)) console.log(`${k}: ${v}`);
