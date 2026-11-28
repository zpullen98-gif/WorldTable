#!/usr/bin/env node
/* The date on the floor cards' service notes: the second cut of 28 November 2026.

   A floor bottle's service note opens with where the list prints it: "Bin 1926 on the Binwise list read
   3 October 2026, 375 ml half-bottle, $450." The list was read again on 28 November 2026, and the app is
   to match the list in hand, so the date moves to that list's wherever the sentence is provably still
   true. This tool is the proof and the writer of the entries, and it changes nothing itself: it reads the
   built house and the catalogue of 28 November (research/winelist-2026-11-28.json) and, for every served
   bottle card (a card filed under a Past section keeps the date it was last printed), holds:

   1. the opening sentence is one of the three forms a floor card is written in, and its bin, its size and
      its price are the card's own bin, size and bottle price;
   2. the catalogue of 28 November prints that bottle: an entry off the glass page with the card's bin,
      vintage and size (the rule build-winelist.mjs files a card under, cardHits), and every such entry
      prints the price the note quotes and is this card's wine: it is printed under the same name at the
      same bin, vintage, size and price on the catalogue of 3 October, the list the note was written
      from, or it carries the card's producer (whole, or a word of five letters or more that is not a
      word any estate may bear);
   3. every other sentence of the note is either the pack's own (the dish it is tiered for, how to handle
      the bottle, what a menu page prints) or a further claim about the list that is named below with its
      own check against the same catalogue. A sentence this tool does not know leaves the card as it is.

   A card that passes takes one appended entry, a replace of the date alone in its service note, sourced to
   the catalogue row. A card that fails is listed with its reason and left for a person.

   Usage: node nov28-redate.mjs                    the proof: how many pass, and every card left with its reason
          node nov28-redate.mjs --house <file>     read another built house (a staged dry build's)
          node nov28-redate.mjs --write            also write nov28-redate.overrides.json beside this file
   Then:  node tools/house/build-brennans.mjs --staging nov28-redate
   Once the entries are merged and the house rebuilt, a run finds nothing to move and proves the cards that
   carry the new date by the same rule. Exits 1 when a card that carries the new date fails the proof. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardHits, foldName, foldSize, GLASS_SECTION } from '../../build-winelist.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BRENNANS = path.resolve(HERE, '..');
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const REL = (f) => path.relative(ROOT, f);
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log('node nov28-redate.mjs [--house <file>] [--write]  the proof and the entries that move the floor cards to the date of the list of 28 November 2026; see the head of the file'); process.exit(0); }
const WRITE = args.includes('--write');
const houseAt = args.indexOf('--house');
const HOUSE = houseAt >= 0 ? path.resolve(args[houseAt + 1] || '') : path.join(BRENNANS, 'house.json');
const CATALOGUE = path.join(BRENNANS, 'research', 'winelist-2026-11-28.json');
const BEFORE = path.join(BRENNANS, 'research', 'winelist-2026-10-03.json');
const OUT = path.join(HERE, 'nov28-redate.overrides.json');
const OLD = '3 October 2026';
const NEW = '28 November 2026';
const PAGE = 'binwise-wine-list-2026-11-28.txt';

const house = JSON.parse(fs.readFileSync(HOUSE, 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(CATALOGUE, 'utf8'));
if (catalogue.readOn !== '2026-11-28') { console.error(`nov28-redate: ${REL(CATALOGUE)} was read on ${catalogue.readOn}, not 2026-11-28`); process.exit(1); }
const entries = catalogue.entries;
const before = JSON.parse(fs.readFileSync(BEFORE, 'utf8'));
if (before.readOn !== '2026-10-03') { console.error(`nov28-redate: ${REL(BEFORE)} was read on ${before.readOn}, not 2026-10-03`); process.exit(1); }
/* The words an estate's name shares with any other: no proof that an entry is the card's wine. */
const COMMON = new Set(['domaine', 'chateau', 'bodega', 'bodegas', 'cellars', 'cellar', 'vineyards', 'vineyard', 'estate', 'estates', 'family', 'famille', 'wines', 'winery', 'weingut', 'tenuta', 'cantina', 'maison', 'champagne', 'fattoria', 'azienda', 'agricola', 'quinta', 'vignobles']);
const isPast = (w) => /^Past /.test(String(w.section || '').trim());

/* The three forms of the opening sentence, each with the date in its place. */
const FORMS = (date) => [
	{ re: new RegExp(`^Bin (\\d+) on the Binwise list read ${date}, ([^,$]+), \\$([\\d,]+)\\.(?: |$)`), bin: 1, size: 2, price: 3, from: `on the Binwise list read ${OLD}`, to: `on the Binwise list read ${NEW}` },
	{ re: new RegExp(`^On the Binwise bottle list of ${date}: bin (\\d+), ([^,$]+), \\$([\\d,]+)\\.(?: |$)`), bin: 1, size: 2, price: 3, from: `On the Binwise bottle list of ${OLD}`, to: `On the Binwise bottle list of ${NEW}` },
	{ re: new RegExp(`^No bin printed on the Binwise list read ${date}, ([^,$]+), \\$([\\d,]+)\\.(?: |$)`), bin: 0, size: 1, price: 2, from: `on the Binwise list read ${OLD}`, to: `on the Binwise list read ${NEW}` }
];
const lead = (note, date) => {
	for (const f of FORMS(date)) { const m = note.match(f.re); if (m) return { form: f, bin: f.bin ? m[f.bin] : '', size: m[f.size], price: Number(m[f.price].replace(/,/g, '')), rest: note.slice(m[0].length) }; }
	return null;
};
/* "375 ml half-bottle" and "1.5 L magnum" are the size the card and the catalogue write as 375ml and 1.5L. */
const sizeOf = (text) => { const m = foldSize(text).match(/^\d+(?:\.\d+)?(?:ml|l)/); return m ? m[0] : ''; };
const money = (s) => Number(String(s || '').replace(/[$,]/g, ''));

/* The further claims a note makes about the list, each with its check: x.rows are the card's own entries
   on the catalogue of 28 November, x.all every entry of it. */
const named = (re, more = () => true) => (x) => x.all.some((e) => re.test(e.name) && more(e, x));
const CLAIMS = [
	['Filed under Rosé on Binwise; the paste prints no separate vintage beyond Lot 2024.', (x) => x.rows.every((r) => r.section === 'Rosé' && /"Lot 2024"/.test(r.name) && r.vintage === '2024')],
	['Filed under Rosé on Binwise.', (x) => x.rows.every((r) => r.section === 'Rosé')],
	['The paste prints the name with one opening quote mark only.', (x) => x.rows.every((r) => r.name.split('"').length === 2)],
	['Not to be confused with the still Huet Vouvray bottles on the list.', named(/^Domaine Huet .*Vouvray Sec/)],
	['The Ferrari Brut half-bottle is a different wine.', named(/^Ferrari Brut Trento/, (e) => e.size === '375ml')],
	['The Ferrari Rosé is a different wine in a full bottle.', named(/^Ferrari Rosé Brut/, (e) => e.size === '750ml')],
	['The list also carries the Réserve in a 6 liter Methuselah and a 15 liter Nebuchadnezzar.', (x) => ['6L', '15L'].every((s) => named(/^Billecart-Salmon "Réserve" Brut/, (e) => e.size === s)(x)) && !named(/^Billecart-Salmon "Réserve" Brut/, (e) => !['750ml', '6L', '15L'].includes(e.size))(x)],
	['The same wine is the house Champagne by the glass; the glass is $30 on the Binwise list of 28 November 2026 and on the menus.', named(/^Brennan's Essential by Piper-Heidsieck Extra Brut/, (e) => e.section === GLASS_SECTION && e.price === 30)],
	['The bottle is printed without a bin in the Grande Marques section.', (x) => x.rows.every((r) => r.bin === '' && r.group === 'Grande Marques')],
	['The list prints the disgorgement date as 10.16.23.', (x) => x.rows.every((r) => r.disgorged === '10.16.23')],
	['The glass on Coravin is printed as Rare Brut 2012 on Binwise and 2013 Rare Millésime on the current menu (a dispute); this bottle is the 2013.', (x) => named(/^Rare Brut 2012 /, (e) => e.section === GLASS_SECTION && e.coravin === true)(x) && x.rows.every((r) => r.vintage === '2013')],
	['The list prints it as Dom Pérignon " P2" Brut.', (x) => x.rows.every((r) => r.name === 'Dom Pérignon " P2" Brut')],
	['The paste prints bin 32852 for this half and again for the Louis Michel Montmains half: confirm the bin with the sommelier.', (x) => x.rows.every((r) => r.bin === '32852') && named(/^Domaine Louis Michel "Montmains"/, (e) => e.bin === '32852' && e.size === '375ml')(x)],
	['The paste prints bin 32852 for this half and again for the Matrot half: confirm the bin with the sommelier.', (x) => x.rows.every((r) => r.bin === '32852') && named(/^Thierry & Pascale Matrot/, (e) => e.bin === '32852' && e.size === '375ml')(x)],
	['The list also carries the 2024 in a full bottle.', named(/^Domaine Huet "Le Haut Lieu" Vouvray Sec/, (e) => e.vintage === '2024' && e.size === '750ml')],
	['The list also carries the 2019 in a half-bottle.', named(/^Domaine Huet "Le Haut Lieu" Vouvray Sec/, (e) => e.vintage === '2019' && e.size === '375ml')],
	['Printed under Dessert Wines, United States.', (x) => x.rows.every((r) => r.section === 'Dessert Wines' && r.group === 'United States')],
	['The paste spells the bodega Cigarerra; the label reads La Cigarrera.', (x) => x.rows.every((r) => /^La Cigarerra /.test(r.name))],
	['The paste spells it Suduirant; the château is Suduiraut.', (x) => x.rows.every((r) => /^Château Suduirant /.test(r.name))],
	['The list prints it as 1er Grand Cru Classé B.', (x) => x.rows.every((r) => / 1er Grand Cru Classé B/.test(r.name))],
	['The list also carries the 2016 half at the same price.', (x) => named(/^Château d'Yquem Sauternes/, (e, y) => e.vintage === '2016' && e.size === '375ml' && e.price === y.price)(x)],
	['The list also carries the 2015 half at the same price.', (x) => named(/^Château d'Yquem Sauternes/, (e, y) => e.vintage === '2015' && e.size === '375ml' && e.price === y.price)(x)],
	['The list prints GKA, for Goldkapsel Auslese.', (x) => x.rows.every((r) => / GKA /.test(r.name))],
	['The paste prints Domaine L’Ecu.', (x) => x.rows.every((r) => /^Domaine L'Ecu /.test(r.name))],
	['The paste prints Monnières-St. Fiacre.', (x) => x.rows.every((r) => /"Monnières-St\. Fiacre ?"/.test(r.name))],
	['The paste prints Gai’a.', (x) => x.rows.every((r) => /^Gai'a /.test(r.name))],
	['Vin Jaune is traditionally bottled in a 62 cl clavelin; the catalog records 750ml, so confirm the bottle size with the sommelier.', (x) => x.rows.every((r) => r.size === '750ml')],
	['Printed under France, Other White, Bordeaux: this is the white.', (x) => x.rows.every((r) => r.section === 'France ~ Other ~ White' && r.group === 'Bordeaux')],
	['Printed under Selections Under $100, Sauvignon Blanc.', (x) => x.rows.some((r) => r.section === 'Selections Under $100' && r.group === 'Sauvignon Blanc')],
	['Printed under Selections Under $100, Pinot Noir, as “La Fussière” Maranges; the Burgundy pages print two other growers’ La Fussière.', (x) => x.rows.some((r) => r.section === 'Selections Under $100' && r.group === 'Pinot Noir' && /"La Fussière" Maranges/.test(r.name))
		&& new Set(x.all.filter((e) => /La Fussière/.test(e.name) && /^France ~ Burgundy/.test(e.section) && !x.rows.includes(e)).map((e) => foldName(e.name).split(' la fussiere')[0])).size === 2]
];
/* The sentences that are the pack's own and say nothing the list's date could make false: the dish a bottle
   is tiered for, the handling of the bottle, what a menu page or a tasting pours, and the close. */
const OWN = [
	/^Confirm at lineup that it is in stock\.$/,
	/^Confirm at lineup that it is in the cellar tonight; anything the label or the sommelier says about allergens goes to the sommelier\.$/,
	/^(?:A first pick for|The (?:value|sweet spot|celebration) tier for|The half-bottle for|A half-bottle to suggest with) [^.]+(?: \(lunch\))?\.$/,
	/^[A-Z][^.;]*; no dish tier\.$/,
	/^For the [^.]+\.$/,
	/^It is sweet: not the Imperial Rosé Brut poured at Bubbles\.$/,
	/^The Birthday Bubbles list pours the same wine in magnum at \$450\.$/,
	/^The Birthday Bubbles list pours the Grande Cuvée in a half-bottle at \$305\.00\.$/,
	/^The opaque bottle hides the fill level and the wine’s color\.$/,
	/^Keep the clear bottle out of the light\.$/,
	/^Opens slowly in the glass\.$/,
	/^The breakfast tasting itself pours 4 oz of Domaine de Châteaumar Cuvée Vincent Côtes du Rhône with the filet\.$/,
	/^The dinner tasting itself pours its own five wines, a Domaine Weinbach Sylvaner at the second course\.$/,
	/^Vintage Port throws sediment: stand it upright and decant or pour slowly\.$/,
	/^It may throw sediment\.$/,
	/^Decant off sediment\.$/,
	/^Order ahead: it needs hours to chill and two people to pour\.$/,
	/^Not the Fichet Château London Mâcon-Igé the dinner tasting poured until November 2026\.$/,
	/^The glass poured by Coravin until November 2026 was the 2022; this bottle is the 2021\.$/,
	/^The price reflects the name, not the appellation\.$/,
	/^Young Raveneau can be tight; ask the sommelier about decanting\.$/,
	/^Serve barely chilled; the sommelier leads\.$/,
	/^Its sweetness level is a lineup question\.$/
];

function prove(w, date) {
	const note = String(w.serviceNote || '');
	const l = lead(note, date);
	if (!l) return { why: 'its note does not open in one of the three forms' };
	if (l.bin !== String(w.bin || '')) return { why: `the note quotes bin ${l.bin || '(none)'} and the card carries ${w.bin || '(none)'}` };
	if (sizeOf(l.size) !== foldSize(w.size)) return { why: `the note quotes ${l.size} and the card carries ${w.size}` };
	if (l.price !== money(w.bottle)) return { why: `the note quotes $${l.price} and the card carries ${w.bottle}` };
	const maker = foldName(w.producer);
	const rows = cardHits(w, entries).filter((e) => e.section !== GLASS_SECTION);
	if (!rows.length) return { why: `the list of ${NEW} prints no entry at bin ${w.bin || '(none)'}, ${w.vintage}, ${w.size}` };
	const was = cardHits(w, before.entries).filter((e) => e.section !== GLASS_SECTION);
	const words = maker.split(' ').filter((t) => t.length >= 5 && !COMMON.has(t));
	const mine = (e) => was.some((o) => o.name === e.name && o.price === e.price)
		|| (maker !== '' && (' ' + foldName(e.name) + ' ').includes(' ' + maker + ' '))
		|| words.some((t) => (' ' + foldName(e.name) + ' ').includes(' ' + t + ' '));
	const strangers = rows.filter((e) => !mine(e));
	if (strangers.length) return { why: `bin ${w.bin || '(none)'} at ${w.vintage}, ${w.size} is printed for an entry this tool cannot tie to the card (${strangers.map((e) => 'n=' + e.n + ' ' + e.name).join('; ')})` };
	const off = rows.filter((e) => e.priceIs !== 'bottle' || e.price !== l.price);
	if (off.length) return { why: `the list of ${NEW} prints ${off.map((e) => '$' + e.price + ' (n=' + e.n + ')').join(', ')} and the note quotes $${l.price}` };
	let rest = l.rest;
	const x = { rows, all: entries, price: l.price };
	for (const [text, ok] of CLAIMS) {
		if (!rest.includes(text)) continue;
		if (!ok(x)) return { why: `the list of ${NEW} does not bear out: ${text}` };
		rest = rest.split(text).join(' ');
	}
	for (const s of rest.split(/(?<=\.)\s+/).map((t) => t.trim()).filter(Boolean)) if (!OWN.some((re) => re.test(s))) return { why: `a sentence this tool holds no proof for: ${s}` };
	return { l, rows };
}

const cards = house.wines.filter((w) => w.list === 'bottle');
const served = cards.filter((w) => !isPast(w));
const pastDated = cards.filter((w) => isPast(w) && String(w.serviceNote || '').includes(OLD));
const moved = [];
const left = [];
const holds = [];
const broken = [];
for (const w of served) {
	const note = String(w.serviceNote || '');
	if (lead(note, NEW)) { const p = prove(w, NEW); if (p.why) broken.push({ w, why: p.why }); else holds.push(w); continue; }
	if (!lead(note, OLD)) { if (note.includes(OLD)) left.push({ w, why: 'its note names the older list outside the opening sentence' }); continue; }
	const p = prove(w, OLD);
	if (p.why) { left.push({ w, why: p.why }); continue; }
	const r = p.rows[0];
	moved.push({
		target: 'wine:' + w.name, field: 'serviceNote', op: 'replace', value: { from: p.l.form.from, to: p.l.form.to },
		reason: `The Binwise list of ${NEW} prints this bottle as the note quotes it, the same bin, size, vintage and price as on ${OLD}, so the note takes the date of the list in hand (proved by _staging/nov28-redate.mjs)`,
		source: `research/winelist-2026-11-28.json ${p.rows.map((e) => 'n=' + e.n).join(' and ')} (page:${PAGE} line ${r.line}: ${r.bin ? 'bin ' + r.bin : 'no bin'}, ${r.vintage}, ${r.size}, ${r.price})`
	});
}
console.log(`nov28-redate: ${REL(HOUSE)}: ${cards.length} bottle cards, ${served.length} served and ${cards.filter(isPast).length} past (${pastDated.length} past card(s) keep ${OLD}, the list that last printed them)`);
console.log(`nov28-redate: ${holds.length} served card(s) already carry ${NEW} in the opening sentence and hold to the catalogue of that day`);
console.log(`nov28-redate: ${moved.length} served card(s) carry ${OLD} and are proved on the catalogue of ${NEW}: each takes the new date`);
console.log(`nov28-redate: ${left.length} served card(s) carry ${OLD} and are left${left.length ? ':' : ''}`);
for (const x of left) console.log(`nov28-redate:   LEFT ${x.w.name}: ${x.why}`);
for (const x of broken) console.error(`nov28-redate:   FAILS ${x.w.name} carries ${NEW} and ${x.why}`);
if (broken.length) { console.error(`nov28-redate: ${broken.length} card(s) carry the new date and fail the proof; nothing written`); process.exit(1); }
if (WRITE) {
	if (!moved.length) { console.log('nov28-redate: nothing to write, no card is left to move'); process.exit(0); }
	fs.writeFileSync(OUT, JSON.stringify({ entries: moved }, null, 2) + '\n');
	console.log(`nov28-redate: ${REL(OUT)} written: ${moved.length} entries`);
}
