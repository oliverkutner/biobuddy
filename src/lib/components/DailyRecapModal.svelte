<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { WEATHER_META } from '#lib/sim/social.js';
	import type { DailyRecap } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		open?: boolean;
		recap: DailyRecap | null;
		projectName: string;
		rivalHandle: string;
	}

	let { open = $bindable(false), recap, projectName, rivalHandle }: Props = $props();

	const bioDelta = $derived(recap ? Math.round((recap.bioAgeAfter - recap.bioAgeBefore) * 10) / 10 : 0);
	const wMeta = $derived(recap ? WEATHER_META[recap.weatherTomorrow] : WEATHER_META.sunny);
</script>

<Dialog.Root bind:open>
	<Dialog.Content showCloseButton={false} class="pixel-panel max-w-sm">
		{#if recap}
			<Dialog.Header class="text-left">
				<div class="flex items-center justify-between gap-2">
					<span class="text-[10px] uppercase text-primary">{recap.actTitle}</span>
					<span class="metric-num text-[10px] uppercase text-muted-foreground">
						vs {rivalHandle}
					</span>
				</div>
				<Dialog.Title class="apple-title pt-0.5 uppercase">
					Day {recap.dayEnded} Complete
				</Dialog.Title>
			</Dialog.Header>

			<!-- 3-Card End-of-Day Tally -->
			<div class="grid grid-cols-3 gap-1.5 text-center">
				<div class="pixel-inset p-2">
					<div class="text-[9px] uppercase text-muted-foreground">Cash Shift</div>
					<div
						class={cn(
							'metric-num mt-0.5 text-xs',
							recap.cashDelta >= 0 ? 'text-system-green' : 'text-system-red'
						)}
					>
						{recap.cashDelta >= 0 ? '+' : '-'}${Math.abs(recap.cashDelta).toFixed(0)}
					</div>
				</div>
				<div class="pixel-inset p-2">
					<div class="text-[9px] uppercase text-muted-foreground">Bio-Age</div>
					<div
						class={cn(
							'metric-num mt-0.5 text-xs',
							bioDelta < 0
								? 'text-system-green'
								: bioDelta > 0.1
									? 'text-system-red'
									: 'text-foreground'
						)}
					>
						{recap.bioAgeAfter.toFixed(1)}y
					</div>
				</div>
				<div class="pixel-inset p-2">
					<div class="text-[9px] uppercase text-muted-foreground">Flow Streak</div>
					<div
						class={cn(
							'metric-num mt-0.5 text-xs',
							recap.flowActive ? 'text-primary' : 'text-foreground'
						)}
					>
						{recap.flowStreak}D{recap.flowActive ? ' ★' : ''}
					</div>
				</div>
			</div>

			{#if recap.flowActive}
				<div class="border border-primary bg-primary/10 px-2.5 py-1.5 text-center text-[10px] uppercase text-primary">
					Flow State Active ({recap.flowStreak}D Streak) · 1.35x Work Pay &amp; XP!
				</div>
			{/if}

			<!-- Main Project Progress Bar -->
			<div class="pixel-inset flex flex-col gap-1 p-2.5">
				<div class="flex items-center justify-between text-[10px] uppercase">
					<span class="truncate text-foreground">{projectName}</span>
					<span class="metric-num shrink-0 text-primary">
						{recap.projectShipped ? 'SHIPPED ★' : `${recap.projectProgress}%`}
					</span>
				</div>
				<div class="h-2 w-full border border-border bg-muted">
					<div
						class={cn('h-full', recap.projectShipped ? 'bg-system-green' : 'bg-primary')}
						style={`width: ${recap.projectProgress}%;`}
					></div>
				</div>
			</div>

			<!-- Delayed Consequences: grift hype wearing off / fundamentals compounding -->
			{#if recap.reveals && recap.reveals.length > 0}
				<div class="pixel-inset flex items-start gap-2 border-l-4 border-l-primary p-2.5">
					<PixelIcon name="sparkles" class="mt-0.5 size-4 shrink-0 text-primary" />
					<div class="min-w-0">
						<div class="text-[9px] uppercase text-primary">Plot Twist</div>
						{#each recap.reveals as reveal (reveal)}
							<p class="mt-0.5 text-[11px] leading-snug text-foreground">{reveal}</p>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Tomorrow's Cliffhanger / Hook -->
			<div class="pixel-inset flex items-start gap-2 border-l-4 border-l-primary p-2.5">
				<PixelIcon
					name={recap.weatherTomorrow === 'rainy' || recap.weatherTomorrow === 'cloudy' ? 'cloud' : 'sun'}
					class="mt-0.5 size-4 shrink-0 text-primary"
				/>
				<div class="min-w-0">
					<div class="text-[9px] uppercase text-primary">Tomorrow · Day {recap.nextDay} ({wMeta.short})</div>
					<p class="mt-0.5 text-[11px] leading-snug text-foreground">{recap.tomorrowTeaser}</p>
				</div>
			</div>

			<Dialog.Footer>
				<button
					type="button"
					onclick={() => (open = false)}
					class="pixel-btn-blue min-h-11 w-full py-2 text-xs uppercase"
				>
					Start Day {recap.nextDay} →
				</button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
