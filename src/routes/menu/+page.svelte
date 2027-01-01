<script lang="ts">
	import { base } from '$app/paths';
	import { bySlug, formatTime, recipeTime, recipeHref, recipes, TOTALS } from '$lib/data';
	import { session } from '$lib/stores/session.svelte';
	import { house } from '$lib/stores/house.svelte';
	import type { MenuDish, MaitrePatch } from '$lib/persistence/state';
	import { buildExport, download, parseImport, describeImport } from '$lib/persistence/portable';
	import { mergeExportedMenu } from '$lib/persistence/house';
	import { fromLine, producersForDish } from '$lib/producers';
	import { DESK_FORMAT, readDeskFile, type DeskFile } from '$lib/desk/desk-file';
	import { deskShare, readDeskInbox } from '$lib/desk/desk-inbox';
	import { sharedOrigin } from '$lib/desk/desk-share';
	import Ornament from '$lib/components/Ornament.svelte';
	import ExportNudge from '$lib/components/ExportNudge.svelte';
	import MenuImport from '$lib/components/MenuImport.svelte';
	import HouseBar from '$lib/components/HouseBar.svelte';
	import HouseCard from '$lib/components/HouseCard.svelte';
	import HouseLists from '$lib/components/HouseLists.svelte';
	import MaitreDoor from '$lib/components/MaitreDoor.svelte';
	import MaitreLines from '$lib/components/MaitreLines.svelte';
	import {
		hasKey,
		online,
		installed,
		openSettings,
		openChat,
		maitreMessage,
		MAITRE_CHANGED,
		OFFLINE_NOW,
		type MaitreApi,
		type MaitreHouse,
		type MaitreItemIn,
		type MaitreProgress
	} from '$lib/maitre';
	import { adoptLines, LINE_FIELDS, type LineField } from '$lib/maitre-adopt';
	import { onMount, tick } from 'svelte';
	import { afterNavigate, goto, replaceState } from '$app/navigation';
	import { nav } from '$lib/stores/nav.svelte';
	import { cardsTarget, isHolidayViewId } from '$lib/nav';
	import { page } from '$app/state';
	import type { Snapshot } from './$types';
	import StudyMenu from '$lib/components/StudyMenu.svelte';
	import HouseLearning from '$lib/components/HouseLearning.svelte';
	import HouseRehearsal from '$lib/components/HouseRehearsal.svelte';
	import StudyCard from '$lib/components/StudyCard.svelte';
	import ProducersView from '$lib/components/ProducersView.svelte';
	import FallMenu from '$lib/components/FallMenu.svelte';
	import FinalPlateGallery from '$lib/components/FinalPlateGallery.svelte';
	import FixedPriceMenu from '$lib/components/FixedPriceMenu.svelte';
	import { readDrilled, type DrilledEntry } from '$lib/house-drilled';
	import { isPast } from '$lib/house/house-schema';
	import { findItem, holidayViews, latestVerdicts, producersLine, say, studyRows, studyProgress, type StudyRow } from '$lib/study';
	import { ITEM_ID_RE, wingInstalled, roomListHref } from '$lib/wing-links';
	import { BRENNANS_HOUSE_ID } from '$lib/teaching-folios';
	import {
		buildPass,
		clashesOver,
		clockFor,
		formatClockTime,
		daysEarlier,
		DEFAULT_HANDS_MIN,
		DEFAULT_COURSE_FIRING,
		observedElapsed,
		actualKey as actualKeyOf
	} from '$lib/pass';

	let { data } = $props();

	/**
	 * All TEN courses the corpus uses, in the order a menu reads.
	 *
	 * This listed eight. Breakfast (59 recipes) and Sauce (22) were missing, so
	 * pinning The French Omelette put it in NO group and it vanished from the
	 * course breakdown entirely: 81 recipes that could be pinned and then not
	 * be seen. `courses` filters on this list, so anything absent is invisible
	 * rather than merely last.
	 */
	const COURSE_ORDER = [
		'Breakfast',
		'Starter',
		'Salad',
		'Soup',
		'Main',
		'Side',
		'Sauce',
		'Bread',
		'Dessert',
		'Drink'
	];

	// Pins resolve against the guide AND the family shelf. bySlug alone would
	// silently drop a pinned family recipe from every list on this page.
	const famBySlug = $derived(new Map(session.familyRecipes.map((r) => [r.slug, r])));
	const pinned = $derived(
		session.menu.map((s) => bySlug.get(s) ?? famBySlug.get(s)).filter(Boolean)
	);

	// Ingredient and step lookups with the same two-source resolution: guide
	// recipes from the prerendered maps, family recipes from their own record.
	const ingredientsOf = (slug: string): string[] =>
		data.ingredients[slug] ??
		famBySlug
			.get(slug)
			?.ingredients.filter((e) => e.kind === 'item')
			.map((e) => (e as { kind: 'item'; text: string }).text) ??
		[];
	const stepsOf = (slug: string) => data.steps[slug] ?? famBySlug.get(slug)?.steps ?? [];

	const stats = $derived.by(() => {
		const list = pinned;
		if (!list.length) return null;
		return {
			dishes: list.length,
			minutes: list.reduce((n, r) => n + r!.minutes, 0),
			vegetarian: list.filter((r) => r!.diet.vegetarian).length,
			chapters: new Set(list.map((r) => r!.chapter)).size,
			hardest: Math.max(...list.map((r) => r!.difficulty))
		};
	});

	const courses = $derived(
		COURSE_ORDER.map((c) => ({ course: c, items: pinned.filter((r) => r!.course === c) })).filter(
			(g) => g.items.length
		)
	);

	/* ---- shopping list, one implementation ------------------------------ *
	 * The original had two: a per-dish version at L2973 that was completely
	 * overwritten by the aisle-grouped one at L3347, leaving seven lines of dead
	 * code behind. This is the aisle-grouped one, and it is the only one.
	 */
	const AISLES: Array<[string, RegExp]> = [
		['Produce', /onion|garlic|carrot|celery|tomato|potato|pepper|herb|parsley|cilantro|basil|mint|lemon|lime|ginger|scallion|cabbage|spinach|mushroom|avocado|cucumber|corn|apple|leek|shallot/i],
		['Meat & Fish', /beef|pork|lamb|chicken|turkey|duck|bacon|sausage|fish|salmon|tuna|shrimp|prawn|crab|clam|mussel|anchov|cod/i],
		['Dairy & Cold', /milk|cream|butter|cheese|yogurt|egg|parmigiano|pecorino|mozzarella|ricotta|crema/i],
		['Dry & Pantry', /flour|sugar|rice|pasta|noodle|bean|lentil|stock|broth|oil|vinegar|soy|sauce|paste|can |tin |honey|syrup/i],
		['Spice Rack', /salt|pepper|cumin|coriander|paprika|cinnamon|chili|chile|saffron|turmeric|oregano|thyme|bay|clove|cardamom|nutmeg|seed/i],
		['Wine & Bar', /wine|beer|brandy|rum|whisk|sherry|mirin|sake|vermouth|port/i]
	];

	function aisleFor(line: string): string {
		for (const [name, re] of AISLES) if (re.test(line)) return name;
		return 'Everything Else';
	}

	const shoppingList = $derived.by(() => {
		const byAisle = new Map<string, Array<{ line: string; from: string }>>();
		for (const r of pinned) {
			for (const line of ingredientsOf(r!.slug)) {
				const aisle = aisleFor(line);
				if (!byAisle.has(aisle)) byAisle.set(aisle, []);
				byAisle.get(aisle)!.push({ line, from: r!.name });
			}
		}
		const order = [...AISLES.map(([n]) => n), 'Everything Else'];
		return order.filter((a) => byAisle.has(a)).map((a) => ({ aisle: a, items: byAisle.get(a)! }));
	});

	// Checks are stored against a hash of the menu, so changing the menu doesn't
	// leave stale ticks attached to lines that are no longer on the list.
	const menuHash = $derived([...session.menu].sort().join('|'));

	/* ---- the pass -------------------------------------------------------
	 *
	 * This was a printout: dish, total minutes, sorted longest first, captioned
	 * "start at the top and work down". Sorting is not scheduling. That order
	 * only holds for a cook who finishes one dish before starting the next, and
	 * one number per dish could never say when the cook was free, so there was
	 * nothing to overlap with even in principle.
	 *
	 * buildPass plans BACKWARDS from service so everything lands together, and
	 * reads the per-step work split derived in tools/derive/service.mjs. The
	 * scheduling itself is lib/pass.ts, pure and unit-tested.
	 */
	const plan = $derived.by(() =>
		buildPass(
			pinned.map((r) => ({
				slug: r!.slug,
				name: r!.name,
				course: r!.course,
				steps: stepsOf(r!.slug)
			}))
		)
	);

	/**
	 * How many pairs of hands are on tonight.
	 *
	 * Component state, persisted NOWHERE and deliberately so: a saved "who was
	 * on" is one field away from a rota and two from a timesheet, and this app
	 * does not keep records about people. It is a number for tonight's plan and
	 * it goes when the page does.
	 */
	let hands = $state(1);

	/**
	 * Clashes against the crew actually in the room, not against a lone cook.
	 *
	 * `plan.collisions` is still built and still tested, but it is pairwise and
	 * its merge unions dish names across a widened stretch, so its `dishes`
	 * count is "dishes touched in this busy period", not "hands wanted now", and
	 * dividing it by a crew size would invent clashes on a two-cook night and
	 * hide them on a four-cook one. lib/pass.ts carries a separate sweep for
	 * exactly this, and this reads that.
	 */
	const clashes = $derived(clashesOver(plan.steps, hands));
	const coursesOf = $derived(new Map(pinned.map((r) => [r!.slug, r!.course])));

	/**
	 * Where the bell falls in the step list: the first step that begins at or
	 * after the first plate leaves. Everything below it is a later course.
	 */
	const bellAt = $derived.by(() => {
		const i = plan.steps.findIndex((s) => s.startsAtMin <= 0);
		return i < 0 ? plan.steps.length : i;
	});

	/* A fixed default rather than "an hour from now": this page is prerendered,
	   and seeding state from the clock makes the served HTML disagree with the
	   hydrated page for every visitor who is not in the build machine's hour. */
	let serviceTime = $state('19:00');

	const serviceAt = $derived.by(() => {
		const [h, m] = serviceTime.split(':').map(Number);
		const d = new Date(now);
		d.setHours(h ?? 19, m ?? 0, 0, 0);
		// A service time already past means tonight is done; plan for tomorrow.
		if (d.getTime() < now) d.setDate(d.getDate() + 1);
		return d;
	});

	/* ---- the clock ------------------------------------------------------
	 * Only while the cook asks for it. An interval that runs on a page nobody
	 * is cooking from is a battery cost for a number nobody is reading. */
	/**
	 * The clock is the RUN, not component state.
	 *
	 * `live` and `serviceTime` used to live in this component, so walking to the
	 * walk-in and coming back lost both, on the one screen a cook is standing
	 * in front of while something is on the heat. The run is stored, belongs to
	 * one menu, and expires on its own so last night's service is never resumed
	 * into a lie. See SessionState.planRun.
	 */
	const run = $derived(session.runFor(menuHash));
	const live = $derived(Boolean(run));
	const ticks = $derived(run?.ticks ?? {});
	const rowKey = (st: { slug: string; n: number }) => `${st.slug}-${st.n}`;

	// See pass.ts's actualKey for why the step count rides in the key.
	const actualKey = (st: { slug: string; n: number }) =>
		actualKeyOf(st.slug, st.n, stepsOf(st.slug).length);

	let now = $state(0);

	// Restore the service time from a run in progress, once, after hydration.
	let restored = false;
	$effect(() => {
		if (restored || !session.ready) return;
		restored = true;
		const r = session.runFor(menuHash);
		if (r) {
			serviceTime = r.serviceTime;
			now = Date.now();
		}
	});

	// /menu/producers links each dish as /menu#dish-{id}. On a cold load (a new
	// tab, a reload) the browser looks for that anchor before the house record
	// is read, finds no dish list, and gives up, so the jump is made here once
	// the dishes exist. An in-app click already arrives hydrated and scrolls.
	let hashed = false;
	$effect(() => {
		if (hashed || !house.ready) return;
		hashed = true;
		// A hand-typed or truncated link ("/menu#%") is a URIError, and an
		// effect that throws takes the page's other effects down with it.
		let id = '';
		try {
			id = decodeURIComponent(location.hash.slice(1));
		} catch {
			return;
		}
		// #desk is the Menu Desk's own anchor, the one the home band and the
		// Service tile link to; it sits below the hand form and is only rendered
		// once the house is ready, for the same reason the dish anchors are.
		// In the study view a dish anchor opens that dish's card (the effect
		// below, once the house is read), and the desk lives behind Edit.
		if (id === 'desk' && studyOn) {
			editMode = true;
			void tick().then(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
			return;
		}
		if ((id.startsWith('dish-') && !studyOn) || id === 'desk') {
			document.getElementById(id)?.scrollIntoView({ block: 'start' });
		}
		// More's and My restaurant's doors (docs/consolidation-design.md 3.10):
		// #tools opens Session and tools and focuses Export, #plan opens the
		// planner, #maitre her settings, #house the house doors. Each is read
		// once, then cleared with a replace so the address does not keep
		// reopening it.
		if (id === 'tools' || id === 'plan' || id === 'maitre' || id === 'house') {
			/* A drawer More opened keeps More lit and Back going to More once the
			   hash is gone: the entry remembers the tab that opened it. */
			const via = id === 'house' ? {} : { via: 'more' };
			const clear = () => replaceState(location.pathname + location.search, { ...((page.state ?? {}) as App.PageState), ...via });
			void tick().then(async () => {
				/* After the router's own scroll (two frames, the study view's
				   pattern): it scrolls to the top for an anchor that is not on
				   the page, and arriving from More it ran after this and left the
				   opened drawer below the first screen. */
				await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
				if (id === 'tools') {
					if (toolsEl) await openTools();
					else {
						document.querySelector('.tools')?.scrollIntoView({ block: 'start' });
						document.querySelector<HTMLElement>('[data-export]')?.focus();
					}
				} else if (id === 'plan') {
					if (planEl) {
						planEl.open = true;
						await tick();
						planEl.scrollIntoView({ block: 'start' });
					} else document.getElementById('plan')?.scrollIntoView({ block: 'start' });
				} else if (id === 'house') {
					if (toolsEl) {
						toolsEl.open = true;
						await tick();
					}
					document.getElementById('house')?.scrollIntoView({ block: 'start' });
				} else {
					void herSettings();
				}
				clear();
			});
			return;
		}
		// #ask is the chat door: the tools row scrolls into view and her dialog
		// opens over it, on the family line when there is no key here.
		if (id === 'ask') {
			if (studyOn && toolsEl) toolsEl.open = true;
			void tick().then(() => document.querySelector('.tools')?.scrollIntoView({ block: 'start' }));
			void askHer();
		}
	});

	/* ---- the study view ---------------------------------------------------
	 *
	 * When a house is current and holds dishes, /menu opens on the study view
	 * (docs/study-menus-design.md, 2.2): the menu to learn, not the form to
	 * fill. "Edit the menu" shows today's page unchanged; it is component
	 * state and never saved, so every load opens on the study view.
	 *
	 * The card a reader opens rides in the history (SvelteKit's shallow
	 * pushState), so a phone's back gesture closes it; a cold /menu#d-... opens
	 * it directly once the house is read. Stepping to the next card replaces
	 * the entry, so back from card nine closes the card, not one card.
	 */
	let editMode = $state(false);
	let studyQuery = $state('');
	let studySection = $state('');
	let studyMeal = $state('');
	let openGroups = $state<Record<string, boolean>>({});
	let learnOpen = $state<Record<string, boolean>>({});
	/** The workspace the address asks for; `workspace` below is the one drawn. */
	let asked = $state<string>('menu');
	/** A card opened by a cold hash, held outside the history. */
	let coldId = $state('');
	let coldTried = false;
	/** The list a card was opened from, for its position and its Previous and Next. */
	let openList = $state<StudyRow[]>([]);
	let listY = 0;
	let lastRow = '';
	/** How to find the control that opened the card again: a row, or a tasting's button for one course. */
	let lastSel = '';
	let houseOpened = $state(false);
	let drilled = $state<DrilledEntry[]>([]);
	let roomsOpen = $state({ codex: false, ledger: false });
	let toolsEl: HTMLDetailsElement | undefined = $state();
	let planEl: HTMLDetailsElement | undefined = $state();
	let slotEl: HTMLElement | undefined = $state();

	/* The Producers view (the producer deep dive, 6 October 2026): ?view=producers
	   inside this page, no route of its own. Read in afterNavigate, never in
	   load (the prerender rule), so a link from a card's All producers, a door on
	   the level page or the Library, and Back into it all set it; a card opened
	   from it is the shallow '#d-...' entry above it, so closing the card lands
	   here again with the address still saying the view. */
	let producersView = $state(false);
	let fallView = $state(false);
	let platesView = $state(false);
	let fallItem = $state('');
	let fallKind = $state('dish');
	let learningAnchor = $state('');
	afterNavigate(() => {
		const fallQuery = new URLSearchParams(location.search);
		const anchor = location.hash.slice(1);
		const learningGroup = anchor === 'cooking-h' ? 'cooking' : anchor === 'terms-h' ? 'terms'
			: ['study-videos', 'videos-h'].includes(anchor) ? 'videos'
			: ['illustrated-kitchen-studies', 'studies-h'].includes(anchor) || anchor.startsWith('folio-') ? 'studies' : '';
		// Preserve saved links from the former single-page layout.
		if (learningGroup && !fallQuery.has('view')) {
			fallQuery.set('view', 'learn');
			nav.navReplace();
			void goto(`${base}/menu?${fallQuery}${location.hash}`, { replaceState: true });
			return;
		}
		fallView = fallQuery.get('view') === 'fall';
		platesView = fallQuery.get('view') === 'plates';
		const area = fallQuery.get('view');
		asked = area === 'learn' || area === 'rehearse' || area === 'reference' || (area && isHolidayViewId(area)) ? area : area === 'producers' ? 'reference' : 'menu';
		learningAnchor = area === 'learn' && learningGroup ? anchor : '';
		if (learningAnchor) learnOpen = { ...learnOpen, [learningGroup]: true };
		fallItem = fallQuery.get('item') ?? '';
		fallKind = ['dish', 'cocktail', 'all'].includes(fallQuery.get('kind') ?? '') ? fallQuery.get('kind')! : 'dish';
		producersView = new URLSearchParams(location.search).get('view') === 'producers';
		/* A card opened cold (/menu#d-..., held outside the history) closes
		   when a navigation takes the hash away: the lit Brennan's word is a
		   link to the bare root from any of this page's screens (17 October
		   2026), and the root is the list, never the card. A pop back to that
		   entry opens the card again: the page stays mounted through a
		   navigation within its own route, so the one-time cold open below
		   never runs twice, and without this the address would name a card
		   over the list and the next Back would spend a press on nothing. */
		if (coldId && !location.hash) coldId = '';
		else if (!coldId && !stateId && current && studyOn) {
			const id = coldHashId();
			if (id && current.dishes.some((d) => d.id === id)) coldId = id;
		}
	});
	$effect(() => {
		if (!learningAnchor || !studyOn || workspace !== 'learn' || openDish) return;
		const target = learningAnchor;
		void tick().then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
			if (learningAnchor !== target) return;
			const element = document.getElementById(target);
			if (!element) return;
			element.scrollIntoView({ block: 'start' });
			const focus = element.matches('details') ? element.querySelector('summary') : element;
			if (focus instanceof HTMLElement) focus.focus({ preventScroll: true });
			learningAnchor = '';
		})));
	});

	/** The dish a cold #d-... or #dish-... hash names, or '' (a hand-typed hash that is not a URI is a miss). */
	function coldHashId(): string {
		let raw = '';
		try {
			raw = decodeURIComponent(location.hash.slice(1));
		} catch {
			return '';
		}
		const id = raw.startsWith('dish-') ? raw.slice(5) : raw;
		return ITEM_ID_RE.test(id) && id.startsWith('d-') ? id : '';
	}

	const current = $derived(house.current);
	const studyOn = $derived(!!current && current.dishes.length > 0 && !editMode && !house.blocked);
	/* The house read: the prerendered page and the first paint say "Opening
	   the house" rather than flash the planner's empty prompt above it. */
	const opened = $derived(houseOpened || !!current);
	const stateId = $derived(((page.state ?? {}) as App.PageState).study ?? '');
	const openId = $derived(stateId || coldId);
	/* The card open: a dish from the list, or any item a tasting names (a drink on a course opens its card here too). */
	const openDish = $derived(studyOn && openId ? findItem(current!, openId) : undefined);
	const cardList = $derived(openList.length ? openList : current ? studyRows(current, 'dish') : []);
	const latest = $derived(current ? latestVerdicts(current.id, drilled) : new Map());
	const menuDish = $derived(openDish ? house.dishes.find((d) => d.id === openDish.id) : undefined);

	/* One house, four connected workspaces. Addresses carry the workspace;
	   expanded menu and lesson groups belong to this parent so card Back
	   restores a visible opener rather than a collapsed section. */
	const houseName = $derived(current ? current.name : 'My restaurant');
	const hasProducers = $derived(!!current && !!producersLine(current));
	const hasStudies = $derived(!!current && current.id === BRENNANS_HOUSE_ID);
	const menuProgress = $derived(studyProgress(current?.dishes.map((dish) => dish.id) ?? [], latest));
	/* The house's fixed price menus, one holiday tab each (the Thanksgiving Day
	   sheet of 22 November 2026, the Christmas Eve page of 29 November 2026):
	   each a workspace after the four, drawn only while the house holds the
	   record and named by the record's own meal. The first is always
	   ?view=thanksgiving, a second ?view=holiday-2 (study.ts holidayViews). On a
	   house with none (and after the day, when the menu retires) no door stands
	   in the nav, and an address that asks for a tab the house lacks draws the Menu. */
	const holidays = $derived(current ? holidayViews(current) : []);
	const holiday = $derived(holidays.find((v) => v.id === asked) ?? null);
	const workspace = $derived(isHolidayViewId(asked) && !holiday ? 'menu' : asked);
	const workspaces = $derived([
		{ id: 'menu', label: 'Menu', href: '/menu' },
		{ id: 'learn', label: 'Kitchen studies', href: '/menu?view=learn' },
		{ id: 'rehearse', label: 'Service rehearsal', href: '/menu?view=rehearse' },
		{ id: 'reference', label: 'House reference', href: '/menu?view=reference' },
		...holidays.map((v) => ({ id: v.id, label: v.label, href: v.href }))
	]);

	/* Study or edit is decided once a house is read, and again only when the
	   device goes from no house to one (the shipped pack arriving, Load the
	   pack, New house). A house the person is building by hand, empty when it
	   was decided, stays on the editing page as dishes go in; switching
	   houses keeps whichever page the person is on. */
	let decided: '' | 'none' | 'house' = '';
	$effect(() => {
		if (!opened || decided === 'house') return;
		const c = current;
		if (!c) {
			decided = 'none';
			return;
		}
		decided = 'house';
		editMode = c.dishes.length === 0;
	});

	$effect(() => {
		if (!house.ready || houseOpened) return;
		const api = house.api;
		if (!api) return;
		void api.ready().then(
			() => (houseOpened = true),
			() => (houseOpened = true)
		);
	});

	onMount(() => {
		drilled = readDrilled();
		try {
			studyMeal = studyMeal || localStorage.getItem('oot-study-meal-v1') || '';
		} catch {
			/* a convenience: all day when it cannot be read */
		}
		/* A section chip on a level page opens the study list scoped to it
		   (docs/consolidation-design.md 2.6): ?section= is the scope, read here
		   and never in load (the prerender rule), so Back and a reload keep it. */
		const wantSection = new URLSearchParams(location.search).get('section');
		if (wantSection) studySection = wantSection;
		if (!sharedOrigin(base)) return;
		let version = 0;
		const updateLinks = () => {
			const request = ++version;
			const up = navigator.onLine !== false;
			roomsOpen = { codex: up, ledger: up };
			if (!up) void Promise.all([wingInstalled('codex'), wingInstalled('ledger')]).then(([codex, ledger]) => {
				if (request === version) roomsOpen = { codex, ledger };
			});
		};
		updateLinks();
		window.addEventListener('online', updateLinks);
		window.addEventListener('offline', updateLinks);
		return () => {
			version++;
			window.removeEventListener('online', updateLinks);
			window.removeEventListener('offline', updateLinks);
		};
	});

	/* A cold #d-... or #dish-... opens that card once the house is read; a miss is dropped. */
	$effect(() => {
		if (coldTried || !current) return;
		coldTried = true;
		const id = coldHashId();
		if (id && current.dishes.some((d) => d.id === id) && studyOn) coldId = id;
	});

	/* Back from a card: the list comes back where it was, with the focus on the row that opened it. */
	let wasOpen = '';
	$effect(() => {
		const now = openDish?.id ?? '';
		if (wasOpen && !now) {
			const y = listY;
			const row = lastRow;
			/* After the router's own popstate scroll, which lands in the same frame. */
			void tick().then(() =>
				requestAnimationFrame(() =>
					requestAnimationFrame(() => {
						window.scrollTo(0, y);
						document.querySelector<HTMLElement>(lastSel || `.study .row[data-id="${row}"]`)?.focus({ preventScroll: true });
					})
				)
			);
		}
		wasOpen = now;
	});

	async function toCardTop() {
		await tick();
		slotEl?.scrollIntoView({ block: 'start' });
	}

	function openCard(id: string, list: readonly StudyRow[], from = '') {
		listY = window.scrollY;
		lastRow = id;
		lastSel = from;
		openList = [...list];
		nav.pushShallow('#' + id, { study: id });
		void toCardTop();
	}

	function stepCard(id: string) {
		if (!cardList.some((r) => r.id === id)) openList = current ? studyRows(current, 'dish') : [];
		/* lastRow stays the row that OPENED the card: Back returns the focus
		   there, never to the row of the card Next last stepped to (design
		   7.1, test 2). A card opened by a cold hash has no opener, so it takes
		   the card it is showing. */
		if (!lastRow) {
			lastRow = id;
			lastSel = '';
		}
		if (stateId) nav.replaceShallow('#' + id, { study: id });
		else coldId = id;
		void toCardTop();
	}

	function closeCard() {
		if (stateId) {
			history.back();
			return;
		}
		coldId = '';
		replaceState(location.pathname + location.search, {});
	}

	/** Leave the study view without leaving a card in the history to come back to. */
	function dropCard() {
		coldId = '';
		if (stateId || location.hash) replaceState(location.pathname + location.search, {});
	}

	async function editOne(id: string) {
		dropCard();
		editMode = true;
		await tick();
		const d = house.dishes.find((x) => x.id === id);
		if (d) editDish(d);
		await tick();
		document.querySelector('.dishform')?.scrollIntoView({ block: 'start' });
	}

	/* The editing page is a screen (design 3.3): Edit the menu pushes a shallow
	   entry, so Back, and the phone's gesture, return to the study view. */
	async function editAll() {
		dropCard();
		editMode = true;
		nav.pushShallow(location.pathname + location.search, { edit: true });
		await tick();
		window.scrollTo(0, 0);
	}
	const editPushed = $derived(!!((page.state ?? {}) as App.PageState).edit);
	let wasEditPushed = false;
	$effect(() => {
		const now = editPushed;
		if (wasEditPushed && !now && editMode) {
			editMode = false;
			dishForm = null;
		}
		wasEditPushed = now;
	});

	/* A card opened by a cold hash is held outside the history: at depth 0 the
	   layout's Back closes it here rather than leave the page. */
	onMount(() => {
		nav.override = () => {
			if (coldId) {
				coldId = '';
				replaceState(location.pathname + location.search, {});
				return true;
			}
			return false;
		};
		return () => {
			nav.override = null;
		};
	});

	async function studyAgain() {
		editMode = false;
		dishForm = null;
		await tick();
		window.scrollTo(0, 0);
	}

	/** To the flash cards (Practise, the one card screen) or a drill. A push, so Back comes back here. */
	function toQuiz(search: string) {
		if (new URLSearchParams(search).get('mode') === 'cards') void goto(`${base}${cardsTarget(search)}`);
		else void goto(`${base}/menu/quiz?${search}`);
	}

	async function openTools() {
		if (!toolsEl) return;
		toolsEl.open = true;
		await tick();
		toolsEl.scrollIntoView({ block: 'start' });
		toolsEl.querySelector<HTMLElement>('[data-export]')?.focus();
	}

	/* The round trip to the flash cards: SvelteKit replays this on a back
	   navigation and drops it on a fresh one. */
	export const snapshot: Snapshot<{ q: string; s: string; m: string; y: number; groups: Record<string, boolean>; learn: Record<string, boolean> }> = {
		capture: () => ({ q: studyQuery, s: studySection, m: studyMeal, groups: { ...openGroups }, learn: { ...learnOpen }, y: typeof window === 'undefined' ? 0 : window.scrollY }),
		restore: (v) => {
			studyQuery = v.q ?? '';
			studySection = v.s ?? '';
			studyMeal = v.m ?? '';
			openGroups = { ...v.groups };
			learnOpen = { ...v.learn };
			const y = v.y ?? 0;
			void tick().then(() => requestAnimationFrame(() => window.scrollTo(0, y)));
		}
	};

	/* ---- the Maître d' -----------------------------------------------------
	 * Three doors on this page: her settings and the chat in the tools row,
	 * the guest lines at the top of The Kitchen's Menu and on each dish. The
	 * client behind them is loaded only when a door is pressed online
	 * (src/lib/maitre.ts); this page only ever knows whether a key is here.
	 */
	let herKey = $state(false);
	let herNet = $state(true);
	let herMsg = $state('');
	/** The dishes a bulk run wrote on, listed below the door until the person is done looking. */
	let reviewIds = $state<string[]>([]);
	let reviewHead: HTMLHeadingElement | undefined = $state();

	function refreshHer() {
		herKey = hasKey();
		herNet = online();
	}
	onMount(() => {
		refreshHer();
		const on = () => (herNet = true);
		const off = () => (herNet = false);
		window.addEventListener('online', on);
		window.addEventListener('offline', off);
		window.addEventListener(MAITRE_CHANGED, refreshHer);
		return () => {
			window.removeEventListener('online', on);
			window.removeEventListener('offline', off);
			window.removeEventListener(MAITRE_CHANGED, refreshHer);
		};
	});

	async function herSettings() {
		herMsg = '';
		if (!online()) {
			herNet = false;
			herMsg = OFFLINE_NOW;
			return;
		}
		try {
			await openSettings();
		} catch (e) {
			herMsg = maitreMessage(e);
		}
		refreshHer();
	}

	/**
	 * The house as the chat may see it, built FIELD BY FIELD so that nothing
	 * rides in by accident: never `allergens`, never `allergensCheckedAt`. The
	 * marks go whole because the client reads only the kept lines out of them
	 * and sweeps the block it builds for a forbidden key besides. On the shared
	 * origin the desk's other shares go by name, so she can say a wine is
	 * waiting next door without seeing its price.
	 */
	function herHouse(): MaitreHouse {
		/* The menu she is told about is the one served now: a dish filed as past is not sent. */
		const dishes = house.dishes.filter((d) => !isPast(d)).map((d) => ({
			id: d.id,
			name: d.name,
			section: d.section,
			description: d.description,
			ingredients: d.ingredients,
			price: d.price,
			...(d.maitre ? { maitre: d.maitre } : {})
		}));
		const inbox = sharedOrigin(base) ? readDeskInbox() : null;
		const waiting = inbox
			? { wines: deskShare(inbox, 'wine').map((i) => i.name), cocktails: deskShare(inbox, 'cocktail').map((i) => i.name) }
			: null;
		return { dishes, ...(waiting ? { waiting } : {}) };
	}

	const isLineField = (f: string): f is LineField => (LINE_FIELDS as readonly string[]).includes(f);

	/**
	 * Keep this on {dish} as {field}, from the chat. A person pressed it, so
	 * the mark is theirs (`by: 'person'`) and the answer is also filed with
	 * its question as a kept note, so the record says where the line came
	 * from. A throw here is shown by the chat as "could not be kept".
	 */
	function keepFromHer(id: string, field: string, q: string, a: string) {
		if (house.blocked) throw new Error('this tablet is behind and the record cannot be written');
		if (!isLineField(field)) throw new Error('that is not a line she may write');
		if (!house.dishes.some((d) => d.id === id)) throw new Error('that dish is not on the menu');
		const model = installed()?.settings.get().models.chat;
		const patch: MaitrePatch = {};
		patch[field] = { value: a, by: 'person', ts: Date.now(), ...(model ? { model } : {}) };
		house.setMaitre(id, patch);
		house.keepMaitreNote(id, q, a, model);
	}

	async function askHer() {
		herMsg = '';
		if (!online()) {
			herNet = false;
			herMsg = OFFLINE_NOW;
			return;
		}
		try {
			await openChat({ house: herHouse(), wing: 'table', onKeep: keepFromHer });
		} catch (e) {
			herMsg = maitreMessage(e);
		}
	}

	/** A dish with any of her five lines on it, hers or kept. */
	const hasLines = (d: MenuDish) => LINE_FIELDS.some((f) => !!d.maitre?.[f]);
	const needLines = $derived(house.dishes.filter((d) => !hasLines(d)));
	/** What she is shown of a dish: the whitelist the client keeps, and never the allergen fields. */
	const lineItem = (d: MenuDish): MaitreItemIn => ({
		id: d.id,
		kind: 'dish',
		name: d.name,
		section: d.section,
		description: d.description,
		ingredients: d.ingredients,
		price: d.price
	});
	/** The size of what goes, for the estimate line. */
	const linesChars = $derived(needLines.reduce((n, d) => n + JSON.stringify(lineItem(d)).length, 0));

	/**
	 * Her five lines on these dishes, written as HER marks. A dish already
	 * carrying a kept line keeps it: setMaitre never lets her mark displace a
	 * person's. Returns the sentence for the door's status line. `review`
	 * is the bulk door's: its run puts the marked dishes in the list below
	 * it, one dish or many, and that list is what keeps the door on the page
	 * to say its sentence once every dish has lines.
	 */
	async function writeLines(dishes: MenuDish[], api: MaitreApi, opts: { onProgress: (p: MaitreProgress) => void; confirmed: boolean }, review = false) {
		if (house.blocked) return 'This tablet is behind: nothing she writes can be saved until it updates.';
		if (!dishes.length) return '';
		const res = await api.guestLines(dishes.map(lineItem), { wing: 'table', onProgress: opts.onProgress, confirmed: opts.confirmed });
		const model = res.provenance?.model || api.settings.get().models.write;
		const marks = adoptLines(res.items, model);
		for (const [id, patch] of marks) house.setMaitre(id, patch);
		const n = marks.size;
		if (review && n) {
			reviewIds = [...marks.keys()];
			await tick();
			reviewHead?.focus();
		}
		return n ? `Her lines are on ${n} ${n === 1 ? 'dish' : 'dishes'}, hers until you keep them.` : 'She had nothing honest to write for these.';
	}
	const reviewDishes = $derived(reviewIds.map((id) => house.dishes.find((d) => d.id === id)).filter((d): d is MenuDish => !!d));

	onMount(() => {
		now = Date.now();
		const id = setInterval(() => {
			if (live) now = Date.now();
		}, 15_000);
		return () => clearInterval(id);
	});

	function toggleLive() {
		if (live) {
			session.endRun();
			return;
		}
		session.startRun(menuHash, serviceTime);
		now = Date.now();
	}

	/**
	 * Tick a row, and take the observation the tick pair just made for free.
	 *
	 * The interval belongs to the step that was ticked BEFORE this one: it is
	 * the time between starting that step and starting this one. Only steps with
	 * no unattended time are recorded: a step carrying a wait measures the wait,
	 * not the work.
	 */
	function toggleTick(st: (typeof plan.steps)[number]) {
		const key = rowKey(st);
		if (ticks[key]) {
			session.untickRow(key);
			return;
		}
		let prev: (typeof plan.steps)[number] | null = null;
		let prevAt = 0;
		for (const other of plan.steps) {
			const t = ticks[rowKey(other)];
			if (t && t > prevAt) {
				prevAt = t;
				prev = other;
			}
		}
		session.tickRow(key);
		if (prev && prev.unattendedMin === 0) {
			session.recordStepActual(actualKey(prev), (Date.now() - prevAt) / 60_000);
		}
	}

	/**
	 * What a step usually takes, once there is enough evidence to say.
	 *
	 * ELAPSED, never hands-on: a tick pair cannot tell a wait from the cook
	 * answering the phone, and the copy says "elapsed here" for that reason.
	 */
	const observedFor = (st: (typeof plan.steps)[number]) =>
		st.unattendedMin ? null : observedElapsed(session.actualsFor(actualKey(st)), st.handsOnMin);

	/** Minutes left until service. Negative once service has passed. */
	const remainingMin = $derived(Math.round((serviceAt.getTime() - now) / 60_000));

	/**
	 * The step the cook should be on: the first one not yet ticked.
	 *
	 * With nothing ticked this is the first step, whose startsAtMin IS
	 * plan.lengthMin, so the number degrades to exactly the whole-plan
	 * subtraction it replaced, and a cook who never ticks loses nothing.
	 */
	const nextUnticked = $derived(plan.steps.find((st) => !ticks[rowKey(st)]));

	/**
	 * How far behind the plan the cook is, and, now, WHICH dish it went into.
	 *
	 * This was one subtraction against total plan length, so it could raise "22
	 * min behind" and was physically incapable of naming the dish. A ticked row
	 * gives a true position.
	 */
	const behindMin = $derived(
		Math.max(0, (nextUnticked?.startsAtMin ?? plan.lengthMin) - remainingMin)
	);

	const startedAlready = (startsAtMin: number) => live && startsAtMin >= remainingMin;

	/** The step that should be in hand right now. */
	const currentStep = $derived(
		live ? plan.steps.filter((s) => s.startsAtMin >= remainingMin).at(-1) : undefined
	);

	const guessedSteps = $derived(
		plan.steps.filter((s) => s.estimated && s.handsOnMin === DEFAULT_HANDS_MIN).length
	);

	/** "A and B" · "A, B and C": a clash can involve any number of dishes. */
	function nameList(names: string[]) {
		if (names.length < 2) return names[0] ?? '';
		return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
	}

	function whenLabel(startsAtMin: number) {
		const at = clockFor(serviceAt, startsAtMin);
		const days = daysEarlier(serviceAt, at);
		const t = formatClockTime(at);
		if (days === 0) return t;
		return days === 1 ? `${t} · day before` : `${t} · ${days} days before`;
	}

	/* ---- cellar --------------------------------------------------------- */
	let bottle = $state('');

	/* ---- the kitchen's menu --------------------------------------------- *
	 * The menu the venue actually serves: not pinned guide recipes but the
	 * house's own dishes, priced and allergen-marked. Kept in its own
	 * SessionState field (a menu item is not a Recipe) and drilled at
	 * /menu/quiz once four dishes exist.
	 */
	const ALLERGENS = [
		'Gluten', 'Crustaceans', 'Eggs', 'Fish', 'Peanuts', 'Soy', 'Milk',
		'Tree nuts', 'Celery', 'Mustard', 'Sesame', 'Sulphites', 'Lupin', 'Molluscs'
	];

	let dishForm = $state<null | {
		id: string | null; name: string; section: string; description: string;
		ingredients: string; allergens: string[]; checked: boolean; price: string;
		recipeSlug: string;
		/* The producers ticked for this dish. Held in the form and written to the
		   PRODUCERS on save, never onto the MenuDish: see lib/producers.ts. */
		producerIds: string[];
		/* The service note: a PERSON's words on the House's own item, under the
		   fixed eyebrow. Read off house.houseDish on edit and written to the
		   House AFTER the dish (house.setDishField), never onto the MenuDish and
		   never by her. The eyebrow is the only place this form says the word
		   it says, and it says only to confirm at lineup. */
		serviceNote: string;
	}>(null);
	/** The fixed eyebrow over the service note: the same words in every wing. */
	const NOTE_EYEBROW = 'Your words. Allergens: confirm at lineup.';

	function mintDishId() {
		let s = 'd-';
		while (s.length < 10) s += Math.floor(Math.random() * 36).toString(36);
		return s;
	}
	function newDish() {
		dishForm = {
			id: null, name: '', section: '', description: '', ingredients: '',
			allergens: [], checked: false, price: '', recipeSlug: '', producerIds: [],
			serviceNote: ''
		};
	}
	function editDish(d: MenuDish) {
		dishForm = {
			id: d.id, name: d.name, section: d.section, description: d.description,
			ingredients: d.ingredients.join('\n'), allergens: [...d.allergens],
			checked: Boolean(d.allergensCheckedAt), price: d.price,
			recipeSlug: d.recipeSlug ?? '',
			producerIds: producersForDish(house.producers, d.id).map((p) => p.id),
			serviceNote: house.houseDish(d.id)?.serviceNote ?? ''
		};
	}
	function toggleProducer(id: string) {
		if (!dishForm) return;
		const i = dishForm.producerIds.indexOf(id);
		if (i < 0) dishForm.producerIds.push(id);
		else dishForm.producerIds.splice(i, 1);
	}
	function toggleAllergen(a: string) {
		if (!dishForm) return;
		const i = dishForm.allergens.indexOf(a);
		if (i < 0) dishForm.allergens.push(a);
		else dishForm.allergens.splice(i, 1);
	}
	/**
	 * Recipes a menu dish can point at: the guide's 1,844 and this device's own.
	 * Matched by NAME through a datalist, because a chef knows what the dish is
	 * called and not what its slug is.
	 */
	const linkable = $derived([
		...recipes.map((r) => ({ slug: r.slug, name: r.name })),
		...session.familyRecipes.map((r) => ({ slug: r.slug, name: r.name }))
	]);
	const linkedSlug = $derived.by(() => {
		const typed = dishForm?.recipeSlug?.trim().toLowerCase();
		if (!typed) return '';
		return linkable.find((r) => r.name.toLowerCase() === typed)?.slug ?? '';
	});
	const nameOfSlug = (slug: string) =>
		linkable.find((r) => r.slug === slug)?.name ?? slug;

	function saveDish() {
		if (!dishForm || !dishForm.name.trim()) return;
		const rec: MenuDish = {
			id: dishForm.id ?? mintDishId(),
			name: dishForm.name.trim(),
			section: dishForm.section.trim() || 'The Menu',
			description: dishForm.description.trim(),
			ingredients: dishForm.ingredients.split('\n').map((s) => s.trim()).filter(Boolean),
			allergens: [...dishForm.allergens],
			// Re-stamped on every affirmation rather than kept from the first one:
			// the useful question at a table is how recently somebody looked, and
			// an edit that changes the build without re-ticking the box drops the
			// dish back to "not marked", which is the answer that keeps people alive.
			...(dishForm.checked ? { allergensCheckedAt: Date.now() } : {}),
			...(linkedSlug ? { recipeSlug: linkedSlug } : {}),
			// Her marks and the kept notes are not on the form, so they ride in
			// from the stored record: the Prep.station trap. See MenuDish.maitre.
			// And the House it belongs to, by the same door: the Prep.station trap
			// again, pinned by deep-pass.test.ts ('a saved dish keeps house').
			...((prior) => ({
				...(prior?.maitre ? { maitre: prior.maitre } : {}),
				...(prior?.house ? { house: prior.house } : {})
			}))(house.dishes.find((d) => d.id === dishForm?.id)),
			price: dishForm.price.trim(),
			ts: Date.now()
		};
		if (dishForm.id) house.updateDish(rec);
		else house.addDish(rec);
		// AFTER the dish exists, and by rec.id: a new dish's id is minted just
		// above, so dishForm.id is still null here. Only when the house has
		// producers, which is also the only time the form offers them, so a
		// venue with none never takes a write for nothing.
		if (house.producers.length) house.setDishProducers(rec.id, dishForm.producerIds);
		// The service note goes to the House AFTER the dish: projection first,
		// House second. The store queues it behind the put the save made, so
		// the item is there when it lands, and writes nothing when it is unchanged.
		house.setDishField(rec.id, { serviceNote: dishForm.serviceNote.trim() });
		dishForm = null;
	}
	const dishSections = $derived.by(() => {
		const m = new Map<string, MenuDish[]>();
		for (const d of house.dishes) {
			const k = d.section || 'The Menu';
			if (!m.has(k)) m.set(k, []);
			m.get(k)!.push(d);
		}
		return [...m.entries()].map(([section, items]) => ({ section, items }));
	});

	/* ---- import / export ------------------------------------------------ */
	let importMsg = $state('');
	let fileInput: HTMLInputElement | undefined = $state();
	/**
	 * A desk file the session picker was handed, on its way to the Menu Desk.
	 * It is a DRAFT (see desk-file.ts): its rows go on the review table for a
	 * person to correct and adopt, and it never reaches house.adopt.
	 */
	let deskFile = $state<DeskFile | null>(null);

	function doExport() {
		// The menu and its costings live in the house record now; the .wtjson
		// format is unchanged and still carries them inside the session object,
		// because every file written so far does and a bump would strand them.
		//
		// The preps ride in a sibling block instead. They have no session-side
		// legacy to be stranded, and mergeSessions would otherwise copy them into
		// the per-profile record on the way back in. See housePortable().
		//
		// mergeExportedMenu (persistence/house.ts) spreads house.snapshot()
		// after session.snapshot() because it is normally the more current of
		// the two - the session's own copy is a stale pre-migration legacy
		// once absorbSession has moved it into the house record. While
		// house.blocked, absorbSession never ran and never will, so
		// house.snapshot() is correctly empty and would OVERWRITE the
		// session's own still-populated legacy menuDishes/dishCosts with
		// nothing; mergeExportedMenu skips the house half in that case instead.
		download(
			buildExport(
				mergeExportedMenu(session.snapshot(), house.snapshot(), house.blocked),
				TOTALS.recipes,
				house.portable()
			)
		);
		// The file is the backup; stamp when it was last taken so the nudge can
		// count from it. Not a change to the record: see markExported().
		house.markExported();
	}

	async function doImport(e: Event) {
		const file = (e.target as HTMLInputElement).files?.[0];
		if (!file) return;
		// Before any parse: a merge into a held record would print "Imported"
		// over a write that will never land.
		if (session.held) {
			importMsg =
				'This device is on an older edition than the one that saved its record. Import is paused until it updates.';
			return;
		}
		// The house-side twin of the guard above. house.adopt() now refuses to
		// mutate its record while blocked, but without this the banner would
		// still count the imported dishes and preps as landed - they render for
		// this one session and vanish on reload, having never been persisted.
		if (house.blocked) {
			importMsg =
				'This device is running an older version than the one that saved your menu. Import is paused until this tablet updates.';
			return;
		}
		try {
			const text = await file.text();

			if (text.trim().startsWith('WT1.')) {
				// A session code from the ORIGINAL app, saved to a text file. Its
				// menu and notes are keyed by array index, so the importer resolves
				// them against recipe order and names what it cannot place instead
				// of dropping it silently.
				const [{ importLegacyCode }, { loadPantry }] = await Promise.all([
					import('$lib/persistence/migrations'),
					import('$lib/data')
				]);
				const pantryLabels = new Set(
					(await loadPantry()).flatMap((g) => g.items.map((it) => it.label))
				);
				const { state, unresolved } = importLegacyCode(
					text,
					recipes.map((r) => r.slug),
					pantryLabels
				);
				// A WT1 code predates preps entirely, so there is nothing to adopt,
				// but `current` still carries them, so the banner counts against the
				// same shape the .wtjson path uses.
				const summary = describeImport(state, {
					...session.snapshot(),
					...house.snapshot(),
					...house.portable()
				});
				session.merge(state);
				house.adopt(state.menuDishes, state.dishCosts, {});
				importMsg =
					`Imported from the original edition: ${summary}.` +
					(unresolved.length
						? ` Could not place ${unresolved.length}: ${unresolved.slice(0, 3).join(', ')}${unresolved.length > 3 ? '…' : ''}`
						: '');
				return;
			}

			// A desk file, sniffed BEFORE parseImport: it is the Menu Desk's own
			// format, and the only thing this page may do with it is put its rows
			// on the desk to look over. parseImport would refuse it as "not a
			// session file", which is true and unhelpful; house.adopt must never
			// see it, because a draft that merged into the record would be a
			// menu nobody checked.
			if (text.includes(DESK_FORMAT)) {
				const desk = readDeskFile(text);
				if (!desk) {
					importMsg = 'That desk file could not be read. It may have been written by a newer version.';
					return;
				}
				deskFile = desk;
				importMsg = `A desk file: ${desk.items.length} ${desk.items.length === 1 ? 'row is' : 'rows are'} on the Menu Desk below to look over. Nothing is saved until you add them.`;
				await tick();
				document.getElementById('desk')?.scrollIntoView({ block: 'start' });
				return;
			}

			const parsed = parseImport(text);
			// The banner reads the two blocks as one view. `session.merge` below is
			// deliberately given `parsed.data` ALONE: the preps must reach the
			// house record and nothing else.
			const summary = describeImport(
				{ ...parsed.data, ...(parsed.house ?? {}) },
				{ ...session.snapshot(), ...house.snapshot(), ...house.portable() }
			);
			session.merge(parsed.data);
			house.adopt(parsed.data.menuDishes, parsed.data.dishCosts, parsed.house ?? {});
			importMsg = `Imported: ${summary}.`;
		} catch (err) {
			importMsg = err instanceof Error ? err.message : 'That file could not be read.';
		} finally {
			if (fileInput) fileInput.value = '';
		}
	}
</script>

<svelte:head><title>{houseName} · The World Table</title></svelte:head>

{#snippet toolsRow()}
	<div class="tools" data-print="hide">
		<button
			class="chip"
			data-export
			onclick={doExport}
			disabled={session.held || (!session.menu.length && !session.pantry.length && !house.dishes.length)}
			title={session.held
				? 'Export is paused: the record on this device was saved by a newer edition.'
				: house.blocked
					? 'This tablet is behind: the venue menu, preps, costings, item book and waste log cannot be read here, so the file will carry only your own pins, notes and pantry.'
					: undefined}
			>Export session</button
		>
		<button class="chip" onclick={() => fileInput?.click()}>Import session…</button>
		<input
			bind:this={fileInput}
			type="file"
			accept=".wtjson,.json,.txt,application/json,text/plain"
			onchange={doImport}
			hidden
		/>
		<button class="chip" onclick={() => window.print()}>Print</button>
		<a class="chip" href="{base}/menu/guest">Guest menu ▸</a>
		{#if session.menu.length}
			<button class="chip" onclick={() => session.clearMenu()}>Clear menu</button>
		{/if}
		<!-- Her key screen, always; the chat only once a key is here, because
		     with none it would open on the same line the key screen opens on. -->
		<button class="chip" onclick={herSettings}>The Maître d'</button>
		{#if herKey}
			<button class="chip" id="ask" onclick={askHer}>Ask the Maître d'</button>
		{/if}
	</div>
	{#if importMsg}<p class="msg" aria-live="polite">{importMsg}</p>{/if}
	{#if herMsg}<p class="msg" role="alert">{herMsg}</p>{/if}
{/snippet}

{#snippet houseDoors()}
	<!-- The house this menu belongs to, and the doors into the list of houses
	     on the device. Prerendered as the no-house line; it reads the device
	     in onMount only (HouseBar.svelte). -->
	<div id="house">
		<HouseBar />
		<!-- The house card: nothing until a house is current (HouseCard.svelte). -->
		<HouseCard />
	</div>
{/snippet}

{#snippet kitchenLinks()}
			<a href="{base}/menu/costing">Cost this menu ▸</a>
			<a href="{base}/menu/preps">Preps ▸</a>
			<a href="{base}/menu/producers">Producers ▸</a>
			<a href="{base}/menu/prep-board">The prep board ▸</a>
			<a href="{base}/menu/waste">The waste log ▸</a>
			{#if house.dishes.length >= 4}
				<a href="{base}/menu/quiz">Drill this menu ▸</a>
			{:else if house.dishes.length}
				The drill opens at four dishes: {4 - house.dishes.length} more to go.
			{/if}
			<!-- Mine is the menu with the record and the tools behind it (the four
			     levels' nav, 2026-09-26): the two boards that used to hang off the
			     Practise and Service tabs have their doors here now. -->
			<a href="{base}/coverage">The coverage board ▸</a>
			<a href="{base}/repertoire">The Repertoire ▸</a>
			<a href="{base}/practise/firing">The firing drill ▸</a>
{/snippet}

{#snippet planner()}
	{#if !stats}
		<p class="empty">
			Nothing pinned yet: open any recipe and tap “Add to menu”. A balanced draft usually wants a
			starter or two, mains with a vegetarian option, a side, and one dessert.
		</p>
	{:else}
		<dl class="stats">
			<div><dt>Dishes</dt><dd>{stats.dishes}</dd></div>
			<div><dt>Active time</dt><dd>{formatTime(stats.minutes)}</dd></div>
			<div><dt>Vegetarian</dt><dd>{stats.vegetarian}</dd></div>
			<div><dt>Chapters</dt><dd>{stats.chapters}</dd></div>
		</dl>

		{#each courses as g (g.course)}
			<section class="course">
				<h2 class="sec">{g.course === 'Main' ? 'Mains' : g.course + 's'}</h2>
				<ul>
					{#each g.items as r (r!.slug)}
						<li>
							<a href="{base}{recipeHref(r!)}">{r!.name}</a>
							<span class="meta">{r!.chapter} · {recipeTime(r!)}</span>
							<button class="unpin" onclick={() => session.togglePin(r!.slug)} title="Remove">✕</button>
						</li>
					{/each}
				</ul>
			</section>
		{/each}

		<section class="shopping">
			<Ornament seed={menuHash} />
			<h2 class="sec">The Shopping List</h2>
			<p class="hint" data-print="hide">Ticks are saved with this menu.</p>
			{#each shoppingList as a (a.aisle)}
				<div class="aisle">
					<h3 class="eyebrow">{a.aisle}</h3>
					<ul>
						{#each a.items as it, i (a.aisle + i)}
							{@const id = `${a.aisle}:${i}`}
							{@const isChecked = session.checked(menuHash).includes(id)}
							<li class:checked={isChecked}>
								<label>
									<input
										type="checkbox"
										checked={isChecked}
										onchange={() => session.toggleChecked(menuHash, id)}
									/>
									<span class="line">{it.line}</span>
									<span class="from">{it.from}</span>
								</label>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</section>

		<section class="timeline">
			<h2 class="sec">The Pass</h2>
			<p class="hint">
				Planned backwards so everything lands together. {plan.lengthMin} min from first move to
				service; {plan.handsOnMin} min of hands across the menu: dishes overlap, so the hands can
				legitimately sum past the span.
			</p>
			<!-- Said once, plainly, rather than as a badge on almost every row. The
			     guide states a duration for about a third of its steps and most of
			     those are waits, so the plan's WAITING is measured and its WORK is
			     largely the four-minute default. A cook should know which half of
			     this to trust. -->
			<p class="hint soft">
				Waits come from the method. Hands-on time is estimated for {guessedSteps} of
				{plan.steps.length} steps. Treat the shape as reliable and the minutes as a starting point.
			</p>

			<div class="passbar" data-print="hide">
				<label class="svc">
					Service at
					<input type="time" bind:value={serviceTime} aria-label="Service time" />
				</label>
				<button class="chip" class:on={live} onclick={toggleLive} aria-pressed={live}>
					{live ? '■ Stop the clock' : '▶ Start the clock'}
				</button>
				{#if live}
					<span class="left" aria-live="polite">
						{remainingMin >= 0 ? `${remainingMin} min to service` : `${-remainingMin} min past service`}
					</span>
				{/if}
			</div>

			{#if live && behindMin > 0}
				<p class="behind" role="alert">
					{behindMin} min behind{#if nextUnticked}, and you are on
						<b>{nextUnticked.dish}</b>: {nextUnticked.text.replace(/[. \s]+$/, '')}.{:else}.
						Every row is ticked, so the plan is done.{/if}
					{#if !Object.keys(ticks).length}
						Tick the rows as you start them and this can say which dish it went into.
					{/if}
				</p>
			{/if}

			{#each plan.dishes.filter((d) => d.advance) as d (d.slug)}
				<p class="advance">
					<b>{d.name}</b> carries a wait too long to fit inside a service: start it the day before.
				</p>
			{/each}

			<div class="handsrow">
				<!-- role="group" because each button's entire accessible name is a bare
				     digit: without it a screen reader hears "1, toggle button, not
				     pressed" with nothing connecting it to what is being set. Same idiom
				     as the allergens group below. -->
				<div class="handsbtns" role="group" aria-label="Hands on tonight">
					<span class="handslabel" aria-hidden="true">Hands on tonight</span>
					{#each [1, 2, 3, 4] as n (n)}
						<button
							class="chip"
							class:on={hands === n}
							aria-pressed={hands === n}
							onclick={() => (hands = n)}>{n}</button
						>
					{/each}
				</div>
				<span class="handsnote">Not saved: it is tonight's number, not a rota.</span>
			</div>

			{#each clashes as c, i (i)}
				<p class="clash">
					<b>{whenLabel(c.fromMin)}</b>, {nameList(c.dishes)} want {c.demand} pairs of hands for
					{c.fromMin - c.toMin} min, and there {hands === 1 ? 'is one' : `are ${hands}`}.
					{c.demand - hands === 1 ? 'One more dish' : `${c.demand - hands} more dishes`} than the
					crew can hold.
				</p>
			{/each}

			<!--
				The firing intervals, stated on screen rather than applied silently.
				The guide says nothing about a stagger; these are ours, they are a
				default and not a claim, and a kitchen that plates differently can
				see the number it is disagreeing with.
			-->
			<p class="firing">
				Firing {Object.entries(DEFAULT_COURSE_FIRING)
					.filter(([c]) => plan.dishes.some((d) => coursesOf.get(d.slug) === c))
					.map(([c, m]) => (m === 0 ? `${c} on the bell` : `${c} +${m} min`))
					.join(' · ')}
			</p>

			<ol class="plan">
				{#each plan.steps as s, i (s.slug + '-' + s.n)}
					<!--
						The bell sits WHERE IT HAPPENS, not at the bottom. Once later
						courses fire after the first plate, a row pinned to the end of the
						list reads as the end of the plan while showing a time earlier than
						the rows above it.
					-->
					{#if bellAt === i}
						<li class="serviceline">
							<span class="at">{formatClockTime(serviceAt)}</span>
							<span class="what"><b>First plates away</b></span>
							<span class="cost"></span>
						</li>
					{/if}
					<li
						class:past={startedAlready(s.startsAtMin) && currentStep !== s}
						class:current={currentStep === s}
						class:ticked={Boolean(ticks[rowKey(s)])}
					>
						{#if live}
							<button
								type="button"
								class="tick"
								class:on={Boolean(ticks[rowKey(s)])}
								aria-pressed={Boolean(ticks[rowKey(s)])}
								aria-label="Started {s.dish}, step {s.n}"
								onclick={() => toggleTick(s)}>{ticks[rowKey(s)] ? '✓' : ''}</button
							>
						{/if}
						<span class="at">{whenLabel(s.startsAtMin)}</span>
						<span class="what">
							<b>{s.dish}</b>
							<span class="txt">{s.text}</span>
						</span>
						<span class="cost">
							{s.handsOnMin} min hands{#if s.unattendedMin}
								· then {s.unattendedMin} free{/if}{#if observedFor(s)}
								<!-- ELAPSED, never hands-on: a tick pair cannot tell a wait from
								     the cook answering the phone. -->
								· usually {observedFor(s)} min elapsed here{/if}
						</span>
					</li>
				{/each}
				{#if bellAt >= plan.steps.length}
					<li class="serviceline">
						<span class="at">{formatClockTime(serviceAt)}</span>
						<span class="what"><b>First plates away</b></span>
						<span class="cost"></span>
					</li>
				{/if}
			</ol>
		</section>

		<section class="cellar" data-print="hide">
			<h2 class="sec">The Cellar: cook to the bottle</h2>
			<!-- The placeholder option is not an accessible name: a screen reader
			     announces the SELECTED value, so this read as "The Cellar" and then
			     an unlabelled combobox. axe rates it critical. -->
			<select bind:value={bottle} class="chip" aria-label="Cook to a bottle already open">
				<option value="">Choose what’s already open…</option>
				{#each data.cellar as b (b.slug)}<option value={b.name}>{b.name}</option>{/each}
			</select>
			{#if bottle}
				{@const note = data.cellar.find((b) => b.name === bottle)?.note}
				{#if note}<p class="bottlenote">{note}</p>{/if}
			{/if}
		</section>
	{/if}
{/snippet}

<div class="shell view">
	<header class="head" class:studying={studyOn}>
		<!-- On the study view the switch shares the h1's line, so the house's
		     name, its facts and the menu itself rise up the phone's first screen. -->
		<div class="headrow">
			<h1>{houseName}</h1>
			{#if studyOn && current && opened && !openDish && !producersView && !fallView && !platesView}
				<button class="quiet studyedit" onclick={editAll}>{say('editOff')}</button>
			{/if}
		</div>
		<!-- The study view says what it is in its own facts line: a lede here
		     would push the menu itself off a phone's first screen. -->
		{#if opened && !studyOn && !fallView && !platesView}
			<p class="lede">
				Pin dishes from any recipe to draft a menu. The worksheet tracks course balance, vegetarian
				coverage and prep load, then builds a consolidated shopping list.
			</p>
		{/if}
	</header>

	{#if !openDish && (studyOn || fallView || platesView)}
		{#if current && hasStudies && roomListHref('ledger', base)}
			<nav class="house-switch" aria-label="{houseName} menus">
				<span aria-current="true">Food</span>
				{#if roomsOpen.ledger}<a href={roomListHref('ledger', base)} title="{current.cocktails.length} drinks in the Ledger">Drinks</a>{:else}<span aria-disabled="true">Drinks · offline</span>{/if}
				{#if roomsOpen.codex}<a href={roomListHref('codex', base)} title="{current.wines.length} wines in the Codex">Wine</a>{:else}<span aria-disabled="true">Wine · offline</span>{/if}
			</nav>
		{/if}
		<nav class="house-sections" class:five={workspaces.length === 5} class:six={workspaces.length === 6} aria-label="{houseName} learning sections">
			{#each workspaces as area (area.id)}
				<a href="{base}{area.href}" aria-current={workspace === area.id ? 'page' : undefined}>{area.label}</a>
			{/each}
		</nav>
	{/if}
	{#if !openDish && workspace === 'menu' && (studyOn || fallView || platesView)}
		<nav class="chips collections" aria-label="{houseName} collections">
			<a class="chip" href="{base}/menu" aria-current={!fallView && !platesView ? 'page' : undefined}>The menu</a>
			{#if hasStudies || fallView || platesView}
				<a class="chip" href="{base}/menu?view=fall" aria-current={fallView ? 'page' : undefined}>Fall field notes</a>
				<a class="chip" href="{base}/menu?view=plates" aria-current={platesView ? 'page' : undefined}>Final Plates</a>
			{/if}
		</nav>
	{/if}
	{#if platesView}
		<!-- Keep filters and the expanded tile mounted while its lesson is read.
		     The shallow card entry returns here with Back and restores focus. -->
		<div hidden={!!openDish}>
			<FinalPlateGallery {current} onOpen={(id) => {
				if (current) openCard(id, studyRows(current, 'dish'), `.plate-lesson[data-plate-id="${id}"]`);
			}} />
		</div>
	{/if}
	{#if fallView}
		<FallMenu itemId={fallItem} kind={fallKind} />
	{:else if platesView && !openDish}
		<!-- The gallery above is the full reading view. -->
	{:else if !opened}
		<!-- The doors More and My restaurant link to (#tools, #plan, #maitre, #desk,
		     #house) are opened by the hash handler once the house is read; these
		     empty anchors stand for them in the prerendered page, whose link
		     checker fails the build on an id it cannot find. -->
		<span id="tools" class="anchor"></span><span id="plan" class="anchor"></span><span id="maitre" class="anchor"></span><span id="house" class="anchor"></span><span id="desk" class="anchor"></span>
		<p class="opening" role="status">{say('opening')}</p>
	{:else if studyOn && current}
		{#if house.houseRefusal}
			<p class="blocked" role="alert">{house.houseRefusal}</p>
		{/if}
		<div class="studyslot" bind:this={slotEl}>
			{#if openDish}
				<StudyCard
					{current}
					dish={openDish}
					list={cardList}
					searching={!!studyQuery.trim()}
					is86={(id) => house.is86(id)}
					linkable={roomsOpen}
					recipeSlug={menuDish?.recipeSlug ?? ''}
					onBack={closeCard}
					onOpen={stepCard}
					onStep={stepCard}
					onEdit={editOne}
					onGo={toQuiz}
				/>
			{:else if producersView}
				<ProducersView {current} onOpen={openCard} linkable={roomsOpen} />
			{:else if workspace === 'learn'}
				<HouseLearning {current} bind:open={learnOpen} onOpen={openCard} />
				<p class="next-step"><a href="{base}/menu?view=rehearse">Next: rehearse what you can explain</a></p>
			{:else if workspace === 'rehearse'}
				<HouseRehearsal {current} again={menuProgress.againIds.length} />
			{:else if holiday && workspace === holiday.id}
				{#key holiday.id}<FixedPriceMenu menu={holiday.menu} is86={(id) => house.is86(id)} onOpen={openCard} onCards={toQuiz} />{/key}
			{:else if workspace === 'reference'}
				<section class="house-reference" aria-labelledby="reference-h"><h2 id="reference-h">The house, at your fingertips</h2><p class="workspace-intro">Look up the house's words, service principles and common questions. Open only the reference you need.</p>
					{#if hasProducers}<a class="reference-door" href="{base}/menu?view=producers"><b>Producers</b><span>Who makes it, where it comes from and the dishes it belongs to.</span></a>{/if}
					<HouseLists mode="study" />
					<p class="next-step"><a href="{base}/menu?view=rehearse">Rehearse a guest conversation</a></p>
				</section>
			{:else}

				<StudyMenu
					{current}
					{latest}
					bind:query={studyQuery}
					bind:section={studySection}
					bind:meal={studyMeal}
					bind:openGroups
					showResources={false}
					is86={(id) => house.is86(id)}
					canLink={roomsOpen}
					onOpen={openCard}
					onEdit={editAll}
					showEdit={false}
					onCards={toQuiz}
				>
					{#snippet footer()}<ExportNudge quiet onTools={openTools} />{/snippet}
				</StudyMenu>
			{/if}
		</div>
		{#if !openDish && !producersView && (workspace === 'menu' || workspace === 'reference')}
			<details class="drawer" bind:this={toolsEl} data-print="hide">
				<summary>Session and tools</summary>
				{@render houseDoors()}
				{@render toolsRow()}
				<p class="hint drawerlinks">{@render kitchenLinks()}</p>
			</details>
			<details class="drawer" data-print="hide" bind:this={planEl}>
				<summary>Plan a menu from the Library{#if session.menu.length} ({session.menu.length} pinned){/if}</summary>
				{@render planner()}
			</details>
		{/if}
	{:else}
		{#if current && current.dishes.length && editMode && !editPushed}
			<p class="switchline" data-print="hide">
				<button class="chip switch" onclick={studyAgain}>{say('editOn')}</button>
				<span class="hint">Press it to go back to studying the menu.</span>
			</p>
		{/if}
		{@render houseDoors()}
		{@render toolsRow()}
		<ExportNudge />

		<div id="plan">{@render planner()}</div>

	{#if house.blocked}
		<!--
			The record on this device was written by a NEWER build than the one
			running. It is not read and, critically, nothing is written over it:
			see readHouse() in persistence/house.ts. Saying so is the difference
			between "my menu is gone" and "this tablet is behind".
		-->
		<p class="blocked" role="alert">
			<b>This device is running an older version of the app than the one that saved your menu.</b>
			Nothing has been lost and nothing will be overwritten, but the menu, preps and costings stay
			hidden until this tablet updates. Reload, or close and reopen the app, to pick it up.
		</p>
	{/if}

	{#if house.houseRefusal}
		<!--
			The Table's own record was saved; the House (the restaurant this menu
			belongs to, shared with the Codex and the Ledger) refused its copy.
			Projection first, House second: nothing on this page is lost, and the
			sentence says the way out. See stores/house.svelte.ts.
		-->
		<p class="blocked" role="alert">{house.houseRefusal}</p>
	{/if}

	<section class="kitchen">
		<h2 class="sec">The Kitchen’s Menu</h2>
		<p class="hint">
			The menu the house actually serves: dish by dish, priced and allergen-marked. Saved on this
			device and carried in the session export like everything else here.
			{@render kitchenLinks()}
		</p>

		<!--
			The guest lines, for every dish that has none, while any has none,
			and while the list from her last run is still up. She writes them
			as HER marks; the list below the door and the block on each card
			are the same marks, so keeping a line in one place is keeping it in
			the other, and nothing reaches the guest menu or the deck until it
			is kept. The door stays with the list because the run's sentence
			and its live region live in the door: gated on needLines alone it
			would fold the moment her marks landed (the store empties needLines
			as they are written), taking the sentence with it, never rendered
			and never announced. With nothing left to send the button waits.
		-->
		{#if needLines.length || reviewDishes.length}
			<div class="linesdoor" data-print="hide">
				<MaitreDoor
					label="Ask the Maître d' to write the guest lines"
					lead={needLines.length ? `${needLines.length} ${needLines.length === 1 ? 'dish' : 'dishes'}` : ''}
					sends="She writes what to say at the table, the why, what it sits with and where it comes from. Nothing is kept until you keep it."
					task="lines"
					input={needLines.length ? { items: needLines.length, chars: linesChars } : null}
					offlineLine={OFFLINE_NOW}
					run={(api, opts) => writeLines(needLines, api, opts, true)}
				/>
			</div>
		{/if}
		{#if reviewDishes.length}
			<section class="herlines" data-print="hide" aria-labelledby="herlines-h">
				<h3 class="eyebrow" id="herlines-h" tabindex="-1" bind:this={reviewHead}>Her lines, to look over</h3>
				<p class="hint">
					Keep, edit or discard each line. The same lines sit on each dish below, so keeping one here
					is keeping it there.
				</p>
				{#each reviewDishes as d (d.id)}
					<MaitreLines dish={d} named />
				{/each}
				<button class="chip" onclick={() => (reviewIds = [])}>Done looking</button>
			</section>
		{/if}

		<!--
			Above the hand form on purpose. A venue arriving here already has a
			menu printed, photographed or on a website, and typing it in one dish
			at a time is where most of them stopped. The panel folds itself away
			once the menu has dishes on it, so it is only in the way on the one
			visit where it is the whole point, and opens again when another room
			has left it a share.
		-->
		<MenuImport desk={deskFile} />

		{#if !dishForm}
			<button class="chip" onclick={newDish}>Add a dish</button>
		{:else}
			<div class="dishform" data-print="hide">
				<div class="frow">
					<input placeholder="Dish name" bind:value={dishForm.name} aria-label="Dish name" />
					<input placeholder="Section: Starters, Mains…" bind:value={dishForm.section} aria-label="Menu section" />
					<input class="short" placeholder="Price" bind:value={dishForm.price} aria-label="Price" />
				</div>
				<textarea rows="2" placeholder="The menu description, what the guest reads." bind:value={dishForm.description} aria-label="Menu description"></textarea>
				<textarea rows="3" placeholder="Ingredients, one per line." bind:value={dishForm.ingredients} aria-label="Ingredients, one per line"></textarea>
				<div class="allergens" role="group" aria-label="Allergens">
					{#each ALLERGENS as a (a)}
						<label class="al">
							<input type="checkbox" checked={dishForm.allergens.includes(a)} onchange={() => toggleAllergen(a)} />
							{a}
						</label>
					{/each}
				</div>
				<!--
					A separate affirmation, not a side effect of Save. Ticking every box
					correctly and ticking none look identical in the record, so the only
					thing that can tell them apart is somebody saying they looked.
				-->
				<label class="linkrow">
					<span class="sec">Cooked from: optional</span>
					<input
						list="linkable-recipes"
						bind:value={dishForm.recipeSlug}
						placeholder="Start typing a recipe name…"
					/>
				</label>
				<datalist id="linkable-recipes">
					{#each linkable as r (r.slug)}<option value={r.name}></option>{/each}
				</datalist>
				<p class="techhint2">
					{#if linkedSlug}
						Linked. This dish can be cooked, timed and graded like any other.
					{:else if dishForm.recipeSlug.trim()}
						No recipe by that name: the dish saves without a link.
					{:else}
						Point it at a recipe and the dish reaches cook mode, its standard and the Repertoire.
					{/if}
				</p>

				{#if house.producers.length}
					<!-- Only when there is someone to tick. Written to the producers on
					     save, never to the dish: see lib/producers.ts. -->
					<div class="producerpick" role="group" aria-label="Producers">
						<span class="prodlabel" aria-hidden="true">Producers</span>
						{#each house.producers as p (p.id)}
							<label class="al">
								<input
									type="checkbox"
									checked={dishForm.producerIds.includes(p.id)}
									onchange={() => toggleProducer(p.id)}
								/>
								{p.name}
							</label>
						{/each}
					</div>
				{/if}

				<label class="al affirm">
					<input type="checkbox" bind:checked={dishForm.checked} />
					I have checked the allergens on this dish against its build
				</label>
				<!-- The service note: a person's words on the House's item, under the
				     fixed eyebrow, saved after the dish. Never hers. -->
				<label class="notefield">
					<span class="noteeyebrow">{NOTE_EYEBROW}</span>
					<textarea rows="2" bind:value={dishForm.serviceNote} aria-label="Service note, your words"></textarea>
				</label>
				<div class="frow">
					<button class="chip" onclick={saveDish} disabled={!dishForm.name.trim()}>
						{dishForm.id ? 'Save the dish' : 'Add to the menu'}
					</button>
					<button class="chip" onclick={() => (dishForm = null)}>Cancel</button>
				</div>
			</div>
		{/if}

		<!-- After a pack import that added dishes: the one thing a pack never
		     carries, said once above the list it filled. The allergen line on
		     each dish below still reads "not marked" until a person looks. -->
		{#if house.packAdded}
			<p class="packline" role="status">A pack never carries allergens; mark each at lineup.</p>
		{/if}
		{#if !house.dishes.length && !dishForm}
			<p class="empty">
				Nothing entered yet. Start with the dish the kitchen is proudest of: four dishes in, the
				menu becomes drillable.
			</p>
		{/if}

		{#each dishSections as g (g.section)}
			<div class="dishgroup">
				<h3 class="eyebrow">{g.section}</h3>
				<ul class="dishes">
					{#each g.items as d (d.id)}
						{@const from = fromLine(producersForDish(house.producers, d.id))}
						<!-- The id is the anchor /menu/producers links each dish by. -->
						<li id="dish-{d.id}">
							<div class="dishline">
								<span class="nm" class:off={house.is86(d.id)}>{d.name}</span>
								{#if house.is86(d.id)}
									<!-- Struck by rule AND weight AND a word, never colour alone: this
									     is read at a glance across a pass, sometimes by someone who
									     does not separate red from green. -->
									<span class="eightysix">86</span>
								{/if}
								{#if d.price}<span class="pr">{d.price}</span>{/if}
							</div>
							{#if d.description}<p class="dd">{d.description}</p>{/if}
							{#if from}<p class="dp">{from}</p>{/if}
							<!-- What to say: her lines with Keep / Edit / Discard, above the
							     allergen line and never a word about it. Renders nothing
							     for a dish she has not written on. -->
							<MaitreLines dish={d} />
							<!--
								ALWAYS rendered, never gated on the list being non-empty. This is
								the screen a server reads standing at a table, and it used to show
								NOTHING for a dish nobody had marked: silence reading as "no
								allergens" when it meant "we did not look". The recipe page was
								fixed for exactly this and the reason written down; this one was
								missed. Three states, because an empty list alone cannot tell them
								apart. See MenuDish.allergensCheckedAt.
							-->
							{#if !d.allergensCheckedAt}
								<p class="da unchecked">Allergens not marked: ask the kitchen</p>
							{:else if d.allergens.length}
								<p class="da">Allergens: {d.allergens.join(', ')}</p>
							{:else}
								<p class="da">No allergens marked on this dish</p>
							{/if}
							<div class="dishtools" data-print="hide">
								{#if d.recipeSlug}
									<a class="chip" href="{base}{recipeHref({ slug: d.recipeSlug } as never)}"
										>Cook {nameOfSlug(d.recipeSlug)} ▸</a
									>
								{/if}
								<button class="chip" onclick={() => house.toggle86(d.id)}>
									{house.is86(d.id) ? 'Back on' : '86 it'}
								</button>
								<button class="chip" onclick={() => editDish(d)}>Edit</button>
								{#if herKey && herNet && !hasLines(d)}
									<MaitreDoor
										compact
										quiet
										label="Write the lines for this dish (about a cent)"
										task="lines"
										input={{ items: 1, chars: JSON.stringify(lineItem(d)).length }}
										offlineLine={OFFLINE_NOW}
										run={(api, opts) => writeLines([d], api, opts)}
									/>
								{/if}
								<button
									class="chip"
									onclick={() => {
										// One tap destroyed the dish, its costing lines AND its whole
										// covers history, unconfirmed, while removing a PREP already
										// asked. Same precedent, same wording weight.
										if (
											confirm(
												`Remove “${d.name}”? Its costing lines and covers history go with it.`
											)
										)
											house.removeDish(d.id);
									}}>Remove</button
								>
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{/each}

		<!-- The house's own lists, under the menu it serves: the words, the
		     table, the mix-ups, the must-knows, the tastings and the lineup
		     register (HouseLists.svelte). Nothing until a house is current. -->
		<HouseLists />
	</section>
	{/if}
</div>

<style>
	/*
	 * padding-BLOCK, deliberately. The shorthand `padding: 26px 0 80px` zeroed
	 * padding-inline, and this scoped rule out-specifies the global
	 * `.shell {{ padding-inline: 20px }}` - so this page shipped with its text
	 * touching the glass on phones. Six routes had the same line; measured at
	 * 320 and 375, h1 and lede sat at x=0 while every healthy route sat at 20.
	 */
	/* No top padding of its own: the layout's Back row above it is the gap now,
	   and the study view's two whole rows still fit the first 844px (the
	   rule study.spec holds it to). */
	.view { padding-block: 0 80px; max-width: 900px; }
	/* The study view. The card replaces the list in place and the page
	   scrolls its top under the modebar, never behind it. */
	.opening { color: var(--ink-soft); font-size: 1rem; margin: 18px 0; }
	.studyslot { scroll-margin-top: calc(var(--modebar-h, 0px) + var(--backrow-h, 0px) + 8px); }
	.drawer { border-top: 1px solid var(--line); margin: 6px 0 0; }
	.drawer:last-of-type { border-bottom: 1px solid var(--line); }
	.drawer > summary {
		min-height: 48px; display: flex; align-items: center; cursor: pointer;
		font-family: var(--display); font-size: 1.15rem; color: var(--ink);
	}
	.drawer[open] { padding-bottom: 12px; }
	.drawerlinks { font-size: 1rem; line-height: 2.2; }
	.drawerlinks :global(a) { color: inherit; }
	.switchline { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 6px 0 12px; }
	.switchline .hint { margin: 0; }
	.switch { min-height: 44px; font-size: 1rem; font-weight: 600; border-color: var(--turmeric-deep); }
	.head h1 { font-size: var(--t-h2); margin-bottom: 8px; }
	/* With no lede under it, the study view's h1 needs no gap of its own, and the
	   frame's rule sits closer: the phone's first screen is for the menu. */
	:global(.house-main) .view > .head.studying { padding-bottom: 4px; }
	.head.studying h1 { margin-bottom: 0; }
	@media screen and (max-width: 599px) {
		:global(.house-main) .view > .head.studying { padding-bottom: 2px; }
	}
	.headrow { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
	.house-sections { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding-block: 8px; border-bottom: 1px solid var(--line-strong); margin-bottom: 8px; }
	.house-sections a { display: flex; align-items: center; justify-content: center; text-align: center; min-height: 48px; padding: 9px 8px; color: var(--ink-soft); text-decoration: none; font-weight: 600; border: 1px solid transparent; border-radius: var(--radius); }
	.house-sections a[aria-current] { color: var(--ink); background: var(--card); border-color: var(--turmeric-deep); }
	.house-sections a:focus-visible { outline: 3px solid var(--turmeric-deep); outline-offset: 2px; }
	.collections { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 8px; }
	.collections .chip { min-height: 44px; font: inherit; color: var(--ink); }
	.collections .chip[aria-current] { border-color: var(--turmeric-deep); font-weight: 600; }
	.workspace-intro { max-width: 68ch; line-height: 1.55; color: var(--ink-soft); margin: 12px 0 18px; }
	.house-reference h2 { font: 500 var(--t-h2)/1.2 var(--display); margin: 20px 0 10px; }
	.reference-door { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; min-height: 48px; padding: 14px 18px; border: 1px solid var(--line-strong); border-radius: var(--radius); background: var(--card); color: var(--ink); text-decoration: none; }
	.reference-door span { color: var(--ink-soft); }
	.next-step a { display: inline-flex; align-items: center; min-height: 44px; color: var(--turmeric-deep); text-underline-offset: 3px; margin-right: 12px; }
	.next-step { line-height: 1.5; margin: 18px 0; }
	.house-sections.five { grid-template-columns: repeat(5, minmax(0, 1fr)); }
	.house-sections.six { grid-template-columns: repeat(6, minmax(0, 1fr)); }
	/* On a phone five links sit as three over two, so the fifth costs no third row and the first
	   tasting menu stays on the first screen (tests/study.spec.ts holds that); six (two holiday
	   tabs at once) sit as three over three. */
	@media (max-width: 600px) {
		.house-sections { grid-template-columns: 1fr 1fr; }
		.house-sections.five { grid-template-columns: repeat(6, minmax(0, 1fr)); }
		.house-sections.five a { grid-column: span 2; padding-inline: 4px; line-height: 1.2; }
		.house-sections.five a:nth-child(n + 4) { grid-column: span 3; }
		.house-sections.six { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		.house-sections.six a { padding-inline: 4px; line-height: 1.2; }
	}
	.quiet.studyedit {
		min-height: 44px; padding: 0 4px; background: none; border: 0; cursor: pointer;
		font: inherit; font-size: 1rem; color: var(--ink-soft); text-decoration: underline;
		text-underline-offset: 3px; flex: none;
	}
	.quiet.studyedit:hover { color: var(--ink); }
	.tools { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0 10px; }
	.chip {
		border: 1px solid var(--line); background: var(--card); padding: 8px 14px;
		border-radius: var(--radius); cursor: pointer; font-size: 14px;
	}
	.chip:hover:not(:disabled) { border-color: var(--turmeric); }
	a.chip { text-decoration: none; color: var(--ink); display: inline-flex; align-items: center; }
	.chip:disabled { opacity: 0.45; cursor: default; }
	/* A form control wearing the chip's coat: its edge is the field edge (3:1). */
	select.chip { appearance: none; max-width: 280px; border-color: var(--field-line); }
	.msg { font-size: var(--t-small); color: var(--turmeric-deep); margin-bottom: 10px; }

	.stats { display: flex; flex-wrap: wrap; gap: 26px; border-block: 1px solid var(--line); padding: 14px 0; margin: 14px 0 24px; }
	.stats dt { font-size: var(--t-micro); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
	.stats dd { font-family: var(--display); font-size: 24px; color: var(--turmeric-deep); font-variant-numeric: oldstyle-nums; }

	.sec {
		font-family: var(--text); font-size: var(--t-micro); letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase; color: var(--muted); border-bottom: 1px solid var(--line);
		padding-bottom: 5px; margin: 26px 0 10px; font-weight: 500;
	}
	.hint { font-size: var(--t-micro); color: var(--muted); font-style: italic; margin: -4px 0 8px; }

	.course ul, .shopping ul, .timeline ol { list-style: none; }
	.course li { display: flex; gap: 10px; align-items: baseline; padding: 4px 0; }
	.course a { font-family: var(--display); font-size: 18px; text-decoration: none; }
	.course .meta { font-size: var(--t-micro); color: var(--muted); }
	.unpin { margin-left: auto; background: none; border: 0; cursor: pointer; color: var(--muted); }
	.unpin:hover { color: var(--chili); }

	.aisle { margin-bottom: 14px; break-inside: avoid; }
	.aisle label { display: flex; gap: 8px; align-items: baseline; cursor: pointer; padding: 2px 0; }
	.aisle input { accent-color: var(--leaf); }
	.aisle .line { font-size: 14.5px; }
	.aisle .from { font-size: var(--t-micro); color: var(--muted); margin-left: auto; white-space: nowrap; }
	.aisle li.checked .line { text-decoration: line-through; color: var(--muted); }

	.timeline li { display: flex; gap: 12px; padding: 6px 0; border-bottom: 1px dotted var(--line); align-items: baseline; }
	.timeline .at { flex: none; width: 9.5em; font-variant-numeric: tabular-nums; color: var(--muted); font-size: var(--t-small); }
	.timeline .what { flex: 1; min-width: 0; }
	.timeline .what b { font-family: var(--display); font-size: 17px; margin-right: 7px; }
	.timeline .txt { color: var(--ink-soft); font-size: var(--t-small); }
	.timeline .cost { flex: none; font-size: var(--t-small); color: var(--muted); font-variant-numeric: oldstyle-nums; text-align: right; }
	/* The running step is marked by a rule and weight, not colour alone: a
	   kitchen screen gets read at an angle, in steam, by somebody in a hurry. */
	.timeline li.current { border-left: 3px solid var(--turmeric-deep); padding-left: 9px; background: var(--paper-raised); }
	.timeline li.current .what b { color: var(--turmeric-deep); }
	.timeline li.past .what, .timeline li.past .at, .timeline li.past .cost { opacity: 0.45; }
	.timeline li.past .txt { text-decoration: line-through; }
	.timeline .serviceline { border-bottom: 0; border-top: 1px solid var(--line); margin-top: 4px; padding-top: 8px; }
	.timeline .serviceline b { color: var(--turmeric-deep); }
	.passbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin: 10px 0 14px; }
	.passbar .svc { font-size: var(--t-small); color: var(--ink-soft); }
	.passbar input { font: inherit; padding: 5px 8px; border: 1px solid var(--field-line); background: var(--card, transparent); color: var(--ink); border-radius: var(--radius); }
	.passbar .chip.on { border-color: var(--turmeric-deep); color: var(--turmeric-deep); }
	.passbar .left { font-size: var(--t-small); color: var(--ink-soft); font-variant-numeric: tabular-nums; }
	.hint.soft { color: var(--muted); }
	.clash, .advance, .behind { margin: 0 0 8px; padding: 8px 12px; border-left: 2px solid var(--turmeric-deep); background: var(--paper-raised); font-size: var(--t-small); line-height: 1.5; color: var(--ink); }
	.behind { border-left-color: var(--ink); }

	.bottlenote { margin-top: 10px; font-style: italic; color: var(--ink-soft); max-width: var(--measure); }
	.empty { padding: 60px 20px; text-align: center; color: var(--muted); font-style: italic; }

	.kitchen .hint a { color: inherit; }
	.dishform { display: grid; gap: 10px; margin: 12px 0 18px; max-width: 640px; }
	.dishform .frow { display: flex; flex-wrap: wrap; gap: 8px; }
	.dishform input, .dishform textarea {
		border: 1px solid var(--field-line); background: var(--card); border-radius: var(--radius);
		padding: 8px 12px; font-size: 14.5px; font-family: inherit; flex: 1; min-width: 140px;
	}
	.dishform .short { flex: 0 1 110px; min-width: 90px; }
	.allergens { display: flex; flex-wrap: wrap; gap: 4px 14px; }
	/* The allergen grid's shape, with its label on a line of its own. */
	.producerpick { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 10px; }
	.prodlabel { flex-basis: 100%; font-size: var(--t-small); font-weight: 600; }
	/* The whole label is the target, 44px tall, as on /menu/producers. */
	.producerpick .al { min-height: 44px; align-items: center; }
	.dishes .dp { font-size: var(--t-small); color: var(--ink-soft); font-style: italic; }
	/* The affirmation reads as a statement the user is making, so it sits
	   apart from the grid of allergen boxes rather than inside it. */
	.affirm { display: block; margin: 10px 0 0; }
	.notefield { display: block; margin: 6px 0 0; }
	.noteeyebrow {
		display: block; font-size: var(--t-micro); letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase; color: var(--muted); margin: 0 0 4px;
	}
	/* A real colour token, never stacked opacity: the shared home CSS dims
	   muted text with opacity and lands at 2.32:1 against a 4.5:1 target. */
	.da.unchecked { color: var(--chili); font-weight: 600; }
	.blocked {
		border: 1px solid var(--chili);
		border-left-width: 3px;
		border-radius: var(--radius);
		padding: 12px 14px;
		margin: 0 0 16px;
		line-height: 1.55;
	}
	.nm.off { text-decoration: line-through; opacity: 1; }
	/* 44px, tapped one-handed beside a pan. State is a glyph and a weight, not
	   a hue alone. */
	.tick {
		flex: none;
		width: 30px;
		height: 30px;
		min-height: 30px;
		margin-right: 8px;
		border: 1.5px solid var(--line-strong);
		border-radius: 6px;
		background: none;
		font: inherit;
		color: var(--ink-soft);
		cursor: pointer;
		display: grid;
		place-items: center;
	}
	.tick.on {
		border-color: var(--turmeric-deep);
		color: var(--turmeric-deep);
		font-weight: 700;
	}
	.plan li.ticked .txt {
		text-decoration: line-through;
	}
	.handsrow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin: 14px 0 6px;
	}
	/* The label + buttons now share a role="group" wrapper (see the markup
	   comment above), which would otherwise stop them wrapping as individual
	   flex items the way .handsrow's other children still do. */
	.handsbtns {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.linkrow {
		display: block;
		margin-top: 10px;
	}
	.techhint2 {
		margin: 4px 0 0;
		color: var(--ink-soft);
		font-size: var(--t-small, 0.8125rem);
	}
	.handslabel {
		font-weight: 600;
	}
	.handsnote,
	.firing {
		color: var(--ink-soft);
		font-size: var(--t-small, 0.8125rem);
	}
	.firing {
		margin: 10px 0 0;
	}
	.eightysix {
		margin-left: 8px;
		font-weight: 700;
		letter-spacing: 0.06em;
		color: var(--chili);
	}
	.al { display: flex; gap: 6px; align-items: baseline; font-size: var(--t-small); cursor: pointer; }
	.al input { accent-color: var(--leaf); }
	.dishgroup { margin-bottom: 14px; }
	.dishes { list-style: none; }
	.dishes li { padding: 8px 0; border-bottom: 1px dotted var(--line); }
	.dishline { display: flex; gap: 12px; align-items: baseline; }
	.dishline .nm { font-family: var(--display); font-size: 18px; }
	.dishline .pr { margin-left: auto; font-size: var(--t-small); color: var(--muted); font-variant-numeric: oldstyle-nums; }
	.dishes .dd { font-size: 14.5px; color: var(--ink-soft); max-width: var(--measure); }
	.dishes .da { font-size: var(--t-micro); color: var(--muted); }
	.dishtools { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; align-items: center; }
	.linesdoor { margin: 10px 0 12px; }
	.herlines {
		border: 1px solid var(--line);
		border-left: 3px solid var(--turmeric-deep);
		border-radius: var(--radius);
		padding: 12px 16px;
		margin: 0 0 16px;
		background: var(--paper-raised);
	}
	.herlines .eyebrow:focus-visible { outline: 2px solid var(--turmeric-deep); outline-offset: 3px; }
	.herlines .hint { margin: 4px 0 8px; }
 .house-switch {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; margin:4px 0 10px; color:inherit}
 .house-switch > * {min-height:44px; display:flex; align-items:center; justify-content:center; padding:4px; box-sizing:border-box; font-size:1rem; line-height:1.3; color:inherit; text-align:center; border-bottom:1px solid currentColor; text-decoration:none}
 .house-switch > [aria-current] {font-weight:700; border-bottom-width:3px}
 .house-switch > [aria-disabled] {font-size:.875rem; border-bottom-style:dotted}
 .house-switch a:is(:focus-visible,:hover) {text-decoration:underline; text-underline-offset:4px}
</style>
