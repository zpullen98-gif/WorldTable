<!--
  Practise (docs/consolidation-design.md 2.6 and 3.7; the Practise tab since
  17 Oct 2026): one deck picker in front of the app's three card engines,
  with the quiz doors beside the decks they drill, one deck screen, one card
  screen. The rounds themselves still run on their own pages (/quizzes for
  the quick quiz, /menu/quiz for the house's, the level's and Cuisine's on
  theirs); this root is the one place that lists them.

    the root      Due today first and alone; Quick quiz (its line from
                  lib/quick-quiz, a link to /quizzes?quick=1, so Back from
                  the round returns here); the house by name (the whole
                  menu, Tasting courses, a deck per section but none for a
                  section only the tastings serve, My weak ones, Part by
                  part, Producers, then its five rounds: The dishes, Drill
                  the menu, Pairings, Say it back, Guest at the table), Fall
                  2026 (the four fall decks), What it's made of
                  (Ingredients, Techniques, Stories: one card per component)
                  and Your culinary terms (the Fieldbook's decks); Cuisine
                  (a deck per chapter that holds cards at the chosen level
                  (cz:ch:{key}), Every Cuisine card (cz:all), each card a
                  z: reference, then its three rounds); the level (its
                  Floor Deck sections, the Lexicon's deck and its four
                  rounds); Hands on; the level's test; Reference cards (the
                  whole Floor Deck, Keeps slipping). The quiz doors' words
                  are lib/practise-rows.ts, shared with /quizzes. A study
                  card's Flash these components opens item-components:{id};
                  a tasting menu's Flash the courses opens tasting:{id}, its
                  courses in printed order; Producers deals the cards of
                  every producer behind a dish (the bar's and the cellar's
                  are their rooms' to deal), and a card's Flash these
                  producers opens item-producers:{id}
    a deck        ?deck={id}: its name, "{n} cards · {m} learnt", Narrow this
                  deck where the engine has a filter, and Start
    the run       ?deck={id}&run=1: the card screen (DeckFrame.svelte), then
                  the deck summary with Study the misses and Another deck

  ONE PRERENDERED PAGE. The deck screen and the run are shallow entries of
  it (stores/nav.svelte.ts pushShallow), so the phone's back gesture and the
  Back control step through them and no route is added for them. The whole
  run rides in its entry's page state (the cards, the place, the tally), so
  a pop back into it from another page draws it exactly as it was, and every
  card after the first replaces the entry: Back from card nine is the deck
  screen. A cold load or a reload of a run with no state falls to its parent
  with a replace (Due today: to this root; the misses deal again from the
  members in their address).

  Prerendered pages may not read the query at load: it is read in
  afterNavigate (the /lexicon pattern), and the decks are dealt once the
  files and the record are in.

  WHAT A GRADE WRITES, by the engine the card came from, nothing new:
    a house dish card   card-item in the house drill slot, as the study
                        view's flash cards always wrote (Part by part:
                        card-{kind}; a component's card: card-component
                        under the component's id; a tasting course's
                        card: card-tasting-{n} under the tasting's id; a
                        producer card: card-producer-{n} under the
                        component's id)
    a Floor Deck card   Got it records `close` (FLIP_GRADES.had), Again
                        records `missed` and sends the card round once more,
                        once per card per local day (flipRecordable)
    a Lexicon term      nothing, as the Lexicon's own cards recorded nothing
    a Cuisine card      session.markDrilled('cuisine:<id>'): Got it `met`,
                        Again `missed` and sent round once more, once per
                        card per local day (lib/cuisine.ts recordable), the
                        grade Cuisine's own card screen writes; dealt
                        by dealCards (due, then new in teaching order, then
                        the rest, twenty a run)
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { loadFloorDeck, loadLexicon, loadPlates } from '$lib/data';
	import { cuisine } from '$lib/stores/cuisine.svelte';
	import { cardGrade, cardsInScope, czSlug, dealCards, recordable, type CzCard, type CzEntry, type CzTuple } from '$lib/cuisine';
	import CzCardFace from '$lib/components/cuisine/CzCardFace.svelte';
	import { plateIndexes } from '$lib/plates';
	import { session } from '$lib/stores/session.svelte';
	import { house } from '$lib/stores/house.svelte';
	import { levels } from '$lib/stores/levels.svelte';
	import { today } from '$lib/stores/today.svelte';
	import { nav, restoreScroll } from '$lib/stores/nav.svelte';
	import { markStudied } from '$lib/oot-studied';
	import { drilledKey, markDrilled } from '$lib/house-drilled';
	import { fallCardById, fallItemById, fallMembers, fallDeckName, fallGradeKey, fallVerdicts, fallPractice, fallSourceById, type FallCard } from '$lib/fall-menu';
	import AnswerReading from '$lib/components/AnswerReading.svelte';
	import { houseAnswerReading, fallAnswerReading } from '$lib/house-answer-reading';
	import FallTeachingImage from '$lib/components/FallTeachingImage.svelte';
	import FinalDishImage from '$lib/components/FinalDishImage.svelte';
	import { foundationsCategories, foundationsEntries, foundationEntryById, foundationEntryByRef, foundationsMembers, foundationsPractice, foundationsDeckName, foundationLogKey, foundationRecordable, resolveFoundation } from '$lib/foundations';
	import FoundationReading from '$lib/components/FoundationReading.svelte';
	import { itemCards, latestVerdicts, mealsOf, inMeal, findItem, isFixedPrice, producersFor, say, tastingInMeal, tastingOnlyIds, type ItemCard } from '$lib/study';
	import { buildFlashcards, readyKinds, type Flashcard } from '$lib/house/house-drills';
	import { LEVEL_KEYS } from '$lib/levels';
	import { quickLine as quickLineFor } from '$lib/quick-quiz';
	import { cuisineQuizRows, handsOnRows, houseQuizRows, levelQuizRows, levelTestRow } from '$lib/practise-rows';
	import { offersRoundLength, practiceMatches, PRACTICE_ROUND, shortPractice } from '$lib/practise-flow';
	import { COMPONENT_KINDS, COMPONENT_LABELS, componentsFor, isPast, type ComponentKind } from '$lib/house/house-schema';
	import { shuffleWith, shufflePastLast, tableProducerCards } from '$lib/house-drill-round';
	import { FLIP_GRADES, deckLog, flipRecordable, liveSections, pickSession, scopeFromSearch, slipping } from '$lib/floor-deck';
	import { metSlugs } from '$lib/repertoire';
	import FloorCard, { type OpenLayers } from '$lib/components/FloorCard.svelte';
	import DeckFrame from '$lib/components/DeckFrame.svelte';
	import ScopeChip from '$lib/components/ScopeChip.svelte';
	import FolioLinks from '$lib/components/FolioLinks.svelte';
	import { foliosForDish } from '$lib/teaching-folios';
	import { foliosForComponent, foliosForTastingCourse } from '$lib/folio-connections';
	import type { DeckCard, DeckLevel, FloorDeck, LexiconEntry } from '$lib/types';
	import type { Snapshot } from './$types';

	let { data } = $props();

	type Fc = NonNullable<App.PageState['fc']>;

	/* ---- the files and the record ---------------------------------------- */
	let deck = $state<FloorDeck | null>(null);
	let lexicon = $state<LexiconEntry[] | null>(null);
	let lexiconLoading = $state(false);
	let lexiconFailed = $state(false);
	let deckFailed = $state(false);
	let plateOf = $state<ReadonlyMap<string, { slug: string; title: string }>>(new Map());
	let mounted = $state(false);

	onMount(() => {
		mounted = true;
		today.load();
		void levels.load();
		void cuisine.load();
		needDeck();
		void loadPlates().then(
			(p) => (plateOf = plateIndexes(p).byCard),
			() => {
				/* a card stands without its plate door */
			}
		);
	});

	function needDeck() {
		deckFailed = false;
		void loadFloorDeck().then(
			(d) => (deck = d),
			() => {
				deckFailed = true;
			}
		);
	}

	function needLexicon() {
		if (lexicon || lexiconLoading || lexiconFailed) return;
		lexiconLoading = true;
		void loadLexicon().then((l) => (lexicon = l), () => { lexiconFailed = true; }).finally(() => { lexiconLoading = false; });
	}

	const chosen = $derived<DeckLevel>(mounted ? levels.chosen : 1);
	const nameOf = (n: DeckLevel) => data.levelInfo.find((l) => l.level === n)?.name ?? '';
	const levelName = $derived(nameOf(chosen));
	const current = $derived(house.current);
	const verdicts = $derived(current ? latestVerdicts(current.id, today.drilled) : new Map());
	const met = $derived(metSlugs(session.drillLog));

	/* ---- where we are ---------------------------------------------------- */
	const fc = $derived<Fc | null>(((page.state ?? {}) as App.PageState).fc ?? null);
	const screen = $derived(!fc ? 'root' : !fc.run ? 'deck' : fc.done ? 'summary' : 'card');
	$effect(() => { if (fc?.deck.startsWith('foundations')) needLexicon(); });
	let all = $state(false);
	/** A run asked for by a link (Due today, Start, a card's door), dealt once the files are in. */
	let pending = $state<{ deck: string; run: boolean; card: string; meal: string; search: string } | null>(null);

	afterNavigate((n) => {
		const p = new URLSearchParams(location.search);
		all = p.get('all') === '1';
		pending = null;
		if (fc) return; // a pop: the entry's own state draws it
		const id = p.get('deck');
		if (!id) return;
		const run = p.get('run') === '1';
		const card = p.get('card') ?? '';
		/* A reload or a cold link of a run has no hand to show: its parent, at
		   once and without waiting for the files, so a quick Back press cannot
		   land on the screen it was about to fall to. On a reload whose entry
		   beneath is that parent, one step back rather than a replace, so the
		   next Back does not show the same screen twice. A tick first, so the
		   layout's afterNavigate (which runs after this one) has read the
		   depth. The misses deal again from their address; a card asked for by
		   name is drawn. */
		if (n.type === 'enter' && run && id !== 'misses' && id !== 'foundations:misses' && !card) {
			void tick().then(() => {
				if (id === 'due') nav.fallTo(`${base}/flashcards`, {});
				else nav.fallTo(deckUrl(id), { fc: { deck: id, meal: p.get('meal') || undefined } });
			});
			return;
		}
		pending = { deck: id, run, card, meal: p.get('meal') ?? '', search: location.search };
	});

	/* ---- the decks ------------------------------------------------------- */
	const sections = $derived(deck ? liveSections(deck) : []);
	const sectionTitle = (key: string) => deck?.sections.find((s) => s.key === key)?.title ?? key;
	const houseCards = $derived(current ? itemCards(current, 'dish', { all: true }) : []);
	/* A deck per section, in the house's order. A section that holds only dishes a tasting serves (the
	   Brennan's 'Tasting menus': the filet, the baked apple, the lobster and the duck) gets no door: its
	   dishes are dealt in course order by Tasting courses and each menu's own deck, and a section deck
	   would mix the two menus again. They stay in The whole menu. A past section ('Past menu items')
	   gets no door either: its dishes are read from the Menu list, and The whole menu deals them last. */
	const tastOnly = $derived(current ? tastingOnlyIds(current) : new Set<string>());
	const houseSections = $derived.by(() => {
		const order: string[] = [];
		const count = new Map<string, number>();
		const listed = new Set<string>();
		for (const c of houseCards) {
			if (!count.has(c.section)) order.push(c.section);
			count.set(c.section, (count.get(c.section) ?? 0) + 1);
			if (!tastOnly.has(c.itemId) && !isPast(c)) listed.add(c.section);
		}
		return order.filter((s) => listed.has(s)).map((s) => ({ section: s, count: count.get(s) ?? 0 }));
	});
	const engineCards = $derived(current ? buildFlashcards(current) : []);
	/* Part by part is the items' own cards; a component's card (one per component, shared by every
	   item that uses it) is dealt by the component decks: components, components:{kind} and
	   item-components:{id}, each card a k: reference under the component's id. */
	const parts = $derived(engineCards.filter((c) => c.kind !== 'component' && c.kind !== 'tasting' && c.kind !== 'producer'));
	/* The tasting courses: one card per course, in the order the menu prints them, dealt in that order
	   (never shuffled: the order is what is learnt). Each is an s: reference, {tastingId}/{n}. */
	const tasteKey = (c: Flashcard) => `${c.itemId}/${c.course ?? 0}`;
	const tasteCards = $derived(engineCards.filter((c) => c.kind === 'tasting'));
	const tasteByKey = $derived(new Map(tasteCards.map((c) => [tasteKey(c), c])));
	const tasteGrade = (c: Flashcard) => 'card-tasting-' + (c.course ?? 0);
	const compCards = $derived(new Map(engineCards.filter((c) => c.kind === 'component').map((c) => [c.itemId, c])));
	const compKind = $derived(new Map((current?.components ?? []).map((c) => [c.id, c.kind])));
	const compRefs = (ids: string[]) => ids.filter((id) => compCards.has(id)).map((id) => `k:${id}`);
	/* The producers: up to three cards per kept profile (house-drills.ts producerCards), each an r:
	   reference, {componentId}/{n}, graded card-producer-{n} under the component's id. The Producers deck
	   deals, shuffled, the cards of the producers behind a dish only (house-drill-round.ts
	   tableProducerCards): a producer At the bar or In the cellar is its own room's to deal, so the
	   engine's deck is narrowed here and the engine left as it is. An item's producer deck (a card's Flash these producers) deals
	   the item's producers in the order its card shows them, each producer's cards in order; every
	   producer card stays readable by its reference, so a miss from either deck deals again. */
	const prodKey = (c: Flashcard) => `${c.itemId}/${c.n ?? 0}`;
	const prodCards = $derived(engineCards.filter((c) => c.kind === 'producer'));
	const dishProdCards = $derived(current ? tableProducerCards(current, engineCards) : []);
	const prodByKey = $derived(new Map(prodCards.map((c) => [prodKey(c), c])));
	const prodGrade = (c: Flashcard) => 'card-producer-' + (c.n ?? 0);
	const weakIds = $derived(houseCards.filter((c) => !isPast(c) && verdicts.get(c.itemId) === 'again').map((c) => c.itemId));
	const lexAt = (n: DeckLevel) => levels.data?.items.lexicon[String(n)] ?? [];
	/* The whole Lexicon is every term it holds (design 3.7), placed at a level
	   or not: the Lexicon's own card mode is gone, so a term left out here
	   could never be flipped. */
	const allLexicon = $derived((lexicon ?? []).map((e) => e.slug));
	$effect(() => {
		if (all) needLexicon();
	});
	const slipped = $derived(deck ? slipping(deck, session.drillLog, Date.now()) : []);
	const dueNow = $derived(today.at(chosen));
	const fallLatest = $derived(fallVerdicts(today.drilled));

	/* Cuisine's cards (under Brennan's): z: references, read from its index, a
	   chapter's bodies loaded when one of its cards is on show. A chapter deck
	   holds the chapter's cards at the chosen level, or at every level under
	   Show all or Narrow this deck's Every level; Every Cuisine card is every
	   level always. */
	const czIndex = $derived(cuisine.index);
	const czChapterTitle = (key: string) => czIndex?.chapters.find((c) => c.key === key)?.title ?? 'A chapter';
	function czCards(id: string, every = false): CzTuple[] {
		if (!czIndex) return [];
		if (id === 'cz:all') return cardsInScope(czIndex, { kind: 'all' });
		if (id.startsWith('cz:ch:')) {
			const cards = cardsInScope(czIndex, { kind: 'chapter', key: id.slice(6) });
			return all || every ? cards : cards.filter((c) => c[2] === chosen);
		}
		return [];
	}
	/** True while a z: card's chapter is still on its way (never once its own file, or the index, has failed). */
	function czOpening(ref: string | undefined): boolean {
		if (!ref?.startsWith('z:')) return false;
		if (!czIndex) return !cuisine.failed;
		const ch = cuisine.chaptersOfCards([ref.slice(2)])[0];
		return !!ch && !cuisine.has(ch) && !cuisine.chapterFailed(ch);
	}

	/** A deck's name, for its heading, its row and the card screen's position line. */
	function deckName(id: string): string {
		if (id === 'foundations:misses') return 'Your culinary terms · practise again';
		if (id === 'foundations' || id.startsWith('foundations:')) return foundationsDeckName(id);
		if (id === 'fall' || id.startsWith('fall:')) return fallDeckName(id);
		if (id === 'due') return 'Due today';
		if (id === 'menu') return 'The whole menu';
		if (id === 'menu-weak') return 'My weak ones';
		if (id === 'menu-parts') return 'Part by part';
		if (id === 'misses') return 'The misses';
		if (id === 'deck-all') return 'The whole Floor Deck';
		if (id === 'deck-slipping') return 'Keeps slipping';
		if (id === 'lexicon') return `The Lexicon at ${levelName}`;
		if (id === 'lexicon-all') return 'The whole Lexicon';
		if (id.startsWith('menu:')) return id.slice(5);
		if (id.startsWith('item:')) return (current && findItem(current, id.slice(5))?.name) || 'One dish';
		if (id === 'tastings') return say('deckTastings');
		if (id.startsWith('tasting:')) return say('deckTasting', { name: current?.tastings.find((t) => t.id === id.slice(8))?.name ?? 'A tasting' });
		if (id === 'components') return 'Every component';
		if (id.startsWith('components:')) return COMPONENT_LABELS[id.slice(11) as ComponentKind] ?? 'Components';
		if (id.startsWith('item-components:')) return say('deckItem', { name: (current && findItem(current, id.slice(16))?.name) || 'One item' });
		if (id === 'producers') return say('deckProducers');
		if (id.startsWith('item-producers:')) return say('deckItemProducers', { name: (current && findItem(current, id.slice(15))?.name) || 'One item' });
		if (id.startsWith('deck:')) return sectionTitle(id.slice(5));
		if (id === 'cz:all') return 'Every Cuisine card';
		if (id.startsWith('cz:ch:')) return `Cuisine · ${czChapterTitle(id.slice(6))}`;
		return 'A deck';
	}

	/** Every card a deck holds, before any dealing, as references. */
	function members(id: string, opts: { meal?: string; every?: boolean } = {}): string[] {
		if (id === 'foundations:today') return foundationsPractice(session.drillLog, Date.now());
		if (id === 'foundations' || id.startsWith('foundations:')) return foundationsMembers(id);
		if (id === 'fall:today') return fallPractice(today.drilled).map((c) => `f:${c.id}`);
		if (id === 'fall' || id.startsWith('fall:')) return fallMembers(id).map((c) => `f:${c.id}`);
		const meal = opts.meal ?? '';
		const keepMeal = (c: ItemCard) => {
			if (!meal || !current) return true;
			const it = findItem(current, c.itemId);
			return !it || inMeal(it, meal);
		};
		if (id === 'due') return dueNow?.refs ?? [];
		if (id === 'menu') return houseCards.filter(keepMeal).map((c) => `h:${c.itemId}`);
		if (id === 'menu-weak') return houseCards.filter((c) => weakIds.includes(c.itemId)).map((c) => `h:${c.itemId}`);
		if (id.startsWith('menu:')) return houseCards.filter((c) => c.section === id.slice(5) && keepMeal(c)).map((c) => `h:${c.itemId}`);
		if (id.startsWith('item:')) {
			const itemId = id.slice(5);
			return [
				...houseCards.filter((c) => c.itemId === itemId).map((c) => `h:${c.itemId}`),
				...parts.map((p, i) => ({ p, i })).filter(({ p }) => p.itemId === itemId).map(({ i }) => `p:${i}`)
			];
		}
		if (id === 'menu-parts') return parts.map((_, i) => `p:${i}`);
		if (id === 'tastings' || id.startsWith('tasting:')) {
			const one = id.startsWith('tasting:') ? id.slice(8) : '';
			/* A fixed price menu (the Thanksgiving Day menu) is not a tasting: its three course cards are its own deck, tasting:{id}, never Tasting courses. */
			const served = new Set((current?.tastings ?? []).filter((t) => tastingInMeal(t, meal) && !isFixedPrice(t)).map((t) => t.id));
			return tasteCards.filter((c) => (one ? c.itemId === one : served.has(c.itemId))).map((c) => `s:${tasteKey(c)}`);
		}
		if (id === 'components') return compRefs([...compCards.keys()]);
		if (id.startsWith('components:')) return compRefs([...compCards.keys()].filter((c) => compKind.get(c) === id.slice(11)));
		/* The item's components in the order its card shows them: Ingredients, Techniques, Stories. */
		if (id.startsWith('item-components:')) {
			const mine = current ? componentsFor(current, id.slice(16)) : [];
			return compRefs(COMPONENT_KINDS.flatMap((k) => mine.filter((c) => c.kind === k).map((c) => c.id)));
		}
		if (id === 'producers') return dishProdCards.map((c) => `r:${prodKey(c)}`);
		if (id.startsWith('item-producers:')) {
			const mine = current ? producersFor(current, id.slice(15)).map((r) => r.id) : [];
			return mine.flatMap((cid) => prodCards.filter((c) => c.itemId === cid).map((c) => `r:${prodKey(c)}`));
		}
		if (id === 'deck-all') return deck ? deck.cards.map((c) => `c:${c.id}`) : [];
		if (id === 'deck-slipping') return slipped.map((c) => `c:${c.id}`);
		if (id.startsWith('deck:')) {
			const key = id.slice(5);
			return deck ? deck.cards.filter((c) => c.section === key && (all || opts.every || c.level === chosen)).map((c) => `c:${c.id}`) : [];
		}
		if (id === 'lexicon') return lexAt(chosen).map((s) => `t:${s}`);
		if (id === 'lexicon-all') return allLexicon.map((s) => `t:${s}`);
		if (id.startsWith('cz:')) return czCards(id, opts.every).map((c) => `z:${c[0]}`);
		return [];
	}

	/** How many of a deck's cards are learnt: graded got it last time, or met on the ladder. */
	function learnt(refs: readonly string[]): number {
		let n = 0;
		for (const r of refs) {
			const [k, id] = [r.slice(0, 1), r.slice(2)];
			if (k === 'f' && fallLatest.get(id)?.v === 'met') n++;
			if (k === 'h' && verdicts.get(id) === 'got') n++;
			else if ((k === 'c' || k === 't') && met.has(id)) n++;
			else if (k === 'p') {
				const card = parts[Number(id)];
				if (card && current && today.drilled.some((e) => e.k === drilledKey(current.id, card.itemId, 'card-' + card.kind) && e.v !== 'missed')) n++;
			} else if (k === 'k' && current && today.drilled.some((e) => e.k === drilledKey(current.id, id, 'card-component') && e.v !== 'missed')) n++;
			else if (k === 'r') {
				const card = prodByKey.get(id);
				if (card && current && today.drilled.some((e) => e.k === drilledKey(current.id, card.itemId, prodGrade(card)) && e.v !== 'missed')) n++;
			}
			else if (k === 's') {
				const card = tasteByKey.get(id);
				if (card && current && today.drilled.some((e) => e.k === drilledKey(current.id, card.itemId, tasteGrade(card)) && e.v !== 'missed')) n++;
			} else if (k === 'z' && met.has(czSlug(id))) n++;
		}
		return n;
	}

	/** A card asked for by name leads the run; one the deck no longer holds is said, never dealt. */
	let missingCard = $state('');
	function withCard(picked: string[], card: string | undefined): string[] {
		missingCard = '';
		if (!card) return picked;
		if (!deck?.cards.some((c) => c.id === card)) {
			missingCard = card;
			return picked;
		}
		return [`c:${card}`, ...picked.filter((r) => r !== `c:${card}`)];
	}

	/** The run: the cards in the order they are shown. */
	function deal(id: string, opts: { meal?: string; every?: boolean; card?: string; search?: string } = {}): string[] {
		if (id === 'foundations:misses') {
			return [...new Set((new URLSearchParams(opts.search ?? location.search).get('refs') ?? '').split(',').filter(ref => foundationEntryByRef.has(ref)))];
		}
		if (id === 'foundations:today' || id.startsWith('foundations:item:')) return members(id);
		if (id === 'fall:today' || id.startsWith('fall:item:')) return members(id);
		const now = Date.now();
		if (id === 'due') return [...(dueNow?.refs ?? [])];
		if (id === 'misses') {
			const p = new URLSearchParams(opts.search ?? location.search);
			const list = (k: string) => (p.get(k) ?? '').split(',').map((s) => s.trim()).filter(Boolean);
			return [...list('f').filter((id) => fallCardById.has(id)).map((x) => `f:${x}`), ...list('h').map((x) => `h:${x}`), ...list('c').map((x) => `c:${x}`), ...list('t').map((x) => `t:${x}`), ...list('k').map((x) => `k:${x}`), ...list('s').map((x) => `s:${x}`), ...list('r').map((x) => `r:${x}`), ...list('z').map((x) => `z:${x}`)];
		}
		/* Cuisine's own order, never a shuffle: what is due, then what is new in teaching order, then the rest. */
		if (id.startsWith('cz:')) return dealCards(czCards(id, opts.every), session.drillLog, now).refs.map((c) => `z:${c}`);
		if (id.startsWith('deck:') && deck) {
			const key = id.slice(5);
			const lv = all || opts.every ? null : new Set([chosen]);
			let picked = pickSession(deck, session.drillLog, now, { scope: new Set([key]), levels: lv }).map((c) => `c:${c.id}`);
			return withCard(picked, opts.card);
		}
		if (id === 'deck-all' && deck) {
			const { scope, levels: lv } = scopeFromSearch(opts.search ?? '', deck);
			const focus = new URLSearchParams(opts.search ?? '').get('focus') === 'misses' ? 'misses' : null;
			const picked = pickSession(deck, session.drillLog, now, { scope, levels: lv, focus }).map((c) => `c:${c.id}`);
			return withCard(picked, opts.card);
		}
		if (id.startsWith('item:') || id.startsWith('item-components:') || id.startsWith('item-producers:') || id === 'tastings' || id.startsWith('tasting:')) return members(id, opts);
		/* The whole menu keeps every dish and deals the past ones last, so a short sitting holds none of them. */
		if (id === 'menu') {
			const past = new Set(houseCards.filter(isPast).map((c) => `h:${c.itemId}`));
			return shufflePastLast(members(id, opts), (r) => past.has(r), Math.random);
		}
		return shuffleWith(members(id, opts), Math.random);
	}

	/* ---- the moves ------------------------------------------------------- */
	const deckUrl = (id: string) => `${base}/flashcards?deck=${encodeURIComponent(id)}`;

	function openDeck(id: string) {
		nav.pushShallow(deckUrl(id), { fc: { deck: id } });
	}

	function runState(id: string, refs: string[], extra: Partial<Fc> = {}): Fc {
		const logged = new Set(session.drillLog.map(e => e.slug));
		const drilled = new Set(today.drilled.map(e => e.k));
		const previewRefs = extra.flipped || id.includes('misses') ? [] : refs.filter(ref => {
			const key = ref.slice(2);
			const foundation = id.startsWith('foundations') && foundationEntryByRef.get(ref);
			if (foundation) return !logged.has(foundationLogKey(foundation));
			if (ref.startsWith('z:')) return !logged.has(czSlug(key));
			if (ref.startsWith('c:') || ref.startsWith('t:')) return !logged.has(key);
			if (ref.startsWith('f:')) return !fallLatest.has(key);
			if (ref.startsWith('h:')) return !verdicts.has(key);
			const r = resolveRef(ref);
			if (!r || !current) return false;
			if (r.kind === 'p' || r.kind === 'k' || r.kind === 's' || r.kind === 'r') {
				const gradeKey = r.kind === 's' ? tasteGrade(r.card) : r.kind === 'r' ? prodGrade(r.card) : 'card-' + r.card.kind;
				return !drilled.has(drilledKey(current.id, r.card.itemId, gradeKey));
			}
			return false;
		});
		return { deck: id, run: true, refs, previewRefs, i: 0, flipped: false, got: 0, again: 0, missed: [], done: refs.length === 0, ...extra };
	}

	function startRun(id: string, opts: { meal?: string; every?: boolean; full?: boolean } = {}) {
		const refs = shortPractice(id, deal(id, opts), opts.full);
		if (refs.some((r) => r.startsWith('t:'))) needLexicon();
		nav.pushShallow(`${deckUrl(id)}&run=1`, { fc: runState(id, refs, opts) });
		void focusFrame();
	}

	function startDue() {
		if (!dueNow || dueNow.total === 0) {
			void goto(`${base}/quizzes?quick=1`);
			return;
		}
		startRun('due');
	}

	let frame: DeckFrame | undefined = $state();
	let frameEl: HTMLElement | undefined = $state();
	/* The card comes to the top of the screen, under the bar and the Back row,
	   as the study view's flash cards always brought it: Flip, Got it and Again
	   then sit in the first screen at 390 by 844. */
	async function focusFrame() {
		await tick();
		if (frameEl) frameEl.scrollIntoView({ block: 'start' });
		else window.scrollTo(0, 0);
		frame?.focus();
	}

	function setFc(next: Fc) {
		nav.replaceShallow(location.href, { ...((page.state ?? {}) as App.PageState), fc: next });
	}

	function flip() {
		if (!fc || !fc.run) return;
		// The back's five parts start closed on every card; the summary says which way it goes.
		partsOpen = false;
		if (resolveRef(currentRef)?.kind === 'c') layers = { why: false, facts: false, context: false };
		if (preview) {
			setFc({ ...fc, previewRefs: fc.previewRefs?.filter(ref => ref !== currentRef) });
			void focusFrame();
			return;
		}
		setFc({ ...fc, flipped: true });
		void tick().then(() => frameEl?.scrollIntoView({ block: 'start' }));
	}

	function grade(got: boolean) {
		if (!fc || !fc.run || !fc.flipped) return;
		const refs = [...(fc.refs ?? [])];
		const ref = refs[fc.i ?? 0];
		const r = resolveRef(ref);
		const missed = [...(fc.missed ?? [])];
		const foundation = fc.deck.startsWith('foundations') ? foundationEntryByRef.get(ref) : undefined;
		if (r && r.kind === 'f') markDrilled(fallGradeKey(r.card.id), got ? 'met' : 'missed');
		if (foundation) {
			const key = foundationLogKey(foundation);
			if (foundationRecordable(session.drillLog, foundation, Date.now())) session.markDrilled(key, got ? FLIP_GRADES.had : FLIP_GRADES.missed);
			if (!got && refs.indexOf(ref) === refs.lastIndexOf(ref)) refs.push(ref);
		} else if (r && current && r.kind === 'h') {
			markDrilled(drilledKey(current.id, r.card.itemId, 'card-item'), got ? 'met' : 'missed');
		} else if (r && current && (r.kind === 'p' || r.kind === 'k')) {
			markDrilled(drilledKey(current.id, r.card.itemId, 'card-' + r.card.kind), got ? 'met' : 'missed');
		} else if (r && current && r.kind === 's') {
			markDrilled(drilledKey(current.id, r.card.itemId, tasteGrade(r.card)), got ? 'met' : 'missed');
		} else if (r && current && r.kind === 'r') {
			markDrilled(drilledKey(current.id, r.card.itemId, prodGrade(r.card)), got ? 'met' : 'missed');
		} else if (r && r.kind === 'c' && deck) {
			if (flipRecordable(deckLog(session.drillLog, deck.cards), r.card.id, Date.now())) {
				session.markDrilled(r.card.id, got ? FLIP_GRADES.had : FLIP_GRADES.missed);
			}
			// Again sends a deck card round once more in this run, as the sitting did.
			if (!got && refs.indexOf(ref) === refs.lastIndexOf(ref)) refs.push(ref);
		} else if (r && r.kind === 'z') {
			// Cuisine's own grade, once per card per local day; Again sends it round once more.
			if (recordable(session.drillLog, r.card.id, Date.now())) session.markDrilled(czSlug(r.card.id), cardGrade(got));
			if (!got && refs.indexOf(ref) === refs.lastIndexOf(ref)) refs.push(ref);
		}
		if (!got && !missed.includes(ref)) missed.push(ref);
		today.refresh();
		const i = (fc.i ?? 0) + 1;
		const done = i >= refs.length;
		if (done) markStudied();
		setFc({ ...fc, refs, i: done ? fc.i : i, flipped: false, got: (fc.got ?? 0) + (got ? 1 : 0), again: (fc.again ?? 0) + (got ? 0 : 1), missed, done });
		if (!done) void focusFrame();
	}

	function studyMisses() {
		if (!fc) return;
		if (fc.deck.startsWith('foundations')) {
			const refs = (fc.missed ?? []).filter(ref => foundationEntryByRef.has(ref));
			const query = refs.map(encodeURIComponent).join(',');
			nav.pushShallow(`${deckUrl('foundations:misses')}&run=1&refs=${query}`, { fc: runState('foundations:misses', refs) });
			void focusFrame();
			return;
		}
		const ids = (k: string) => (fc.missed ?? []).filter((r) => r.startsWith(k + ':')).map((r) => r.slice(2));
		const hs = ids('h');
		const cs = ids('c');
		const ts = ids('t');
		const ks = ids('k');
		const ss = ids('s');
		const rs = ids('r');
		const zs = ids('z');
		const fs = ids('f').filter((id) => fallCardById.has(id));
		// Part by part's cards go back as their dish's card: one dish, one card to restudy.
		for (const p of ids('p')) {
			const card = parts[Number(p)];
			if (card && !hs.includes(card.itemId) && houseCards.some((c) => c.itemId === card.itemId)) hs.push(card.itemId);
		}
		const q = [fs.length ? `f=${fs.map(encodeURIComponent).join(',')}` : '', hs.length ? `h=${hs.join(',')}` : '', cs.length ? `c=${cs.join(',')}` : '', ts.length ? `t=${ts.join(',')}` : '', ks.length ? `k=${ks.join(',')}` : '', ss.length ? `s=${ss.map(encodeURIComponent).join(',')}` : '', rs.length ? `r=${rs.map(encodeURIComponent).join(',')}` : '', zs.length ? `z=${zs.join(',')}` : ''].filter(Boolean).join('&');
		const refs = [...fs.map((x) => `f:${x}`), ...hs.map((x) => `h:${x}`), ...cs.map((x) => `c:${x}`), ...ts.map((x) => `t:${x}`), ...ks.map((x) => `k:${x}`), ...ss.map((x) => `s:${x}`), ...rs.map((x) => `r:${x}`), ...zs.map((x) => `z:${x}`)];
		if (ts.length) needLexicon();
		nav.pushShallow(`${base}/flashcards?deck=misses&run=1&${q}`, { fc: runState('misses', refs) });
		void focusFrame();
	}

	function anotherDeck() {
		nav.pushShallow(`${base}/flashcards${all ? '?all=1' : ''}`, {});
		void tick().then(() => window.scrollTo(0, 0));
	}

	function setAll(v: boolean) {
		all = v;
		const url = `${base}/flashcards${v ? '?all=1' : ''}`;
		nav.replaceShallow(url, { ...((page.state ?? {}) as App.PageState) });
	}

	function setNarrow(patch: Partial<Fc>) {
		if (!fc) return;
		setFc({ ...fc, ...patch });
	}

	/* ---- the run asked for by the address, once the files are in ---------- */
	const canDeal = (id: string) => {
		if (id === 'foundations' || id.startsWith('foundations:')) {
			needLexicon();
			return mounted && !!deck && !!lexicon && session.ready;
		}
		if (id === 'fall' || id.startsWith('fall:')) return mounted;
		if (id === 'misses' && mounted) {
			const q = new URLSearchParams(location.search);
			if (q.has('f') && !['h', 'c', 't', 'k', 's', 'r'].some((k) => q.get(k))) return true;
		}
		if (!today.houseSettled) return false;
		if (id === 'due') return today.ready;
		if (id.startsWith('deck') || id === 'misses') return !!deck && session.ready;
		if (id === 'lexicon-all') {
			needLexicon();
			return !!lexicon;
		}
		if (id.startsWith('lexicon')) return !!levels.data;
		if (id.startsWith('cz:')) return (!!czIndex || cuisine.failed) && session.ready;
		return true;
	};

	$effect(() => {
		const want = pending;
		if (!want || !canDeal(want.deck)) return;
		pending = null;
		const id = want.deck;
		const meal = want.meal || undefined;
		if (!want.run) {
			nav.replaceShallow(location.href, { fc: { deck: id, meal } });
			return;
		}
		const refs = shortPractice(id, deal(id, { card: want.card, search: want.search, meal }));
		if (refs.some((r) => r.startsWith('t:'))) needLexicon();
		/* A card opened by name (a look-up from the Lexicon, a plate, a search)
		   shows its answer at once with every layer open, as the look-up did;
		   nothing is recorded until it is graded. */
		const lookup = !!want.card && !missingCard;
		if (lookup) layers = { why: true, facts: true, context: true };
		nav.replaceShallow(location.href, { fc: runState(id, refs, { flipped: lookup && refs.length > 0, meal }) });
		void focusFrame();
	});

	/* ---- one card ---------------------------------------------------------- */
	type Resolved =
		| { kind: 'u'; entry: typeof foundationsEntries[number] }
		| { kind: 'f'; card: FallCard }
		| { kind: 'h'; card: ItemCard }
		| { kind: 'p'; card: Flashcard }
		| { kind: 'k'; card: Flashcard }
		| { kind: 's'; card: Flashcard }
		| { kind: 'r'; card: Flashcard }
		| { kind: 'c'; card: DeckCard }
		| { kind: 't'; entry: LexiconEntry | null; slug: string }
		| { kind: 'z'; card: CzCard; entry: CzEntry; chapter: string };

	const deckById = $derived(new Map((deck?.cards ?? []).map((c) => [c.id, c])));
	const lexBySlug = $derived(new Map((lexicon ?? []).map((e) => [e.slug, e])));
	const houseById = $derived(new Map(houseCards.map((c) => [c.itemId, c])));

	function resolveRef(ref: string | undefined): Resolved | null {
		if (!ref) return null;
		const id = ref.slice(2);
		switch (ref[0]) {
			case 'u': {
				const entry = foundationEntryById.get(id);
				return entry ? { kind: 'u', entry } : null;
			}
			case 'f': {
				const card = fallCardById.get(id);
				return card ? { kind: 'f', card } : null;
			}
			case 'h': {
				const card = houseById.get(id);
				return card ? { kind: 'h', card } : null;
			}
			case 'p': {
				const card = parts[Number(id)];
				return card ? { kind: 'p', card } : null;
			}
			case 'c': {
				const card = deckById.get(id);
				return card ? { kind: 'c', card } : null;
			}
			case 'k': {
				const card = compCards.get(id);
				return card ? { kind: 'k', card } : null;
			}
			case 's': {
				const card = tasteByKey.get(id);
				return card ? { kind: 's', card } : null;
			}
			case 'r': {
				const card = prodByKey.get(id);
				return card ? { kind: 'r', card } : null;
			}
			case 't':
				return { kind: 't', entry: lexBySlug.get(id) ?? null, slug: id };
			case 'z': {
				const f = cuisine.cardById(id);
				return f ? { kind: 'z', ...f } : null;
			}
		}
		return null;
	}

	const runRefs = $derived(fc?.refs ?? []);
	const currentRef = $derived(runRefs[fc?.i ?? 0]);
	const shown = $derived(resolveRef(currentRef));
	const preview = $derived(!!shown && !!fc?.previewRefs?.includes(currentRef));
	const answerReading = $derived.by(() => {
		if (!fc?.flipped || !shown) return null;
		if (shown.kind === 'f') return fallAnswerReading(fallItemById.get(shown.card.itemId));
		if (current && (shown.kind === 'h' || shown.kind === 'p' || shown.kind === 'k' || shown.kind === 'r' || shown.kind === 's')) return houseAnswerReading(current, shown.card.itemId);
		return null;
	});
	const shownFoundation = $derived(fc?.deck.startsWith('foundations') ? foundationEntryByRef.get(currentRef) : undefined);
	const foundationReading = $derived(shownFoundation ? resolveFoundation(shownFoundation, deck ?? undefined, lexicon ?? undefined) : null);
	const shownFolios = $derived.by(() => {
		if (!current || !shown) return [];
		if (shown.kind === 'h') return foliosForDish(current.id, shown.card.itemId);
		if (shown.kind === 'k') return foliosForComponent(current, shown.card.itemId);
		if (shown.kind === 's') return foliosForTastingCourse(current, shown.card.itemId, shown.card.course);
		return [];
	});
	/** Reading follows a revealed answer; Back restores this run and card. */
	const lessonDoors = $derived.by<Array<{ href: string; label: string }>>(() => {
		if (!shown) return [];
		if (shown.kind === 't' && shown.entry) return [{ href: `${base}/lexicon#${shown.entry.slug}`, label: 'Read this term in the Lexicon' }];
		if (!current) return [];
		if (shown.kind === 'h' || shown.kind === 'p') {
			const dish = current.dishes.find(d => d.id === shown.card.itemId);
			return dish ? [{ href: `${base}/menu#${dish.id}`, label: 'Read this dish' }] : [];
		}
		if (shown.kind === 'k' || shown.kind === 'r') {
			const component = current.components?.find(c => c.id === shown.card.itemId);
			return current.dishes.filter(d => component?.itemIds.includes(d.id)).slice(0, 3)
				.map(d => ({ href: `${base}/menu#${d.id}`, label: `Study with ${d.name}` }));
		}
		return [];
	});
	let layers = $state<OpenLayers>({ why: false, facts: false, context: false });
	let partsOpen = $state(false);
	const titles = $derived(new Map((deck?.sections ?? []).map((s) => [s.key, s.title])));
	const levelNames = $derived(new Map((deck?.levels ?? []).map((l) => [l.level, l.name])));
	const termNames = $derived(new Map((deck?.cards ?? []).map((c) => [c.id, c.term])));
	$effect(() => {
		if (runRefs.some((r) => r.startsWith('t:'))) needLexicon();
	});
	/* The chapters a run's Cuisine cards live in, loaded once the index is in (a pop back to a run after a reload, too). */
	$effect(() => {
		const ids = runRefs.filter((r) => r.startsWith('z:')).map((r) => r.slice(2));
		if (ids.length && czIndex) void cuisine.ensure(cuisine.chaptersOfCards(ids));
	});

	function onkey(e: KeyboardEvent) {
		if (screen !== 'card' || e.metaKey || e.ctrlKey || e.altKey) return;
		if (document.querySelector('dialog[open]')) return;
		const t = e.target as HTMLElement | null;
		if (t && ['BUTTON', 'A', 'SUMMARY', 'INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
		if ((e.key === ' ' || e.key === 'Enter') && !fc?.flipped) {
			e.preventDefault();
			flip();
		} else if (fc?.flipped && e.key === '1') grade(true);
		else if (fc?.flipped && e.key === '2') grade(false);
	}

	/* ---- the root's rows --------------------------------------------------- */
	type Row = { id: string; name: string; refs: string[] };
	const row = (id: string, name = deckName(id)): Row => ({ id, name, refs: members(id) });
	const restaurantRows = $derived.by<Row[]>(() => {
		if (!current || !houseCards.length) return [];
		const out = [row('menu')];
		/* The tasting courses next to the whole menu, ahead of the sections, so they are never taken for a section's dishes. */
		if (members('tastings').length) out.push(row('tastings'));
		for (const s of houseSections) out.push(row(`menu:${s.section}`));
		if (weakIds.length) out.push(row('menu-weak'));
		if (parts.length) out.push(row('menu-parts'));
		if (dishProdCards.length) out.push(row('producers'));
		return out;
	});
	/* What the menu is made of: a deck per kind of component, each only when it holds a card. */
	const componentRows = $derived.by<Row[]>(() => (current ? COMPONENT_KINDS.map((k) => row(`components:${k}`)).filter((r) => r.refs.length) : []));
	const levelRows = $derived.by<Row[]>(() => sections.map((s) => row(`deck:${s.key}`, s.title)).filter((r) => r.refs.length));
	const wordRows = $derived.by<Row[]>(() => [all ? row('lexicon-all') : row('lexicon')].filter((r) => r.refs.length));
	const referenceRows = $derived.by<Row[]>(() => [row('deck-all'), ...(slipped.length ? [row('deck-slipping')] : [])].filter((r) => r.refs.length));
	/* Cuisine: a deck per chapter holding cards at the chosen level (every level under Show all), then every card. */
	const cuisineRows = $derived.by<Row[]>(() => {
		if (!czIndex) return [];
		return [...czIndex.chapters.map((c) => row(`cz:ch:${c.key}`, c.title)), row('cz:all')].filter((r) => r.refs.length);
	});
	/* The quiz doors beside the decks (lib/practise-rows.ts, the words /quizzes draws too): the quick
	   quiz's line, the house's five rounds, Cuisine's three, the level's four (under Show all with no
	   level named, so each page opens at its own chosen level), Hands on and the level's test. */
	const hasHouse = $derived(!!current && readyKinds(current).length > 0);
	const quickLine = $derived(quickLineFor(hasHouse, (czIndex?.questions.length ?? 0) > 0, levelName));
	const houseQuiz = houseQuizRows(base);
	const cuisineQuiz = $derived(cuisineQuizRows(base, czIndex, { all, chosen, levelName }));
	const levelQuiz = $derived(levelQuizRows(base, all ? null : chosen));
	const handsOn = handsOnRows(base);
	const testRows = $derived((all ? LEVEL_KEYS : [chosen]).map((n) => levelTestRow(base, n, nameOf(n))));
	const foundationStudied = (refs: readonly string[]) => {
		const now = Date.now();
		return refs.filter(ref => {
			const entry = foundationEntryByRef.get(ref);
			return entry && session.drillLog.some(event => event.slug === foundationLogKey(entry) && Number.isFinite(event.at) && event.at <= now);
		}).length;
	};
	const line = (r: Row) => `${r.refs.length} ${r.refs.length === 1 ? 'card' : 'cards'} · ${r.id.startsWith('foundations') ? `${foundationStudied(r.refs)} practised` : r.id.startsWith('lexicon') ? 'reading cards' : `${learnt(r.refs)} learnt`}`;

	type Door = { id?: string; href?: string; name: string; line: string; test?: boolean };
	type Group = { id: string; title: string; rows: Door[]; note?: string };
	const deckDoors = (rows: Row[]): Door[] => rows.map(r => ({ id: r.id, name: r.name, line: line(r) }));
	let practiceQuery = $state('');
	const groups = $derived.by<Group[]>(() => [
		{ id: 'fc-house', title: current?.name ?? 'My restaurant', rows: [...deckDoors(restaurantRows), ...(restaurantRows.length ? houseQuiz : [])], note: !today.houseSettled ? 'Opening the house…' : !restaurantRows.length ? 'No restaurant on this device yet. Open Brennan’s to add a restaurant or read a menu.' : '' },
		{ id: 'fc-fall', title: 'Fall 2026', rows: deckDoors(['fall:today', 'fall:food', 'fall:cocktail', 'fall:tableside'].map(id => row(id))) },
		...(componentRows.length ? [{ id: 'fc-made', title: say('madeOf'), rows: deckDoors(componentRows) }] : []),
		{ id: 'fc-foundations', title: 'Your culinary terms', rows: deckDoors(['foundations:today', 'foundations', ...foundationsCategories.map(c => `foundations:category:${c.id}`)].map(id => row(id))) },
		{ id: 'fc-cuisine', title: 'Cuisine', rows: [...deckDoors(cuisineRows), ...cuisineQuiz], note: !czIndex ? cuisine.failed ? 'Cuisine could not open. Try loading the study material again.' : 'Opening Cuisine…' : !cuisineRows.length && !cuisineQuiz.length ? 'No Cuisine cards are written yet.' : '' },
		{ id: 'fc-level', title: all ? 'Every level' : levelName, rows: [...deckDoors(levelRows), ...deckDoors(wordRows), ...levelQuiz], note: !deck ? deckFailed ? 'The Floor Deck could not open. Try loading it again below.' : 'Opening the Floor Deck…' : '' },
		{ id: 'fc-hands', title: 'Hands on', rows: handsOn },
		{ id: 'fc-test', title: all ? 'The level tests' : 'Level assessment', rows: testRows.map(r => ({ ...r, test: true })) },
		{ id: 'fc-ref', title: 'Reference cards', rows: deckDoors(referenceRows) }
	]);
	const filteredGroups = $derived(groups.map(g => ({ ...g, rows: g.rows.filter(r => practiceMatches(practiceQuery, g.title, r.name, r.line)) })).filter(g => !practiceQuery.trim() || g.rows.length));
	const matchCount = $derived(filteredGroups.reduce((n, g) => n + g.rows.length, 0));
	let focusGroup = $state('fc-house');
	const visibleGroups = $derived(practiceQuery.trim() || !focusGroup ? filteredGroups : filteredGroups.filter(g => g.id === focusGroup));
	async function jumpGroup(id: string) {
		focusGroup = id;
		await tick();
		const heading = document.getElementById(id);
		heading?.focus({ preventScroll: true });
		heading?.scrollIntoView({ block: 'start', behavior: 'instant' });
	}

	/* ---- the deck screen --------------------------------------------------- */
	const deckRefs = $derived(fc && !fc.run ? members(fc.deck, { meal: fc.meal, every: fc.every }) : []);
	const meals = $derived(current ? mealsOf(current) : []);
	const canNarrow = $derived(!!fc && !fc.run && ((fc.deck === 'menu' || fc.deck.startsWith('menu:')) ? meals.length > 1 : (fc.deck.startsWith('deck:') || fc.deck.startsWith('cz:ch:')) && !all));

	/* Back to the root lands where it was left, once the decks have drawn. */
	export const snapshot: Snapshot<{ y: number; query: string; group: string }> = {
		capture: () => ({ y: typeof window === 'undefined' ? 0 : window.scrollY, query: practiceQuery, group: focusGroup }),
		restore: (v) => {
			focusGroup = v.group ?? 'fc-house';
			practiceQuery = v.query ?? '';
			if (!fc) restoreScroll(v.y ?? 0, () => today.ready && !!deck);
		}
	};
</script>

<svelte:window onkeydown={onkey} />
<svelte:head><title>{screen === 'root' ? 'Practise' : fc ? deckName(fc.deck) : 'Practise'} · The World Table</title></svelte:head>

<div class="shell hub flashcards" data-screen={screen}>
	{#if (fc?.deck.startsWith('foundations') || pending?.deck.startsWith('foundations')) && (deckFailed || lexiconFailed)}
		<div class="note" role="status"><p>The field notes could not load. Your practice record is safe.</p><button class="chip" onclick={() => { if (deckFailed) needDeck(); lexiconFailed = false; needLexicon(); }}>Try the field notes again</button> <button class="chip" onclick={() => window.location.reload()}>Reload study material</button></div>
	{/if}
	{#if screen === 'root'}
		<h1 tabindex="-1">Practise</h1>
		<ScopeChip names={nameOf} {chosen} {all} onAll={setAll} onChoose={(n) => levels.choose(n)} />

		<div class="daily-rounds">
		<section class="dueblock" aria-labelledby="due-h">
			<h2 class="group" id="due-h">Due today</h2>
			{#if !dueNow}
				<p class="note">Reading your record…</p>
			{:else if dueNow.total > 0}
				<p class="note dueline">{dueNow.line}</p>
				<button type="button" class="chip go start" onclick={startDue}>Start today's cards</button>
			{:else}
				<!-- Nothing due: the Quick quiz group right below offers the round, so no second chip here. -->
				<p class="note dueline">{dueNow.line}</p>
			{/if}
			{#if today.warning}
				<p class="note" role="status">{today.warning}</p>
				<button class="chip" onclick={() => today.retry()}>Try loading study material again</button>
				<button class="chip" onclick={() => window.location.reload()}>Reload study material</button>
			{/if}
		</section>

		<section aria-labelledby="fc-quick">
			<h2 class="group" id="fc-quick">Quick quiz</h2>
			<p class="note quickline">{quickLine}</p>
			<a class="chip go start" href="{base}/quizzes?quick=1">Start the quick quiz</a>
		</section>

		</div>
		<div class="practice-finder">
			<label for="practice-search">Find a deck or round</label>
			<div class="finder-row">
				<input id="practice-search" type="search" bind:value={practiceQuery} placeholder="A dish, culinary terms, sauces, a quiz…" autocomplete="off" />
				{#if practiceQuery}<button class="chip" onclick={() => { practiceQuery = ''; document.getElementById('practice-search')?.focus(); }}>Clear search</button>{/if}
			</div>
			{#if practiceQuery.trim()}<p class="note" role="status">{matchCount} {matchCount === 1 ? 'deck or round' : 'decks and rounds'} found.</p>{/if}
			{#if !practiceQuery.trim()}
			<nav class="chips practice-jumps" aria-label="Practice sections">
				{#each filteredGroups as group (group.id)}<button class="chip" aria-pressed={focusGroup === group.id} onclick={() => jumpGroup(group.id)}>{group.title}</button>{/each}
				<button class="chip" aria-pressed={!focusGroup} onclick={() => focusGroup = ''}>All sections</button>
			</nav>
			{/if}
		</div>
		{#each visibleGroups as group (group.id)}
			<section class="practice-group" aria-labelledby={group.id}>
				<h2 class="group" id={group.id} tabindex="-1">{group.title}</h2>
				{#if group.note}<p class="note" role="status">{group.note}</p>{/if}
				{#if group.id === 'fc-foundations'}<p class="note">Every term from your sheets, at every level. Read in <a href="{base}/foundations">The Kitchen Fieldbook</a>, then practise here.</p>{/if}
				{#if group.id === 'fc-level' && deckFailed}<button class="chip" onclick={needDeck}>Try the Floor Deck again</button> <button class="chip" onclick={() => window.location.reload()}>Reload study material</button>{/if}
				<nav class="quiet" aria-labelledby={group.id}>
					{#each group.rows as door (door.id ?? door.href)}
						{#if door.id}
							<button type="button" class="door" data-deck={door.id} onclick={() => openDeck(door.id!)}><span class="door-name">{door.name}</span><span class="door-line">{door.line}</span></button>
						{:else}
							<a class="door" class:leveltest={door.test} href={door.href}><span class="door-name">{door.name}</span><span class="door-line">{door.line}</span></a>
						{/if}
					{/each}
				</nav>
			</section>
		{/each}
		{#if practiceQuery.trim() && !filteredGroups.length}<p class="note">Try a broader word such as “sauces”, “terms” or “menu”, or clear the search to browse every section.</p>{/if}

	{:else if screen === 'deck' && fc}
		<h1 tabindex="-1">{deckName(fc.deck)}</h1>
		<p class="note deckline">{line({ id: fc.deck, name: deckName(fc.deck), refs: deckRefs })}</p>
		{#if deckRefs.length > PRACTICE_ROUND && offersRoundLength(fc.deck)}
			<div class="chips" role="group" aria-label="Practice length">
				<button class="chip" aria-pressed={!fc.full} onclick={() => setNarrow({ full: false })}>Short session · {PRACTICE_ROUND} cards</button>
				<button class="chip" aria-pressed={!!fc.full} onclick={() => setNarrow({ full: true })}>Whole deck · {deckRefs.length} cards</button>
			</div>
			<p class="note">{fc.full ? `This sitting includes all ${deckRefs.length} cards.` : `Start with ${PRACTICE_ROUND} cards from this collection. The full collection stays available.`} Say your answer before flipping, then choose Got it or Again.</p>
		{/if}
		{#if fc.deck.startsWith('lexicon')}
			<p class="note">These cards are for reading and self-checking; flipping them does not change your level progress. The Lexicon quiz records your answers.</p>
			<a class="chip" href="{base}/lexicon?level={chosen}&amp;start=quiz">Practise with the Lexicon quiz</a>
		{/if}
		{#if fc.deck.startsWith('foundations')}
			<p class="note">Say what the term means and how you would explain it to a guest. {fc.deck === 'foundations:today' ? 'A short daily selection: missed answers, new words and earlier practice.' : 'All levels are included.'} Your first self-check for each term today is saved; these flips do not award mastery.</p>
			<a class="chip" href="{base}/foundations">Read your terms &amp; definitions</a>
			{#if !deck || !lexicon || !session.ready}<p class="note" role="status">Opening your field notes and practice record…</p>{/if}
		{/if}
		{#if fc.deck === 'fall' || fc.deck.startsWith('fall:')}
			<p class="note">Say your answer aloud before flipping. {fc.deck === 'fall:today' ? 'Ten cards: missed answers first, then unseen material and older practice.' : 'Ingredients, origins, tableside language and lineup questions.'} Progress is kept on this device.</p>
			<a class="chip" href="{base}/menu?view=fall">Read the fall collection</a>
		{/if}
		{#if canNarrow}
			<details class="fold narrow">
				<summary>Narrow this deck</summary>
				{#if fc.deck.startsWith('deck:') || fc.deck.startsWith('cz:ch:')}
					<div class="chips" role="group" aria-label="Which levels">
						<button type="button" class="chip" aria-pressed={!fc.every} onclick={() => setNarrow({ every: false })}>At {levelName}{!fc.every ? ', chosen' : ', off'}</button>
						<button type="button" class="chip" aria-pressed={!!fc.every} onclick={() => setNarrow({ every: true })}>Every level{fc.every ? ', chosen' : ', off'}</button>
					</div>
				{:else}
					<div class="chips" role="group" aria-label="Which meal">
						<button type="button" class="chip" aria-pressed={!fc.meal} onclick={() => setNarrow({ meal: '' })}>{say('allDay')}{!fc.meal ? ', chosen' : ', off'}</button>
						{#each meals as m (m)}
							<button type="button" class="chip" aria-pressed={fc.meal === m} onclick={() => setNarrow({ meal: m })}>{m}{fc.meal === m ? ', chosen' : ', off'}</button>
						{/each}
					</div>
				{/if}
			</details>
		{/if}
		{#if deckRefs.length}
			<button type="button" class="chip go start" disabled={fc.deck.startsWith('foundations') && (!deck || !lexicon || !session.ready)} onclick={() => startRun(fc.deck, { meal: fc.meal, every: fc.every, full: fc.full })}>Start</button>
		{:else if !today.houseSettled || (fc.deck.startsWith('deck') && !deck) || (fc.deck.startsWith('cz:') && !czIndex && !cuisine.failed)}
			<p class="note">Opening the deck…</p>
		{:else}
			<p class="note">No cards in this deck yet.</p>
		{/if}
	{:else if screen === 'summary' && fc}
		<h1 tabindex="-1">Deck done</h1>
		<p class="note summaryline" role="status">
			{#if fc.again}{fc.got ?? 0} got it, {fc.again} to see again.{:else}{fc.got ?? 0} got it.{/if}
		</p>
		{#if !runRefs.length}<p class="note">No cards in this deck yet.</p>{/if}
		<p class="note">Take one answer you needed to review and explain it aloud as if a guest had asked. Use the lesson links during practice whenever you need more context.</p>
		<div class="chips">
			{#if (fc.missed ?? []).length}
				<button type="button" class="chip go" onclick={studyMisses}>Study the misses</button>
			{/if}
			{#if !fc.full && offersRoundLength(fc.deck) && members(fc.deck, { meal: fc.meal, every: fc.every }).length > PRACTICE_ROUND}
				<button type="button" class="chip" onclick={() => startRun(fc.deck, { meal: fc.meal, every: fc.every })}>Another short session</button>
			{/if}
			<button type="button" class="chip" onclick={anotherDeck}>Another deck</button>
			{#if fc.deck.startsWith('foundations')}<a class="chip" href="{base}/foundations">Open the Fieldbook</a>{/if}
		</div>
	{:else if screen === 'card' && fc}
		<h1 class="vh-h">{deckName(fc.deck)}</h1>
		{#if missingCard}<p class="note empty" role="status">There is no card with that id. It may have been retired from the deck.</p>{/if}
		{#if !shown && currentRef && ((currentRef.startsWith('c:') && !deck) || (currentRef.startsWith('h:') && !today.houseSettled) || czOpening(currentRef))}
			<p class="note">Opening the deck…</p>
		{:else}
			<div class="framewrap" bind:this={frameEl}>
			<DeckFrame {preview}
				bind:this={frame}
				position="Card {(fc.i ?? 0) + 1} of {runRefs.length} · {deckName(fc.deck)}"
				flipped={!!(fc.flipped || preview)}
				onFlip={flip}
				onGrade={grade}
			>
				{#snippet face()}
					{#if shownFoundation && foundationReading}
						<div class="flash foundation-card" data-foundation={shownFoundation.id}>
							<p class="kkind">{foundationsCategories.find(category => category.id === shownFoundation.category)?.title}</p>
							<h2 class="term">{shownFoundation.term}</h2>
							{#if (fc.flipped || preview)}
								<FoundationReading reading={foundationReading} />
								<a class="chip reading-door" href="{base}/foundations?term={encodeURIComponent(shownFoundation.id)}">Open this field note</a>
							{:else}<p class="def">What does it mean? Describe it to a guest, then flip.</p>{/if}
						</div>
					{:else if !shown}
						<div class="flash"><p class="def">This card is no longer in the deck. Grade it either way to move on.</p></div>
					{:else if shown.kind === 'f'}
						<div class="flash">
							<p class="kkind">{shown.card.itemName} · {shown.card.topic}</p>
							<p class="term">{shown.card.prompt}</p>
							{#if (fc.flipped || preview)}
								<p class="def back">{shown.card.answer}</p>
								<p class="note">{shown.card.sourceIds.length ? 'Background sources:' : 'Based on your Fall 2026 training sheet and the collection’s service notes.'}</p>
								{#each shown.card.sourceIds as sid}{@const source = fallSourceById.get(sid)}{#if source}<p class="note"><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></p>{/if}{/each}
								<a class="chip" href="{base}/menu?view=fall&kind={shown.card.kind}&item={shown.card.itemId}">Read this item</a>
								{#key shown.card.id}
									{#if shown.card.kind === 'dish'}<FinalDishImage itemId={shown.card.itemId} collection="fall" compact />{/if}
									<FallTeachingImage itemId={shown.card.itemId} compact />
								{/key}
							{:else}<p class="def">Say it aloud, then flip.</p>{/if}
						</div>
					{:else if shown.kind === 'h'}
						{@const c = shown.card}
						{#if !(fc.flipped || preview)}
							<button type="button" class="hface" onclick={flip}>
								<span class="facename">{c.name}</span>
								<span class="facesay">{say('front')}</span>
							</button>
						{:else}
							<div class="hback" aria-live="polite">
								<p class="backname">{c.name}</p>
								{#if c.back.s10}
									<p class="backhead">{say('ten')}</p>
									<p class="backten">{c.back.s10}</p>
								{/if}
								{#if c.back.price}<p class="backline">{c.back.price}</p>{/if}
								{#each c.back.pairs as [label, text] (label)}
									<p class="backline"><b>{label}:</b> {text}</p>
								{/each}
								{#if c.back.parts.length}
									<details class="backparts" bind:open={partsOpen}>
										<summary>{partsOpen ? say('partsHide') : say('partsShow')}</summary>
										<dl>
											{#each c.back.parts as [label, text] (label)}<dt>{label}</dt><dd>{text}</dd>{/each}
										</dl>
									</details>
								{/if}
								{#if c.back.say}
									<p class="backhead">{say('say')}</p>
									<p class="backline">{c.back.say}</p>
								{/if}
								{#if current}
									{#key c.itemId}<FinalDishImage houseId={current.id} itemId={c.itemId} compact />{/key}
								{/if}
							</div>
						{/if}
					{:else if shown.kind === 'k'}
						<div class="flash kcard">
							<p class="kkind">{COMPONENT_LABELS[compKind.get(shown.card.itemId) ?? 'ingredient']}</p>
							<p class="term">{shown.card.front}</p>
							{#if (fc.flipped || preview)}
								<p class="def back">{shown.card.back}</p>
							{:else}
								<p class="def">Say it out loud, then flip.</p>
							{/if}
						</div>
					{:else if shown.kind === 's'}
						<div class="flash scard">
							<p class="kkind">{say('deckTastings')}</p>
							<p class="term">{shown.card.front}</p>
							{#if (fc.flipped || preview)}
								<p class="def back">{shown.card.back}</p>
							{:else}
								<p class="def">Say the course aloud, then flip.</p>
							{/if}
						</div>
					{:else if shown.kind === 'r'}
						<div class="flash rcard">
							<p class="kkind">{say('deckProducers')}</p>
							<p class="term">{shown.card.front}</p>
							{#if (fc.flipped || preview)}
								<p class="def back">{shown.card.back}</p>
							{:else}
								<p class="def">Say it out loud, then flip.</p>
							{/if}
						</div>
					{:else if shown.kind === 'p'}
						<div class="flash pcard">
							<p class="term">{shown.card.front}</p>
							{#if (fc.flipped || preview)}
								<p class="def back">{shown.card.back}</p>
							{:else}
								<p class="def">Say it out loud, then flip.</p>
							{/if}
						</div>
					{:else if shown.kind === 'z'}
						<CzCardFace
							front={shown.card.front}
							back={shown.card.back}
							eyebrow="Cuisine · {shown.entry.title}"
							folioIds={shown.entry.seeAlso.folios}
							flipped={!!(fc.flipped || preview)}
							readHref="{base}/cuisine?ch={encodeURIComponent(shown.chapter)}&e={encodeURIComponent(shown.entry.slug)}"
						/>
					{:else if shown.kind === 'c'}
						{#key currentRef + ':' + (fc.i ?? 0)}
							<FloorCard
								card={shown.card}
								frame={deck!.frame}
								levelName={levelNames.get(shown.card.level) ?? ''}
								sectionTitle={titles.get(shown.card.section) ?? ''}
								names={termNames}
								plate={plateOf.get(shown.card.id) ?? null}
								revealed={!!(fc.flipped || preview)}
								turnButton={false}
								bind:open={layers}
							/>
						{/key}
					{:else if shown.kind === 't'}
						<div class="flash tcard">
							{#if shown.entry}
								<p class="term">{shown.entry.term}</p>
								{#if (fc.flipped || preview)}<p class="def">{shown.entry.definition}</p>{:else}<p class="def">Say what it means, then flip.</p>{/if}
							{:else if lexiconFailed}
								<p class="def" role="status">The Lexicon could not load. Your saved progress is unchanged.</p>
								<button class="chip" onclick={() => { lexiconFailed = false; needLexicon(); }}>Try the Lexicon again</button>
								<button class="chip" onclick={() => window.location.reload()}>Reload study material</button>
							{:else}
								<p class="def">Opening the Lexicon…</p>
							{/if}
						</div>
					{:else}<div class="flash"><p class="def">Open this term through <a href="{base}/foundations">The Kitchen Fieldbook</a>.</p></div>
					{/if}
					{#if (fc.flipped || preview)}
						{#key currentRef}<AnswerReading reading={answerReading} />{/key}
						{#if lessonDoors.length}
							<nav class="chips reading-doors" aria-label="Read the lesson">
								{#each lessonDoors as door (door.href)}<a class="chip" href={door.href}>{door.label}</a>{/each}
							</nav>
							<p class="note">Use Back to return to this card.</p>
						{/if}
						<FolioLinks folios={shownFolios} label={shown?.kind === 'k' ? 'Illustrated studies for these menu items' : shown?.kind === 's' ? 'Illustrated studies for this course' : 'Illustrated studies'} />
					{/if}
				{/snippet}
			</DeckFrame>
			</div>
			<p class="note tally" aria-live="polite">{fc.got ?? 0} got it, {fc.again ?? 0} to see again.</p>
		{/if}
	{/if}
</div>

<style>
	.daily-rounds { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:12px; margin-top:12px }
	.daily-rounds section { padding:14px; border:1px solid var(--line); background:var(--card); border-radius:var(--radius) }
	.daily-rounds .group { margin:0 0 6px }
	.practice-jumps .chip[aria-pressed="true"] {background:var(--turmeric-deep);color:var(--paper);box-shadow:inset 0 0 0 2px currentColor}
	.practice-group nav.quiet {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr)); gap:4px 16px}
	.practice-group nav.quiet .door {min-width:0;overflow-wrap:anywhere;padding-block:10px}

	.practice-finder { margin-top: 24px; padding-block: 18px; border-block: 1px solid var(--line); }
	.practice-finder label { display: block; font-weight: 600; margin-bottom: 8px; }
	.finder-row { display: flex; flex-wrap: wrap; gap: 8px; }
	.finder-row input { flex: 1 1 240px; min-width: 0; width: 100%; min-height: 48px; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--card); color: var(--ink); font: inherit; }
	.practice-jumps { margin-top: 12px; }
	.practice-group h2 { scroll-margin-top: calc(var(--modebar-h) + var(--backrow-h, 0px) + 16px); }
	.practice-group h2:focus { outline: 2px solid var(--turmeric-deep); outline-offset: 4px; }
	.reading-doors { margin-top: 18px; }
	.foundation-card .term { margin-bottom: 18px; }
	.reading-door { margin-top: 22px; }
	.start {
		margin-top: 10px;
		min-height: 52px;
		padding-inline: 22px;
		font-size: 1.1rem;
	}
	.dueline,
	.quickline {
		font-size: var(--t-body);
	}
	.deckline,
	.summaryline {
		font-size: var(--t-body);
	}
	.vh-h {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.tally {
		margin-top: 10px;
	}
	.framewrap {
		scroll-margin-top: calc(var(--modebar-h, 0px) + var(--backrow-h, 46px) + 4px);
	}
	/* The house card: the whole front one button, the back cut for arm's length
	   (the study view's flash cards, moved here with their art). */
	.hface {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: flex-start;
		gap: 10px;
		width: 100%;
		min-height: 240px;
		padding: 20px 22px;
		text-align: left;
		cursor: pointer;
		border: 1px solid var(--line);
		background: var(--card);
		color: var(--ink);
		border-radius: var(--radius);
		box-shadow: var(--shadow-card);
		font: inherit;
	}
	.hface:hover {
		border-color: var(--turmeric);
	}
	.facename {
		font-family: var(--display);
		font-size: 1.75rem;
		line-height: 1.2;
	}
	.facesay {
		font-size: 1rem;
		color: var(--ink-soft);
	}
	.hback {
		border: 1px solid var(--line);
		background: var(--card);
		border-radius: var(--radius);
		box-shadow: var(--shadow-card);
		padding: 16px 18px;
	}
	.backname {
		font-family: var(--display);
		font-size: 1.4rem;
		margin: 0 0 6px;
	}
	.backhead {
		font-size: 0.9375rem;
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--ink-soft);
		margin: 8px 0 4px;
	}
	.backten {
		font-family: var(--display);
		font-size: 1.25rem;
		line-height: 1.4;
		margin: 0 0 8px;
		border-left: 2px solid var(--turmeric-deep);
		padding-left: 12px;
	}
	.backline {
		font-size: 1.125rem;
		line-height: 1.5;
		margin: 0 0 6px;
	}
	.backparts summary {
		min-height: 44px;
		display: flex;
		align-items: center;
		cursor: pointer;
		font-size: 1rem;
	}
	.backparts dl {
		display: grid;
		grid-template-columns: 8.5em 1fr;
		gap: 4px 12px;
		margin: 0 0 8px;
	}
	.backparts dt {
		font-size: 0.9375rem;
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--ink-soft);
		padding-top: 3px;
	}
	.backparts dd {
		margin: 0;
		font-size: 1.125rem;
		line-height: 1.5;
	}
	.flash {
		border: 1px solid var(--line);
		background: var(--card);
		border-radius: var(--radius);
		padding: 20px 22px;
		margin-top: 10px;
	}
	.flash .term {
		font-family: var(--display);
		font-size: 26px;
		margin-bottom: 6px;
	}
	.flash .def {
		max-width: var(--measure);
		margin-bottom: 6px;
		font-size: var(--t-body);
	}
	.flash .def.back {
		font-size: 18px;
	}
	.flash .kkind {
		font-size: var(--t-micro);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--muted);
		margin: 0 0 4px;
	}
</style>
