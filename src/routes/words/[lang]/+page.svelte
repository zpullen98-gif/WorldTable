<!--
  A language tab (More, Languages): the words by section, a search, a say it
  respelling and the phone's own voice, and a drill both ways.

  The language is data: everything here reads data.language, so French is a
  research folder and a build, never a second page. The drill's rules live in
  $lib/language-quiz.ts, where a test can reach them; this page only deals,
  draws and keeps the record.

  The speaker button appears only once the phone offers a voice for the
  language (its data's voice order: es-MX first for Spanish, fr-FR for French,
  then any voice of the language). Without speechSynthesis or without such a
  voice it is never drawn, and nothing here throws.

  The word is in the entry's own field (es, fr), read through wordOf. What
  French adds is drawn only where an entry carries it: the gender after a noun,
  a Louisiana use told in a sentence, and a door to the matching term in the
  Chef's Lexicon. Spanish carries none of these, so its page is as it was.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import {
		dealRound,
		optionsFor,
		review,
		loadRecord,
		saveRecord,
		fold,
		promptOf,
		answerOf,
		isDue,
		wordOf,
		ROUND_LENGTH,
		type Direction,
		type LanguageEntry,
		type WordQuestion,
		type WordRecord
	} from '$lib/language-quiz';

	let { data } = $props();
	const L = $derived(data.language);

	const bySide = $derived(
		L.sides.map((s) => ({ ...s, groups: L.groups.filter((g) => g.side === s.key) }))
	);
	const groupLabel = $derived(new Map(L.groups.map((g) => [g.key, g.label])));
	const inGroup = $derived.by(() => {
		const m = new Map<string, LanguageEntry[]>();
		for (const e of L.entries) m.set(e.group, [...(m.get(e.group) ?? []), e]);
		return m;
	});

	/* ---- what is open ---- */
	let open = $state<Record<string, boolean>>({});

	/* ---- search: accents optional, case ignored ---- */
	let q = $state('');
	const needle = $derived(fold(q));
	/* 0 the whole word, 1 a word that starts with it, 2 anywhere inside, so
	   "pina" puts piña ahead of propina. */
	function rank(e: LanguageEntry): number {
		let best = 3;
		for (const t of [e.en, wordOf(e), e.alt]) {
			if (!t) continue;
			const f = fold(t);
			if (f === needle) return 0;
			if (f.startsWith(needle) || f.includes(' ' + needle)) best = Math.min(best, 1);
			else if (f.includes(needle)) best = Math.min(best, 2);
		}
		return best;
	}
	const hits = $derived.by(() => {
		if (!needle) return [];
		const ranked = L.entries.map((e, i) => ({ e, i, r: rank(e) })).filter((x) => x.r < 3);
		ranked.sort((a, b) => a.r - b.r || a.i - b.i);
		const groups = new Map<string, LanguageEntry[]>();
		for (const { e } of ranked) groups.set(e.group, [...(groups.get(e.group) ?? []), e]);
		return [...groups].map(([key, list]) => ({ key, label: groupLabel.get(key) ?? key, list }));
	});
	const hitCount = $derived(hits.reduce((n, g) => n + g.list.length, 0));

	/* ---- the phone's voice ---- */
	let voice = $state<SpeechSynthesisVoice | null>(null);

	function pickVoice(): SpeechSynthesisVoice | null {
		try {
			if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
			const voices = window.speechSynthesis.getVoices() ?? [];
			const tag = (v: SpeechSynthesisVoice) => (v.lang ?? '').replace('_', '-').toLowerCase();
			for (const want of L.voice) {
				const w = want.toLowerCase();
				const hit = voices.find((v) => tag(v) === w);
				if (hit) return hit;
			}
			return voices.find((v) => tag(v).split('-')[0] === L.code) ?? null;
		} catch {
			return null;
		}
	}

	function say(text: string) {
		try {
			if (!voice) return;
			const synth = window.speechSynthesis;
			synth.cancel();
			const u = new SpeechSynthesisUtterance(text.replace(/[¿¡]/g, ''));
			u.voice = voice;
			u.lang = (voice.lang ?? '').replace('_', '-');
			u.rate = 0.85;
			synth.speak(u);
		} catch {
			/* the respelling still says it */
		}
	}

	/* ---- the drill ---- */
	let record = $state<WordRecord>({});
	let scope = $state('all');
	let direction = $state<Direction>('en-es');
	let round = $state<LanguageEntry[]>([]);
	let at = $state(0);
	let question = $state<WordQuestion<LanguageEntry> | null>(null);
	let chosen = $state<string | null>(null);
	let score = $state(0);
	let finished = $state(false);
	let kept = $state(true);

	const scopePool = $derived(
		scope === 'all'
			? L.entries
			: L.sides.some((s) => s.key === scope)
				? L.entries.filter((e) => L.groups.find((g) => g.key === e.group)?.side === scope)
				: (inGroup.get(scope) ?? [])
	);
	let now = $state(Date.now());
	const dueHere = $derived(scopePool.filter((e) => record[e.id] && isDue(record, e.id, now)).length);
	const seenHere = $derived(scopePool.filter((e) => record[e.id]).length);

	function start() {
		now = Date.now();
		round = dealRound(scopePool, record, direction, now, Math.random);
		at = 0;
		score = 0;
		finished = false;
		ask();
	}

	function ask() {
		chosen = null;
		const target = round[at];
		question = target ? optionsFor(target, L.entries, direction, Math.random) : null;
	}

	function answer(o: LanguageEntry) {
		if (!question || chosen) return;
		chosen = o.id;
		const right = o.id === question.target.id;
		if (right) score += 1;
		const id = question.target.id;
		record = { ...record, [id]: review(record[id], right, Date.now()) };
		kept = saveRecord(localStorage, L.lang, record);
	}

	function next() {
		at += 1;
		if (at >= round.length) {
			finished = true;
			question = null;
			now = Date.now();
		} else ask();
	}

	function stop() {
		question = null;
		finished = false;
		round = [];
	}

	/* Spanish's file names no registers, and its tu is written tú. */
	const regLabel = (r?: string) =>
		!r ? '' : L.registers ? (L.registers.includes(r) ? r : '') : r === 'tu' ? 'tú' : r === 'usted' ? 'usted' : '';
	const genLabel = (g?: string) => (g === 'm' ? 'm.' : g === 'f' ? 'f.' : '');
	const genTitle = (g?: string) => (g === 'm' ? 'Masculine noun' : 'Feminine noun');
	const regTitle = (r?: string) =>
		r === 'tu' ? 'Familiar: to a colleague or a friend' : 'Polite: to a guest or someone you do not know';

	onMount(() => {
		record = loadRecord(localStorage, L.lang);
		now = Date.now();
		voice = pickVoice();
		try {
			if ('speechSynthesis' in window) {
				window.speechSynthesis.addEventListener?.('voiceschanged', () => (voice = pickVoice()));
			}
		} catch {
			/* no voice, no button */
		}
	});
</script>

<svelte:head><title>{L.title} · The World Table</title></svelte:head>

{#snippet word(e: LanguageEntry)}
	<li class="word">
		<div class="line">
			<span class="es" lang={L.code}>{wordOf(e)}</span>
			{#if e.gender}<abbr class="gen" title={genTitle(e.gender)}>{genLabel(e.gender)}</abbr>{/if}
			{#if voice}
				<button type="button" class="speak" aria-label="Say {wordOf(e)}" title="Say it" onclick={() => say(wordOf(e))}>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
						><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path
							d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
						/></svg
					>
				</button>
			{/if}
			{#if e.register}<span class="reg" title={regTitle(e.register)}>{regLabel(e.register)}</span>{/if}
		</div>
		<div class="say" aria-label="Say it: {e.say}">{e.say}</div>
		<div class="en">{e.en}</div>
		{#if e.alt}<div class="alt">{L.regional}: <span lang={L.code}>{e.alt}</span></div>{/if}
		{#if e.usage}<div class="alt">{e.usage}</div>{/if}
		{#if e.region}<div class="alt">Used in {e.region}</div>{/if}
		{#if e.note}<div class="note">{e.note}</div>{/if}
		{#if e.lexicon}<div class="lex"><a href="{base}/lexicon#{e.lexicon}">In the Chef’s Lexicon<span class="sr-only">: {wordOf(e)}</span></a></div>{/if}
	</li>
{/snippet}

<div class="shell view words">
	<header class="head">
		<h1>{L.title}</h1>
		<p class="lede">{L.entries.length.toLocaleString('en-GB')} {L.lede}</p>
		<p class="jump"><a href="#w-drill">Drill these words, both ways</a></p>
	</header>

	<div class="search">
		<input
			bind:value={q}
			type="search"
			placeholder="Search English or {L.name}: {L.hint ?? 'try “pina” or “shrimp”'}"
			aria-label="Search the words"
			autocomplete="off"
			spellcheck="false"
		/>
		{#if q}<span class="count" role="status">{hitCount} {hitCount === 1 ? 'match' : 'matches'}</span>{/if}
	</div>

	{#if needle}
		<section aria-labelledby="w-found">
			<h2 id="w-found" class="side">Found</h2>
			{#if !hits.length}<p class="empty">Nothing matches “{q}”.</p>{/if}
			{#each hits as g (g.key)}
				<h3 class="found-group">{g.label} <span class="n">{g.list.length}</span></h3>
				<ul class="list">{#each g.list.slice(0, 120) as e (e.id)}{@render word(e)}{/each}</ul>
			{/each}
		</section>
	{:else}
		{#each bySide as s (s.key)}
			<section aria-labelledby="w-{s.key}">
				<h2 id="w-{s.key}" class="side">{s.label}</h2>
				{#each s.groups as g (g.key)}
					<details class="group" bind:open={open[g.key]}>
						<summary><span class="gname">{g.label}</span> <span class="n">{g.count}</span></summary>
						{#if open[g.key]}
							<ul class="list">{#each inGroup.get(g.key) ?? [] as e (e.id)}{@render word(e)}{/each}</ul>
						{/if}
					</details>
				{/each}
			</section>
		{/each}
	{/if}

	<section class="drill" aria-labelledby="w-drill">
		<h2 id="w-drill" class="side" tabindex="-1">Drill</h2>
		{#if question}
			<p class="progress">{at + 1} of {round.length} · {direction === 'en-es' ? `English to ${L.name}` : `${L.name} to English`}</p>
			<p class="prompt" lang={direction === 'es-en' ? L.code : 'en'}>{promptOf(question.target, direction)}</p>
			<div class="options">
				{#each question.options as o (o.id)}
					<button
						type="button"
						class="option"
						class:right={chosen && o.id === question.target.id}
						class:wrong={chosen === o.id && o.id !== question.target.id}
						disabled={!!chosen}
						lang={direction === 'en-es' ? L.code : 'en'}
						onclick={() => answer(o)}>{answerOf(o, direction)}</button
					>
				{/each}
			</div>
			{#if chosen}
				<div class="verdict" role="status">
					{chosen === question.target.id ? 'Right.' : 'Not quite.'}
					<span lang={L.code} class="es">{wordOf(question.target)}</span>, {question.target.en}.
					<span class="say">{question.target.say}</span>
					{#if voice}<button type="button" class="speak" aria-label="Say {wordOf(question.target)}" onclick={() => question && say(wordOf(question.target))}
							><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
								><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /></svg
							></button
						>{/if}
				</div>
				<div class="row">
					<button type="button" class="chip go" onclick={next}>{at + 1 >= round.length ? 'See the round' : 'Next'}</button>
					<button type="button" class="chip" onclick={stop}>Stop</button>
				</div>
			{/if}
		{:else}
			{#if finished}
				<p class="verdict" role="status">{score} of {round.length} right. Missed words come back first next time.</p>
			{/if}
			<div class="setup">
				<label>
					<span>From</span>
					<select class="chip" bind:value={scope} aria-label="Drill from">
						<option value="all">Every section</option>
						{#each bySide as s (s.key)}
							<optgroup label={s.label}>
								<option value={s.key}>All of {s.label.toLowerCase()}</option>
								{#each s.groups as g (g.key)}<option value={g.key}>{g.label}</option>{/each}
							</optgroup>
						{/each}
					</select>
				</label>
				<div class="dir" role="group" aria-label="Which way">
					<button type="button" class="chip" class:on={direction === 'en-es'} aria-pressed={direction === 'en-es'} onclick={() => (direction = 'en-es')}>English to {L.name}</button>
					<button type="button" class="chip" class:on={direction === 'es-en'} aria-pressed={direction === 'es-en'} onclick={() => (direction = 'es-en')}>{L.name} to English</button>
				</div>
				<button type="button" class="chip go" onclick={start} disabled={!scopePool.length}
					>{finished ? 'Another round' : `Start a round of ${Math.min(ROUND_LENGTH, scopePool.length)}`}</button
				>
			</div>
			<p class="record">
				{seenHere} of {scopePool.length} asked here on this device{#if dueHere}, {dueHere} due again{/if}.
				{#if !kept}This browser would not keep the record, so it lasts this visit only.{/if}
			</p>
		{/if}
	</section>
</div>

<style>
	.view {
		padding-block: 26px 80px;
		max-width: 760px;
	}
	.head h1 {
		font-size: var(--t-h2);
		margin-bottom: 8px;
	}
	.jump {
		font-size: var(--t-small);
		margin: 6px 0 0;
	}
	.jump a {
		color: var(--turmeric-deep);
		display: inline-block;
		padding: 10px 0;
	}
	.search {
		display: flex;
		gap: 10px;
		align-items: center;
		margin: 18px 0 8px;
	}
	.search input {
		flex: 1;
		min-width: 0;
		padding: 10px 12px;
		font-size: 16px;
		border: 1px solid var(--field-line);
		background: var(--card);
		color: var(--ink);
		border-radius: var(--radius);
	}
	.count,
	.n {
		font-size: var(--t-micro);
		color: var(--muted);
	}
	.side {
		font-size: var(--t-h3);
		margin: 26px 0 10px;
	}
	.found-group {
		font-size: var(--t-body);
		margin: 18px 0 6px;
		color: var(--turmeric-deep);
	}
	.group {
		border-top: 1px solid var(--line);
	}
	.group:last-of-type {
		border-bottom: 1px solid var(--line);
	}
	summary {
		cursor: pointer;
		padding: 12px 2px;
		min-height: 44px;
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.gname {
		font-size: var(--t-body);
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0 0 12px;
	}
	.word {
		padding: 10px 0;
		border-top: 1px dotted var(--line);
		overflow-wrap: anywhere;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}
	.es {
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--ink);
	}
	.say {
		font-size: var(--t-small);
		color: var(--turmeric-deep);
		letter-spacing: 0.02em;
	}
	.en {
		color: var(--ink-soft);
	}
	.alt,
	.note,
	.record,
	.progress,
	.empty {
		font-size: var(--t-small);
		color: var(--muted);
	}
	.gen {
		font-size: var(--t-small);
		font-style: italic;
		color: var(--muted);
		text-decoration: none;
	}
	.lex {
		font-size: var(--t-small);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
	.lex a {
		color: var(--turmeric-deep);
		display: inline-block;
		padding: 6px 0;
	}
	.reg {
		font-size: var(--t-micro);
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		padding: 1px 8px;
		color: var(--ink-soft);
	}
	.speak {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 44px;
		min-height: 44px;
		margin: -10px 0;
		background: none;
		border: 0;
		color: var(--turmeric);
		cursor: pointer;
		border-radius: var(--radius);
	}
	.speak:hover {
		color: var(--turmeric-deep);
	}
	.drill {
		margin-top: 30px;
	}
	.setup {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
	}
	.setup label {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	.setup select {
		max-width: 100%;
		color: var(--ink);
	}
	.dir {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.chip {
		color: var(--ink);
		min-height: 44px;
	}
	.chip.go {
		color: var(--on-accent);
	}
	.prompt {
		font-size: var(--t-h3);
		margin: 8px 0 14px;
		overflow-wrap: anywhere;
	}
	.options {
		display: grid;
		gap: 8px;
	}
	.option {
		text-align: left;
		padding: 12px 14px;
		min-height: 48px;
		font-size: var(--t-body);
		border: 1px solid var(--field-line);
		background: var(--card);
		color: var(--ink);
		border-radius: var(--radius);
		cursor: pointer;
		overflow-wrap: anywhere;
	}
	.option:disabled {
		cursor: default;
	}
	.option.right {
		border-color: var(--turmeric-deep);
		box-shadow: inset 0 0 0 2px var(--turmeric-deep);
	}
	.option.wrong {
		border-color: var(--chili);
		box-shadow: inset 0 0 0 2px var(--chili);
		opacity: 0.85;
	}
	.verdict {
		margin: 14px 0 10px;
	}
	.row {
		display: flex;
		gap: 8px;
	}
</style>
