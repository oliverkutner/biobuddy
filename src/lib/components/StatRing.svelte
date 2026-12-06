<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import type { PixelIconName } from '#lib/pixel-icons.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		value: number;
		max?: number;
		label: string;
		shortLabel: string;
		displayValue: string;
		icon: PixelIconName;
		tone?: 'success' | 'info' | 'warning' | 'destructive';
		onDarkBackdrop?: boolean;
		compact?: boolean;
		class?: string;
	}

	let {
		value,
		max = 100,
		label,
		shortLabel,
		displayValue,
		icon,
		tone = 'info',
		onDarkBackdrop = false,
		compact = false,
		class: className
	}: Props = $props();

	// Continuous 24x24 stepped pixel ring (zero gaps / zero dividing lines)
	interface RingPixel {
		x: number;
		y: number;
		/** Normalized clockwise angle from 12 o'clock in [0, 1) */
		t: number;
	}

	const GRID = 24;
	const RING_PIXELS: RingPixel[] = (() => {
		const cx = GRID / 2;
		const cy = GRID / 2;
		const rIn = 9.4;
		const rOut = 11.9;
		const pixels: RingPixel[] = [];
		for (let y = 0; y < GRID; y++) {
			for (let x = 0; x < GRID; x++) {
				const dx = x + 0.5 - cx;
				const dy = y + 0.5 - cy;
				const dist = Math.hypot(dx, dy);
				if (dist >= rIn && dist <= rOut) {
					const angle = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
					pixels.push({ x, y, t: angle / (Math.PI * 2) });
				}
			}
		}
		return pixels;
	})();

	/** Merge contiguous horizontal runs per row into a single seamless SVG path (pixels are row-major sorted) */
	function pixelsToPath(pixels: RingPixel[]): string {
		if (pixels.length === 0) return '';
		const parts: string[] = [];
		let runY = pixels[0].y;
		let runStart = pixels[0].x;
		let runLen = 1;
		for (let i = 1; i <= pixels.length; i++) {
			const next = pixels[i];
			if (next && next.y === runY && next.x === runStart + runLen) {
				runLen++;
			} else {
				parts.push(`M${runStart} ${runY}h${runLen}v1h-${runLen}z`);
				if (next) {
					runY = next.y;
					runStart = next.x;
					runLen = 1;
				}
			}
		}
		return parts.join('');
	}

	const FULL_TRACK_PATH = pixelsToPath(RING_PIXELS);

	const pct = $derived(Math.max(0, Math.min(1, max > 0 ? value / max : 0)));
	const litPath = $derived.by(() => {
		if (pct <= 0) return '';
		if (pct >= 1) return FULL_TRACK_PATH;
		return pixelsToPath(RING_PIXELS.filter((p) => p.t <= pct));
	});

	const toneFill = $derived(
		tone === 'success'
			? 'fill-system-green'
			: tone === 'destructive'
				? 'fill-system-red'
				: tone === 'warning'
					? 'fill-system-orange'
					: 'fill-system-blue'
	);

	const toneText = $derived(
		tone === 'success'
			? 'text-system-green'
			: tone === 'destructive'
				? 'text-system-red'
				: tone === 'warning'
					? 'text-system-orange'
					: 'text-system-blue'
	);
</script>

<div
	role="meter"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={Math.round(value)}
	title={`${label}: ${displayValue}`}
	class={cn('flex flex-col items-center', compact ? 'gap-0.5' : 'min-w-[54px] gap-1', className)}
>
	<div
		class={cn(
			'relative flex items-center justify-center',
			compact ? 'size-9' : 'size-11 sm:size-12'
		)}
	>
		<svg
			viewBox="0 0 24 24"
			class={compact ? 'size-9' : 'size-11 sm:size-12'}
			shape-rendering="crispEdges"
			aria-hidden="true"
		>
			<path
				d={FULL_TRACK_PATH}
				class={onDarkBackdrop ? 'fill-white/20' : 'fill-black/15'}
			/>
			{#if litPath}
				<path d={litPath} class={toneFill} />
			{/if}
		</svg>
		<div class={cn('pointer-events-none absolute inset-0 flex items-center justify-center', toneText)}>
			<PixelIcon name={icon} class={compact ? 'size-3.5' : 'size-4 sm:size-[18px]'} />
		</div>
	</div>
	<div class="flex flex-col items-center gap-0.5">
		<span
			class={cn(
				'metric-num leading-none',
				compact ? 'text-[10px]' : 'text-xs',
				onDarkBackdrop ? 'hud-float-dark' : 'hud-float-light'
			)}
		>
			{displayValue}
		</span>
		<span
			class={cn(
				'leading-none uppercase tracking-wider opacity-75',
				compact ? 'text-[8px]' : 'text-[9px]',
				onDarkBackdrop ? 'hud-float-dark' : 'hud-float-light'
			)}
		>
			{shortLabel}
		</span>
	</div>
</div>
