/**
 * Data access.
 *
 * The index is imported statically so the grid can paint on first byte. Detail,
 * lexicon and pairings are dynamic imports: they are a few hundred KB that
 * nothing on the landing view needs, and the service worker precaches them for
 * offline separately from the app shell.
 */
import type {
	ChapterRef,
	LexiconEntry,
	Pairing,
	PantryGroup,
	RecipeDetail,
	RecipeSummary,
	StudySemester,
	Substitution,
	CellarBottle,
	Technique,
	Palate,
	WasteVocabulary,
	Economics,
	Sanitation,
	ServiceTrack,
	Drills,
	FloorDeck,
	DeckTraps,
	DeckIndex,
	StationsData,
	TechniqueStandard,
	LevelsData,
	PlatesData,
	PrimersData
} from './types';

import indexJson from './data/recipes.index.json';
import chaptersJson from './data/chapters.json';
import totalsJson from './data/totals.json';

export const recipes = indexJson as unknown as RecipeSummary[];
export const chapters = chaptersJson as unknown as ChapterRef[];

export const bySlug = new Map(recipes.map((r) => [r.slug, r]));
export const chapterBySlug = new Map(chapters.map((c) => [c.slug, c]));

export const COURSES = [...new Set(recipes.map((r) => r.course))].sort();

/**
 * Recipes and chapters are counted from the arrays right here, which are loaded
 * anyway. Lexicon and techniques come from the emitted totals, because both of
 * those files are dynamic imports worth a few hundred KB and importing one to
 * read `.length` would put it in the eager bundle for the sake of a number in
 * the masthead. See the emit in tools/build-data.mjs for why any of this is
 * emitted rather than typed.
 */
export const TOTALS = {
	recipes: recipes.length,
	chapters: chapters.length,
	lexicon: totalsJson.lexicon,
	techniques: totalsJson.techniques,
	deck: totalsJson.deck
};

/* ---- lazy islands ---------------------------------------------------- */

let detailCache: Map<string, RecipeDetail> | null = null;
let pairingCache: Pairing[] | null = null;

export async function loadDetails(): Promise<Map<string, RecipeDetail>> {
	if (detailCache) return detailCache;
	const [full, pairings] = await Promise.all([
		import('./data/recipes.full.json'),
		import('./data/pairings.json')
	]);
	pairingCache = pairings.default as unknown as Pairing[];
	detailCache = new Map(
		(full.default as unknown as RecipeDetail[]).map((d) => [d.slug, d])
	);
	return detailCache;
}

export async function loadDetail(slug: string): Promise<RecipeDetail | undefined> {
	return (await loadDetails()).get(slug);
}

export async function loadPairings(): Promise<Pairing[]> {
	if (!pairingCache) await loadDetails();
	return pairingCache!;
}

let lexiconCache: LexiconEntry[] | null = null;
export async function loadLexicon(): Promise<LexiconEntry[]> {
	if (!lexiconCache) {
		lexiconCache = (await import('./data/lexicon.json')).default as unknown as LexiconEntry[];
	}
	return lexiconCache;
}

export async function loadPantry(): Promise<PantryGroup[]> {
	return (await import('./data/pantry.json')).default as unknown as PantryGroup[];
}

export async function loadStudy(): Promise<StudySemester[]> {
	return (await import('./data/study.json')).default as unknown as StudySemester[];
}

export async function loadSubstitutions(): Promise<Substitution[]> {
	return (await import('./data/substitutions.json')).default as unknown as Substitution[];
}

export async function loadCellar(): Promise<CellarBottle[]> {
	return (await import('./data/cellar.json')).default as unknown as CellarBottle[];
}

let stationsCache: StationsData | null = null;
export async function loadStations(): Promise<StationsData> {
	if (!stationsCache) {
		stationsCache = (await import('./data/stations.json')).default as unknown as StationsData;
	}
	return stationsCache;
}

/** The four levels: what each holds, and the counts the level cards print.
 *  Small and precached: the home paints its cards from it. */
let levelsCache: LevelsData | null = null;
export async function loadLevels(): Promise<LevelsData> {
	if (!levelsCache) {
		levelsCache = (await import('./data/levels.json')).default as unknown as LevelsData;
	}
	return levelsCache;
}

/** The Plates' transcriptions: small enough to install, read by the wall, the
 *  level pages and the pages that link back to a plate. The images are not
 *  here: a page asks for its picture by URL, on demand. */
let platesCache: PlatesData | null = null;
export async function loadPlates(): Promise<PlatesData> {
	if (!platesCache) {
		platesCache = (await import('./data/plates.json')).default as unknown as PlatesData;
	}
	return platesCache;
}

/** The primers: one reader per level per subsection, the text of the
 *  `/level/[n]/read` pages. Precached, so the shell rebuilds them offline. */
let primersCache: PrimersData | null = null;
export async function loadPrimers(): Promise<PrimersData> {
	if (!primersCache) {
		primersCache = (await import('./data/primers.json')).default as unknown as PrimersData;
	}
	return primersCache;
}

let drillsCache: Drills | null = null;
export async function loadDrills(): Promise<Drills> {
	if (!drillsCache) {
		drillsCache = (await import('./data/drills.json')).default as unknown as Drills;
	}
	return drillsCache;
}

let floorDeckCache: FloorDeck | null = null;
export async function loadFloorDeck(): Promise<FloorDeck> {
	if (!floorDeckCache) {
		floorDeckCache = (await import('./data/floor-deck.json')).default as unknown as FloorDeck;
	}
	return floorDeckCache;
}

/* The written test's wrong answers, and the ONLY loader for them. A card never
   shows a trap, and the way that stays true is that nothing but the test route
   calls this: floor-deck-contract.test.ts scans the routes for the name. */
let deckTrapsCache: DeckTraps | null = null;
export async function loadDeckTraps(): Promise<DeckTraps> {
	if (!deckTrapsCache) {
		deckTrapsCache = (await import('./data/floor-deck.traps.json')).default as unknown as DeckTraps;
	}
	return deckTrapsCache;
}

/* Ids, terms and the Lexicon reverse map: what the Lexicon page and the tiles
   need. Never load the whole deck in a page's `load` for the sake of these:
   load data is inlined into the prerendered HTML. */
let deckIndexCache: DeckIndex | null = null;
export async function loadDeckIndex(): Promise<DeckIndex> {
	if (!deckIndexCache) {
		deckIndexCache = (await import('./data/floor-deck.index.json')).default as unknown as DeckIndex;
	}
	return deckIndexCache;
}

let serviceTrackCache: ServiceTrack | null = null;
export async function loadServiceTrack(): Promise<ServiceTrack> {
	if (!serviceTrackCache) {
		serviceTrackCache = (await import('./data/service-track.json')).default as unknown as ServiceTrack;
	}
	return serviceTrackCache;
}

let sanitationCache: Sanitation | null = null;
export async function loadSanitation(): Promise<Sanitation> {
	if (!sanitationCache) {
		sanitationCache = (await import('./data/sanitation.json')).default as unknown as Sanitation;
	}
	return sanitationCache;
}

let economicsCache: Economics | null = null;
let wasteCache: WasteVocabulary | null = null;

/** The waste log's reason codes. Tiny, but gated: see tools/derive/waste.mjs. */
export async function loadWaste(): Promise<WasteVocabulary> {
	if (!wasteCache) {
		wasteCache = (await import('./data/waste.json')).default as unknown as WasteVocabulary;
	}
	return wasteCache;
}

export async function loadEconomics(): Promise<Economics> {
	if (!economicsCache) {
		economicsCache = (await import('./data/economics.json')).default as unknown as Economics;
	}
	return economicsCache;
}

let palateCache: Palate | null = null;
export async function loadPalate(): Promise<Palate> {
	if (!palateCache) {
		palateCache = (await import('./data/palate.json')).default as unknown as Palate;
	}
	return palateCache;
}

let techniqueCache: Technique[] | null = null;
export async function loadTechniques(): Promise<Technique[]> {
	if (!techniqueCache) {
		techniqueCache = (await import('./data/techniques.json')).default as unknown as Technique[];
	}
	return techniqueCache;
}

/**
 * The technique standards, keyed by slug for the `judgedBy` join.
 *
 * A separate file from techniques.json on purpose: that one is 119KB of
 * definitions and the recipe page needs none of it, only the marks.
 */
let calibrationCache: unknown = null;
/** The calibration ladders: authored apparatus, see tools/derive/calibration.mjs. */
export async function loadCalibration() {
	if (!calibrationCache) {
		calibrationCache = (await import('./data/calibration.json')).default;
	}
	return calibrationCache as {
		cups: number;
		trials: number;
		passAt: number;
		ladders: Array<{
			taste: string;
			label: string;
			substance: string;
			unit: string;
			per: string;
			note: string;
			levels: Array<{ level: number; base: number; odd: number }>;
		}>;
	};
}

let techniqueStandardCache: Map<string, TechniqueStandard> | null = null;
export async function loadTechniqueStandards(): Promise<Map<string, TechniqueStandard>> {
	if (!techniqueStandardCache) {
		const rows = (await import('./data/technique-standards.json'))
			.default as unknown as TechniqueStandard[];
		techniqueStandardCache = new Map(rows.map((r) => [r.slug, r]));
	}
	return techniqueStandardCache;
}

/**
 * The sommelier's safety net, used verbatim for family recipes (pairingId -1),
 * whose dishes no decision tree has tasted. Same text as the original's final
 * else branch (L3600 tail), honest, and true of nearly any plate.
 */
export const DEFAULT_PAIRING: Pairing = {
	pour: 'Champagne: when lost, bubbles',
	alt: 'Cru Beaujolais, lightly chilled',
	beer: 'Pilsner',
	zeroProof: 'Sparkling water with citrus',
	why: 'The universal donors: acid, bubbles, and low tannin rescue nearly any plate, the sommelier’s honest safety net.'
};

/**
 * Where a recipe's page lives. Guide recipes have prerendered pages under
 * /recipe/; family recipes are client-only under /family/ (their data is in
 * IndexedDB: see routes/family/[slug]/+page.ts). Every link generator goes
 * through here so the split lives in exactly one place.
 */
export function recipeHref(r: Pick<RecipeSummary, 'slug' | 'source'>): string {
	return r.source === 'family' ? `/family/${r.slug}` : `/recipe/${r.slug}`;
}

/* ---- formatting ------------------------------------------------------ */

/**
 * "75 min" / "2 h" / "2 h 30 m", ported exactly from fmtTime (L1847).
 * The 90-minute threshold is deliberate: "75 min" scans faster on a card than
 * "1 h 15 m", and the original got that right.
 */
export function formatTime(minutes: number): string {
	if (minutes < 90) return `${minutes} min`;
	if (minutes % 60 === 0) return `${minutes / 60} h`;
	return `${Math.floor(minutes / 60)} h ${minutes % 60} m`;
}

/** The longest written wait is planning guidance, never an elapsed total. */
export function recipeTime(r: RecipeSummary): string {
	return (r.source === 'family' ? '' : 'Active ') + formatTime(r.minutes) + ((r.advanceMin ?? 0) >= 60 && r.advancePhrase ? ' · allow for ' + r.advancePhrase : '');
}
