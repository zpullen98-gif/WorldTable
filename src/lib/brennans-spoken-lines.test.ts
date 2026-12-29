/* The spoken line lint of the tableside standard (December 2026): tools/house/engine.mjs
 * spokenLineProblems, a report over every served wine's timed lines (s10, s20, s45), never a gate.
 * Each code is proved on a wine of its own, said wrongly and then said to the standard; then the
 * shipped pack is read and the 27 pours written to the standard (pours-a and pours-b) carry none,
 * nor do the 40 bottles (bottles-a and bottles-b), nor the 40 of the second batch (bottles-2),
 * nor the 40 of the third (bottles-3), nor the 40 of the fourth (bottles-4), nor the 40 of the fifth
 * (bottles-5), nor the 60 of the sixth (bottles-6). */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PACK = join(ROOT, 'static', 'shared', 'packs', 'brennans-new-orleans.v1.oothouse.json');
type Lint = (house: unknown, isPast?: (r: unknown) => boolean) => string[];
type Counts = (problems: string[]) => Record<string, number>;
const engine = (await import(/* @vite-ignore */ pathToFileURL(join(ROOT, 'tools', 'house', 'engine.mjs')).href)) as {
	spokenLineProblems: Lint;
	spokenLineCounts: Counts;
	dishLineProblems: Lint;
	guestLineProblems: Lint;
	keptProblems: Lint;
	firstPickProblems: Lint;
	componentPastProblems: Lint;
	pastNameProblems: Lint;
	mealProblems: Lint;
	glassDriftProblems: Lint;
	glassTable: (house: unknown) => { key: string; years: Set<string>; prices: Set<string> }[];
	FIRST_PICK_CODES: string[];
	SPOKEN_CODES: string[];
};

/* A line said to the standard: the guest, the name, the glass, the dish and why, the close. */
const GOOD = {
	s10: 'For your oysters, the Argyle: a dry sparkling wine from Oregon, with apple and citrus zest.',
	s20: 'For your oysters, the Argyle, a sparkling wine from Oregon. It is dry: apple and citrus zest. Dry bubbles cut the salt on your plate.',
	s45: 'You have the oysters, so I would pour the Argyle. It is sparkling wine from Oregon, made the Champagne way. It is dry, with apple and citrus zest. Dry bubbles cut the salt. May I bring you a taste?'
};
const wine = (lines: Partial<typeof GOOD>, extra: Record<string, unknown> = {}) => ({
	name: 'Test Wine',
	section: 'Sparkling',
	style: 'Dry sparkling',
	lines: { value: { ...GOOD, ...lines } },
	...extra
});
const house = (wines: unknown[], dishes: unknown[] = []) => ({ wines, dishes, cocktails: [] });
const codes = (h: unknown) => engine.spokenLineProblems(h).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);

describe('the spoken line lint', () => {
	it('names the nine codes and passes a line said to the standard', () => {
		expect(engine.SPOKEN_CODES).toEqual(['degree', 'glass', 'tier-word', 'third-person', 'past-dish', 'age-in-words', 'long-sentence', 'unsaid-sweetness', 'capital-today']);
		expect(engine.spokenLineProblems(house([wine({})]))).toEqual([]);
		expect(engine.spokenLineCounts([])).toEqual(Object.fromEntries(engine.SPOKEN_CODES.map((c) => [c, 0])));
	});

	it('degree: a temperature in a line', () => {
		expect(codes(house([wine({ s45: GOOD.s45 + ' We pour it at 45 to 48°F.' })]))).toContain('degree');
		expect(codes(house([wine({ s45: GOOD.s45 + ' Served cold, a few degrees warmer than the fridge.' })]))).toContain('degree');
	});

	it('glass: the name of a glass', () => {
		expect(codes(house([wine({ s45: GOOD.s45 + ' I pour it in a Burgundy bowl.' })]))).toEqual(['glass']);
		expect(codes(house([wine({ s20: GOOD.s20 + ' Poured in a flute.' })]))).toEqual(['glass']);
		expect(codes(house([wine({ s20: 'For your duck, the Bordeaux: dry, with plum and cedar. I pour you a glass to taste.' })]))).toEqual([]);
	});

	it('tier-word: a house tier word', () => {
		expect(codes(house([wine({ s10: 'For your oysters, the Argyle, our celebration bottle: dry, with apple and citrus zest.' })]))).toEqual(['tier-word']);
		expect(codes(house([wine({ s20: GOOD.s20 + ' It is the first pick.' })]))).toEqual(['tier-word']);
	});

	it('third-person: "the sommelier", or a line that speaks to nobody', () => {
		expect(codes(house([wine({ s45: GOOD.s45.replace('I would pour', 'the sommelier would pour') })]))).toEqual(['third-person']);
		expect(codes(house([wine({ s20: 'The Argyle is a sparkling wine from Oregon. It is dry, with apple and citrus zest, and it suits oysters.' })]))).toEqual(['third-person']);
		/* An s10 carries beats 1, 2 and 4 only; it is read for the sommelier, not for a person. */
		expect(codes(house([wine({ s10: 'The Argyle: a dry sparkling wine from Oregon, with apple and citrus zest.' })]))).toEqual([]);
	});

	it('past-dish: a dish the house no longer serves, named whole; a name a served dish also bears is not read', () => {
		const dishes = [
			{ name: 'Eggs Owen', section: 'Past menu items' },
			{ name: 'Oysters', section: 'Past menu items' },
			{ name: 'Louisiana Oysters', section: 'Starters' }
		];
		expect(codes(house([wine({ s20: GOOD.s20 + ' It is lovely with your Eggs Owen.' })], dishes))).toEqual(['past-dish']);
		expect(codes(house([wine({})], dishes))).toEqual([]);
		/* The engine's isPast, handed in, decides; the fallback reads the same "Past " section. */
		expect(engine.spokenLineProblems(house([wine({ s20: GOOD.s20 + ' With the Eggs Owen.' })], dishes), () => false)).toEqual([]);
	});

	it('past-dish: a bare form of a plate the house no longer prints, until a served plate prints it again', () => {
		const dishes = [{ name: 'Pecan Redfish', section: 'Entrées', description: 'Carrot Emulsion, Braised Chicory, Pecan Chermoula' }];
		expect(codes(house([wine({ s20: GOOD.s20 + ' It meets the pecan bordelaise.' })], dishes))).toEqual(['past-dish']);
		expect(codes(house([wine({ s45: GOOD.s45 + ' With your tostada, too.' })], dishes))).toEqual(['past-dish']);
		const printed = [...dishes, { name: 'Ravioli', section: 'Entrées', description: 'Ricotta, Spinach' }];
		expect(codes(house([wine({ s20: GOOD.s20 + ' It lifts the ricotta.' })], printed))).toEqual([]);
	});

	it("age-in-words: the wine's age said aloud, never the making or the vines", () => {
		for (const said of ['It is ten years old today.', 'At twelve years it sings.', 'With fourteen years it has softened.', 'Twelve years on, it is round.', 'It has eighty years behind it.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual(['age-in-words']);
		}
		for (const said of ['It spends five years on the lees.', 'It rests three years on its lees.', 'It rests three years in cask.', 'The vines are over 50 years old.', 'It ages ten years before release.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual([]);
		}
	});

	it('age-in-words: a number word or a before years or a decade, and years in bottle or old casks', () => {
		for (const said of ['Thirteen years have turned it silky.', 'It has a decade in bottle.', 'It is aged more than a decade.', 'It has well over a decade behind it.', 'It spent fifty-one years in old casks.', 'It has forty-nine years in bottle.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual(['age-in-words']);
		}
		for (const said of ['It spends a decade on the lees.', 'It is aged about a decade at the estate before release.', 'It rests three years in cask.', 'The vines are over fifty years old.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual([]);
		}
	});

	it('person: a boundary beside an accented letter is not a word edge', () => {
		const said = 'Sweetened crème fraîche tops a warm baked apple, and it is easy to enjoy slowly.';
		expect(engine.dishLineProblems({ dishes: [{ name: 'Test', section: 'Brunch', lines: { value: { s10: said, s20: said, s45: said } } }], wines: [], cocktails: [] }).map((p) => (p.match(/: ([a-z-]+): /) || [])[1])).toContain('third-person');
		expect(codes(house([wine({ s20: GOOD.s20 })]))).toEqual([]);
	});

	it('long-sentence: a sentence over 25 words', () => {
		const long = 'You have the oysters with the barbecue sauce and the fried crumble on top, so I would pour the Argyle, a sparkling wine from Oregon made the Champagne way.';
		expect(codes(house([wine({ s45: long + ' ' + GOOD.s45 })]))).toEqual(['long-sentence']);
	});

	it('unsaid-sweetness: an off dry card whose s10 or s20 does not say so', () => {
		const offDry = { style: 'Off-dry Riesling', section: 'Riesling & aromatic whites' };
		expect(codes(house([wine({}, offDry)]))).toEqual(['unsaid-sweetness', 'unsaid-sweetness']);
		expect(codes(house([wine({ s10: 'For your gumbo, the Berres: Riesling, just off dry, with peach and lime.', s20: 'For your gumbo, the Berres. It keeps a touch of sweetness: peach and lime. The sweetness cools your andouille.' }, offDry)]))).toEqual([]);
		expect(codes(house([wine({}, { profile: { value: 'It may keep a touch of sweetness.' } })]))).toEqual(['unsaid-sweetness', 'unsaid-sweetness']);
	});

	it('capital-today: a capital Today anywhere but the start of a sentence', () => {
		for (const said of ['It spent at least Today its lees.', 'Rested at least three years: Today it is round.', 'It is rich Today and long.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual(['capital-today']);
		}
		for (const said of ['Today it is round and long.', 'It is round today and long.', 'It is ready. Today: dried cherry and spice.']) {
			expect(codes(house([wine({ s45: GOOD.s45 + ' ' + said })])), said).toEqual([]);
		}
	});

	it('leaves a past wine alone', () => {
		expect(engine.spokenLineProblems(house([wine({ s45: 'At 45°F in a flute, the sommelier pours it.' }, { section: 'Past menu items' })]))).toEqual([]);
	});

	it('finds none of the nine in the 27 pours written to the tableside standard (pours-a and pours-b, December 2026)', () => {
		const POURS = [
			'Argyle Brut Willamette Valley 2022',
			'Pierre Sparr Brut Rosé Crémant d’Alsace NV',
			'Brennan’s Essential by Piper-Heidsieck Extra Brut NV',
			'Rare Millésime Brut 2012 (Coravin)',
			'Pazo das Brujas Albariño 2025',
			'C.H. Berres ‘Old Vines’ Riesling 2022',
			'Famille Durand Val de Loire Sauvignon Blanc 2024',
			'Gainey Estate Vineyards Chardonnay 2023',
			'Lemelson Vineyards ‘Tikka’s Run’ Pinot Gris 2022',
			'Louis Jadot ‘Les Pucelles’ Puligny-Montrachet Premier Cru 2008 (Coravin)',
			'Charles Lafitte Brut Champagne NV',
			'Domaine Weinbach Sylvaner',
			'Domaine du Vieux Lazaret Châteauneuf-du-Pape Blanc',
			'Pierre Sparr Pinot Gris Alsace 2023',
			'Minuty ‘Prestige’ Côtes de Provence Rosé 2024',
			'Domaine de Durban Beaumes-de-Venise Rouge 2024',
			'La Miraja ‘Le Masche’ Barbera d’Asti Superiore 2023',
			'Damien Martin Bourgogne Pinot Noir 2023',
			'Moulin d’Issan Bordeaux Supérieur 2021',
			'Kokomo Sonoma County Cabernet Sauvignon 2022',
			'Domaine de Courcel ‘Les Grands Épenots’ Pommard Premier Cru 2007 (Coravin)',
			'Paul Hobbs Coombsville Cabernet Sauvignon 2021',
			'Domaine La Tour Vieille Banyuls Reserva NV',
			'Château Roumieu Sauternes 2024',
			'M. Chapoutier Banyuls 2012',
			'Domaine de Durban Muscat de Beaumes-de-Venise 2021',
			'Royal Tokaji ‘Late Harvest’ Tokaji 2019'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => POURS.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...POURS].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the 40 bottles written to the tableside standard (bottles-a and bottles-b, December 2026)', () => {
		const BOTTLES = [
			'Dr. Hermann ‘Erdener Prälat’ Riesling Auslese 2014 (375 ml)',
			'Domaine Huet ‘Le Mont’ Vouvray Demi-Sec 2023 (375 ml)',
			'J.J. Prüm ‘Wehlener Sonnenuhr’ Riesling Kabinett 2020',
			'Domaine des Baumard ‘Clos Sainte Catherine’ Coteaux du Layon 2006',
			'Château Suduiraut Sauternes 2016 (375 ml)',
			'Pol Roger ‘Blanc de Blancs’ Brut 2015',
			'Egon Müller ‘Scharzhofberger’ Riesling Kabinett 2020',
			'Louis Jadot Beaujolais-Villages 2021 (375 ml)',
			'Château d’Esclans ‘Whispering Angel’ Côtes de Provence Rosé 2024',
			'Stein ‘Weihwasser’ Riesling Feinherb 2023',
			'Feist Late Bottled Vintage Port 2006',
			'Domaine Louis Michel ‘Montmains’ Chablis Premier Cru 2023 (375 ml)',
			'Domaine de la Pépière ‘Monnières-Saint Fiacre’ Muscadet 2020',
			'Hexamer ‘Meddersheimer Rheingrafenberg’ Riesling Spätlese 2010',
			'Dr. Hermann ‘Ürziger Würzgarten in der Kranklei’ Riesling Spätlese Goldkapsel 2018',
			'Veuve Fourny et Fils Premier Cru Blanc de Blancs Extra Brut NV (375 ml)',
			'Niepoort Colheita Port 1997 (375 ml)',
			'Domaine Tempier Bandol Rosé 2024',
			'Domaine Huet ‘Le Mont’ Vouvray Moelleux 2009',
			'Jean-Paul & Benoît Droin ‘Vaillons’ Chablis Premier Cru 2023',
			'Broadbent ‘Single Cask’ Malvasia Madeira 500 ml 2009',
			'Pascal Cotat ‘Lot 2024’ Chavignol Rosé',
			'Trimbach Gewurztraminer Vendanges Tardives 2007',
			'Bründlmayer ‘Terrassen’ Grüner Veltliner 2023 (375 ml)',
			'Domaine Raspail-Ay Gigondas 2021 (375 ml)',
			'Domaine Coudert ‘Clos de la Roilette’ Fleurie 2023',
			'Ridge Vineyards ‘Lytton Springs’ Dry Creek Valley 2021 (375 ml)',
			'Domaine de l’Écu ‘Orthogneiss’ Muscadet Sèvre-et-Maine 2022',
			'Sandeman Late Bottled Vintage Port 1999',
			'La Chapelle de Meyney Saint-Estèphe 2018',
			'Laurent-Perrier ‘Harmony’ Demi Sec NV (375 ml)',
			'Domaine du Roc des Boutires ‘En Bertilionne’ Pouilly-Fuissé 2020',
			'Domaine Huet ‘Le Haut-Lieu’ Vouvray Sec 2024',
			'Louis Jadot Meursault 2022 (375 ml)',
			'Dow’s Vintage Port 2000 (375 ml)',
			'Dönnhoff ‘Oberhäuser Brücke’ Riesling Auslese Goldkapsel 2023 (375 ml)',
			'Château Troplong Mondot Saint-Émilion 2020 (375 ml)',
			'Moët & Chandon ‘Nectar Imperial’ Rosé Demi Sec NV',
			'Bitouzet-Prieur ‘Les Corbins’ Meursault 2020',
			'Domaine de Trévallon Blanc Alpilles 2016'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the second 40 bottles written to the tableside standard (bottles-2, December 2026)', () => {
		const BOTTLES = [
			'Château Grand-Puy-Lacoste Pauillac 5ème Cru Classé 2008',
			'Domaine des Comtes Lafon ‘Clos de la Baronne’ Meursault 2022',
			'Chalk Hill Chardonnay Sonoma County 2021 (375 ml)',
			'Duckhorn Sauvignon Blanc North Coast 2023 (375 ml)',
			'Thierry et Pascale Matrot Bourgogne Blanc 2022 (375 ml)',
			'Domaine Huet ‘Le Haut-Lieu’ Vouvray Sec 2019 (375 ml)',
			'Loimer ‘Lois’ Grüner Veltliner 2022',
			'Les Cadrans de Lassègue Saint-Émilion Grand Cru 2021',
			'Ridge ‘Three Valleys’ Sonoma County 2023',
			'Stein ‘Palmberg-Terrassen’ Riesling Spätlese-Feinherb 2014',
			'Nicolas Feuillatte ‘Réserve’ Brut NV (375 ml)',
			'Bergstrom ‘Reserve’ Pinot Noir Willamette Valley 2022 (375 ml)',
			'Schramsberg ‘Blanc de Blancs’ North Coast 2021 (375 ml)',
			'Raúl Pérez ‘Ultreia’ Godello Bierzo 2021',
			'López de Heredia ‘Viña Cubillo’ Rioja Crianza 2016',
			'Ridgeview ‘Bloomsbury’ Brut Sussex NV',
			'Damien Laureau ‘L’Alliance’ Savennières 2022',
			'Sandhi Chardonnay Sta. Rita Hills 2021',
			'Bründlmayer ‘Heiligenstein’ Riesling 2022 (375 ml)',
			'Lemelson ‘Thea’s Selection’ Willamette Valley Pinot Noir 2022',
			'Domaine Faiveley Bourgogne Rouge 2022',
			'Au Bon Climat ‘Sanford & Benedict’ Chardonnay Sta. Rita Hills 2021',
			'Kumeu River ‘Estate’ Chardonnay Auckland 2022',
			'Produttori del Barbaresco Barbaresco 2020',
			'Les Héritiers du Comte Lafon Mâcon-Milly-Lamartine 2023',
			'Ridge Vineyards ‘Essence’ Zinfandel Sonoma 2014 (375 ml)',
			'Albert Boxler Pinot Gris 2020',
			'Gaia ‘Wild Ferment’ Assyrtiko Santorini 2023',
			'Billecart-Salmon ‘Réserve’ Brut NV',
			'Jean Foillard ‘Côte du Py’ Morgon 2022',
			'Pierre Paillard Grand Cru ‘Les Parcelles XVIII’ Extra Brut NV',
			'La Cigarrera Manzanilla Sanlúcar de Barrameda NV (375 ml)',
			'Ridge ‘Lytton Springs’ Dry Creek Valley 2022',
			'Domaine Henri Gouges Nuits-Saint-Georges 2021 (375 ml)',
			'Larmandier-Bernier Premier Cru ‘Longitude’ Extra Brut NV',
			'Château Haut-Bages Libéral Pauillac 5ème Cru Classé 2018',
			'Domaine Jean Grivot ‘Les Charmois’ Nuits-Saint-Georges 2013',
			'Piper-Heidsieck ‘Brennan’s Essential’ Extra Brut NV',
			'Grgich Hills ‘Violetta’ Late Harvest Napa Valley 2012 (375 ml)',
			'Bründlmayer ‘Alte Reben’ Grüner Veltliner 2023'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the third 40 bottles written to the tableside standard (bottles-3, December 2026)', () => {
		const BOTTLES = [
			'Do Ferreiro ‘Cepas Vellas’ Albariño Rías Baixas 2018',
			'Raymond Dupont-Fahn ‘Les Tillets’ Meursault 2022',
			'Chateau Montelena Chardonnay Napa Valley 2023',
			'Produttori del Barbaresco ‘Asili’ Barbaresco 2019',
			'Taylor Fladgate ‘Quinta de Vargellas’ Vintage Port 1987',
			'Kracher ‘Cuvée’ Auslese Burgenland 2017',
			'Riveyrac Rivesaltes 1975',
			'Domaine du Pegau ‘Cuvée Réservée’ Châteauneuf-du-Pape 2020',
			'Château Climens Barsac Premier Cru Classé 2010',
			'Graham’s Vintage Port 2000',
			'Domaine Paul Pillot ‘Le Charmois’ Saint-Aubin Premier Cru 2022',
			'Château Suduiraut Sauternes Premier Cru Classé 2010',
			'Keller ‘PIUS’ Auslese Rheinhessen 2022 (375 ml)',
			'Domaine Henri Gouges ‘Les Pruliers’ Nuits-Saint-Georges Premier Cru 2016',
			'Bollinger ‘Special Cuvée’ Brut NV',
			'La Rioja Alta ‘Gran Reserva 904’ Rioja 2015',
			'Graham’s Vintage Port 1983',
			'François Carillon Puligny-Montrachet 2022',
			'Kongsgaard Chardonnay Napa Valley 2016',
			'Château Musar Bekaa Valley 2003',
			'Domaine du Vieux Télégraphe ‘La Crau’ Châteauneuf-du-Pape 2014',
			'Niepoort Vintage Port 1987',
			'Franz Hirtzberger ‘Honivogl’ Grüner Veltliner Smaragd 2022',
			'Domaine Georges Roumier ‘Clos de la Bussière’ Morey-Saint-Denis Premier Cru 2014',
			'Bartolo Mascarello Barolo 2017',
			'Bollinger ‘PNTX20’ Brut NV',
			'Domaine René et Vincent Dauvissat ‘Les Preuses’ Chablis Grand Cru 2015',
			'Pascal Cotat ‘Les Monts Damnés’ Sancerre 2022',
			'F.E. Trimbach Pinot Gris ‘Réserve Personnelle’ 2007',
			'Marquis d’Angerville ‘Clos des Ducs’ Volnay Premier Cru 2014',
			'Château d’Yquem Sauternes 2015 (375 ml)',
			'Château d’Yquem Sauternes 2016 (375 ml)',
			'Domaine Jean Grivot Echézeaux Grand Cru 2011',
			'Giuseppe Quintarelli Recioto della Valpolicella Classico 1997',
			'Château Gilette ‘Crème de Tête’ Sauternes 1989',
			'Taylor Fladgate Vintage Port 1977',
			'J.J. Prüm ‘Wehlener Sonnenuhr’ Riesling Auslese Goldkapsel 2015 (1.5 L magnum)',
			'Rare Champagne ‘Rare’ Brut 2013',
			'Domaine du Pélican Vin Jaune Arbois 2016',
			'Château d’Yquem Sauternes 2007'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the fourth 40 bottles written to the tableside standard (bottles-4, December 2026)', () => {
		const BOTTLES = [
			'Domaine Leflaive Puligny-Montrachet 2016',
			'Domaine Leflaive Mâcon-Verzé 2021',
			'Domaine Leflaive ‘Sous le Dos d’Ane’ Meursault Premier Cru 2017',
			'Billecart-Salmon ‘Cuvée Elisabeth Salmon’ Rosé Brut 2009',
			'Jean-Philippe Fichet Bourgogne Blanc 2023',
			'Marcel Lapierre Morgon 2023',
			'Château Haut-Brion Blanc Pessac-Léognan 2019',
			'Domaine Saint Damien ‘La Louisianne’ Gigondas 2023',
			'Domaine Tollot-Beaut ‘Les Lavières’ Savigny-lès-Beaune Premier Cru 2019',
			'Inniskillin Cabernet Franc Icewine Niagara Peninsula 2015',
			'Château de Beaucastel Châteauneuf-du-Pape Oenothèque 2007',
			'Domaine François Raveneau ‘Montée de Tonnerre’ Chablis Premier Cru 2022',
			'Bouchard Père & Fils ‘Clos de la Mousse’ Beaune Premier Cru 2022 (375 ml)',
			'Château Carbonnieux Pessac-Léognan Blanc 2016',
			'Caymus Napa Valley Cabernet Sauvignon 2023',
			'Bollinger ‘Special Cuvée’ Brut NV (1.5 L magnum)',
			'Taittinger ‘La Francaise’ Brut NV (3 L double magnum)',
			'Château Rayas Châteauneuf-du-Pape 2011',
			'Harlan Estate Oakville 2006',
			'Domaine Leflaive Chevalier-Montrachet Grand Cru 2015',
			'Château Latour Pauillac Premier Cru Classé 1946',
			'Billecart-Salmon ‘Réserve’ Brut NV (15 L Nebuchadnezzar)',
			'Mirabelle Brut Rosé North Coast NV',
			'Tribaut-Schloesser ‘Origine’ Brut NV (375 ml)',
			'Ferrari Brut Trento NV (375 ml)',
			'Duckhorn Merlot Napa Valley 2020 (375 ml)',
			'Drappier ‘Carte d’Or’ Brut NV (375 ml)',
			'Chartogne-Taillet Rosé Brut NV',
			'Domaine Huet ‘Clos du Bourg’ Vouvray Demi-Sec 2015',
			'Tenuta San Guido ‘Guidalberto’ Toscana 2022',
			'Veuve Clicquot ‘Yellow Label’ Brut NV',
			'Charles Heidsieck ‘Réserve’ Brut NV',
			'Dominio de Pingus ‘Flor de Pingus’ Ribera del Duero 2022',
			'Kosta Browne Sonoma Coast Pinot Noir 2021',
			'Joseph Phelps ‘Insignia’ Napa Valley 2011 (375 ml)',
			'Duckhorn ‘Three Palms Vineyard’ Napa Valley Merlot 2020',
			'Shafer ‘One Point Five’ Stags Leap District Cabernet Sauvignon 2023',
			'Inglenook ‘Rubicon’ Rutherford 2010',
			'Silver Oak Napa Valley Cabernet Sauvignon 2020',
			'F.E. Trimbach ‘Clos Sainte Hune’ Riesling 2007'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the fifth 40 bottles written to the tableside standard (bottles-5, December 2026)', () => {
		const BOTTLES = [
			'Joseph Phelps ‘Insignia’ Napa Valley 2013',
			'Caymus ‘Special Selection’ Napa Valley Cabernet Sauvignon 2018',
			'Domaine Roulot Meursault 2022',
			'Jacques Selosse ‘Initial’ Blanc de Blancs Brut NV',
			'Krug ‘Grande Cuvée 170th Edition’ Brut NV',
			'Domaine Coche-Dury Bourgogne Blanc 2022',
			'Louis Roederer ‘Cristal’ Brut 2015',
			'Opus One Napa Valley 2010',
			'Vega Sicilia ‘Único’ Ribera del Duero 2009',
			'E. Guigal ‘La Mouline’ Côte-Rôtie 2012',
			'Domaine de la Romanée-Conti Echézeaux Grand Cru 2015',
			'Château Lafite-Rothschild Pauillac 1er Cru Classé 2004',
			'Domaine Armand Rousseau ‘Clos Saint Jacques’ Gevrey-Chambertin Premier Cru 2019',
			'Domaine de la Romanée-Conti La Tâche Grand Cru 2012',
			'Domaine de la Romanée-Conti Romanée-Conti Grand Cru 2014',
			'Elena Walch Pinot Grigio Alto Adige 2025',
			'Jansz ‘Premier Cuvée’ Brut Tasmania 2022',
			'Chapel Down Rosé Brut Kent NV',
			'Domaine Daulny Sancerre 2024',
			'Piedrasassi ‘Bien Nacido Vineyard’ Santa Maria Valley Syrah 2021',
			'Trimbach Riesling Réserve 2020',
			'Domaine Huet Pétillant Vouvray 2019',
			'Fattoria di Fèlsina Chianti Classico 2022',
			'Chappellet ‘Mountain Cuvée’ Napa Valley 2024',
			'Duckhorn Napa Valley Cabernet Sauvignon 2022',
			'Ferrari Rosé Brut NV',
			'Domaine Maurice Charleux ‘La Fussière’ Maranges 2022',
			'JM Sélèque ‘Solessence’ Extra Brut NV',
			'Cakebread Cellars Chardonnay Napa Valley 2023',
			'Ridge Vineyards ‘Estate’ Cabernet Sauvignon Santa Cruz Mountains 2020 (375 ml)',
			'CVNE ‘Imperial’ Rioja Reserva 2018',
			'Paul Bara Grand Cru Reserve Rosé Brut NV (375 ml)',
			'Louis Roederer ‘Collection 244’ Brut NV',
			'Veuve Fourny et Fils Premier Cru Rosé Brut NV (375 ml)',
			'Penfolds ‘Bin 389’ Cabernet Shiraz 2019',
			'Fattoria di Fèlsina ‘Rancia’ Chianti Classico Riserva 2019',
			'Frog’s Leap ‘Estate’ Rutherford Cabernet Sauvignon 2021',
			'Peay Vineyards ‘Scallop Shelf’ Sonoma Coast Pinot Noir 2023',
			'Lucien Crochet Sancerre Rosé 2024 (1.5 L magnum)',
			'Château Bellegrave Pomerol 2019'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});

	it('finds none of the nine in the sixth 60 bottles written to the tableside standard (bottles-6, December 2026)', () => {
		const BOTTLES = [
			'Diebolt-Vallois ‘Blanc de Blancs’ Extra Brut NV (1.5 L magnum)',
			'Château Charmail Haut-Médoc 2020 (1.5 L magnum)',
			'Vignobles Levet Côte-Rôtie 2022',
			'Domaine Joseph Drouhin ‘Clos des Mouches’ Beaune Premier Cru 2015',
			'Château Talbot Saint-Julien 4ème Cru Classé 2019',
			'Gaja Barbaresco 2012',
			'Ridge ‘Monte Bello’ Santa Cruz Mountains 2012',
			'Biondi Santi Tenuta Greppo Brunello di Montalcino 2012',
			'Domaine Jean-Louis Chave Hermitage 2013',
			'Dominus Estate Napa Valley 2014',
			'Piper-Heidsieck ‘Cuvée’ Brut NV (1.5 L magnum)',
			'Opus One Napa Valley 2015 (375 ml)',
			'Krug ‘Grande Cuvée’ Brut NV (375 ml)',
			'Clos L’Église Pomerol 2019',
			'Billecart-Salmon ‘Brennan’s 80th Anniversary’ Brut Sous Bois NV (1.5 L magnum)',
			'Heitz Cellar ‘Martha’s Vineyard’ Napa Valley 2009',
			'Penfolds ‘Grange’ Shiraz 2004',
			'Château Haut-Brion Pessac-Léognan 1er Cru Classé 2002',
			'Antinori ‘Tignanello’ Toscana 2010',
			'Ornellaia ‘Masseto’ Toscana 2011',
			'Château Mouton-Rothschild Pauillac 1er Cru Classé 2005',
			'Château Margaux 1er Cru Classé 2007',
			'Château Cheval Blanc Saint-Émilion 1er Grand Cru Classé A 2008',
			'Domaine Comte Georges de Vogüé Musigny Grand Cru Vieilles Vignes 2012',
			'Salon ‘Le Mesnil’ Blanc de Blancs Brut 2013',
			'Château Canon Saint-Émilion Premier Grand Cru Classé 1946',
			'Château-Figeac Saint-Émilion Premier Grand Cru Classé 1946',
			'Barbadillo ‘Pale Cream’ Sherry NV',
			'Louis Michel Chablis 2023',
			'Alain Graillot Crozes-Hermitage 2015',
			'Château La Tour de Mons Margaux 2020',
			'Dönnhoff ‘Niederhäuser Hermannshöhle’ Riesling Auslese Goldkapsel 2023 (375 ml)',
			'André Perret Condrieu 2019',
			'René Rostaing ‘Ampodium’ Côte-Rôtie 2012',
			'Duckhorn Cabernet Sauvignon Napa Valley 2022 (1.5 L magnum)',
			'Dow’s Vintage Port 1985',
			'Jean Foillard ‘Côte du Py’ Morgon 2024 (1.5 L magnum)',
			'Auguste Clape Cornas 2016',
			'Armand de Brignac ‘Gold’ Brut NV',
			'Château Pichon-Longueville Comtesse de Lalande Pauillac 2ème Cru Classé 2004',
			'Bollinger ‘La Grande Année’ Brut 2015',
			'Tenuta San Guido ‘Sassicaia’ Bolgheri Sassicaia 2018',
			'Krug Rosé Brut NV',
			'Dom Pérignon ‘P2’ Brut 2006',
			'Screaming Eagle ‘Second Flight’ Napa Valley 2012',
			'Château Latour Pauillac 1er Cru Classé 2005',
			'Henriques & Henriques ‘Founder’s Solera’ Madeira 1894',
			'Château Trotanoy Pomerol 1946',
			'Pétrus Pomerol 1980',
			'Château Gloria Saint-Julien 2017',
			'Château Cos d’Estournel Saint-Estèphe 2015 (1.5 L magnum)',
			'Nicchia Lambrusco di Modena NV',
			'Taittinger ‘La Française’ Brut NV',
			'Delamotte ‘Le Mesnil sur Oger’ Brut NV',
			'Eric Rodez ‘Cuvée des Crayères’ Extra Brut NV',
			'M. Chapoutier ‘La Bernardine’ Châteauneuf-du-Pape 2023',
			'Altesino Brunello di Montalcino 2020',
			'Gonet-Médeville ‘Tradition’ Premier Cru Brut NV',
			'Billecart-Salmon ‘Cuvée Louis Salmon’ Blanc de Blancs Brut 2009',
			'Cru Monplaisir Bordeaux Supérieur 2022'
		];
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { name: string; section: string; lines?: unknown }[]; dishes: unknown[] };
		const wines = h.wines.filter((w) => BOTTLES.includes(w.name));
		expect(wines.map((w) => w.name).sort()).toEqual([...BOTTLES].sort());
		for (const w of wines) expect(w.lines, w.name).toBeTruthy();
		expect(engine.spokenLineProblems({ ...h, wines })).toEqual([]);
	});
});

describe('the dish side of the spoken line lint', () => {
	const rec = (extra: Record<string, unknown> = {}, lines: Record<string, string> = {}) => ({
		name: 'Test Dish',
		section: 'Starters',
		lines: { value: { ...GOOD, ...lines } },
		...extra
	});
	const dh = (dishes: unknown[], cocktails: unknown[] = [], wines: unknown[] = []) => ({ dishes, cocktails, wines });
	const dcodes = (h: unknown) => engine.dishLineProblems(h).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);

	it('passes a dish and a cocktail said to the standard, and names the record', () => {
		expect(engine.dishLineProblems(dh([rec()], [rec({ name: 'Test Cocktail' })]))).toEqual([]);
		const long = 'You have the oysters with the barbecue sauce and the fried crumble on top, so I would pour the Argyle, a sparkling wine from Oregon made the Champagne way.';
		const found = engine.dishLineProblems(dh([rec({}, { s45: long })], [rec({ name: 'Test Cocktail' }, { s20: 'A dry bubbly drink with apple.' })]));
		expect(found.map((p) => p.split(': ')[0])).toEqual(['dishes Test Dish', 'cocktails Test Cocktail']);
		expect(dcodes(dh([rec({}, { s45: long })], [rec({ name: 'Test Cocktail' }, { s20: 'A dry bubbly drink with apple.' })]))).toEqual(['long-sentence', 'third-person']);
	});

	it('reads degree, glass, tier word, sommelier, today and age as it does for a wine', () => {
		expect(dcodes(dh([rec({}, { s45: GOOD.s45 + ' I pour it at 45°F.' })]))).toEqual(['degree']);
		expect(dcodes(dh([], [rec({}, { s20: GOOD.s20 + ' Served in a coupe.' })]))).toEqual(['glass']);
		expect(dcodes(dh([rec({}, { s10: GOOD.s10 + ' Our first pick.' })]))).toEqual(['tier-word']);
		expect(dcodes(dh([rec({}, { s45: GOOD.s45.replace('I would pour', 'the sommelier would pour') })]))).toEqual(['third-person']);
		expect(dcodes(dh([rec({}, { s45: GOOD.s45 + ' It is rich Today.' })]))).toEqual(['capital-today']);
		expect(dcodes(dh([rec({}, { s45: GOOD.s45 + ' It is ten years old.' })]))).toEqual(['age-in-words']);
	});

	it('past-dish: a past dish named, never the dish itself; no unsaid-sweetness; past records left alone', () => {
		const past = { name: 'Eggs Owen', section: 'Past menu items' };
		expect(dcodes(dh([past, rec({}, { s20: GOOD.s20 + ' Like the Eggs Owen.' })]))).toEqual(['past-dish']);
		expect(dcodes(dh([past, rec({ style: 'Off-dry', name: 'Eggs Owen Jr' })]))).toEqual([]);
		expect(dcodes(dh([rec({ section: 'Past menu items' }, { s45: 'At 45°F.' })]))).toEqual([]);
	});

	it('lines.sale on a served wine is read for a past dish and an age, nothing else', () => {
		const past = { name: 'Eggs Owen', section: 'Past menu items' };
		const sale = (s: string, section = 'Sparkling') => ({ name: 'Test Wine', section, lines: { value: { sale: s } } });
		expect(engine.dishLineProblems(dh([past], [], [sale('Lovely with the Eggs Owen, and ten years old.')]))).toEqual([
			'wines Test Wine: age-in-words: lines.sale says "ten years old"',
			'wines Test Wine: past-dish: lines.sale names Eggs Owen, which the house no longer serves'
		]);
		expect(dcodes(dh([past], [], [sale('Poured in a flute at 45°F, no person in it.')]))).toEqual([]);
		expect(dcodes(dh([past], [], [sale('With the Eggs Owen.', 'Past menu items')]))).toEqual([]);
	});

	it('finds none on any served dish, cocktail or wine sale line in the shipped pack (lines-7, December 2026)', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { dishes: { section: string }[]; cocktails: { section: string }[] };
		const served = (r: { section: string }) => !String(r.section || '').startsWith('Past ');
		/* 66 since the Christmas Eve dishes were filed as past (the edition of 29 December 2026). */
		expect(h.dishes.filter(served).length).toBeGreaterThan(60);
		expect(h.cocktails.filter(served).length).toBeGreaterThan(30);
		expect(engine.dishLineProblems(h)).toEqual([]);
		expect(engine.spokenLineProblems(h)).toEqual([]);
	});
});

describe('the guest line lint and the kept answer lint (lines 8)', () => {
	const rec = (extra: Record<string, unknown>) => ({ name: 'Test', section: 'Dinner', ...extra });
	const gl = (g: string, extra: Record<string, unknown> = {}) => rec({ guest: { value: g }, lines: { value: { s20: 'x' } }, ...extra });
	const gcodes = (list: Record<string, unknown[]>) => engine.guestLineProblems({ wines: [], dishes: [], cocktails: [], ...list }).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);

	it('guest: degree, glass, tier word, age and a long sentence, never the person rule', () => {
		expect(gcodes({ wines: [gl('A dry white, ten years old, served at 45°F in a flute, our first pick.')] })).toEqual(['degree', 'glass', 'tier-word', 'age-in-words']);
		expect(gcodes({ dishes: [gl('Crisp and bright, with citrus and herbs.')] })).toEqual([]);
		const long = 'Crab, ' + Array.from({ length: 26 }, (_, i) => 'w' + i).join(' ') + '.';
		expect(engine.guestLineProblems({ wines: [], cocktails: [], dishes: [gl(long)] })).toEqual([`dishes Test: long-sentence: guest has a sentence of 27 words, the cap is 25`]);
		expect(gcodes({ cocktails: [gl('It is a rye drink, the bar says, with no I or you.')] })).toEqual([]);
	});

	it('guest: a past dish is named, a guest that is its own s20 is read once, a past record is left alone', () => {
		const past = { name: 'Eggs Owen', section: 'Past menu items' };
		expect(gcodes({ dishes: [past, gl('Lovely after the Eggs Owen.')] })).toEqual(['past-dish']);
		expect(gcodes({ dishes: [gl('At 45°F.', { lines: { value: { s20: 'At 45°F.' } } })] })).toEqual([]);
		expect(gcodes({ dishes: [gl('At 45°F.', { section: 'Past menu items' })] })).toEqual([]);
	});

	it('kept: an answer that names the sommelier defers', () => {
		const kept = (a: string, extra: Record<string, unknown> = {}) => rec({ kept: [{ q: 'How do I sell it?', a }], ...extra });
		const run = (h: Record<string, unknown[]>) => engine.keptProblems({ wines: [], dishes: [], cocktails: [], ...h });
		expect(run({ wines: [kept('Sandhi was founded by the sommelier Rajat Parr, and the court of master sommeliers met.')] })).toEqual([]);
		expect(run({ wines: [kept('Ask the sommelier about decanting.')] })).toEqual(['wines Test: defers: kept "How do I sell it?" names the sommelier; he is the sommelier']);
		expect(run({ dishes: [kept('Say: “May I bring our sommelier?”')] }).length).toBe(1);
		expect(run({ wines: [kept('Whether it needs decanting is a sommelier question.')] }).length).toBe(1);
		expect(run({ wines: [kept('I decant it an hour ahead. It is on the list as a sommelier’s white.')] })).toEqual([]);
		expect(run({ wines: [kept('Ask the sommelier.', { section: 'Past wines' })] })).toEqual([]);
		expect(run({ cocktails: [kept('Presommeliers are fine.')] })).toEqual([]);
	});

	it('kept: the possessive call, an age in his own staff words and an internal name in a guest reply are found', () => {
		const q = (question: string, a: string, extra: Record<string, unknown> = {}) => rec({ kept: [{ q: question, a }], ...extra });
		const run = (h: Record<string, unknown[]>) => engine.keptProblems({ wines: [], dishes: [], cocktails: [], ...h });
		const codes = (h: Record<string, unknown[]>) => run(h).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);
		// the possessive call, choice or assessment is his own, never the sommelier's
		expect(codes({ wines: [q('What should I watch for?', 'Decanting is the sommelier’s call.')] })).toEqual(['defers']);
		expect(codes({ wines: [q('How do I sell it?', 'Follow the sommelier\'s assessment for air.')] })).toEqual(['defers']);
		expect(codes({ wines: [q('How do I sell it?', 'It is on the list as a sommelier’s white at a gentle price; the sommelier’s pairing surprises people.')] })).toEqual([]);
		// age in words in a staff note, a Say line included; the guest's asked question and the tasting page are left alone
		expect(codes({ wines: [q('How do I sell it?', 'Say: “Heitz Martha’s Vineyard is a Napa legend: seventeen-year-old Oakville Cabernet.”')] })).toEqual(['kept-age']);
		expect(codes({ wines: [q('How do I pour it?', 'Say: “Opus One 2010: silky with sixteen years.”')] })).toEqual(['kept-age']);
		expect(codes({ wines: [q('What should I watch for?', 'A sixteen-year-old bottle can carry sediment.')] })).toEqual(['kept-age']);
		expect(codes({ wines: [q('How do I sell it?', 'Say: “Heitz Martha’s Vineyard is a Napa legend: Oakville Cabernet.”')] })).toEqual([]);
		expect(codes({ wines: [q('What do guests ask?', 'Asked: Is it twenty years old?\n\nAnswer: Yes, it is open.')] })).toEqual([]);
		expect(codes({ wines: [q('Tell me about it.', 'At twenty years it is a deep garnet.')] })).toEqual([]);
		expect(codes({ wines: [q('How do I sell it?', 'The vines are forty years old.')] })).toEqual([]);
		expect(codes({ wines: [q('How do I sell it?', 'Say: “Sixteen-year-old Port.”', { section: 'Past wines' })] })).toEqual([]);
		// a reply spoken to a guest names no wine director and no lineup; the staff notes may
		expect(codes({ wines: [q('What do guests ask?', 'Asked: Do you have it?\n\nAnswer: I confirm with the wine director at lineup.')] })).toEqual(['kept-internal']);
		expect(codes({ wines: [q('What do guests ask?', 'Asked: Do you have it?\n\nAnswer: Yes. I will confirm what is in tonight before you order.')] })).toEqual([]);
		expect(codes({ wines: [q('How do I sell it?', 'I confirm with the wine director at lineup what is in tonight.')] })).toEqual([]);
		expect(codes({ wines: [q('What should I watch for?', 'Stock is a lineup check with the wine director.')] })).toEqual([]);
	});

	it('age-in-words: an unnumbered age in bottle or cask is read too', () => {
		const c = (t: string) => engine.spokenLineProblems({ wines: [{ name: 'T', section: 'S', lines: { value: { ...GOOD, s45: GOOD.s45 + ' ' + t } } }], dishes: [], cocktails: [] }).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);
		for (const t of ['It has years in bottle.', 'Tannin softened by many years in bottle.', 'It has had time in bottle.', 'Decades in old casks turned it amber.', 'It keeps it in vats for many years.', 'The years have mellowed it.']) expect(c(t)).toEqual(['age-in-words']);
		expect(c('It was aged in barrel and then in bottle before release.')).toEqual([]);
	});

	it('finds none on any served guest line or kept answer in the shipped pack (lines-8, December 2026)', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house as { wines: { section: string; kept?: unknown[] }[]; dishes: { section: string }[]; cocktails: { section: string }[] };
		const served = (r: { section: string }) => !String(r.section || '').startsWith('Past ');
		expect(h.wines.filter(served).length).toBeGreaterThan(200);
		expect(h.wines.filter((w) => served(w) && (w.kept || []).length).length).toBeGreaterThan(200);
		expect(engine.guestLineProblems(h)).toEqual([]);
		expect(engine.keptProblems(h)).toEqual([]);
	});
});

describe('the first pick lint (corrections 0c)', () => {
	const dish = (id: string, name: string, wineId?: string, section = 'Entrées') => ({ id, name, section, ...(wineId ? { pairing: { value: { wineId } } } : {}) });
	const vino = (id: string, extra: Record<string, unknown> = {}) => ({ id, name: `Wine ${id}`, section: 'Reds', ...extra });
	const run = (wines: unknown[], dishes: unknown[]) => engine.firstPickProblems({ wines, dishes, cocktails: [] });
	const codes = (wines: unknown[], dishes: unknown[]) => run(wines, dishes).map((p) => (p.match(/: ([a-z-]+): /) || [])[1]);
	const dishes = [dish('d1', 'Agnolotti del Plin', 'w1'), dish('d2', 'Creole Tomato Tostada'), dish('d3', 'Lamb Shank en Croûte')];

	it('names the two codes and passes a wine whose why and lines name the dish that has it first', () => {
		expect(engine.FIRST_PICK_CODES).toEqual(['first-pick-empty', 'first-pick-split']);
		const w = vino('w1', { why: { value: 'First pick for the Agnolotti del Plin.' }, lines: { value: { s10: 'With your agnolotti del plin, the Miraja.', s45: 'You have the agnolotti del plin, so I would pour it.' } } });
		expect(run([w], dishes)).toEqual([]);
	});

	it('first-pick-empty: the words first pick where no served dish has the wine first', () => {
		const w = vino('w2', { why: { value: 'A first pick for the Roost Burger.' }, kept: [{ q: 'Tell me about it.', a: 'It is a first pick for burgers.' }], serviceNote: 'Confirm at lineup.' });
		expect(codes([w], dishes)).toEqual(['first-pick-empty', 'first-pick-empty']);
		expect(codes([vino('w2', { why: { value: 'The value bottle for the Lamb Shank en Croûte.' } })], dishes)).toEqual([]);
		expect(codes([vino('w2', { section: 'Past wines', why: { value: 'First pick for X.' } })], dishes)).toEqual([]);
	});

	it('first-pick-split: the why or a line names a dish the list does not hold, or they name different dishes', () => {
		const split = vino('w1', { why: { value: 'First pick for the Creole Tomato Tostada.' }, lines: { value: { s45: 'You have the creole tomato tostada, so I would pour it.' } } });
		expect(codes([split], dishes)).toContain('first-pick-split');
		const lines = vino('w1', { why: { value: 'First pick for the Agnolotti del Plin.' }, lines: { value: { s10: 'With your creole tomato tostada, the Miraja.' } } });
		expect(run([lines], dishes)).toEqual(['wines Wine w1: first-pick-split: lines.s10 names Creole Tomato Tostada, which does not have this wine first']);
		const different = vino('w1', { why: { value: 'First pick for the Agnolotti del Plin.' }, lines: { value: { s45: 'You have the creole tomato tostada, so I would pour it.' } } });
		expect(run([different], dishes)).toContain('wines Wine w1: first-pick-split: why and lines.s45 name different dishes');
	});

	it('a flavour that shares a dish name is no dish, and a past dish is never named', () => {
		const w = vino('w1', { why: { value: 'First pick for the Agnolotti del Plin.' }, lines: { value: { s10: 'With your agnolotti del plin, the Miraja, with dark cherry and baked apple.' } } });
		expect(run([w], [...dishes, dish('d4', 'Baked Apple', undefined, 'Starters')])).toEqual([]);
		expect(run([w], [...dishes, dish('d5', 'Creole Tomato Tostada', undefined, 'Past menu items')])).toEqual([]);
	});

	it('reads the longest dish name first, and lets a line name the printed pair a why gives without the words first pick', () => {
		const grits = [dish('g1', 'New Orleans Shrimp & Grits', 'w1'), dish('g2', 'Gulf Shrimp & Grits', undefined, 'Tasting menus')];
		const w = vino('w1', { why: { value: 'First pick for New Orleans Shrimp & Grits.' }, lines: { value: { s45: 'You have the New Orleans Shrimp & Grits.' } } });
		expect(run([w], grits)).toEqual([]);
		const pair = [dish('p1', 'Pecan Mont Blanc', 'w1'), dish('p2', 'The Snickers')];
		const printed = vino('w1', { why: { value: 'The dessert menu prints it as the pair for The Snickers.' }, lines: { value: { s10: 'With your Snickers, the Banyuls.' } } });
		expect(run([printed], pair)).toEqual([]);
		const claimed = vino('w1', { why: { value: 'First pick for The Snickers.' }, lines: { value: { s10: 'With your Snickers, the Banyuls.' } } });
		expect(codes([claimed], pair)).toContain('first-pick-split');
	});

	it('reads the shipped pack without throwing, each finding in the one form', () => {
		const pack = JSON.parse(readFileSync(PACK, 'utf8')).house;
		for (const p of engine.firstPickProblems(pack)) expect(p).toMatch(/^wines .+: (first-pick-empty|first-pick-split): /);
	});
});

describe('the component past lint (the recheck of the menus of 13 December 2026)', () => {
	const dishes = [
		{ id: 'd1', name: 'Creole Tomato Tostada', section: 'Past menu items' },
		{ id: 'd2', name: 'Grande Isle Jewel Oysters', section: 'Past menu items' },
		{ id: 'd3', name: 'Bloody Bull Oysters', section: 'Starters', description: 'Grand Isle Jewels, Nueske’s bacon crumb, togarashi' },
		{ id: 'd4', name: 'Pecan Redfish', section: 'Entrées', description: 'Carrot Emulsion, Braised Chicory, Pecan Chermoula' }
	];
	const comp = (explain: string, extra: Record<string, unknown> = {}) => ({ name: 'Test card', itemIds: ['d3'], explain: { value: explain }, card: { value: { front: 'What is it?', back: 'A card.' } }, ...extra });
	const run = (c: unknown[]) => engine.componentPastProblems({ dishes, wines: [], cocktails: [], components: c });

	it('catches a component that names a past plate as served, in its explain, card or producer notes', () => {
		expect(run([comp('We serve the Grande Isle Jewel Oysters raw at dinner.')])).toEqual(['components Test card: past-dish: explain names Grande Isle Jewel Oysters as served']);
		expect(run([comp('Fine.', { card: { value: { front: 'Is the tostada on tonight?', back: 'Yes.' } } })])).toEqual(['components Test card: past-dish: card.front names tostada as served']);
		expect(run([comp('Fine.', { producer: { value: { notes: ['Pour it with the pecan bordelaise.'] } } })])).toEqual(['components Test card: past-dish: producer.notes.0 names pecan bordelaise as served']);
	});

	it('lets a sentence say the plate is past, and leaves a card filed with past items only', () => {
		expect(run([comp('The Grande Isle Jewel Oysters, now a past menu item, were served raw.')])).toEqual([]);
		expect(run([comp('The Creole Tomato Tostada stood on a housemade okra one.', { itemIds: ['d1'] })])).toEqual([]);
		expect(run([comp('The Bloody Bull Oysters are the dinner oyster dish.')])).toEqual([]);
	});

	it('reads a form again as served only until a served plate prints it, and a past dish is not read when the house files it served', () => {
		const printed = [...dishes, { id: 'd5', name: 'Tostada Plate', section: 'Starters', description: 'tostada' }];
		expect(engine.componentPastProblems({ dishes: printed, wines: [], cocktails: [], components: [comp('Ours is a crisp tostada.')] })).toEqual([]);
		expect(engine.componentPastProblems({ dishes: dishes.map((d) => ({ ...d, section: 'Starters' })), wines: [], cocktails: [], components: [comp('We serve the Grande Isle Jewel Oysters raw.')] })).toEqual([]);
	});

	it('finds none in the shipped pack', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		expect(engine.componentPastProblems(h)).toEqual([]);
	});
});

describe('the past name lint (nov-past, December 2026)', () => {
	const dishes = [
		{ id: 'd1', name: 'Eggs Owen', section: 'Past menu items' },
		{ id: 'd2', name: 'Blackberry Trifle', section: 'Past menu items' },
		{ id: 'd3', name: 'Eggs Hussarde', section: 'Starters', description: 'Marchand de vin' },
		{ id: 'd4', name: 'Agnolotti del Plin', section: 'Entrées' },
		{ id: 'd5', name: 'Sweet Potato Agnolotti', section: 'Past menu items' },
		{ id: 'd6', name: 'Succotash', section: 'Past menu items' },
		{ id: 'd7', name: 'Louisiana BBQ Lobster', section: 'Past menu items' },
		{ id: 'd8', name: 'Petite Filet Mignon', section: 'Past menu items' },
		{ id: 'd10', name: 'Crawfish Meat Pies', section: 'Past menu items' },
		{ id: 'd11', name: 'Redfish Véronique', section: 'Past menu items' },
		{ id: 'd12', name: 'Steak Tartare Cannoli', section: 'Past menu items' }
	];
	const tastings = [{ id: 't1', name: 'Dinner Tasting Menu', courses: [{ n: 1, printed: ['Succotash, Nueske’s Bacon'] }] }];
	const base = { dishes, tastings, wines: [], cocktails: [], scenarios: [], mixUps: [], mustKnows: [], askAtLineup: [], lexicon: [], components: [] };
	const comp = (explain: string, extra: Record<string, unknown> = {}) => ({ name: 'Test card', itemIds: ['d3'], explain: { value: explain }, ...extra });
	const run = (over: Record<string, unknown>) => engine.pastNameProblems({ ...base, ...over });

	it('derives its targets from the pack: a past dish no served dish shares, and not the Agnolotti the house serves', () => {
		expect(run({ components: [comp('Poured with the Agnolotti del Plin.')] })).toEqual([]);
		expect(run({ components: [comp('Sweet Potato Agnolotti sit beside it.')] })).toEqual(['components Test card: past-name: explain.value names Sweet Potato Agnolotti as served']);
	});

	it('reads a short name or paraphrase of a past dish as the dish, from the alias table and the derived forms', () => {
		const one = (text: string) => run({ components: [comp(text)] });
		expect(one('It goes under the Owen as well.')).toEqual(['components Test card: past-name: explain.value names Eggs Owen as served']);
		expect(one('Ask the chef how the Owen’s potato is cooked.')).toHaveLength(1);
		expect(one('Pour it with the BBQ lobster.')).toEqual(['components Test card: past-name: explain.value names Louisiana BBQ Lobster as served']);
		expect(one('Where does tonight’s lobster come from?')).toHaveLength(1);
		expect(one('The breakfast tasting’s red with the petite filet.')).toEqual(['components Test card: past-name: explain.value names Petite Filet Mignon as served']);
		expect(one('We poured the filet at breakfast.')).toHaveLength(1);
		expect(one('Our Thanksgiving agnolotti hold sweet potato.')).toEqual(['components Test card: past-name: explain.value names Sweet Potato Agnolotti as served']);
		expect(one('Offer the trifle.')).toEqual(['components Test card: past-name: explain.value names Blackberry Trifle as served']);
		expect(one('Is the crawfish tail meat in the meat pies from Louisiana?')).toEqual(['components Test card: past-name: explain.value names Crawfish Meat Pies as served']);
	});

	it('does not read what is only the word: a bare lobster, a bare filet, Owen Brennan, an English trifle, the agnolotti the house serves', () => {
		for (const text of ['Lobster is a clawed crustacean.', 'Restaurants buy live lobsters by air.', 'A filet is a cut of beef.', 'Owen Brennan opened the house in 1946.', 'A trifle is an English pudding.', 'Agnolotti are a filled pasta of Piedmont.', 'Pour it with the agnolotti.', 'Natchitoches meat pies are fried.']) {
			expect(run({ components: [comp(text)] })).toEqual([]);
		}
	});

	it('drops an alias a served dish prints, whole, so a served Trifle Cup frees "the trifle"', () => {
		const served = [...dishes, { id: 'd9', name: 'The Trifle Cup', section: 'Desserts' }];
		expect(run({ dishes: served, components: [comp('Offer the trifle.')] })).toEqual([]);
		expect(run({ dishes: served, components: [comp('Pour it with the BBQ lobster.')] })).toHaveLength(1);
	});

	it('lets a short name pass when the sentence says the plate is past or what changed', () => {
		expect(run({ components: [comp('The Owen’s potato was on the plate until November, now a past dish.')] })).toEqual([]);
		expect(run({ components: [comp('Gulf Shrimp & Grits took the course in place of the petite filet.')] })).toEqual([]);
		expect(run({ components: [comp('Do you mean the Owen?')] })).toEqual([]);
	});

	it('reads a clause at a time: one past mark in a long sentence no longer hides a served mention in another clause (finding 1 of the recheck of 20 December 2026)', () => {
		const sentence = 'Béarnaise begins with white wine; the past Eggs Owen’s sauce was the same; the marchand de vin on the Hussarde and the Owen is a red wine reduction with stock; the mustard cream is finished off the heat.';
		expect(run({ components: [comp(sentence)] })).toEqual(['components Test card: past-name: explain.value names Eggs Owen as served']);
		expect(run({ components: [comp('The marchand de vin on the Hussarde is a red wine reduction, as it was on the past Eggs Owen; the mustard cream is finished off the heat.')] })).toEqual([]);
		expect(run({ components: [comp('The past Redfish Véronique stood in for sole, and the Owen carried a potato.')] })).toEqual(['components Test card: past-name: explain.value names Eggs Owen as served']);
		expect(run({ components: [comp('On the Redfish Véronique, now a past dish, it stood in for sole: firm enough for the pickled grapes.')] })).toEqual([]);
	});

	it('reads the paraphrases of the second recheck, each tied to its past dish', () => {
		const one = (text: string) => run({ components: [comp(text)] });
		const names = (text: string) => one(text).map((l) => l.replace(/^.* names (.*) as served$/, '$1'));
		expect(names('The redfish comes with pickled grapes and a beurre blanc.')).toEqual(['Redfish Véronique']);
		expect(names('Our grapes are pickled with hibiscus.')).toEqual(['Redfish Véronique']);
		expect(names('A beurre blanc with grapes sits under it.')).toEqual(['Redfish Véronique']);
		expect(names('The tartare’s yolk is buried in salt and sugar until it grates.')).toEqual(['Steak Tartare Cannoli']);
		expect(names('Ask for the cured yolk.')).toEqual(['Steak Tartare Cannoli']);
		expect(names('They come with a chive rémoulade for dipping.')).toEqual(['Crawfish Meat Pies']);
		expect(names('The nduja is rendered into our white beans.')).toEqual(['Louisiana BBQ Lobster']);
		expect(names('A Rhône a step deeper than the tasting’s Côtes du Rhône.')).toEqual(['Petite Filet Mignon']);
		expect(names('Guests ask: the tasting pours a Côtes du Rhône.')).toEqual(['Petite Filet Mignon']);
		expect(names('Fruit curds: blackberry curd and a coconut chia layer.')).toEqual(['Blackberry Trifle']);
	});

	it('does not read the same words when they belong to a served plate: a plain redfish, a raw yolk, a Côtes du Rhône by the glass', () => {
		for (const text of ['The redfish is firm and mild.', 'Our redfish comes from the Gulf.', 'The tartare’s yolk is raw and sits beside it.', 'Grapes are picked in September.', 'Pour a Côtes du Rhône by the glass.', 'White beans are soaked overnight.']) {
			expect(run({ components: [comp(text)] })).toEqual([]);
		}
		const served = [...dishes, { id: 'd13', name: 'Fried Pickles', section: 'Starters', description: 'with a chive rémoulade' }, { id: 'd14', name: 'Bean Pot', section: 'Sides', description: 'our white beans, slow cooked' }];
		expect(run({ dishes: served, components: [comp('They come with a chive rémoulade for dipping.')] })).toEqual([]);
		expect(run({ dishes: served, components: [comp('The nduja is rendered into our white beans.')] })).toEqual([]);
	});

	it('reads the past Chateaubriand through its squash and sauce Foyot though a served one shares its name (third recheck, finding 12)', () => {
		const shared = [
			{ id: 'd20', name: 'Roasted Chateaubriand', section: 'Entrées', description: 'Creekstone Farms beef tenderloin, frascarelli, sauce Espagnole (serves 2)' },
			{ id: 'd21', name: 'Roasted Chateaubriand', section: 'Past menu items', description: 'beef tenderloin, roasted & glazed summer squash, sauce Foyot' }
		];
		const one = (text: string, dishesIn: unknown[] = shared) => run({ dishes: dishesIn, components: [comp(text)] });
		const names = (text: string) => one(text).map((l) => l.replace(/^.* names (.*) as served$/, '$1'));
		expect(names('Our Roasted Chateaubriand is tenderloin with glazed summer squash and sauce Foyot.')).toEqual(['Roasted Chateaubriand']);
		expect(names('On the Chateaubriand the Foyot does a necessary job.')).toEqual(['Roasted Chateaubriand']);
		expect(names('On the Roasted Chateaubriand they are the summer squash beside the roast.')).toEqual(['Roasted Chateaubriand']);
		expect(one('Until November 2026 the Chateaubriand came with sauce Foyot and glazed summer squash.')).toEqual([]);
		expect(one('Sauce Foyot was on the earlier Roasted Chateaubriand.')).toEqual([]);
		expect(one('Our Roasted Chateaubriand comes with frascarelli and sauce Espagnole.')).toEqual([]);
		expect(one('The Restaurant Foyot stood opposite the Senate.')).toEqual([]);
		expect(one('Summer squash are the tender, thin-skinned squashes.')).toEqual([]);
		/* freed when a served dish prints it */
		const printed = [...shared, { id: 'd22', name: 'Squash Blossoms', section: 'Starters', description: 'glazed summer squash, sauce Foyot' }];
		expect(one('Our Roasted Chateaubriand is tenderloin with glazed summer squash and sauce Foyot.', printed)).toEqual([]);
		/* a lexicon headword is not a claim */
		expect(run({ dishes: shared, lexicon: [{ id: 'l2', term: 'Foyot', toGuest: 'Sauce Foyot is béarnaise with a beef glaze.' }] })).toEqual([]);
		expect(run({ dishes: shared, lexicon: [{ id: 'l2', term: 'Foyot', toGuest: 'Our Chateaubriand comes with sauce Foyot.' }] })).toHaveLength(1);
	});

	it('reads every served kind, string by string', () => {
		expect(run({ wines: [{ id: 'w1', name: 'Test Wine', section: 'Whites', pairing: { value: 'The bottle for the Eggs Owen.' } }] })).toEqual(['wines Test Wine: past-name: pairing.value names Eggs Owen as served']);
		expect(run({ scenarios: [{ id: 's1', name: 'A table', answer: 'Offer the Blackberry Trifle.' }] })).toEqual(['scenarios A table: past-name: answer names Blackberry Trifle as served']);
		expect(run({ askAtLineup: [{ id: 'a1', question: 'Is the Eggs Owen on?', itemIds: ['d1'] }] })).toEqual(['askAtLineup a1: past-name: question names Eggs Owen as served']);
	});

	it('lets a sentence say the plate is past, a tasting print its course, and skips past records, sources and ids', () => {
		expect(run({ components: [comp('The Eggs Owen was on the menu until November, now a past dish.')] })).toEqual([]);
		expect(run({ lexicon: [{ id: 'l1', term: 'Course', explain: 'The first course of the tasting is the Succotash.' }] })).toEqual([]);
		expect(run({ lexicon: [{ id: 'l1', term: 'Side', explain: 'The Succotash is a side.' }] })).toHaveLength(1);
		expect(run({ wines: [{ id: 'w1', name: 'Old', section: 'Past wines', why: 'For the Eggs Owen.' }] })).toEqual([]);
		expect(run({ components: [comp('Fine.', { sources: ['the Eggs Owen page'], items: ['Eggs Owen'] })] })).toEqual([]);
	});

	it('catches the shipped pack mutated to name a past dish as served', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		h.components[0].explain.value = (h.components[0].explain.value as string) + ' Pair it with the Eggs Owen.';
		expect(engine.pastNameProblems(h).some((l) => l.startsWith(`components ${h.components[0].name}: past-name:`))).toBe(true);
	});

	it('finds none in the shipped pack', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		expect(engine.pastNameProblems(h)).toEqual([]);
	});
});

describe('the meal lint (the second recheck of 20 December 2026)', () => {
	const dishes = [
		{ id: 'd1', name: 'Roasted Chateaubriand', section: 'Entrées', meals: ['Dinner'] },
		{ id: 'd2', name: 'Creole-Spiced Hanger Steak', section: 'Entrées', meals: ['Breakfast & lunch'] },
		{ id: 'd3', name: 'Creole Hanger Steak', section: 'Entrées', meals: ['Dinner'] },
		{ id: 'd4', name: 'Fried Artichokes', section: 'Starters', meals: ['Dinner'] },
		{ id: 'd5', name: 'Crab & Corn Omelette', section: 'Starters', meals: ['Breakfast & lunch'] },
		{ id: 'd6', name: 'Popcorn Shrimp', section: 'Roost Bar & Bubbles snacks', meals: ['Bubbles at Brennan’s'] },
		{ id: 'd7', name: 'Roasted Chateaubriand', section: 'Past menu items', meals: ['Dinner'] },
		{ id: 'd8', name: 'Creole Caesar', section: 'Starters', meals: ['Breakfast & lunch', 'Dinner'] }
	];
	const wine = (over: Record<string, unknown>) => ({ id: 'w1', name: 'Test Red', section: 'Reds', ...over });
	const run = (w: Record<string, unknown>, d = dishes) => engine.mealProblems({ dishes: d, wines: [wine(w)] });

	it('flags a dish named with a meal it is not served at, in pairs, goesWith and a kept answer', () => {
		expect(run({ pairs: { value: 'Steak at lunch: the Creole-Spiced Hanger Steak first, then the Chateaubriand and the burger.' } })).toEqual(['wines Test Red: meal: pairs.value names Roasted Chateaubriand at lunch, which it is not served at']);
		expect(run({ goesWith: { value: 'Crisp salads and lunch plates: the Creole Caesar first, then the crab and corn omelette and the fried artichokes.' } })).toEqual(['wines Test Red: meal: goesWith.value names Fried Artichokes at lunch, which it is not served at']);
		expect(run({ kept: [{ q: 'How do I sell it?', a: 'Offer it with the Chateaubriand at breakfast.' }] })).toEqual(['wines Test Red: meal: kept.0.a names Roasted Chateaubriand at breakfast, which it is not served at']);
	});

	it('reads an answer by the meal its question asks about', () => {
		const kept = [{ q: 'What do guests ask?', a: 'Asked: Is it heavy for breakfast?\n\nAnswer: A glass with the Chateaubriand is lovely.' }];
		expect(run({ kept })).toEqual(['wines Test Red: meal: kept.0.a names Roasted Chateaubriand at breakfast, which it is not served at']);
		expect(run({ kept: [{ q: 'What do guests ask?', a: 'Asked: Is it heavy for breakfast?\n\nAnswer: A glass with the Creole-Spiced Hanger Steak is lovely.' }] })).toEqual([]);
	});

	it('passes a dish at its own meal, a dish after a meal word that names another, a snack with no meal, and a past or sourced record', () => {
		expect(run({ pairs: { value: 'Steak at lunch: the Creole-Spiced Hanger Steak first, then the burger; the Chateaubriand at dinner.' } })).toEqual([]);
		expect(run({ kept: [{ q: 'Careful', a: 'Do not confuse the lunch Creole-Spiced Hanger Steak with the dinner Creole hanger steak, which has its own half.' }] })).toEqual([]);
		expect(run({ pairs: { value: 'Brunch and dinner: the popcorn shrimp.' } })).toEqual([]);
		expect(run({ section: 'Past wines', pairs: { value: 'Lunch: the Chateaubriand.' } })).toEqual([]);
		expect(run({ sources: ['lunch: the Chateaubriand.'] })).toEqual([]);
	});

	it('finds none in the shipped pack', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		expect(engine.mealProblems(h)).toEqual([]);
	});
});

describe('the glass drift lint (the recheck of 19 December 2026, "Follow the drinks page")', () => {
	const glass = (id: string, name: string, producer: string, vintage: string, price: string, section = 'Medium-bodied reds') => ({ id, name, producer, vintage, glass: price, section });
	const wines = [
		glass('w1', 'Moulin d’Issan Bordeaux Supérieur 2021', "Château d'Issan", '2021', '$16'),
		glass('w2', 'Domaine de Durban Beaumes-de-Venise Rouge 2024', 'Domaine de Durban', '2024', '$19.00'),
		glass('w3', 'Domaine de Durban Muscat de Beaumes-de-Venise 2021', 'Domaine de Durban', '2021', '$13', 'Dessert wines'),
		glass('w4', 'Minuty ‘Prestige’ Côtes de Provence Rosé 2024', 'Minuty', '2024', '$17', 'Dry rosé'),
		glass('w5', 'Pazo das Brujas Albariño 2025', 'Pazo das Brujas (Familia Torres)', '2025', '$16', 'Dry & crisp whites'),
		glass('w6', 'Old Glass 2010', 'Old House', '2010', '$70', 'Past wines by the glass'),
		{ id: 'w7', name: 'Pierre Sparr Brut Rosé Crémant d’Alsace NV', producer: 'Pierre Sparr', vintage: 'NV', glass: '$18', section: 'Champagne & sparkling' },
		{ id: 'w8', name: 'Pierre Sparr Pinot Gris Alsace 2023', producer: 'Pierre Sparr', vintage: '2023', glass: '', section: 'Other whites' }
	];
	const house = (over: Record<string, unknown> = {}) => ({
		dishes: [{ id: 'd1', name: 'Hanger Steak', section: 'Entrées', kept: [{ q: 'How do I sell it?', a: 'Pour the Moulin d’Issan at $16 or the Durban at $19.' }] }],
		wines,
		cocktails: [],
		askAtLineup: [],
		components: [],
		...over
	});
	const run = (over: Record<string, unknown>) => engine.glassDriftProblems(house(over));

	it('derives its table from the wine records: the glass wines served, never a past one', () => {
		const keys = engine.glassTable(house()).map((e) => e.key);
		expect(keys).toContain('issan');
		expect(keys).toContain('durban');
		expect(keys).toContain('pazo das brujas');
		expect(keys).not.toContain('old house');
		expect(keys).not.toContain('pierre sparr');
		const durban = engine.glassTable(house()).find((e) => e.key === 'durban')!;
		expect([...durban.years].sort()).toEqual(['2021', '2024']);
		expect([...durban.prices].sort()).toEqual(['13', '19']);
	});

	it('catches a served sentence that names a glass wine with another vintage or another glass price', () => {
		expect(run({ askAtLineup: [{ id: 'a1', question: 'Moulin d’Issan Bordeaux Supérieur 2023 by the glass: is it Merlot led?' }] })).toEqual(['askAtLineup Moulin d’Issan Bordeaux Supérieur 2023 by the glass: is it Merlot led?: glass-drift: question says 2023 for Moulin d’Issan Bordeaux Supérieur 2021']);
		expect(run({ dishes: [{ id: 'd1', name: 'Hanger Steak', section: 'Entrées', kept: [{ q: 'q', a: 'Pour the Durban at $18, served cool.' }] }] })).toEqual(['dishes Hanger Steak: glass-drift: kept.0.a says $18 a glass for Domaine de Durban Beaumes-de-Venise Rouge 2024']);
		expect(run({ components: [{ id: 'c1', name: 'Minuty', explain: { value: 'Our glass is the Minuty Prestige 2025: pale and dry.' } }] })).toHaveLength(1);
		expect(run({ dishes: [{ id: 'd2', name: 'Fried Pickles', section: 'Starters', pairs: { value: 'With the 2024 Pazo das Brujas Albariño.' } }] })).toHaveLength(1);
	});

	it('leaves the vintage and price the record carries, a name two wines share, a bottle and a date', () => {
		expect(run({})).toEqual([]);
		expect(run({ askAtLineup: [{ id: 'a1', question: 'The Durban Muscat 2021 at $13 and the Durban 2024 at $19.00, then the Issan 2021.' }] })).toEqual([]);
		expect(run({ askAtLineup: [{ id: 'a1', question: 'The Binwise list of 28 November 2026 prints the Issan; read the label.' }] })).toEqual([]);
		expect(run({ askAtLineup: [{ id: 'a1', question: 'The Pierre Sparr Pinot Gris 2023 is a bottle.' }] })).toEqual([]);
		expect(run({ dishes: [{ id: 'd2', name: 'Lemon Tart', section: 'Desserts', kept: [{ q: 'q', a: 'For a bottle, the Durban at $120 is not on the list.' }] }] })).toEqual([]);
	});

	it('lets a sentence say the old figure is past, and reads no record the house files past', () => {
		expect(run({ askAtLineup: [{ id: 'a1', question: 'The Binwise list printed the Issan 2023 once; the page prints the 2021.' }] })).toEqual([]);
		expect(run({ dishes: [{ id: 'd2', name: 'Eggs Owen', section: 'Past menu items', kept: [{ q: 'q', a: 'Pour the Durban at $18.' }] }] })).toEqual([]);
	});

	it('finds none in the shipped pack, and the shipped glass table holds the seven glasses the drinks page prints', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		expect(engine.glassDriftProblems(h)).toEqual([]);
		const t = engine.glassTable(h);
		const has = (key: string, year: string, price: string) => { const e = t.find((x) => x.key === key); expect(e, key).toBeTruthy(); expect(e!.years.has(year), key + year).toBe(true); expect(e!.prices.has(price), key + price).toBe(true); };
		has('durban', '2024', '19');
		has('issan', '2021', '16');
		has('famille durand', '2024', '14');
		has('minuty', '2024', '17');
		has('courcel', '2007', '55');
		has('pazo das brujas albarino', '2025', '16');
		has('rare millesime brut', '2012', '75');
	});

	it('catches a mutation of the shipped pack: the Durban at $18 and the Issan 2023 put back', () => {
		const h = JSON.parse(readFileSync(PACK, 'utf8')).house;
		const dish = h.dishes.find((d: { name: string }) => d.name === 'Creole Hanger Steak');
		dish.kept[0].a = dish.kept[0].a.replace('$19', '$18');
		const ask = h.askAtLineup.find((a: { question: string }) => a.question.startsWith('Moulin d’Issan Bordeaux Supérieur 2021'));
		ask.question = ask.question.replace('2021', '2023');
		const found = engine.glassDriftProblems(h);
		expect(found.some((l) => l.startsWith('dishes Creole Hanger Steak') && l.includes('$18'))).toBe(true);
		expect(found.some((l) => l.startsWith('askAtLineup Moulin d’Issan') && l.includes('2023'))).toBe(true);
	});
});
