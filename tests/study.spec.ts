import { recall } from './card-preview';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { goto } from './helpers';

/**
 * The study view of the house's page, /menu, the Brennan's tab (docs/study-menus-design.md, 2.2 and 7.1), at a
 * phone's 390 by 844, with the shipped Brennan's pack served through
 * page.route the way house.spec.ts serves it: the suite's server withholds
 * packs, so the auto-load is the subject here and nowhere it is not asked for.
 *
 * The suite runs the standalone build (base ''), where a house's study
 * results cannot link to a different origin's house record. The collection
 * guide can still introduce the other apps; the record links a based build
 * draws are proved in src/lib/wing-links.test.ts.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const PACK_FILE = join(HERE, '../static/shared/packs/brennans-new-orleans.v1.oothouse.json');
const PACK_TEXT = readFileSync(PACK_FILE, 'utf8');
const PACK = JSON.parse(PACK_TEXT).house;
/* the pack's own read date as the card writes it, so a new edition needs no edit here */
const READ_ON = ((iso: string) => { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1] + ' ' + y; })(PACK.menusReadOn);
const SHOTS = process.env.STUDY_SHOTS ?? '/tmp/claude-0/-home-user-zpullen98-gif-github-io/09201eae-82ec-5cba-9316-4d6cf5955e5e/scratchpad/shots/';
const HUSSARDE = 'd-1q0xk7jv';
/* The dishes only a tasting serves (on a course, no printed price of their own) open from their
   course in the Tasting menus block at the top, not as loose rows; every other dish is a row.
   A course dish one of the house's own meals serves too (Dinner beside Dinner tasting) stays a row. */
const ON_TASTING = new Set<string>(PACK.tastings.flatMap((t: any) => t.courses.flatMap((c: any) => c.dishIds)));
const OWN_MEALS = new Set<string>((PACK.meals || []).map((m: any) => m.name));
const TASTING_ONLY = PACK.dishes.filter((d: any) => ON_TASTING.has(d.id) && !d.price && !(d.prices || []).some((p: any) => p.printed) && !(d.meals || []).some((m: string) => OWN_MEALS.has(m)));
const LIST_ROWS = PACK.dishes.length - TASTING_ONLY.length;
/* The menu served now: a dish filed under a section that begins Past is drawn and read, never counted. */
const SERVED = PACK.dishes.filter((d: any) => !(typeof d.section === 'string' && d.section.trim().startsWith('Past '))).length;
const EYEBROW = 'Your words. Allergens: confirm at lineup.';
const CLOSING = 'Allergens: read the service note and confirm at lineup.';

test.use({ viewport: { width: 390, height: 844 } });

async function servePack(page: Page) {
	await page.route('**/shared/packs/brennans-new-orleans.v1.oothouse.json', (route) =>
		route.fulfill({ status: 200, contentType: 'application/json', body: PACK_TEXT })
	);
}

async function openStudy(page: Page, path = '/menu') {
	await servePack(page);
	await goto(page, path);
	await expect(page.locator('#study-h')).toBeVisible({ timeout: 15_000 });
	await expect(page.locator('.study details.menu-group').first()).toBeVisible();
}

const rows = (page: Page) => page.locator('.study .row');
const row = (page: Page, name: string) => page.locator('.study .row', { has: page.locator('.nm', { hasText: name }) });
const card = (page: Page) => page.locator('article.card');

test('the study view opens compactly with native section summaries and all dishes retained', async ({ page }) => {
	await openStudy(page);
	await expect(page.locator('#study-h')).toHaveText('The menu');
	expect(TASTING_ONLY.length).toBe(5);
	await expect(rows(page)).toHaveCount(LIST_ROWS);
	await expect(page.locator('.study details.menu-group[open]')).toHaveCount(0);
	await expect(rows(page).first()).toBeHidden();
	await expect(page.getByText('Nothing pinned yet')).not.toBeVisible();

	// The first screen gives access to filters and a complete tasting journey
	// without opening all its courses above the ordinary menu sections.
	const chip = page.getByRole('button', { name: `All ${PACK.dishes.length}` });
	await expect(chip).toHaveAttribute('aria-pressed', 'true');
	expect((await chip.boundingBox())!.y + 44).toBeLessThanOrEqual(844);
	const firstMenu = page.locator('.study .tasting-group').first();
	const firstSummary = firstMenu.locator(':scope > summary');
	await expect(firstSummary).toContainText(PACK.tastings[0].name);
	expect((await firstSummary.boundingBox())!.y).toBeLessThan(844);
	await expect(firstMenu.locator('.tmenu')).toBeHidden();
	// The day and night control is one small round button in the top corner:
	// visible, tappable, taking no room in the layout, and it switches service.
	const choice = page.locator('#oot-service-toolbar').getByRole('button', { name: /Switch to (day|night) service/ });
	await expect(choice).toBeVisible();
	const box = (await choice.boundingBox())!;
	expect(box.height).toBeGreaterThanOrEqual(44);
	expect(box.width).toBeLessThanOrEqual(48);
	expect(box.x + box.width).toBeGreaterThan(330);
	await expect(page.locator('#oot-service-toolbar').getByText('Explore & guide')).toHaveCount(0);
	const before = await page.evaluate(() => document.documentElement.getAttribute('data-service'));
	await choice.click();
	await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-service'))).not.toBe(before);
	await choice.click();
	await expect(page.getByRole('button', { name: 'Tasting menus 2' })).toBeVisible();

	const m = await page.evaluate(() => ({ h: document.scrollingElement!.scrollHeight, w: document.scrollingElement!.scrollWidth }));
	// The whole menu remains present, but unopened journeys and reference
	// libraries no longer turn its landing page into a long reading session.
	expect(m.h, 'the compact menu landing page').toBeLessThan(4000);
	expect(m.w).toBeLessThanOrEqual(390);

	// Every control in the study view at least 44px, every row at least 56px.
	const short = await page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>('.study button, .study input, .study summary, .houselists.study summary')]
			.filter((el) => el.checkVisibility() && el.getClientRects().length > 0)
			.map((el) => ({ t: (el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 30), h: el.getBoundingClientRect().height }))
			.filter((x) => x.h < 44)
	);
	expect(short).toEqual([]);
	await page.locator('.study details.group > summary').first().click();
	const visibleRows = page.locator('.study details.group[open] .row');
	await expect(visibleRows.first()).toBeVisible();
	const rowHeights = await visibleRows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
	expect(Math.min(...rowHeights)).toBeGreaterThanOrEqual(56);

	// No allergen is ticked or stated anywhere on the study view.
	expect(await page.locator('input[type=checkbox]:checked').count()).toBe(0);
	await expect(page.locator('section.study[aria-labelledby="study-h"]')).not.toContainText('Allergens');

	await page.screenshot({ path: SHOTS + 'new-t1.png' });
});

test('the bar sticks, a section chip narrows the rows and says so, and the search finds a dish', async ({ page }) => {
	await openStudy(page);
	await page.evaluate(() => window.scrollTo(0, 3000));
	const box = await page.locator('.study .bar').boundingBox();
	expect(box!.y).toBeGreaterThanOrEqual(0);
	expect(box!.y).toBeLessThan(120);

	await page.getByRole('button', { name: 'Desserts 6' }).click();
	await expect(rows(page)).toHaveCount(6);
	await expect(page.locator('.study [aria-live="polite"]')).toHaveText('Showing Desserts: 6 dishes');

	await page.getByRole('button', { name: `All ${PACK.dishes.length}` }).click();
	await page.getByPlaceholder('Find a dish').fill('huss');
	await expect(rows(page)).toHaveCount(1);
	await expect(rows(page).first()).toContainText('Eggs Hussarde');
});

test('the shift filter drops a breakfast dish at dinner, and a drink searched for is found elsewhere in the house', async ({ page }) => {
	await openStudy(page);
	await page.getByRole('button', { name: 'Dinner', exact: true }).click();
	await expect(row(page, 'Eggs Hussarde')).toHaveCount(0);
	await page.getByPlaceholder('Find a dish').fill('huss');
	await expect(rows(page)).toHaveCount(0);
	await expect(page.locator('.study .none')).toHaveText('Nothing matches huss.');

	await page.getByPlaceholder('Find a dish').fill('sazerac');
	const elsewhere = page.locator('.study .elsewhere');
	await expect(elsewhere.locator('h3')).toHaveText('Elsewhere in the house');
	await expect(elsewhere).toContainText('Classic Sazerac, in the Ledger');
	// Standalone study results cannot link this house's records across origins.
	// The collection guide's general app entrances are a separate navigation.
	expect(await elsewhere.locator('a[href*="/ledger/"], a[href*="/codex/"]').count()).toBe(0);
	await page.getByRole('button', { name: 'All day' }).click();
});

test('the Eggs Hussarde card: the first screen answers the table, the rest teaches, and links into the app', async ({ page }) => {
	await openStudy(page);
	await page.getByRole('button', { name: 'Entrées 16' }).click();
	await row(page, 'Eggs Hussarde').click();
	const c = card(page);
	await expect(c.locator('#card-h')).toHaveText('Eggs Hussarde');
	await expect(c.locator('#card-h')).toBeFocused();
	await expect(page.locator('.study .bar')).toHaveCount(0);
	await expect(c.locator('.backline')).toContainText('1 of 16 in Entrées');
	await expect(c.locator('.backline').getByRole('button', { name: /^Next/ })).toBeVisible();
	await expect(c.locator('.price')).toHaveText('$27');
	await expect(c).toContainText('Prices as printed on ' + READ_ON + '. Confirm before quoting.');
	await expect(c.locator('.sayit')).toHaveText('Hussarde: hoo-SARD.');
	const lines = PACK.dishes.find((d: any) => d.id === HUSSARDE).lines.value;
	await expect(c.locator('.ten')).toHaveText(lines.s10);

	// The three tableside lines open at the top, no button to press (17 October 2026): the ten,
	// the twenty and the forty-five, the forty-five in large type, the one the owner wants learnt.
	await expect(c.locator('#lines-h')).toHaveText('The lines');
	await expect(c.locator('#l10')).toBeVisible();
	await expect(c.locator('#l10')).toHaveText(lines.s10);
	await expect(c.locator('#l20')).toBeVisible();
	await expect(c.locator('#l20')).toHaveText(lines.s20);
	await expect(c.locator('#l45')).toBeVisible();
	await expect(c.locator('#l45')).toHaveText(lines.s45);
	await expect(c.getByRole('button', { name: /Twenty seconds|Forty-five seconds/ })).toHaveCount(0);
	await expect(c.locator('[aria-controls="l20"], [aria-controls="l45"]')).toHaveCount(0);
	const size = (sel: string) => c.locator(sel).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
	expect(await size('#l45')).toBeGreaterThanOrEqual(await size('#l20'));
	expect(await size('#l45')).toBeGreaterThanOrEqual(await size('#l10'));
	// Measured at 390 by 844 on the 12:30 edition of 17 October 2026: the forty-five (101 words, the
	// cap is 110) starts 589 px below the card's top and ends at 1037; a line at the cap would end
	// near 1080. The bounds hold the plan's intent, the forty-five opening on the first screen and
	// read whole on the second, and still catch a block drawn above the lines.
	const top = (await c.boundingBox())!.y;
	const l45 = (await c.locator('#l45').boundingBox())!;
	expect(l45.y - top, 'the forty-five starts on the first screen').toBeLessThanOrEqual(700);
	expect(l45.y + l45.height - top, 'the forty-five ends by the second screen').toBeLessThanOrEqual(1100);

	// The pour line follows the lines: the next thing a server needs.
	const pour = c.locator('.pourline');
	await expect(pour).toHaveText(/^Pour: Brennan’s Essential by Piper-Heidsieck Extra Brut NV, \$30\.00\.\s+Without alcohol: Sunrise\.$/);
	const pb = (await pour.boundingBox())!;
	expect(pb.y).toBeGreaterThan(l45.y + l45.height - 1);

	// The parts, the pairing, the notes, the service note, and Go deeper into Cuisine.
	await expect(c.locator('dl.parts dt')).toHaveCount(5);
	await expect(c.locator('#pour-h')).toHaveText('Pour with it');
	await expect(c.locator('.pairs').first()).toContainText('Brennan’s Essential by Piper-Heidsieck');
	await expect(c.locator('#deeper-h')).toHaveText('Go deeper', { timeout: 15_000 });
	await expect(c.locator('section[aria-labelledby="deeper-h"] a[href="/cuisine?ch=mother-sauces&e=hollandaise"]')).toHaveCount(1);
	await expect(c.locator('#floor-h')).toHaveText('On the floor');
	await expect(c.locator('.note .eyebrow')).toHaveText(EYEBROW);
	await expect(c.locator('.note .para')).toContainText('hoo-SARD');

	// In this app: the deck's own cards, never Bacon (coffee-cured Canadian bacon is loin, not belly).
	const deck = c.locator('.here').locator('h4', { hasText: 'In the Floor Deck' }).locator('xpath=following-sibling::ul[1]');
	await expect(deck.locator('.term')).toHaveText(['Cured', 'Hollandaise', 'Poached']);
	await expect(deck.locator('a').first()).toHaveAttribute('href', /\/service\/deck\/study\?card=fd_\d{4}$/);
	await expect(c.locator('.here')).not.toContainText('Bacon');

	// Allergens: nothing ticked, and the word only in the fixed eyebrow or the coaching's fixed close.
	expect(await page.locator('input[type=checkbox]:checked').count()).toBe(0);
	const said = await c.evaluate((el) => {
		const out: string[] = [];
		const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
		for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/Allergens:/.test(n.textContent ?? '')) out.push((n.textContent ?? '').trim());
		return out;
	});
	for (const t of said) expect([EYEBROW, CLOSING].some((ok) => t.includes(ok))).toBe(true);
	expect(await c.locator('text=/No allergens/').count()).toBe(0);

	// No room on another origin is linked from the standalone build: the wine is named in words.
	expect(await c.locator('a[href*="/codex/"], a[href*="/ledger/"]').count()).toBe(0);

	await page.evaluate(() => window.scrollTo(0, 0));
	await c.scrollIntoViewIfNeeded();
	await page.locator('.studyslot').evaluate((el) => el.scrollIntoView({ block: 'start' }));
	await page.screenshot({ path: SHOTS + 'new-t2.png' });

	// Back (the layout's, the one way back): the list, with the focus on the row that opened the card.
	await page.locator('.backline button.back').click();
	await expect(card(page)).toHaveCount(0);
	await expect(row(page, 'Eggs Hussarde')).toBeFocused();
	await expect(page.getByRole('button', { name: 'Entrées 16' })).toHaveAttribute('aria-pressed', 'true');
});

test('Bananas Foster links the Library recipe, labelled as the Library\'s', async ({ page }) => {
	await openStudy(page);
	await page.getByPlaceholder('Find a dish').fill('bananas');
	await row(page, 'World Famous Bananas Foster').click();
	const lib = card(page).locator('.here a', { hasText: "The Library's Bananas Foster: a recipe to cook, not the house's" });
	await expect(lib).toHaveAttribute('href', '/recipe/bananas-foster');
	await expect(card(page).locator('.here').locator('h4', { hasText: 'At the table' })).toBeVisible();
});

test('a cold /menu#d-... opens that card, and the back gesture closes a card opened from the list', async ({ page }) => {
	await servePack(page);
	await goto(page, '/menu#' + HUSSARDE);
	await expect(card(page).locator('#card-h')).toHaveText('Eggs Hussarde', { timeout: 15_000 });
	// A card opened cold is held outside the history: Back closes it here.
	await page.locator('.backline button.back').click();
	await expect(card(page)).toHaveCount(0);

	await page.getByRole('button', { name: 'Past menu items 11' }).click();
	await row(page, 'Redfish Véronique').scrollIntoViewIfNeeded();
	const y = await page.evaluate(() => window.scrollY);
	expect(y).toBeGreaterThan(600);
	await row(page, 'Redfish Véronique').click();
	await expect(card(page).locator('#card-h')).toHaveText('Redfish Véronique');
	await page.goBack();
	await expect(card(page)).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Past menu items 11' })).toHaveAttribute('aria-pressed', 'true');
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 60);
	await expect(row(page, 'Redfish Véronique')).toBeFocused();
});

test('Edit the menu shows today’s editing page, and a card’s Edit opens that dish’s form', async ({ page }) => {
	await openStudy(page);
	await page.getByRole('button', { name: 'Edit the menu', exact: true }).click();
	// The editing page is a screen (the consolidation): pushed, so Back returns
	// to the study view and the page's own switch back is not drawn.
	await expect(page.getByRole('button', { name: 'Edit the menu: on' })).toHaveCount(0);
	await expect(page.locator('.dishes li').first()).toBeVisible();
	await expect(page.locator('.dishtools').first().getByRole('button', { name: '86 it' })).toBeVisible();
	await expect(page.locator('.dishtools').first().getByRole('button', { name: 'Edit' })).toBeVisible();
	await expect(page.locator('.dishtools').first().getByRole('button', { name: 'Remove' })).toBeVisible();
	await page.locator('.backline button.back').click();
	await expect(page.locator('#study-h')).toBeVisible();

	await page.getByRole('button', { name: 'Entrées 16' }).click();
	await row(page, 'Eggs Hussarde').click();
	await card(page).getByRole('button', { name: /^Edit/ }).click();
	await expect(page.getByLabel('Dish name')).toHaveValue('Eggs Hussarde');
	await expect(page.getByRole('button', { name: 'Edit the menu: on' })).toBeVisible();
});

test('flash cards for a section deal only that section, turn before they grade, and come back to the section', async ({ page }) => {
	await openStudy(page);
	await page.getByRole('button', { name: 'Entrées 16' }).click();
	await page.locator('.study .grouphead').getByRole('button', { name: /^Flash cards/ }).click();
	// The one card screen, the Flashcards tab's (the consolidation): a push, so Back comes back.
	await expect(page).toHaveURL(/\/flashcards\?deck=menu%3AEntr.*&run=1$/);
	const deck = page.locator('.deckframe');
	await expect(deck.locator('.where')).toHaveText(/^Card 1 of 16 · Entrées$/);
	await expect(deck.locator('.side')).toHaveText('Front');
	const entrees = new Set(PACK.dishes.filter((d: any) => d.section === 'Entrées').map((d: any) => d.name));

	// Got it and Again are not there until the card is turned; then both are on screen.
	await expect(page.getByRole('button', { name: 'Got it', exact: true })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Again', exact: true })).toHaveCount(0);
	await recall(page);
	const face = deck.locator('button.hface');
	expect((await face.boundingBox())!.height).toBeGreaterThanOrEqual(240);
	await recall(page);
	expect(entrees.has((await deck.locator('.facename').textContent())!.trim())).toBe(true);
	await face.click();
	await expect(deck.locator('.side')).toHaveText('Answer');
	// Both on screen once in view, and full size. (A card with illustrated studies shows their links
	// under the answer, so the two can sit just below the first screen and are scrolled to.)
	for (const name of ['Again', 'Got it']) {
		const button = page.getByRole('button', { name, exact: true });
		await button.scrollIntoViewIfNeeded();
		await expect(button).toBeInViewport();
		const b = (await button.boundingBox())!;
		expect(b.height).toBeGreaterThanOrEqual(56);
	}
	const first = (await deck.locator('.backname').textContent())!.trim();
	expect(entrees.has(first)).toBe(true);
	await page.getByRole('button', { name: 'Again', exact: true }).click();

	// Every card of the deck is an entrée.
	for (let i = 2; i <= 16; i++) {
		await expect(deck.locator('.where')).toHaveText(new RegExp(`^Card ${i} of 16 · Entrées$`));
		await recall(page);
		expect(entrees.has((await deck.locator('.facename').textContent())!.trim())).toBe(true);
		await deck.locator('button.hface').click();
		await page.getByRole('button', { name: 'Got it', exact: true }).click();
	}
	await expect(page.locator('main h1')).toHaveText('Deck done');
	await expect(page.locator('.summaryline')).toHaveText('15 got it, 1 to see again.');

	// The answer is the house drill slot's, as a card-item.
	const slot = await page.evaluate(() => JSON.parse(localStorage.getItem('oot-house-drilled-v1') || '[]'));
	const firstId = PACK.dishes.find((d: any) => d.name === first).id;
	expect(slot.find((e: any) => e.v === 'missed').k).toBe(`house:${PACK.id}:${firstId}:card-item`);

	// Back: to the study view on Entrées, with the progress read back.
	await page.locator('.backline button.back').click();
	await expect(page).toHaveURL(/\/menu$/);
	await expect(page.getByRole('button', { name: 'Entrées 16' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.study .progress')).toContainText(`16 of ${SERVED} studied`);
	await expect(page.locator('.study .progress')).toContainText('1 again');
	await page.getByRole('button', { name: 'My weak ones (1)' }).click();
	await expect(page.locator('.deckframe .where')).toHaveText(/^Card 1 of 1 · My weak ones$/);
	await recall(page);
	await expect(page.locator('.deckframe .facename')).toHaveText(first);
});

test('offline with the worker installed, the study view, a card and its links all still work', async ({ page, context }) => {
	test.setTimeout(120_000);
	await servePack(page);
	await goto(page, '/');
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller) {
			await new Promise<void>((resolve) => {
				navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true });
				if (navigator.serviceWorker.controller) resolve();
			});
		}
	}).catch(() => {});
	// The pack is on the device once the home has loaded it.
	await goto(page, '/menu');
	await expect(page.locator('#study-h')).toBeVisible({ timeout: 15_000 });
	await expect(rows(page)).toHaveCount(LIST_ROWS);
	await expect
		.poll(
			async () =>
				page.evaluate(async () => {
					let n = 0;
					for (const name of await caches.keys()) n += (await (await caches.open(name)).keys()).length;
					return n;
				}),
			{ timeout: 60_000 }
		)
		.toBeGreaterThan(40);

	await context.setOffline(true);
	await page.reload();
	await page.waitForSelector('html[data-hydrated]');
	await expect(rows(page)).toHaveCount(LIST_ROWS, { timeout: 15_000 });
	await expect(page.locator('.study .tmenu')).toHaveCount(2);
	await page.getByRole('button', { name: 'Entrées 16' }).click();
	await row(page, 'Eggs Hussarde').click();
	await expect(card(page).locator('#card-h')).toHaveText('Eggs Hussarde');
	await expect(card(page).locator('.here .term').first()).toBeVisible({ timeout: 20_000 });
	await expect(card(page).locator('.here')).not.toContainText('could not be read');
	await context.setOffline(false);
});

/* ---- the verifier's cases: each one a hole found on 3 October 2026 ---- */

test('verifier: Got it on a turned flash card is readable, its text not the colour of its own background', async ({ page }) => {
	await openStudy(page);
	await page.locator('.study .studyhead').getByRole('button', { name: 'Menu flashcards' }).click();
	await recall(page);
	await page.locator('.deckframe button.hface').click();
	const got = page.getByRole('button', { name: 'Got it', exact: true });
	await expect(got).toBeVisible();
	const c = await got.evaluate((el) => {
		const cs = getComputedStyle(el);
		return { color: cs.color, bg: cs.backgroundColor };
	});
	expect(c.color, 'Got it is drawn cream on cream: the global .chip.go colour survives the scoped .chip background').not.toBe(c.bg);
});

test('verifier: the shift filter narrows the decks the header deals, not only the rows', async ({ page }) => {
	await openStudy(page);
	await page.getByRole('button', { name: 'Dinner', exact: true }).click();
	const dinner = new Set<string>(PACK.dishes
		.filter((dish: { meals?: string[] }) => !dish.meals?.length || dish.meals.includes('Dinner'))
		.map((dish: { name: string }) => dish.name));
	expect(dinner.size).toBeLessThan(PACK.dishes.length);
	// Broad decks deliberately start with a short, twenty-card sitting. The
	// meal must constrain every card before that limit is applied.
	const n = Math.min(20, dinner.size);
	await page.locator('.study .studyhead').getByRole('button', { name: 'Practise these dishes' }).click();
	await expect(page).toHaveURL(/\/flashcards\?deck=menu&run=1&meal=Dinner$/);
	const deck = page.locator('.deckframe');
	const seen = new Set<string>();
	for (let i = 1; i <= n; i++) {
		await expect(deck.locator('.where')).toHaveText(new RegExp(`^Card ${i} of ${n} · `));
		await recall(page);
		const name = (await deck.locator('.facename').textContent())!.trim();
		expect(dinner.has(name), `${name} must be served at Dinner`).toBe(true);
		seen.add(name);
		await deck.locator('button.hface').click();
		await page.getByRole('button', { name: 'Got it', exact: true }).click();
	}
	expect(seen.size).toBe(n);
	await expect(page.locator('main h1')).toHaveText('Deck done');
});

test('verifier: the five parts on a flash card’s back say they open, and read at arm’s length', async ({ page }) => {
	await openStudy(page);
	await page.locator('.study .studyhead').getByRole('button', { name: 'Menu flashcards' }).click();
	await recall(page);
	await page.locator('.deckframe button.hface').click();
	const summary = page.locator('.backparts summary');
	await expect(summary).toHaveText('Show the five parts');
	await summary.click();
	await expect(summary).toHaveText('Hide the five parts');
	const size = await page.locator('.backparts dd').first().evaluate((el) => getComputedStyle(el).fontSize);
	expect(size).toBe('18px');
	await page.screenshot({ path: SHOTS + 'new-t3-flash-back.png', fullPage: false });
	// The next card starts closed again.
	await page.getByRole('button', { name: 'Got it', exact: true }).click();
	await recall(page);
	await page.locator('.deckframe button.hface').click();
	await expect(page.locator('.backparts summary')).toHaveText('Show the five parts');
});
