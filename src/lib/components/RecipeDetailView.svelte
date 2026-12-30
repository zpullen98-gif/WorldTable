<script lang="ts">
	import { base } from '$app/paths';
	import { recipeTime } from '$lib/data';
	import { renderLine } from '$lib/scaling';
	import { prefs } from '$lib/stores/prefs.svelte';
	import { session } from '$lib/stores/session.svelte';
	import { CHECKED, NOT_SCREENED, list } from '$lib/allergens';
	// The one slug implementation, so a technique href can never fork from the
	// slug the build wrote into techniques.json.
	import { slugify } from '$lib/slug';
	import { markDrift } from '$lib/repertoire';
	import { DIFFICULTY_LABEL } from '$lib/types';
	import Ornament from '$lib/components/Ornament.svelte';
	import CookMode from '$lib/components/CookMode.svelte';
	import { foliosForRecipe } from '$lib/folio-connections';
	import TeachingFolio from '$lib/components/TeachingFolio.svelte';

	import type {
		Pairing,
		RecipeDetail,
		RecipeSummary,
		Substitution,
		TechniqueStandard
	} from '$lib/types';

	let {
		summary,
		detail,
		pairing,
		substitutions,
		judged = []
	}: {
		summary: RecipeSummary;
		detail: RecipeDetail;
		pairing: Pairing;
		substitutions: Substitution[];
		/**
		 * The technique standards this dish is judged against when it has none
		 * of its own, already resolved from `detail.judgedBy` by the loader.
		 * Defaults to empty so /family/[slug] (user recipes, which no build
		 * ever tagged) can render this same view unchanged.
		 */
		judged?: TechniqueStandard[];
	} = $props();

	const r = $derived(summary);
	const d = $derived(detail);
	const folios = $derived(foliosForRecipe(r.slug, d.techniques, r.source));

	let scale = $state(1);

	/**
	 * Substitutions, matched against the rendered ingredient text.
	 *
	 * The original attached these by walking the DOM after render (`attachSubs`,
	 * L3249) and re-attaching on every re-render. Here it is a derivation: no
	 * listeners to rebind, so it cannot go stale.
	 */
	const subFor = $derived.by(() => {
		const map = new Map<number, string>();
		d.ingredients.forEach((entry, i) => {
			if (entry.kind !== 'item') return;
			const lower = entry.text.toLowerCase();
			const hit = substitutions.find((s) => lower.includes(s.term.toLowerCase()));
			if (hit) map.set(i, hit.advice);
		});
		return map;
	});

	let openSub = $state<number | null>(null);

	/**
	 * What keeps going wrong on THIS dish, for the cook who keeps getting it
	 * wrong. One line, above the standard, so the answer sits directly over the
	 * thing it is about.
	 *
	 * This is the read side of the annotation: three words of grade told a cook
	 * their plate was off and never what, so nobody could name a drift. It is
	 * deliberately the cook's OWN record and nobody else's: a per-person number
	 * a manager reads is a disciplinary instrument, and the data goes dishonest
	 * inside a fortnight.
	 *
	 * Shown from the second annotated cook, not the first: one miss is an
	 * evening, and calling it a pattern would be the app inventing a habit.
	 */
	const drift = $derived.by(() => {
		const marks = d.standard?.marks ?? judged.flatMap((t) => t.marks);
		if (!marks.length) return null;
		const { graded, annotated, worst } = markDrift(session.cookedLog, r.slug);
		if (annotated < 2 || !worst.length || worst[0].count < 2) return null;
		const hit = marks.find((m) => m.id === worst[0].id);
		if (!hit) return null;
		// The mark's opening clause: the marks are written surface-first, so the
		// first clause is the identifying one and the rest is the how-to-check.
		/* The em dash is escaped, not removed: it is a SEPARATOR this splits on,
		   not punctuation this app writes. Every mark now reads with a colon or a
		   comma, so the branch is dormant, but a mark that ever arrives with one
		   should still split correctly. */
		const short = hit.text.split(/[,;:\u2014]/)[0].trim();
		return { graded, count: worst[0].count, short };
	});

	const allergens = $derived.by(() => {
		const f = r.diet;
		const list: string[] = [];
		if (f.containsGluten) list.push('gluten');
		if (f.containsDairy) list.push('dairy');
		if (f.containsEgg) list.push('egg');
		if (f.containsNuts) list.push('nuts');
		if (f.containsPeanut) list.push('peanuts');
		if (f.containsFish) list.push('fish');
		if (f.containsShellfish) list.push('shellfish');
		if (f.containsMollusc) list.push('molluscs');
		if (f.containsSoy) list.push('soy');
		if (f.containsSesame) list.push('sesame');
		if (f.containsCelery) list.push('celery');
		if (f.containsMustard) list.push('mustard');
		if (f.containsLupin) list.push('lupin');
		if (f.containsAlcohol) list.push('alcohol');
		return list;
	});

	let cooking = $state(false);

	// Cook mode gets the steps as the reader has them set: scaled to the chosen
	// multiple and in the chosen units, not the raw corpus text.
	const cookSteps = $derived(
		d.steps.map((st) => ({ ...st, text: renderLine(st.text, scale, prefs.units) }))
	);

	const SCALES = [
		{ x: 0.5, label: '×½' },
		{ x: 1, label: '×1' },
		{ x: 2, label: '×2' },
		{ x: 3, label: '×3' }
	];
</script>

<svelte:head>
	<title>{r.name} · The World Table</title>
	<meta name="description" content={d.flavor.sentence} />
</svelte:head>

<article class="shell sheet">
	<!-- The crumbs went with the consolidation (docs/consolidation-design.md
	     2.2): the layout's Back is the one way back, and the chapter is a link
	     in the eyebrow that already named it. -->
	<header class="head">
		<p class="eyebrow"><a class="chapterlink" href="{base}/chapter/{r.chapterSlug}">{r.chapter}</a> · {r.course}</p>
		<h1>{r.name}</h1>

		<ul class="stats">
			<li>{DIFFICULTY_LABEL[r.difficulty]}</li>
			<li>{recipeTime(r)}</li>
			<!--
				Only when a human said so. This printed "Serves 4" on all 1,844 guide
				recipes from a constant: neither source states a yield, and inferring
				one was measured and rejected at 5-of-24 accuracy inside the
				estimator's own best tier.
			-->
			{#if r.serves != null}<li>Serves {r.serves * scale}</li>{/if}
			<!--
				Paper only. On screen the pressed scale button already says this, but
				the toolbar is data-print="hide" and print.css hides every button, so
				the line above was the ONLY thing telling a printed sheet what multiple
				it was at - quantities are rewritten by renderLine either way. Losing
				that with it would have been a quiet regression. This invents nothing:
				the multiple is a fact the app owns because the reader pressed it.
			-->
			{#if scale !== 1}<li class="scaled">Scaled {SCALES.find((s) => s.x === scale)?.label}</li>{/if}
			<!--
				The tier used to print as a bare run of dollar signs with no label and
				no hedge, so a derived guess read like a price. It is a keyword score
				over the recipe's own words, not a costing: the House ledger is where
				real money lives.

				The aria-label carries the number, because "$$" read aloud is two
				dollar signs and means nothing.
			-->
			<li title="Rough cost, derived from the ingredients">
				<span aria-hidden="true">{'$'.repeat(r.costTier)}</span>
				<span class="sr">roughly {r.costTier} of 4 for cost</span>
			</li>
			{#if r.diet.vegetarian}<li class="veg">Vegetarian</li>{/if}
			{#if r.diet.vegan}<li class="veg">Vegan</li>{/if}
			<!-- Weaker than the badge on purpose: the dish is NOT vegan as
			     written, it is a dish whose own ingredient line names the way
			     ("niter kibbeh or oil"). Disjoint from .vegan in the data, so
			     these two can never appear together. -->
			{#if r.diet.veganOption}<li class="veg-option">Vegan option</li>{/if}
		</ul>

		<p class="palate">
			<span class="tags">{d.flavor.tags.join(' · ')}</span>
			<span class="sentence">{d.flavor.sentence}</span>
		</p>
	</header>
	{#each d.cues ?? [] as cue}<p class="note cookcue"><strong>Before you start</strong> · {cue}</p>{/each}

	<div class="tools" data-print="hide">
		<div class="group" role="group" aria-label="Scale the recipe">
			{#each SCALES as s (s.x)}
				<!-- aria-pressed, because the .on class was the ONLY carrier of the
				     selected state: a screen reader heard four identical buttons
				     with no way to tell which scale the recipe was showing at. -->
				<button class:on={scale === s.x} aria-pressed={scale === s.x} onclick={() => (scale = s.x)}
					>{s.label}</button
				>
			{/each}
		</div>
		<div class="group" role="group" aria-label="Units">
			<button
				class:on={prefs.units === 'metric'}
				aria-pressed={prefs.units === 'metric'}
				onclick={() => prefs.setUnits('metric')}>Metric</button
			>
			<button
				class:on={prefs.units === 'us'}
				aria-pressed={prefs.units === 'us'}
				onclick={() => prefs.setUnits('us')}>US</button
			>
		</div>
		<button class="chip" onclick={() => (cooking = true)}>Cook mode ▸</button>
		<!-- ○ and ✓ are the app's own marks for not-yet and done (the study path,
		     the technique pages). The pushpin emoji was a colour picture in a
		     hand-set page, drawn differently by every platform, on 1,844 recipes. -->
		<button
			class="chip pin"
			class:on={session.isPinned(r.slug)}
			aria-pressed={session.isPinned(r.slug)}
			onclick={() => session.togglePin(r.slug)}
		>
			{session.isPinned(r.slug) ? '✓ On the menu' : '○ Add to menu'}
		</button>
		<button class="chip" onclick={() => window.print()}>Print</button>
	</div>

	<nav class="recipe-sections" aria-label="In this recipe" data-print="hide">
		<a href="#recipe-ingredients">Ingredients</a>
		<a href="#recipe-method">Method</a>
		{#if d.standard || judged.length}<a href="#recipe-standard">Check the result</a>{/if}
		<a href="#recipe-pairing">Pairings</a>
		<a href="#recipe-notes">Your notes</a>
		<a href="#recipe-films">Videos</a>
	</nav>

	<div class="cols">
		<section>
			<h2 class="sec" id="recipe-ingredients" tabindex="-1">Ingredients</h2>
			<ul class="ingredients">
				{#each d.ingredients as entry, i (i)}
					{#if entry.kind === 'section'}
						<li class="ingsec">{entry.label}</li>
					{:else}
						<li class="item">
							<span>{renderLine(entry.text, scale, prefs.units)}</span>
							{#if subFor.has(i)}
								<button
									class="subbtn"
									data-print="hide"
									aria-expanded={openSub === i}
									aria-label="Show the substitution for this ingredient"
									onclick={() => (openSub = openSub === i ? null : i)}
									title="Substitution">⇄</button
								>
								{#if openSub === i}
									<p class="sub">{subFor.get(i)}</p>
								{/if}
							{/if}
						</li>
					{/if}
				{/each}
			</ul>

			{#if d.equipment.length}
				<h2 class="sec">Equipment</h2>
				<p class="equip">{d.equipment.join(' · ')}</p>
			{/if}

			{#if d.techniques.length}
				<h2 class="sec">The skills inside</h2>
				<p class="skills">
					{#each d.techniques as label (label)}
						<a href="{base}/technique/{slugify(label)}">{label}</a>
					{/each}
				</p>
			{/if}

			<!--
				The words inside, which were computed and shipped and rendered
				NOWHERE. buildCrosslinks has always emitted both directions;
				build-data wrote the recipe->term half into all 1,844 records and no
				view, component or test ever read it - 444 recipes carrying 631
				references to 279 terms, the app's own thesis sitting in the payload.

				It renders now rather than being deleted, for two reasons that are
				both recent. The links only started WORKING in item 22: the lexicon
				is ~150,000px tall on a phone, and a global smooth scroll stranded
				every #term anchor thousands of pixels short of its heading, so
				before scroll-padding existed this block would have sent a cook
				nowhere. And item 21 put a justification rule on the forward
				direction, which this half is inverted from - so these are links
				that survived a hand-read rule, not the coincidences that used to
				ride "bone" and "strip".
			-->
			{#if d.lexiconTerms.length}
				<h2 class="sec">The words inside</h2>
				<p class="skills words">
					{#each d.lexiconTerms as t (t.slug)}
						<a href="{base}/lexicon#{t.slug}">{t.term}</a>
					{/each}
				</p>
			{/if}

			<!--
				ALWAYS rendered, never gated on the list being non-empty.
				101 of 970 recipes have all seven flags false and used to show
				nothing at all, hummus among them, over a line reading "150g good
				tahini". Silence read as "no allergens" when it meant "we did not
				look", which is the one direction an allergen display must never
				fail in. See src/lib/allergens.ts.
			-->
			<h2 class="sec">Allergen screen</h2>
			<p class="equip">
				{#if allergens.length}
					<b>Found:</b> {allergens.join(' · ')}
				{:else}
					<b>None found</b> among the {CHECKED.length} screened.
				{/if}
			</p>
			<p class="screened">
				Screened for: {list(CHECKED)}. <b>Not screened:</b> {list(NOT_SCREENED)}.
			</p>
			<!--
				What the screen IS, said on every page it appears on. 1,838 of 1,844
				recipes carry a keyword-derived screen and six were read by a person;
				a list headed "Found" and "Screened for" reads as a ruling either
				way, and the derived ones must say they are not one. The test in
				allergens.test.ts holds this sentence and the reviewed line apart.
			-->
			{#if r.diet.confidence !== 'derived'}
				<p class="reviewed">Reviewed by hand</p>
			{:else}
				<p class="screened derived">
					Screened by keyword from the ingredient list, not reviewed by a person; check every
					label for what the list cannot show.
				</p>
			{/if}
		</section>

		<section>
			<h2 class="sec" id="recipe-method" tabindex="-1">Method</h2>
			<ol class="steps">
				{#each d.steps as step, i (i)}
					<li class="step">
						{renderLine(step.text, scale, prefs.units)}
						{#if step.durationSec}
							<span class="dur">{Math.round(step.durationSec / 60)} min</span>
						{/if}
					</li>
				{/each}
			</ol>
		</section>
	</div>

	{#if folios.length}
		<section aria-label="Illustrated studies for this recipe">
			<h2 class="sec">See the craft</h2>
			{#each folios as folio (folio.id)}<TeachingFolio {folio} />{/each}
		</section>
	{/if}

	<!-- Between the method and the note on purpose: how to make it, then how to
	     know you got it right, then why it matters.

	     Two kinds of answer, and the difference is stated rather than blurred. A
	     DISH standard is this plate, judged at the pass. A TECHNIQUE standard is
	     the craft the dish exercises, judged at the pan: offered only when the
	     dish has no standard of its own, and labelled as the substitute it is. A
	     cook who mistakes the second for the first has been told the dish was
	     assessed when only its method was. 287 dishes have neither and render
	     no block at all rather than an empty one. -->
	{#if d.standard}
		<section class="standard">
			<h2 class="sec" id="recipe-standard" tabindex="-1">How it should come out</h2>
			{#if drift}
				<p class="drift">
					Across {drift.graded} graded {drift.graded === 1 ? 'cook' : 'cooks'} of this dish, you
					marked <b>{drift.short}</b> off {drift.count} times.
				</p>
			{/if}
			<ul class="marks">
				{#each d.standard.marks as mark (mark.id)}
					<li>{mark.text}</li>
				{/each}
			</ul>
			<p class="fault">
				<span class="faultlabel">Where it goes wrong</span>
				{d.standard.fault}
			</p>
		</section>
	{:else if judged.length}
		<section class="standard judged">
			<h2 class="sec" id="recipe-standard" tabindex="-1">How to tell it is going right</h2>
			{#if drift}
				<p class="drift">
					Across {drift.graded} graded {drift.graded === 1 ? 'cook' : 'cooks'} of this dish, you
					marked <b>{drift.short}</b> off {drift.count} times.
				</p>
			{/if}
			<p class="judgedintro">
				This dish has no standard of its own yet. It is judged on the {judged.length === 1
					? 'technique'
					: 'techniques'} it exercises: checked at the pan, while there is still something to be
				done about it.
			</p>
			{#each judged as ts (ts.slug)}
				<div class="judgedblock">
					<p class="judgedlabel">
						<a href="{base}/technique/{ts.slug}">{ts.label}</a>
						<span class="judgedcount">{ts.recipeCount} recipes</span>
					</p>
					<ul class="marks">
						{#each ts.marks as mark (mark.id)}
							<li>{mark.text}</li>
						{/each}
					</ul>
					<p class="fault">
						<span class="faultlabel">Where it goes wrong</span>
						{ts.fault}
					</p>
				</div>
			{/each}
		</section>
	{/if}

	<aside class="note recipe-note">
		<p class="eyebrow">From the pass</p>
		<p class="notebody">{d.note}</p>
	</aside>

	<section class="pairing">
		<Ornament seed={r.slug} />
		<h2 class="sec centered" id="recipe-pairing" tabindex="-1">At the Table</h2>
		<dl>
			<div><dt>The Pour</dt><dd>{pairing.pour}</dd></div>
			<div><dt>Also Right</dt><dd>{pairing.alt}</dd></div>
			{#if pairing.beer !== '–'}
				<div><dt>From the Taps</dt><dd>{pairing.beer}</dd></div>
			{/if}
			<div><dt>Zero-Proof</dt><dd>{pairing.zeroProof}</dd></div>
		</dl>
		<p class="why">{pairing.why}</p>
	</section>

	<section class="notes" id="recipe-notes" tabindex="-1" aria-label="Your recipe notes" data-print="hide">
		<label for="famnotes" class="sec">Family notes</label>
		<p class="hint">Saved on this device. Use <a href="{base}/menu#tools">Brennan’s → Session and tools</a> to export a backup or move your notes.</p>
		<textarea
			id="famnotes"
			rows="4"
			placeholder="Your adjustments, stains, and marginalia…"
			value={session.note(r.slug)}
			oninput={(e) => session.setNote(r.slug, e.currentTarget.value)}
		></textarea>
	</section>

	{#if cooking}
		<CookMode
			name={r.name}
			slug={r.slug}
			steps={cookSteps}
			timing={recipeTime(r)}
			cues={d.cues}
			{...d.standard
				? { standard: d.standard }
				: judged.length
					? { standard: judged[0], standardLabel: judged[0].label }
					: {}}
			onclose={() => (cooking = false)}
			onfinish={(grade, off) => session.markCooked(r.slug, grade, off)}
			onannotate={(fault) => session.annotateLastCook(r.slug, { fault })}
		/>
	{/if}

	<section class="films" data-print="hide">
		<h2 class="sec" id="recipe-films" tabindex="-1">Film school</h2>
		{#if d.films.dish}
			<a class="vrow" href={d.films.dish.url} target="_blank" rel="noopener">
				<span class="vlbl">{d.films.dish.label}</span>
				<span class="vsub">{d.films.dish.sub}</span>
			</a>
		{/if}
		<a class="vrow" href={d.films.search.url} target="_blank" rel="noopener">
			<span class="vlbl">{d.films.search.label}</span>
			<span class="vsub">{d.films.search.sub}</span>
		</a>
		{#each d.films.techniques as t (t.url)}
			<a class="vrow" href={t.url} target="_blank" rel="noopener">
				<span class="vlbl">{t.label}</span><span class="vsub">{t.sub}</span>
			</a>
		{/each}
		<a class="vrow" href={d.films.teacher.url} target="_blank" rel="noopener">
			<span class="vlbl">{d.films.teacher.label}</span>
			<span class="vsub">{d.films.teacher.sub}</span>
		</a>
	</section>
</article>

<style>
	.recipe-sections {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 8px 0 20px;
	}
	.recipe-sections a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 8px 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--ink);
		text-underline-offset: 3px;
		font-size: var(--t-small);
	}
	.recipe-sections a:hover,
	.recipe-sections a:focus-visible {
		border-color: var(--turmeric);
	}
	.sheet {
		max-width: 860px;
		padding-top: 26px;
		padding-bottom: 80px;
	}

	.chapterlink {
		color: inherit;
		text-underline-offset: 4px;
		display: inline-block;
		padding-block: 12px;
	}

	.head h1 {
		font-size: clamp(2rem, 5vw, 3rem);
		font-weight: 700;
		margin: 6px 0 12px;
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		list-style: none;
		margin-bottom: 14px;
	}
	.stats li.scaled {
		display: none;
	}
	@media print {
		.stats li.scaled {
			display: block;
		}
	}
	.stats li {
		border: 1px solid var(--line);
		padding: 3px 9px;
		border-radius: var(--radius);
		font-size: var(--t-small);
		color: var(--muted);
		font-variant-numeric: oldstyle-nums;
	}
	/* Same shape the rail and toolbar use: read aloud, never painted. Scoped
	   styles mean each component that needs it defines it. */
	.stats .sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.stats li.veg {
		color: var(--leaf);
		border-color: var(--leaf);
	}
	/* A stated route, not a claim about the dish. It keeps the leaf so it reads
	   as one of the diet chips, and gives up the solid border and the coloured
	   text so it can never be mistaken for the badge above it. */
	.stats li.veg-option {
		color: var(--muted);
		border-color: var(--leaf);
		border-style: dashed;
	}

	.palate {
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
		padding: 12px 0;
		margin-bottom: 20px;
	}
	.palate .tags {
		display: block;
		font-size: var(--t-micro);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--turmeric-deep);
	}
	.palate .sentence {
		display: block;
		font-style: italic;
		color: var(--ink-soft);
		margin-top: 5px;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 26px;
	}
	.group {
		display: flex;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.group button {
		background: var(--card);
		border: 0;
		/* --field-line, not --line: a 1.4:1 hairline between two unpressed
		   segments is not a boundary a reader can see. */
		border-right: 1px solid var(--field-line);
		padding: 7px 12px;
		cursor: pointer;
		font-size: var(--t-small);
		/* These two rows rewrite every quantity on the page and measured 38x34
		   with the segments abutting, under the 44px floor the app applies to
		   every other kitchen-thumb control. The segments stay joined, with the
		   1px divider between them: that is what a segmented control looks like.
		   The pressed one inverts and Serves recomputes, so a mis-tap is loud. */
		min-height: 44px;
		min-width: 48px;
	}
	.group button:last-child {
		border-right: 0;
	}
	.group button.on {
		background: var(--ink);
		color: var(--card);
	}
	.chip {
		border: 1px solid var(--line);
		background: var(--card);
		padding: 7px 14px;
		border-radius: var(--radius);
		cursor: pointer;
		font-size: var(--t-small);
		/* Same floor as the segments beside them, so a wrapped row of chips on
		   a phone does not drop back to 34px the moment it leaves their line. */
		min-height: 44px;
	}
	.chip:hover {
		border-color: var(--turmeric);
	}
	.chip.on {
		background: var(--accent-solid);
		border-color: var(--accent-solid);
		color: var(--on-accent);
	}

	.notes {
		margin-top: 30px;
	}
	.notes .hint {
		font-size: var(--t-micro);
		color: var(--muted);
		margin: -6px 0 8px;
		font-style: italic;
	}
	.notes textarea {
		width: 100%;
		background: var(--card);
		border: 1px solid var(--field-line);
		border-radius: var(--radius);
		padding: 10px 12px;
		resize: vertical;
		font-size: 15px;
		line-height: 1.55;
	}

	.cols {
		display: grid;
		grid-template-columns: 1fr 1.4fr;
		gap: 34px;
	}
	@media (max-width: 700px) {
		.cols {
			grid-template-columns: 1fr;
			gap: 22px;
		}
	}

	.sec {
		font-family: var(--text);
		font-size: var(--t-micro);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--muted);
		border-bottom: 1px solid var(--line);
		padding-bottom: 6px;
		margin: 0 0 12px;
		font-weight: 500;
	}
	.sec.centered {
		text-align: center;
		border: 0;
	}
	section + section .sec,
	.ingredients + .sec {
		margin-top: 26px;
	}

	.ingredients {
		list-style: none;
	}
	.ingredients .item {
		padding: 5px 0 5px 14px;
		position: relative;
		font-size: 15px;
	}
	.ingredients .item::before {
		content: '·';
		position: absolute;
		left: 2px;
		color: var(--turmeric-deep);
		font-weight: 700;
	}
	.ingsec {
		padding: 12px 0 3px;
		font-size: 9.5px;
		letter-spacing: 0.24em;
		text-transform: uppercase;
		color: var(--turmeric-deep);
	}
	.ingsec:first-child {
		padding-top: 0;
	}

	.subbtn {
		background: none;
		border: 0;
		color: var(--turmeric-deep);
		cursor: pointer;
		font-size: 12px;
		padding: 0 4px;
	}
	.sub {
		font-style: italic;
		color: var(--muted);
		font-size: var(--t-small);
		border-left: 2px solid var(--line);
		padding: 4px 0 4px 10px;
		margin-top: 4px;
	}

	.equip {
		font-size: var(--t-small);
		color: var(--muted);
	}
	.skills {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	/* The words read as prose-adjacent, the skills as destinations: same chip,
	   the turmeric edge marks which list is the Lexicon's. */
	.words a {
		border-color: color-mix(in oklab, var(--turmeric-deep) 40%, var(--line));
	}
	.skills a {
		font-size: var(--t-micro);
		text-decoration: none;
		color: var(--ink-soft);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 3px 8px;
		/* Kitchen-thumb target: the chip reads small but stays hittable. */
		min-height: 26px;
		display: inline-flex;
		align-items: center;
	}
	.skills a:hover {
		border-color: var(--turmeric);
		color: var(--ink);
	}
	.screened {
		margin-top: 5px;
		font-size: var(--t-small);
		color: var(--ink-soft);
		line-height: 1.5;
	}
	.reviewed {
		font-size: var(--t-micro);
		color: var(--turmeric-deep);
		font-style: italic;
		margin-top: 4px;
	}

	.steps {
		list-style: none;
		counter-reset: step;
	}
	.steps .step {
		counter-increment: step;
		padding: 8px 0 8px 36px;
		position: relative;
		font-size: 16px;
		line-height: 1.6;
	}
	.steps .step::before {
		content: counter(step, decimal-leading-zero);
		position: absolute;
		left: 0;
		top: 11px;
		font-size: var(--t-micro);
		color: var(--turmeric-deep);
		font-variant-numeric: lining-nums;
	}
	.dur {
		display: inline-block;
		margin-left: 6px;
		font-size: var(--t-micro);
		color: var(--muted);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 1px 6px;
		vertical-align: 2px;
	}

	/* The standard reads as a checklist, not prose: each mark is a thing to
	   verify, so they get a marker and generous leading rather than the note's
	   flowing paragraph. Turmeric is the note's colour; the standard uses the
	   hairline rule so the two blocks do not compete beside each other. */
	.standard {
		margin-top: 30px;
		border-top: 1px solid var(--line);
		padding-top: 18px;
	}

	/* The technique block is deliberately quieter than a dish standard: it is a
	   substitute, and it should not read as though this plate has been given a
	   standard of its own. The intro carries that in words; the indent rule and
	   the muted label carry it visually, so the distinction survives skimming. */
	/* The cook's own record, so it reads as a note to self rather than a verdict
	   handed down: same weight as the body, no alarm colour. */
	.drift {
		margin: 10px 0 0;
		font-size: 0.94rem;
		line-height: 1.6;
		color: var(--ink-soft);
	}
	.judgedintro {
		margin: 10px 0 0;
		color: var(--muted);
		font-size: 0.94rem;
		line-height: 1.6;
	}
	.judgedblock {
		margin-top: 18px;
		padding-left: 14px;
		border-left: 2px solid var(--line);
	}
	.judgedlabel {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px;
	}
	.judgedlabel a {
		font-weight: 600;
		color: inherit;
	}
	.judgedcount {
		color: var(--muted);
		font-size: 0.82rem;
	}
	.marks {
		margin: 10px 0 0;
		padding-left: 1.1em;
		list-style: square;
	}
	.marks li {
		margin-bottom: 8px;
		line-height: 1.6;
	}
	.marks li::marker {
		color: var(--turmeric);
	}
	.fault {
		margin-top: 14px;
		font-size: var(--t-small);
		color: var(--ink-soft);
		line-height: 1.6;
	}
	.faultlabel {
		display: inline-block;
		margin-right: 6px;
		font-variant: small-caps;
		letter-spacing: 0.06em;
		color: var(--turmeric-deep);
	}

	.note {
		margin-top: 30px;
		border: 1px dashed var(--turmeric);
		background: color-mix(in srgb, var(--turmeric) 7%, transparent);
		padding: 16px 18px;
	}
	/* The drop cap is why the Phase 11 note backfill matters visually: an 80-char
	   one-liner cannot carry one, a 250-char paragraph can. */
	.notebody {
		margin-top: 6px;
		line-height: 1.65;
	}
	.notebody::first-letter {
		float: left;
		font-family: var(--display);
		font-size: 3.1em;
		line-height: 0.82;
		padding: 0.04em 0.09em 0 0;
		color: var(--turmeric-deep);
	}

	.pairing {
		margin-top: 34px;
		text-align: center;
	}
	.pairing dl {
		display: grid;
		gap: 3px;
		max-width: 460px;
		margin: 0 auto;
	}
	.pairing dl > div {
		display: flex;
		gap: 12px;
		align-items: baseline;
		justify-content: center;
	}
	.pairing dt {
		font-size: 9.5px;
		letter-spacing: 0.26em;
		text-transform: uppercase;
		color: var(--turmeric-deep);
		min-width: 96px;
		text-align: right;
	}
	.pairing dd {
		font-family: var(--display);
		font-size: 17px;
		text-align: left;
		flex: 1;
	}
	.why {
		font-style: italic;
		color: var(--muted);
		font-size: var(--t-small);
		border-top: 1px dotted var(--line);
		padding-top: 10px;
		margin: 12px auto 0;
		max-width: 60ch;
	}

	.films {
		margin-top: 34px;
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 14px 16px;
	}
	.films .sec {
		border: 0;
		margin-bottom: 6px;
	}
	.vrow {
		display: block;
		padding: 8px 2px;
		border-bottom: 1px solid var(--line);
		text-decoration: none;
	}
	.vrow:last-child {
		border-bottom: 0;
	}
	.vlbl {
		display: block;
		font-size: 14.5px;
	}
	.vlbl::after {
		content: ' ↗';
		font-size: 11px;
		color: var(--turmeric-deep);
	}
	.vrow:hover .vlbl {
		color: var(--turmeric);
	}
	.vsub {
		display: block;
		font-size: 12px;
		color: var(--muted);
		margin-top: 1px;
	}

	/* The working page of the culinary library. Decoration stays at the
	   binding; ingredients, quantities and the method remain plain text. */
	@media screen {
		.sheet {
			max-width: 940px;
			margin-block: 28px;
			padding: 30px 34px 38px;
			background: var(--house-panel, var(--card));
			border: 1px solid var(--house-frame, var(--line-strong));
			box-shadow: var(--house-inset, none), var(--shadow-card);
		}
		.head h1 { font-size: clamp(2.1rem, 5vw, 3.4rem); line-height: 1.12; margin-block: 9px 18px; text-wrap: balance; }
		.head > .eyebrow,
		.sec {
			font-family: var(--house-display, var(--display));
			font-size: 0.72rem;
			letter-spacing: 0.075em;
			line-height: 1.5;
			color: var(--turmeric-deep);
		}
		.sec { padding-bottom: 10px; margin-bottom: 15px; border-color: var(--line-strong); }
		.stats { gap: 7px; margin-bottom: 20px; }
		.stats li { padding: 4px 9px; font-size: 0.85rem; }
		.palate { padding-block: 15px; margin-bottom: 22px; }
		.palate .sentence { font-size: 1.1rem; line-height: 1.55; }
		.tools { gap: 9px; padding-bottom: 23px; margin-bottom: 28px; border-bottom: 1px solid var(--line-strong); }
		.group { border-color: var(--field-line); }
		.group button { padding: 9px 13px; font-size: 0.9rem; }
		.group button.on { background: var(--accent-solid); color: var(--on-accent); }
		.chip { padding: 9px 15px; border-color: var(--house-frame, var(--line-strong)); font-size: 0.9rem; }
		.cols { gap: 34px; }
		.ingredients .item { padding-block: 7px; font-size: 1.06rem; line-height: 1.55; }
		.ingsec { font-family: var(--house-display, var(--display)); font-size: 0.7rem; letter-spacing: 0.055em; padding-top: 18px; }
		.subbtn { min-height: 44px; min-width: 44px; padding-inline: 8px; font-size: 0.84rem; text-decoration: underline; text-underline-offset: 3px; }
		.equip { font-size: 0.98rem; line-height: 1.6; }
		.skills { gap: 8px; }
		.skills a { min-height: 44px; padding: 8px 11px; font-size: 0.84rem; line-height: 1.35; }
		.steps .step { padding: 8px 0 13px 36px; font-size: 1.12rem; line-height: 1.65; }
		.steps .step::before { top: 13px; font-family: var(--house-display, var(--display)); font-size: 0.7rem; }
		.dur { font-size: 0.78rem; }
		.standard { margin-top: 32px; padding-top: 22px; }
		.marks { font-size: 1.06rem; line-height: 1.65; }
		.note {
			padding: 23px 25px;
			border: 1px solid var(--house-frame, var(--line-strong));
			border-left: 3px solid var(--turmeric-deep);
			background: var(--paper-raised);
		}
		.notebody { font-family: var(--house-reading, var(--text)); font-size: 1.13rem; line-height: 1.7; }
		.pairing { margin-top: 30px; padding-block: 8px 22px; border-bottom: 1px solid var(--line-strong); }
		.pairing dt { min-width: 80px; font-family: var(--house-display, var(--display)); font-size: 0.65rem; letter-spacing: 0.06em; }
		.pairing dd { font-size: 1.2rem; line-height: 1.5; }
		.why { font-size: 0.95rem; line-height: 1.6; }
		.notes .hint { font-size: 0.84rem; line-height: 1.55; }
		.notes textarea { font-size: 1rem; padding: 14px; min-height: 120px; }
		.films { padding: 22px 25px; border-radius: var(--radius); background: var(--paper-raised); }
		.vrow { padding-block: 12px; min-height: 44px; }
		.vlbl { font-size: 1.05rem; }
		.vsub { font-size: 0.85rem; line-height: 1.5; }
		@media (max-width: 700px) {
			.sheet { margin: 18px 12px; padding: 24px 20px 30px; }
			.cols { gap: 28px; }
			.note, .films { padding: 20px 17px; }
		}
		@media (max-width: 380px) {
			.sheet { margin-inline: 8px; padding-inline: 16px; }
			.tools { gap: 8px; }
			.group button { min-width: 44px; padding-inline: 10px; }
		}
		@media (forced-colors: active) {
			.sheet, .note, .films { background: Canvas; border-color: CanvasText; box-shadow: none; }
		}
	}
</style>
