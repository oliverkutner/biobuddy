<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import type { SkillChallengeSpec } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		open?: boolean;
		challenge: SkillChallengeSpec | null;
		onComplete: (perfect: boolean) => void;
		onDisableMiniGames: () => void;
	}

	let {
		open = $bindable(false),
		challenge,
		onComplete,
		onDisableMiniGames
	}: Props = $props();

	let cursorPos = $state(12);
	let resultFlash = $state<'perfect' | 'normal' | null>(null);
	let settled = false;

	const ZONE_START = 36;
	const ZONE_END = 64;

	$effect(() => {
		if (!open || !challenge) return;
		settled = false;
		resultFlash = null;
		let rafId = 0;
		const start = performance.now();
		const speed = challenge.mode === 'work' ? 0.0031 : 0.0022;

		const tick = (now: number) => {
			if (settled) return;
			const t = (now - start) * speed;
			// Smooth triangle wave between 4% and 96%
			const tri = Math.abs(((t % 2) + 2) % 2 - 1);
			cursorPos = 4 + tri * 92;
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		const onKey = (e: KeyboardEvent) => {
			if (e.key === ' ' || e.key === 'Enter') {
				e.preventDefault();
				e.stopPropagation();
				handleStrike();
			}
		};
		window.addEventListener('keydown', onKey, true);

		return () => {
			cancelAnimationFrame(rafId);
			window.removeEventListener('keydown', onKey, true);
		};
	});

	function handleStrike() {
		if (settled) return;
		settled = true;
		const isPerfect = cursorPos >= ZONE_START && cursorPos <= ZONE_END;
		resultFlash = isPerfect ? 'perfect' : 'normal';
		setTimeout(() => {
			open = false;
			onComplete(isPerfect);
		}, 420);
	}

	function handleSkip() {
		if (settled) return;
		settled = true;
		open = false;
		onComplete(false);
	}
</script>

<Dialog.Root
	bind:open
	onOpenChange={(nextOpen) => {
		if (!nextOpen && !settled) {
			handleSkip();
		}
	}}
>
	<Dialog.Content showCloseButton={false} class="pixel-panel max-w-sm">
		{#if challenge}
			<Dialog.Header class="text-left">
				<div class="flex items-center justify-between gap-2">
					<span class="flex items-center gap-1.5 text-[10px] uppercase text-primary">
						<PixelIcon name={challenge.mode === 'work' ? 'laptop' : 'zap'} class="size-3.5" />
						{challenge.mode === 'work' ? 'Focus Sprint' : 'Breath Rhythm'}
					</span>
					<span class="text-[10px] uppercase text-muted-foreground">Space / Tap</span>
				</div>
				<Dialog.Title class="apple-title pt-0.5 uppercase">{challenge.title}</Dialog.Title>
				<Dialog.Description class="text-xs text-muted-foreground">
					Hit the target zone for <strong class="text-foreground">{challenge.bonusLabel}</strong>.
				</Dialog.Description>
			</Dialog.Header>

			<!-- Crisp Stepped-Pixel Timing Track -->
			<div class="pixel-inset relative h-12 w-full overflow-hidden bg-secondary p-1">
				<!-- Target Sweet-Spot Zone -->
				<div
					class={cn(
						'absolute top-1 bottom-1 border-x-2 border-border',
						challenge.mode === 'work' ? 'bg-system-green/35' : 'bg-primary/35'
					)}
					style={`left: ${ZONE_START}%; width: ${ZONE_END - ZONE_START}%;`}
				>
					<div class="flex h-full items-center justify-center text-[9px] uppercase text-foreground">
						Perfect
					</div>
				</div>

				<!-- Gliding Pixel Cursor Bar -->
				<div
					class={cn(
						'absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 border-2 border-border',
						resultFlash === 'perfect'
							? 'bg-system-green'
							: resultFlash === 'normal'
								? 'bg-system-orange'
								: 'bg-foreground'
					)}
					style={`left: ${cursorPos}%;`}
				></div>
			</div>

			{#if resultFlash}
				<div
					class={cn(
						'py-1 text-center text-xs uppercase',
						resultFlash === 'perfect' ? 'text-system-green' : 'text-muted-foreground'
					)}
				>
					{resultFlash === 'perfect' ? '★ PERFECT BONUS! ★' : 'Standard Complete'}
				</div>
			{/if}

			<div class="flex flex-col gap-2">
				<button
					type="button"
					disabled={resultFlash !== null}
					onclick={handleStrike}
					class="pixel-btn-blue min-h-11 w-full py-2 text-xs uppercase disabled:opacity-60"
				>
					{challenge.mode === 'work' ? 'Ship It! (Space)' : 'Lock Rhythm! (Space)'}
				</button>

				<div class="flex items-center justify-between gap-2">
					<button
						type="button"
						onclick={handleSkip}
						class="pixel-btn px-2.5 py-1 text-[10px] uppercase"
					>
						Skip (Normal)
					</button>
					<button
						type="button"
						onclick={() => {
							onDisableMiniGames();
							handleSkip();
						}}
						class="text-[10px] uppercase text-muted-foreground underline hover:text-foreground"
					>
						Always Auto-Complete
					</button>
				</div>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
