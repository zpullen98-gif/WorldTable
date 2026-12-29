#!/usr/bin/env node
/* The base edits chunk dec29-house needs that no staged entry can carry: the components are fragments.

   The menus read on 29 December 2026 print the Crawfish Meat Pies again (so the components that called
   them past say they are served), print the Jadot Meursault-Genevrieres 2007 by Coravin in place of Les
   Pucelles 2008 (so the components that sell Les Pucelles as tonight's glass tell it as past and take the
   new wine, with one new vineyard component), and print a Uganda single origin (linked to the two coffee
   components). The integrator runs this once, at the merge, before the build.

   Usage: node dec29-house.base-edits.mjs             what would change, and whether every anchor is found
          node dec29-house.base-edits.mjs --apply     make the edits (each once; a second run changes nothing)
          --dir <d>  edit a copy of the components in <d>, for a dry build with --components <d>
   Then:  node tools/house/build-brennans.mjs --staging xmas-past,dec29-house
   Exits 1 when an anchor is missing, naming it, and writes nothing in that case. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BRENNANS = path.resolve(HERE, '..');
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const REL = (f) => path.relative(ROOT, f);
if (process.argv.includes('--help')) { console.log('node dec29-house.base-edits.mjs [--apply] [--dir <components copy>]  the base edits of chunk dec29-house; see the head of the file'); process.exit(0); }
const APPLY = process.argv.includes('--apply');
const DIR_AT = process.argv.indexOf('--dir');
const OLD = 'Louis Jadot ‘Les Pucelles’ Puligny-Montrachet Premier Cru 2008 (Coravin)';
const NEW = 'Louis Jadot Meursault-Genevrières Premier Cru 2007 (Coravin)';
const C = (key, at, from, to) => ({ list: 'components', key, at, from, to });
const P = (key, at, from, to) => ({ list: 'producers', key, at, from, to });
const I = (key, item) => ({ list: 'components', key, at: 'items', push: item });
const EDITS = [
	C('remoulade-chive', 'explain', 'On the Crawfish Meat Pies at the Roost, now a past dish, it was a chive rémoulade,', 'On the Crawfish Meat Pies at the Roost it is a chive rémoulade,'),
	C('remoulade-chive', 'card.back', 'a chive rémoulade came with the Crawfish Meat Pies at the Roost, now a past dish.', 'a chive rémoulade comes with the Crawfish Meat Pies at the Roost.'),
	C('crawfish', 'explain', 'At the Roost they filled the Crawfish Meat Pies, now a past dish, served with a chive rémoulade, the most Louisiana snack on the Bubbles list in its day, at $16.', 'At the Roost they fill the Crawfish Meat Pies, served with a chive rémoulade, the most Louisiana snack on the Bubbles list, at $16.'),
	C('crawfish', 'card.back', 'Their sweet tails filled our Crawfish Meat Pies, now a past dish.', 'Their sweet tails fill our Crawfish Meat Pies.'),
	P('crawfish', 'producer.history', 'On the Roost menu the Crawfish Meat Pies, now a past dish, came with a chive rémoulade.', 'On the Roost menu the Crawfish Meat Pies come with a chive rémoulade.'),
	P('crawfish', 'producer.history', 'so whether the tail meat in them was Louisiana crawfish was never confirmed', 'so whether the tail meat in them is Louisiana crawfish is not confirmed'),
	P('crawfish', 'producer.notes.0', 'The menu printed Crawfish Meat Pies, now a past dish, not Louisiana crawfish;', 'The menu prints Crawfish Meat Pies, not Louisiana crawfish;'),
	P('crawfish', 'producer.askKitchen.0', 'Was the crawfish tail meat in the Crawfish Meat Pies, now a past dish, from Louisiana, and was it farmed or wild?', 'Is the crawfish tail meat in the Crawfish Meat Pies from Louisiana, and is it farmed or wild?'),
	C('louisiana-meat-pie', 'explain', "The Roost's Crawfish Meat Pies, now a past dish, followed that tradition, with a chive rémoulade for dipping, while they were on the Bubbles list. Until November 2026 they were offered to visitors who wanted a local taste in the courtyard; they are no longer made, so do not offer them to a guest.", "The Roost's Crawfish Meat Pies follow that tradition, with a chive rémoulade for dipping. Offer them to visitors who want a local taste in the courtyard. They were off the Bubbles menu in November and early December 2026."),
	C('louisiana-meat-pie', 'card.back', 'our Crawfish Meat Pies, now a past dish, followed that tradition.', 'our Crawfish Meat Pies follow that tradition.'),
	C('chives', 'explain', 'as they flavoured the chive rémoulade of the Crawfish Meat Pies, now a past dish.', 'as they flavour the chive rémoulade of the Crawfish Meat Pies.'),
	C('chives', 'card.back', 'in the chive cream on the Fried Pickles; the chive rémoulade of the past Crawfish Meat Pies is gone.', 'in the chive cream on the Fried Pickles and the chive rémoulade with the Crawfish Meat Pies.'),
	C('mustard', 'explain', 'The chive rémoulade on the Crawfish Meat Pies, now a past dish, carried it too, French or Creole.', 'The Crawfish Meat Pies’ chive rémoulade may carry it too.'),
	C('mustard', 'card.back', 'on the Poussin à la Moutarde; the chive rémoulade of the past Crawfish Meat Pies is gone.', 'on the Poussin à la Moutarde.'),
	C('mayonnaise', 'card.back', 'The chive rémoulade of the past Crawfish Meat Pies is gone.', 'Whether the chive rémoulade with the Crawfish Meat Pies is mayonnaise based is not printed.'),
	C('short-pastry', 'explain', "and the Roost's past Crawfish Meat Pies printed crawfish and a chive rémoulade,", "and the Roost's Crawfish Meat Pies print crawfish and a chive rémoulade,"),
	C('short-pastry', 'card.back', 'It wrapped the Crawfish Meat Pies, now a past dish; whether ours were fried or baked was a question for the chef.', 'It is the pastry of the meat pie; whether our Crawfish Meat Pies are fried or baked is a question for the chef.'),
	C('cellar-ferrari', 'producer.history', 'as it was until November 2026 for the past Crawfish Meat Pies.', 'and it goes with the Crawfish Meat Pies.'),
	C('wine-grape-chardonnay', 'explain', 'the Jadot Les Pucelles by Coravin,', 'the Jadot Meursault-Genevrières by Coravin,'),
	C('wine-region-meursault', 'explain', "and Leflaive's Sous le Dos d'Ane.", "and Leflaive's Sous le Dos d'Ane, and by the glass through Coravin the Jadot Genevrières 2007."),
	C('wine-coravin', 'explain', 'So a bottle such as the Louis Jadot Les Pucelles can be poured', 'So a bottle such as the Louis Jadot Meursault-Genevrières can be poured'),
	C('wine-story-jadot', 'explain', 'Three of our wines carry the Bacchus head: Les Pucelles 2008, a premier cru Puligny-Montrachet poured by Coravin, and', 'Our pours carry the Bacchus head: Meursault-Genevrières 2007, a premier cru Meursault poured by Coravin (Les Pucelles 2008 until December 2026), and'),
	C('wine-story-jadot', 'card.back', 'its Les Pucelles 2008 is our white Burgundy by Coravin.', 'its Meursault-Genevrières 2007 is our white Burgundy by Coravin.'),
	P('wine-story-jadot', 'producer.history', 'We pour three: Les Pucelles 2008, a premier cru Puligny-Montrachet, by Coravin, and', 'We pour Meursault-Genevrières 2007, a premier cru Meursault, by Coravin (Les Pucelles 2008 until December 2026), and'),
	P('wine-story-jadot', 'producer.notes.0', 'Les Pucelles is poo-SELL.', 'Genevrières is zhuh-nuh-vree-AIR.'),
	P('wine-story-jadot', 'producer.sayIt', 'Les Pucelles is its Puligny-Montrachet premier cru.', 'Genevrières is its Meursault premier cru.'),
	C('wine-story-by-the-glass', 'explain', 'the Louis Jadot Les Pucelles and the Domaine', 'the Louis Jadot Meursault-Genevrières and the Domaine'),
	C('wine-story-by-the-glass', 'card.back', 'The Jadot Les Pucelles, the de Courcel Pommard', 'The Jadot Meursault-Genevrières, the de Courcel Pommard'),
	C('wine-vineyard-les-pucelles', 'explain', 'Ours is the 2008 from', 'Ours, poured by the glass until December 2026, was the 2008 from'),
	C('wine-vineyard-les-pucelles', 'explain', 'vibrant, rich and lush, and we pour it by Coravin.', 'vibrant, rich and lush, poured by Coravin. It has left the glass list.'),
	C('wine-vineyard-les-pucelles', 'card.back', "ours is Louis Jadot's 2008, lemon cream pie and vanilla, poured by Coravin.", "our past glass was Louis Jadot's 2008, lemon cream pie and vanilla, poured by Coravin until December 2026."),
	/* Christmas Eve 2026 filed as past (chunk xmas-past): its plates told in the past tense. */
	C('gougere-burgundy-cheese-puff', 'explain', 'On our Christmas Eve Menu the White Cheddar Gougères are made with white cheddar and come with foie gras mousse and pickled pear.', 'On the past Christmas Eve 2026 menu the White Cheddar Gougères were made with white cheddar and came with foie gras mousse and pickled pear.'),
	C('foie-gras-mousse', 'explain', 'On the White Cheddar Gougères the page prints a foie gras mousse with the puffs and pickled pear.', 'On the past White Cheddar Gougères of Christmas Eve 2026 the page printed a foie gras mousse with the puffs and pickled pear.'),
	C('pickled-pear', 'explain', 'On the White Cheddar Gougères the page prints pickled pear beside the foie gras mousse.', 'On the past White Cheddar Gougères of Christmas Eve 2026 the page printed pickled pear beside the foie gras mousse.'),
	C('sauce-gribiche-cooked-yolk', 'explain', 'On our Christmas Eve Menu it comes with the Crab and Avocado Salad.', 'On our past Christmas Eve 2026 menu it came with the Crab and Avocado Salad.'),
	C('avocado-alligator-pear', 'explain', 'On the Crab and Avocado Salad the page prints the avocado with the crab.', 'On the past Crab and Avocado Salad of Christmas Eve 2026 the page printed the avocado with the crab.'),
	C('frisee-curly-endive', 'explain', 'On the Crab and Avocado Salad its gentle bitterness lifts', 'On the past Crab and Avocado Salad of Christmas Eve 2026 its gentle bitterness lifted'),
	C('waldorf-salad-of-1896', 'explain', 'On our Christmas Eve Menu the Endive Waldorf Salad prints all four with endive.', 'On our past Christmas Eve 2026 menu the Endive Waldorf Salad printed all four with endive.'),
	C('walnuts-in-the-waldorf', 'explain', 'On the Endive Waldorf Salad the walnuts give', 'On the past Endive Waldorf Salad of Christmas Eve 2026 the walnuts gave'),
	C('apple-and-browning', 'explain', 'On the Endive Waldorf Salad the apple brings sweetness and crunch, and its sugar is why the wine wants some fruit of its own.', 'On the past Endive Waldorf Salad of Christmas Eve 2026 the apple brought sweetness and crunch, and its sugar was why the wine wanted some fruit of its own.'),
	C('risotto-stirred-rice', 'explain', 'Which rice, which broth and how the Sunchoke Risotto is finished are for lineup.', 'Which rice, which broth and how the past Sunchoke Risotto of Christmas Eve 2026 was finished were never printed.'),
	C('king-trumpet-mushroom', 'explain', 'How the kitchen cuts and roasts the king trumpets on the Sunchoke Risotto is for lineup.', 'How the kitchen cut and roasted the king trumpets on the past Sunchoke Risotto of Christmas Eve 2026 was never printed.'),
	C('cassoulet-languedoc-bean-bake', 'explain', 'Cassoulet is the slow baked dish', 'Cassoulet, a past Christmas Eve 2026 entrée with us, is the slow baked dish'),
	C('cassoulet-languedoc-bean-bake', 'card.front', 'Where does cassoulet come from, and what is it named for?', 'Our past entrée, cassoulet: where is it from, and named for what?'),
	C('cassoulet-languedoc-bean-bake', 'explain', 'On our Christmas Eve Menu the page prints white beans, andouille, a confit duck leg and a roasted duck breast; whether it is baked in a crock under a crust is for lineup.', 'On our past Christmas Eve 2026 menu the page printed white beans, andouille, a confit duck leg and a roasted duck breast; whether it was baked in a crock under a crust was never printed.'),
	C('cassoulet-white-beans-lingot', 'explain', 'White beans are most of a classic cassoulet:', 'White beans are most of a classic cassoulet (our Christmas Eve plate is past):'),
	C('cassoulet-white-beans-lingot', 'card.front', 'Which bean does Castelnaudary use for cassoulet?', 'Which bean does Castelnaudary use for cassoulet, once our Christmas Eve entrée?'),
	C('white-bean-stew', 'explain', 'the idea behind a French cassoulet or a pot of Louisiana beans.', 'the idea behind a French cassoulet (once on our Christmas Eve menu) or a pot of Louisiana beans.'),
	C('feast-of-the-seven-fishes', 'explain', 'The Feast of the Seven Fishes is the meatless Christmas Eve supper', 'The Feast of the Seven Fishes, whose name our past Christmas Eve entrée borrowed, is the meatless Christmas Eve supper'),
	C('feast-of-the-seven-fishes', 'explain', 'Our Christmas Eve Menu borrows the name for one entrée; the page prints', 'Our past Christmas Eve 2026 menu borrowed the name for one entrée; the page printed'),
	C('feast-of-the-seven-fishes', 'card.front', 'Why seven fishes?', 'Why seven fishes, the name our past Christmas Eve entrée borrowed?'),
	C('mont-blanc-the-snowy-peak', 'explain', 'No source describes a pecan Mont Blanc, so how the kitchen builds it is for lineup.', 'No source describes a pecan Mont Blanc, so how the kitchen built our past Christmas Eve one was never printed.'),
	C('gougere-burgundy-cheese-puff', 'explain', 'The page prints no more than that: how the mousse meets the puffs and how many come on the plate are for lineup.', 'The page printed no more than that: how the mousse met the puffs and how many came on the plate were never printed.'),
	C('endive-which-leaf', 'explain', 'The page prints only endive, so which leaf the kitchen uses is for lineup.', 'The past Christmas Eve 2026 page printed only endive, so which leaf the kitchen used was never printed.'),
	C('cassoulet-white-beans-lingot', 'explain', 'Which white bean the kitchen uses, and whether it is dried or canned, is for lineup.', 'Which white bean the kitchen used, and whether it was dried or canned, was never printed.'),
	C('nage-poaching-broth', 'explain', 'How the kitchen builds ours, and what it is finished with, is for lineup.', 'How the kitchen built the nage of our past Christmas Eve 2026 Seven Fishes, and what it was finished with, was never printed.'),
	C('beef-wellington-name-and-layers', 'explain', 'Our page prints only a winter vegetable ragout and a red wine sauce; what is inside the pastry is for lineup.', 'Our past Christmas Eve 2026 page printed only a winter vegetable ragout and a red wine sauce; what was inside the pastry was never printed.'),
	C('ragout-stew-word', 'explain', 'The page prints winter vegetable ragout and names no vegetables; which are on the plate, and what the stew is cooked in, is for lineup.', 'The past Christmas Eve 2026 page printed winter vegetable ragout and named no vegetables, nor what the stew was cooked in.'),
	C('ragout-stew-word', 'explain', 'Tell the guest it is a stew of the season’s vegetables and take the rest to the kitchen before you describe it.', 'It was a stew of the season’s vegetables; no more than that was printed.'),
	C('panettone-milan-christmas-bread', 'explain', 'Our Christmas Eve Menu bakes it into a bread pudding; the page prints only the salted caramel and the vanilla bean ice cream with it.', 'Our past Christmas Eve 2026 menu baked it into a bread pudding; the page printed only the salted caramel and the vanilla bean ice cream with it.'),
	C('salted-caramel-brittany', 'explain', 'How the kitchen makes ours, and whether it is poured at the table, is for lineup.', 'How the kitchen made the one on our past Panettone Bread Pudding, and whether it was poured at the table, was never printed.'),
	C('vanilla-bean-ice-cream', 'explain', 'Whether ours is made in house is for lineup.', 'Whether the one on our past Panettone Bread Pudding was made in house was never printed.'),
	C('mont-blanc-the-snowy-peak', 'explain', 'Ours is made with pecan: the page prints shortbread, pecan cream and a French crémeux.', 'Our past Christmas Eve 2026 one was made with pecan: the page printed shortbread, pecan cream and a French crémeux.'),
	C('shortbread-scottish-biscuit', 'explain', 'The page prints no shape for ours: whether it is a disc, a crumble or a biscuit is for lineup, and so is whether the kitchen bakes it in house.', 'The page printed no shape for the one on our past Pecan Mont Blanc: whether it was a disc, a crumble or a biscuit was never printed, and nor was whether the kitchen baked it in house.'),
	C('pecan-native-nut', 'explain', 'Here the pecan stands where the chestnut would in a classic Mont Blanc; the page prints only pecan cream, so how it is made, whether it is whipped, piped or a smooth paste, is for lineup.', 'On our past Christmas Eve 2026 Mont Blanc the pecan stood where the chestnut would in a classic one; the page printed only pecan cream, so how it was made was never printed.'),
	C('cremeux-creamy-french-cream', 'explain', 'The page prints a French crémeux and no flavour, so do not say it is chocolate; what ours is made with, and whether it is poured, piped or spooned, is for lineup.', 'The past Christmas Eve 2026 page printed a French crémeux with the Pecan Mont Blanc and no flavour, so it should not be remembered as chocolate; what it was made with, and whether it was poured, piped or spooned, was never printed.'),
	C('mulled-wine-from-rome-to-christmas', 'explain', 'Here pears are poached in it; the page prints no wine colour or spice, so those are for lineup.', 'On our past Christmas Eve 2026 menu pears were poached in it; the page printed no wine colour or spice.'),
	C('pears-in-wine-not-belle-helene', 'explain', 'Ours is poached in mulled wine, and the page prints neither the colour of the wine nor the pear, so say only what it prints and ask the kitchen for the rest.', 'Our past Christmas Eve 2026 pears were poached in mulled wine, and the page printed neither the colour of the wine nor the pear.'),
	C('eggnog-anglaise-posset-to-custard', 'explain', 'What flavours ours, whether it is cooked as a custard, and whether it holds spirit, is for lineup, so ask the kitchen before you tell a guest.', 'What flavoured the one with our past Christmas Eve 2026 pears, whether it was cooked as a custard and whether it held spirit were never printed.'),
	C('candied-orange-peel-in-syrup', 'explain', 'Whether ours is made in house, how it is cut and how sweet it is, is for lineup.', 'Whether the one with our past Christmas Eve 2026 pears was made in house, how it was cut and how sweet it was were never printed.'),
	C('cremeux-creamy-french-cream', 'card.back', 'ours has no printed flavour.', 'our past one had no printed flavour.'),
	...['wine-grape-chardonnay', 'wine-region-cote-de-beaune', 'wine-region-meursault', 'wine-burgundy-tiers', 'wine-coravin', 'wine-story-jadot', 'wine-story-by-the-glass'].map((k) => I(k, NEW)),
	I('bar-new-orleans-coffee-story', 'Single Origin ~ Uganda'),
	I('bar-coffee-service', 'Single Origin ~ Uganda')
];
/* The one new component: the vineyard of the new Coravin glass, as Les Pucelles has its own. */
const ADD = {
	key: 'wine-vineyard-genevrieres', kind: 'ingredient', name: 'Genevrières, Meursault Premier Cru', say: 'zhuh-nuh-vree-AIR',
	explain: 'Genevrières is a premier cru vineyard at the southern end of Meursault, on the Côte de Beaune, next to Perrières and Charmes. It is planted to Chardonnay on stony limestone, and its name comes from genévrier, the French for juniper.\n\nPremier cru is the second rank of Burgundy vineyard, under grand cru and above the village wines. Meursault has no grand cru, so its premier crus are its top.\n\nOurs is the 2007 from Maison Louis Jadot of Beaune, aged in oak barrels and poured by Coravin. 2007 was an early harvest with high acidity; the wine is mature now, so taste the open bottle before describing it.',
	card: { front: 'What does the name Genevrières mean, and where is the vineyard?', back: 'Juniper, from genévrier. It is a premier cru at the southern end of Meursault; ours is Louis Jadot’s 2007 by Coravin.' },
	items: [NEW], terms: [],
	sources: ['pages/brennansneworleans-cocktails-2026-12-29.txt', 'https://www.drouhin.com/en_US/wine/meursault-premier-cru-genevrieres/2020', 'https://www.louislatour.com/pdf/fr/meursault-1er-cru-genevrieres-2007-679.pdf', 'https://www.kobrandwineandspirits.com/product/louis_jadot_cote_d_or_burgundies_meursault_genevrieres_premier_cru/']
};
const getAt = (c, at) => at.split('.').reduce((o, k) => (o == null ? o : o[k]), c);
const setAt = (c, at, v) => { const ks = at.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], c)[last] = v; };

const missing = [];
const report = [];
const writes = [];
const said = (file, what, state) => report.push(`${state.padEnd(7)} ${REL(file)}: ${what}`);
function readJson(file) {
	const text = fs.readFileSync(file, 'utf8');
	const data = JSON.parse(text);
	const indent = [2, '\t', 1].find((i) => JSON.stringify(data, null, i) + '\n' === text);
	if (indent === undefined) { missing.push(`${REL(file)}: not in a spelling this tool can write back byte for byte`); return null; }
	return { file, text, data, indent };
}
const COMPONENTS = DIR_AT >= 0 ? path.resolve(process.argv[DIR_AT + 1]) : path.join(BRENNANS, 'components');
for (const f of fs.readdirSync(COMPONENTS).filter((x) => x.endsWith('.json')).sort()) {
	const file = path.join(COMPONENTS, f);
	const j = readJson(file);
	if (!j) continue;
	for (const e of EDITS) {
		const list = Array.isArray(j.data[e.list]) ? j.data[e.list] : [];
		const rec = list.find((x) => (e.list === 'producers' ? x.component : x.key) === e.key);
		if (!rec) continue;
		e.seen = true;
		const cur = getAt(rec, e.at);
		if (e.drop !== undefined) {
			if (!Array.isArray(cur)) { missing.push(`${REL(file)}: ${e.key} has no list ${e.at}`); continue; }
			if (!cur.includes(e.drop)) { said(file, `${e.key} ${e.at}: the answered question is already gone`, 'done'); continue; }
			setAt(rec, e.at, cur.filter((x) => x !== e.drop));
			said(file, `${e.key} ${e.at}: one answered question dropped`, 'pending');
			continue;
		}
		if (e.push !== undefined) {
			if (!Array.isArray(cur)) { missing.push(`${REL(file)}: ${e.key} has no list ${e.at}`); continue; }
			if (cur.includes(e.push)) { said(file, `${e.key} ${e.at} already carries ${e.push}`, 'done'); continue; }
			cur.push(e.push);
			said(file, `${e.key} ${e.at}: one item added`, 'pending');
			continue;
		}
		if (typeof cur !== 'string') { missing.push(`${REL(file)}: ${e.key} has no ${e.at}`); continue; }
		if (cur.includes(e.to)) { said(file, `${e.key} ${e.at} already carries the edit`, 'done'); continue; }
		if (!cur.includes(e.from)) { missing.push(`${REL(file)}: ${e.key} ${e.at} does not contain: ${e.from}`); continue; }
		setAt(rec, e.at, cur.split(e.from).join(e.to));
		said(file, `${e.key} ${e.at}: one passage changed`, 'pending');
	}
	if (f === 'wines.json' && !j.data.components.some((x) => x.key === ADD.key)) {
		j.data.components.push(ADD);
		said(file, `${ADD.key}: one component added`, 'pending');
	}
	const next = JSON.stringify(j.data, null, j.indent) + '\n';
	if (next !== j.text) writes.push([file, next]);
}
for (const e of EDITS) if (!e.seen) missing.push(`${REL(COMPONENTS)}: no ${e.list} record with the key ${e.key}`);
for (const line of report) console.log('dec29-house.base-edits: ' + line);
if (missing.length) { for (const m of missing) console.error('dec29-house.base-edits: MISSING ' + m); console.error('dec29-house.base-edits: nothing written'); process.exit(1); }
if (!writes.length) { console.log('dec29-house.base-edits: nothing to do, every edit is in'); process.exit(0); }
if (!APPLY) { console.log(`dec29-house.base-edits: ${writes.length} file(s) would change; run with --apply to write them`); process.exit(0); }
for (const [file, text] of writes) fs.writeFileSync(file, text);
console.log(`dec29-house.base-edits: ${writes.length} file(s) written: ${writes.map(([f]) => REL(f)).join(', ')}`);
