<script lang="ts">
	import { Spring } from 'svelte/motion';
	import NotificationMedia from '#lib/components/NotificationMedia.svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import SenderAvatar from '#lib/components/SenderAvatar.svelte';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type { NotificationCard } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		card: NotificationCard;
		canAffordCash: boolean;
		busyAction: string | null;
		bsImmunity?: number;
		hardcoreMode?: boolean;
		onDecide: (cardId: string, action: 'adopt' | 'adopt_paylater' | 'dismiss') => void;
		onInspect?: (card: NotificationCard) => void;
	}

	let {
		card,
		canAffordCash,
		busyAction,
		bsImmunity = 0,
		hardcoreMode = false,
		onDecide,
		onInspect
	}: Props = $props();

	const showBsXray = $derived(bsImmunity >= 40 && card.category === 'grift');

	const offsetX = new Spring(0, { stiffness: 0.22, damping: 0.78 });
	let dragging = $state(false);

	// Always reset horizontal swipe offset when a new card enters
	$effect(() => {
		void card.id;
		dragging = false;
		void offsetX.set(0, { instant: true });
	});

	let pointerActive = false;
	let startX = 0;
	let startY = 0;
	let grabBaseX = 0;
	let axisLocked: 'x' | 'y' | null = null;
	let samples: { x: number; t: number }[] = [];

	const COMMIT_THRESHOLD = 92;
	const MAX_TRAVEL = 140;
	const HYSTERESIS = 10;

	function rubberband(overshoot: number, dimension = 130, constant = 0.55): number {
		return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
	}

	function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.985): number {
		return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
	}

	function computeVelocity(): number {
		if (samples.length < 2) return 0;
		const last = samples[samples.length - 1];
		const first = samples[0];
		const dt = Math.max(8, last.t - first.t);
		return ((last.x - first.x) / dt) * 1000;
	}

	function handlePointerDown(e: PointerEvent) {
		if (busyAction !== null) return;
		const target = e.target as HTMLElement | null;
		if (target?.closest('button, a, input')) return;

		pointerActive = true;
		axisLocked = null;
		startX = e.clientX;
		startY = e.clientY;
		grabBaseX = offsetX.current;
		samples = [{ x: e.clientX, t: performance.now() }];
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function handlePointerMove(e: PointerEvent) {
		if (!pointerActive) return;
		const dx = e.clientX - startX;
		const dy = e.clientY - startY;

		if (!axisLocked) {
			if (Math.hypot(dx, dy) < HYSTERESIS) return;
			axisLocked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
			if (axisLocked === 'x') dragging = true;
		}
		if (axisLocked !== 'x') return;

		const now = performance.now();
		samples.push({ x: e.clientX, t: now });
		if (samples.length > 5) samples.shift();

		const raw = grabBaseX + dx;
		let nextX = raw;
		if (Math.abs(raw) > MAX_TRAVEL) {
			const sign = Math.sign(raw);
			nextX = sign * (MAX_TRAVEL + rubberband(Math.abs(raw) - MAX_TRAVEL, 110));
		}
		void offsetX.set(nextX, { instant: true });
	}

	function handlePointerUp(e: PointerEvent) {
		if (!pointerActive) return;
		pointerActive = false;
		if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
			(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
		}

		if (dragging) {
			dragging = false;
			const velocity = computeVelocity();
			const projected = offsetX.current + projectMomentum(velocity);

			if (projected <= -COMMIT_THRESHOLD) {
				void offsetX.set(-220);
				onDecide(card.id, 'dismiss');
				return;
			}
			if (projected >= COMMIT_THRESHOLD) {
				void offsetX.set(220);
				onDecide(card.id, 'adopt');
				return;
			}
		} else if (Math.hypot(e.clientX - startX, e.clientY - startY) < 8) {
			onInspect?.(card);
		}
		void offsetX.set(0);
	}

	const costSummary = $derived.by(() => {
		const parts: string[] = [];
		if (card.upfrontCost > 0) parts.push(`$${card.upfrontCost}`);
		else if (card.upfrontCost < 0) parts.push(`+$${Math.abs(card.upfrontCost)}`);
		else parts.push('FREE');

		if (card.dailyCost > 0) parts.push(`-$${card.dailyCost.toFixed(2)}/d`);
		if (card.dailyLivingSavings) parts.push(`+$${card.dailyLivingSavings.toFixed(2)}/d`);
		parts.push(`${card.dailyTimeMinutes >= 0 ? '+' : ''}${card.dailyTimeMinutes}m/d`);
		return parts.join(' · ');
	});

	const dragProgressRight = $derived(Math.max(0, Math.min(1, offsetX.current / COMMIT_THRESHOLD)));
	const dragProgressLeft = $derived(Math.max(0, Math.min(1, -offsetX.current / COMMIT_THRESHOLD)));
</script>

<div class="relative overflow-hidden">
	<!-- Swipe Underlay -->
	<div
		class="pixel-inset pointer-events-none absolute inset-0 flex items-center justify-between px-4"
		aria-hidden="true"
	>
		<div
			class="pixel-btn-green flex items-center gap-1 px-2 py-0.5 text-[11px] uppercase"
			style={`opacity: ${dragProgressRight};`}
		>
			<PixelIcon name="check" class="size-3.5" />
			Try It
		</div>
		<div
			class="pixel-btn-red flex items-center gap-1 px-2 py-0.5 text-[11px] uppercase"
			style={`opacity: ${dragProgressLeft};`}
		>
			<PixelIcon name="close" class="size-3.5" />
			Skip
		</div>
	</div>

	<!-- Stepped-Pixel Notification Toast with Round Sender Avatar & Product Media -->
	<div
		role="article"
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
		style={`transform: translate3d(${offsetX.current}px, 0, 0); touch-action: pan-y;`}
		class={cn(
			'pixel-panel relative flex flex-col gap-2 p-2.5 select-none',
			dragging ? 'cursor-grabbing' : 'cursor-pointer'
		)}
	>
		<div class="flex items-start gap-2.5">
			<SenderAvatar platform={card.platform} handle={card.handle} />

			<div class="flex min-w-0 flex-1 flex-col gap-0.5">
				<div class="flex items-center justify-between gap-2">
					<span class="truncate text-xs text-foreground">{card.handle}</span>
					<span class="shrink-0 text-[10px] text-muted-foreground">{card.timestampLabel}</span>
				</div>
				<h3 class="line-clamp-2 text-xs leading-snug text-foreground">{card.title}</h3>
				<p class="apple-caption line-clamp-2 leading-snug text-muted-foreground">{card.body}</p>
				{#if card.targetedReason}
					<p class="text-[10px] leading-snug text-system-red">
						<span class="uppercase">Why you see this:</span>
						{card.targetedReason}
					</p>
				{/if}
				{#if onInspect}
					<button
						type="button"
						onclick={() => onInspect(card)}
						class="mt-0.5 self-start text-[10px] uppercase text-primary hover:underline"
					>
						Read more →
					</button>
				{/if}
			</div>

			<NotificationMedia {card} size="thumb" class="mt-0.5" />
		</div>

		{#if showBsXray}
			<div class="flex items-center justify-between gap-2 border border-system-red/60 bg-system-red/10 px-2 py-1 text-[9px] uppercase text-system-red">
				<span>BS X-Ray · Exposed Grift</span>
				<span class="metric-num">
					{card.dailyCost > 0 ? `-$${(card.dailyCost * 30).toFixed(0)}/mo` : 'Placebo Crash'}
				</span>
			</div>
		{/if}

		<div class="flex flex-wrap items-center justify-between gap-2 border-t border-border/35 pt-2">
			<span class="metric-num text-[10px] uppercase text-muted-foreground">{costSummary}</span>

			<div class="flex items-center gap-1.5">
				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => onDecide(card.id, 'dismiss')}
					class="pixel-btn px-2 py-0.5 text-[10px] uppercase disabled:opacity-45"
				>
					Skip
				</button>

				{#if card.payLaterEligible && card.upfrontCost > 0 && !hardcoreMode}
					<button
						type="button"
						title="Split into 4 installments via PayLater365 (high interest if unpaid)"
						disabled={busyAction !== null}
						onclick={() => onDecide(card.id, 'adopt_paylater')}
						class="pixel-btn-paylater metric-num flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase disabled:opacity-45"
					>
						{#if busyAction === `${card.id}:adopt_paylater`}
							<Spinner class="size-3" />
						{/if}
						<span class="font-bold">Pay in 4</span> · ${(card.upfrontCost * 0.25).toFixed(0)}
					</button>
				{/if}

				<button
					type="button"
					disabled={busyAction !== null}
					onclick={() => onDecide(card.id, 'adopt')}
					class="pixel-btn-blue flex min-h-8 items-center gap-1 px-2.5 py-0.5 text-[11px] uppercase disabled:opacity-45"
				>
					{#if busyAction === `${card.id}:adopt`}
						<Spinner class="size-3" />
					{/if}
					{card.upfrontCost > 0 ? (canAffordCash ? 'Buy' : 'Overdraft') : 'Try It'}
				</button>
			</div>
		</div>
	</div>
</div>
