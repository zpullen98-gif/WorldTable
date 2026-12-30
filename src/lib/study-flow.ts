import groups from './study-facts.json';

// Only reviewed, equivalent prompts. Each keeps its own explanation and record.
const facts = new Map(groups.flatMap(g => g.map(id => [id, g[0]] as const)));
export function fact(id: string): string {
	return facts.get(id) ?? id;
}

/** Input is already in priority order. Never displace a due card with its new twin. */
export function distinctFacts(ids: readonly string[], seen = new Set<string>()): string[] {
	return ids.filter(id => {
		const key = fact(id);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

/** Session-only rotation for quick rounds. A miss lifts any previous deferral. */
const slot = 'oot-table-quick-recent-v1';
let recent: string[] | undefined;
export function recentCorrect(): string[] {
	if (!recent) {
		try {
			const a = JSON.parse(sessionStorage.getItem(slot) ?? '[]');
			if (Array.isArray(a) && a.every(x => typeof x === 'string')) recent = a.slice(-40);
		} catch { /* optional */ }
	}
	return recent ??= [];
}
export function rememberAnswer(key: string, correct: boolean) {
	recent = recentCorrect().filter(k => k !== key);
	if (correct) recent = [...recent, key].slice(-40);
	try { sessionStorage.setItem(slot, JSON.stringify(recent)); } catch { /* in memory */ }
}
export function rotate<T>(rows: readonly T[], key: (r: T) => string, history = recentCorrect()): T[] {
	const rank = new Map(history.map((id, i) => [id, i+1]));
	return [...rows].sort((a,b) => (rank.get(key(a)) ?? 0) - (rank.get(key(b)) ?? 0));
}
