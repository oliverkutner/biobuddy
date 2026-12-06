<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import SimsStage3D from '#lib/components/SimsStage3D.svelte';
	import type { AccountPayloadSchema, BudgetPreset } from '#lib/schemas/onboarding.js';
	import { BUDGET_PRESETS } from '#lib/sim/deck.js';
	import { getScenarioStory } from '#lib/sim/stories.js';
	import { cn } from '#lib/utils.js';
	import type * as v from 'valibot';

	type AccountPayload = v.InferOutput<typeof AccountPayloadSchema>;

	interface Props {
		onComplete: (account: AccountPayload, initialPreset?: BudgetPreset) => void;
		onInstantPlay: (preset: BudgetPreset) => void;
		onDailyPlay: () => void;
	}

	let { onComplete, onInstantPlay, onDailyPlay }: Props = $props();

	let selectedPreset = $state<BudgetPreset>('broke-intern');

	const activePresetMeta = $derived(BUDGET_PRESETS[selectedPreset]);
	const activeStory = $derived(getScenarioStory(selectedPreset));

	// The whole loop in three lines: what you do, where, and why
	const HOW_TO_PLAY = [
		{ icon: 'clock', text: 'Every action spends hours. Sleep ends the day.' },
		{ icon: 'smartphone', text: 'Your feed sells you habits. Adopt the real ones, dodge the grifts.' },
		{ icon: 'trophy', text: 'Clear 3 acts before your rival. Your choices write the ending.' }
	] as const;

	function handleCustomize() {
		const guestSuffix = Math.floor(100 + Math.random() * 899);
		onComplete(
			{
				mode: 'guest',
				handle: `player_${guestSuffix}`,
				consentBiologicalBackup: false,
				consentAlgorithmicNudges: false
			},
			selectedPreset
		);
	}
</script>

<div class="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col justify-center gap-5 px-4 py-5 sm:px-6 sm:py-8">
	<header class="flex flex-col gap-2">
		<h1 class="sr-only">Biobuddy</h1>
		<p class="max-w-2xl text-sm leading-relaxed text-foreground sm:text-base">
			A satirical life sim for the optimized generation. Pay rent, ship your project, and survive an
			internet that wants to sell you mouth tape.
		</p>
	</header>

	<div class="grid items-start gap-5 lg:grid-cols-12">
		<!-- LEFT: the life you picked, live -->
		<div class="pixel-panel order-2 flex flex-col gap-3 p-3 lg:order-1 lg:col-span-6">
			<div class="pixel-inset relative h-[220px] w-full overflow-hidden sm:h-[320px] lg:h-[380px]">
				<SimsStage3D
					bodyType="average"
					heightCm={175}
					muscle={48}
					bodyFat={30}
					skinTone="warm"
					hairStyle="messy"
					hairColor="espresso"
					expression="optimistic"
					outfit={selectedPreset === 'credit-curious'
						? 'techvest'
						: selectedPreset === 'mid-burnout'
							? 'linen'
							: 'hoodie'}
					vitality={72}
					energy={68}
					stress={28}
					debt={activePresetMeta.startingDebt}
					gearTags={['water_bottle', 'amber_glasses']}
					cameraMode="full"
					showRoom={true}
					showFurniture={true}
					interactiveRoom={false}
					roomScenario={selectedPreset}
					hourOfDay={10}
					weather="sunny"
				/>
				<div class="pointer-events-none absolute top-2.5 left-2.5 border border-border bg-card/90 px-2 py-1 text-[10px] uppercase text-foreground">
					{activePresetMeta.title}
				</div>
			</div>

			<!-- The 3-act story for this life -->
			<div class="pixel-inset flex flex-col gap-2.5 p-3 text-xs">
				<div class="flex items-center justify-between gap-2 text-[10px] uppercase">
					<span class="text-primary">{activeStory.projectName}</span>
					<span class="metric-num text-muted-foreground">Rival: {activeStory.rivalHandle}</span>
				</div>
				<p class="apple-caption leading-relaxed text-muted-foreground">{activeStory.introStory}</p>
				<ol class="flex flex-col gap-1.5 border-t border-border/25 pt-2.5">
					{#each activeStory.acts as act (act.num)}
						<li class="flex items-baseline gap-2">
							<span class="metric-num shrink-0 text-[10px] text-muted-foreground">D{act.targetDay}</span>
							<span class="min-w-0">
								<span class="text-foreground">{act.title}</span>
								<span class="apple-caption block text-muted-foreground">{act.objective}</span>
							</span>
						</li>
					{/each}
				</ol>
			</div>
		</div>

		<!-- RIGHT: one decision (which life), one main button -->
		<div class="order-1 flex flex-col gap-4 lg:order-2 lg:col-span-6">
			<section aria-labelledby="pick-life" class="pixel-panel flex flex-col gap-3 p-4">
				<div class="flex items-baseline justify-between gap-2">
					<h2 id="pick-life" class="text-xs uppercase text-foreground">1 · Pick your life</h2>
					<span class="text-[10px] uppercase text-muted-foreground">Sets your room, money &amp; story</span>
				</div>

				<div class="grid grid-cols-2 gap-2">
					{#each Object.values(BUDGET_PRESETS) as preset (preset.id)}
						{@const active = selectedPreset === preset.id}
						<button
							type="button"
							aria-pressed={active}
							onclick={() => (selectedPreset = preset.id)}
							class={cn(
								'flex min-h-14 flex-col justify-between gap-1 px-3 py-2 text-left',
								active ? 'pixel-btn-blue' : 'pixel-btn'
							)}
						>
							<span class="text-xs leading-tight uppercase">{preset.title}</span>
							<span class="metric-num text-[10px]">
								${preset.startingCash}
								{#if preset.startingDebt > 0}
									<span class={active ? 'text-white/90' : 'text-system-red'}>
										· -${preset.startingDebt} debt
									</span>
								{/if}
							</span>
						</button>
					{/each}
				</div>
			</section>

			<section aria-labelledby="how-to-play" class="pixel-panel flex flex-col gap-2.5 p-4">
				<h2 id="how-to-play" class="text-xs uppercase text-foreground">2 · How it works</h2>
				<ul class="flex flex-col gap-2">
					{#each HOW_TO_PLAY as tip (tip.text)}
						<li class="flex items-start gap-2 text-xs leading-snug text-muted-foreground">
							<PixelIcon name={tip.icon} class="mt-0.5 size-3.5 shrink-0 text-primary" />
							<span>{tip.text}</span>
						</li>
					{/each}
				</ul>
			</section>

			<div class="flex flex-col gap-2 sm:flex-row">
				<button
					type="button"
					onclick={() => onInstantPlay(selectedPreset)}
					class="pixel-btn-blue flex min-h-12 flex-1 items-center justify-center gap-2 px-4 py-2 text-xs uppercase"
				>
					<PixelIcon name="play" class="size-3.5" />
					Start as {activePresetMeta.title}
				</button>
				<button
					type="button"
					onclick={handleCustomize}
					class="pixel-btn flex min-h-12 items-center justify-center gap-2 px-4 py-2 text-xs uppercase"
				>
					<PixelIcon name="user" class="size-3.5 text-primary" />
					Create character
				</button>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
				<span>Daily challenge: same life and feed for everyone today.</span>
				<button type="button" onclick={onDailyPlay} class="min-h-8 uppercase text-primary hover:underline">
					Play daily →
				</button>
			</div>

			<p class="apple-caption text-muted-foreground">
				Satire. Every brand and person here is fictional. Not medical or financial advice. Saves stay
				on your device.
			</p>
		</div>
	</div>
</div>
