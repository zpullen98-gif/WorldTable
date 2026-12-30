import type { Page } from '@playwright/test';

// Run earlier front/answer assertions from the actual recall stage.
export async function recall(page: Page) {
	const action = page.locator('.deckframe .flip');
	await action.waitFor();
	if ((await action.innerText()).toLowerCase().includes('test yourself')) await action.click();
}
