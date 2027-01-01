<!--
  The home: four name-only level cards, a short starting guide, and a direct
  path to today's study. Level descriptions and progress live inside the level.

  The quiet row of doors that sat under the cards went with the consolidation
  (4 Oct 2026): Today is a level page's Today's study now, the Library is its
  own tab, the Record is under More, and the house's page is My restaurant on every
  level page, with the Menu Desk's waiting line beside it.

    <section class="levels">   four <a class="level"> cards, Commis to Chef.
                               The chosen one carries `on` and aria-current.

  The chosen level is the one last opened or chosen on this device
  (stores/levels.svelte.ts `chosen`, the slot `oot-level-table-v1`), falling
  back to the lowest not yet met, as the card said before.

  No heading below the masthead's h1: the cards are links, and the regression
  suite holds the page to no h2 and no h3.

  The chosen marker paints only once the levels file and record are in.
  Names arrive baked in from the page's load, so the cards never wait.

  Named, never numbered (the owner, 27 Sep 2026): a card's name is its
  label, to the eye and to a screen reader alike.
-->
<script lang="ts">
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { today } from '$lib/stores/today.svelte';
	import { levels } from '$lib/stores/levels.svelte';
	import { LEVEL_KEYS } from '$lib/levels';
	import type { DeckLevel, LevelInfo } from '$lib/types';

	interface Props {
		/** The four levels' names, baked at prerender so the cards
		 *  paint before any file loads. */
		levelInfo?: LevelInfo[];
	}
	let { levelInfo = [] }: Props = $props();

	let mounted = $state(false);
	onMount(() => {
		mounted = true;
		void levels.load();
		today.load();
	});

	const rows = $derived(levels.progress);
	const ready = $derived(levels.ready && rows.length === LEVEL_KEYS.length);
	const chosen = $derived(mounted ? levels.chosen : levels.current);

	const nameOf = (n: DeckLevel) =>
		levelInfo.find((l) => l.level === n)?.name ?? levels.data?.levels.find((l) => l.level === n)?.name ?? '';
	const due = $derived(mounted ? today.at(chosen) : null);
</script>

<div class="home">
	<section class="levels" aria-label="Levels">
		{#each LEVEL_KEYS as n (n)}
			{@const on = ready && chosen === n}
			<a
				class="level"
				class:on
				href="{base}/level/{n}"
				data-level={n}
				aria-current={on ? 'step' : undefined}
				onclick={() => levels.choose(n)}
			>
				<span class="lv-name">{nameOf(n)}</span>
			</a>
		{/each}
	</section>
	<div class="welcome">
		<p aria-live="polite">{due?.line ?? 'Choose a level or continue your study.'}</p>
		<a class="chip go" href="{base}/level/{chosen}#today">Today's study · {nameOf(chosen)}</a>
		<form action="{base}/level/{chosen}" method="get" role="search" data-sveltekit-reload>
			<input name="q" type="search" required minlength="2" placeholder="Search lessons, dishes and terms" aria-label="Search lessons, dishes and terms" />
			<button class="chip">Search</button>
		</form>
		<a class="guide" href="{base}/more#learning">How to use the Table</a>
		{#if levels.failed}
			<p class="note" role="status">The material used to show your progress could not load. Your saved record is unchanged.</p>
			<button class="chip" onclick={() => void levels.load()}>Try loading progress again</button>
			<button class="chip" onclick={() => window.location.reload()}>Reload study material</button>
		{/if}
	</div>
</div>

<style>
	form {display:flex; gap:8px; margin-top:14px}
	input {font:inherit; color:inherit; background:transparent; border:1px solid currentColor; border-radius:8px; min-width:0; flex:1; padding:10px}
	.home {
		max-width: 1200px;
		margin: 0 auto;
		padding-inline: 20px;
	}
	.welcome { margin: 20px auto 0; max-width: var(--measure); }
	.welcome p { margin: 0 0 14px; font-size: var(--t-body); line-height: 1.6; color: var(--ink-soft); }
	.guide { display: inline-flex; align-items: center; min-height: 44px; margin-inline-start: 12px; }

	/* ---- the four cards ---------------------------------------------------- */
	.levels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: var(--gap);
		margin-top: 6px;
	}
	.level {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 44px;
		padding: 16px 16px 14px;
		border: var(--rule) solid var(--line);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--ink);
		text-decoration: none;
		box-shadow: var(--shadow-card);
	}
	.level:hover {
		border-color: var(--turmeric-deep);
	}
	.level:focus-visible {
		outline: 2px solid var(--turmeric-deep);
		outline-offset: 2px;
	}
	/* A second border and aria-current distinguish the chosen level. */
	.level.on {
		border-color: var(--turmeric-deep);
		box-shadow: inset 0 0 0 1px var(--turmeric-deep), var(--shadow-card);
	}
	.lv-name {
		font-family: var(--display);
		font-size: var(--t-h4);
		line-height: 1.2;
	}

    @media screen {
        .home { padding-top: 28px; padding-bottom: 30px; }
        .levels { gap: 18px; }
        .level { min-height: 88px; padding: 24px 22px; justify-content: center; text-align:center; border-color: var(--house-frame); background: var(--house-panel); box-shadow: var(--house-inset), var(--shadow-card); border-radius: 2px; }
        .level::after { content: ''; position: absolute; right: 12px; bottom: 12px; width: 16px; height: 16px; border-right: 1px solid var(--turmeric-deep); border-bottom: 1px solid var(--turmeric-deep); opacity: .7; pointer-events: none; }
        .level.on { border-color: var(--turmeric-deep); box-shadow: var(--house-inset), 0 8px 26px #0001; }
        .lv-name { font-family: var(--house-display); font-size: 1rem; line-height: 1.45; color: var(--turmeric-deep); }
        .level:hover { border-color: var(--turmeric-deep); background: color-mix(in srgb, var(--turmeric) 10%, var(--card)); }
    }
    @media screen and (max-width: 599px) {
        .home { padding-top: 22px; }
        .levels { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .level { min-height: 80px; padding: 20px 15px; }
        .lv-name { font-size: .86rem; }
    }
</style>
