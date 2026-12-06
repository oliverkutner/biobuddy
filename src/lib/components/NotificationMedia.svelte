<script lang="ts">
	import type { NotificationCard } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		card: NotificationCard;
		size?: 'thumb' | 'banner';
		class?: string;
	}

	let { card, size = 'thumb', class: className }: Props = $props();

	// Newer cards reuse an existing illustration
	const ART_ALIAS: Record<string, string> = {
		'step-coach-premium': 'daylight-walk-30',
		'sleep-hygiene-masterclass': 'lights-out-1045',
		'doctors-hate-water': 'detox-flat-tummy-tea',
		'forbidden-six-minutes': 'basic-strength-circuit',
		'mouth-tape-pro-plus': 'mouth-tape-sealer',
		'red-light-firmware': 'red-light-visor'
	};
	const artId = $derived(ART_ALIAS[card.id] ?? card.id);

	// Disguised cards wear the tag of what they pretend to be; only the BS X-Ray tells the truth
	const shownCategory = $derived(card.looksLike ?? card.category);
	const badgeText = $derived.by(() => {
		if (shownCategory === 'grift') return 'AD';
		if (shownCategory === 'finance') return '4X';
		if (shownCategory === 'plausible') return 'GEAR';
		return 'TIP';
	});
</script>

<div
	class={cn(
		'relative shrink-0 overflow-hidden border-2 border-border bg-secondary',
		size === 'thumb' ? 'h-12 w-16' : 'h-32 w-full sm:h-40',
		className
	)}
>
	<svg
		viewBox="0 0 32 24"
		preserveAspectRatio="xMidYMid slice"
		class="size-full"
		shape-rendering="crispEdges"
		aria-hidden="true"
	>
		{#if artId === 'lights-out-1045'}
			<!-- Night sky + Moon + Phone resting on counter -->
			<rect width="32" height="24" fill="#0f172a" />
			<rect x="4" y="3" width="5" height="5" fill="#fde047" />
			<rect x="6" y="3" width="3" height="3" fill="#0f172a" />
			<rect x="24" y="4" width="1" height="1" fill="#ffffff" />
			<rect x="27" y="7" width="1" height="1" fill="#ffffff" />
			<rect x="0" y="17" width="32" height="7" fill="#334155" />
			<rect x="12" y="14" width="9" height="4" fill="#18181b" />
			<rect x="13" y="15" width="7" height="2" fill="#38bdf8" />
			<rect x="20" y="9" width="3" height="1" fill="#93c5fd" />
			<rect x="21" y="10" width="1" height="1" fill="#93c5fd" />
			<rect x="20" y="11" width="3" height="1" fill="#93c5fd" />
		{:else if artId === 'daylight-walk-30'}
			<!-- Sunny blue sky + green walking sneaker -->
			<rect width="32" height="16" fill="#7dd3fc" />
			<rect x="4" y="3" width="4" height="4" fill="#fde047" />
			<rect x="0" y="16" width="32" height="8" fill="#22c55e" />
			<rect x="0" y="18" width="32" height="3" fill="#d6d3d1" />
			<!-- Pixel Sneaker -->
			<rect x="10" y="10" width="8" height="6" fill="#16a34a" />
			<rect x="18" y="12" width="5" height="4" fill="#16a34a" />
			<rect x="12" y="11" width="3" height="1" fill="#ffffff" />
			<rect x="12" y="13" width="3" height="1" fill="#ffffff" />
			<rect x="9" y="16" width="15" height="2" fill="#f8fafc" />
		{:else if artId === 'lentils-eggs-batch'}
			<!-- Whole food warm bowl with egg & greens -->
			<rect width="32" height="24" fill="#fef3c7" />
			<rect x="0" y="18" width="32" height="6" fill="#d6b48c" />
			<rect x="8" y="12" width="16" height="6" fill="#ffffff" />
			<rect x="10" y="18" width="12" height="2" fill="#e2e8f0" />
			<rect x="9" y="10" width="6" height="3" fill="#16a34a" />
			<rect x="16" y="10" width="6" height="3" fill="#f8fafc" />
			<rect x="18" y="11" width="2" height="2" fill="#f59e0b" />
			<rect x="13" y="9" width="4" height="3" fill="#b45309" />
			<!-- Steam -->
			<rect x="11" y="5" width="1" height="3" fill="#94a3b8" />
			<rect x="16" y="4" width="1" height="3" fill="#94a3b8" />
			<rect x="21" y="5" width="1" height="3" fill="#94a3b8" />
		{:else if artId === 'basic-strength-circuit'}
			<!-- Bold pixel barbell / kettlebell -->
			<rect width="32" height="24" fill="#e2e8f0" />
			<rect x="0" y="18" width="32" height="6" fill="#94a3b8" />
			<rect x="6" y="11" width="20" height="2" fill="#334155" />
			<rect x="4" y="7" width="3" height="10" fill="#18181b" />
			<rect x="7" y="8" width="2" height="8" fill="#007aff" />
			<rect x="25" y="7" width="3" height="10" fill="#18181b" />
			<rect x="23" y="8" width="2" height="8" fill="#007aff" />
		{:else if artId === 'mute-slack-9pm'}
			<!-- Phone with red muted bell -->
			<rect width="32" height="24" fill="#1e293b" />
			<rect x="10" y="3" width="12" height="18" fill="#09090b" />
			<rect x="11" y="5" width="10" height="14" fill="#334155" />
			<rect x="14" y="8" width="4" height="5" fill="#fbbf24" />
			<rect x="13" y="12" width="6" height="2" fill="#fbbf24" />
			<rect x="15" y="14" width="2" height="1" fill="#fbbf24" />
			<!-- Red Mute Slash -->
			<rect x="12" y="7" width="2" height="2" fill="#ef4444" />
			<rect x="14" y="9" width="2" height="2" fill="#ef4444" />
			<rect x="16" y="11" width="2" height="2" fill="#ef4444" />
			<rect x="18" y="13" width="2" height="2" fill="#ef4444" />
		{:else if artId === 'cancel-zombie-subs'}
			<!-- Coffee mug + green saved cash -->
			<rect width="32" height="24" fill="#dcfce7" />
			<rect x="6" y="9" width="10" height="10" fill="#ffffff" />
			<rect x="7" y="10" width="8" height="3" fill="#78350f" />
			<rect x="16" y="11" width="3" height="5" fill="#ffffff" />
			<rect x="16" y="12" width="2" height="3" fill="#dcfce7" />
			<rect x="20" y="7" width="8" height="10" fill="#16a34a" />
			<rect x="22" y="10" width="4" height="4" fill="#86efac" />
		{:else if artId === 'amber-glasses-pro'}
			<!-- Iconic Orange Amber Blue-Blocker Glasses -->
			<rect width="32" height="24" fill="#1e1b4b" />
			<rect x="3" y="8" width="11" height="8" fill="#111113" />
			<rect x="18" y="8" width="11" height="8" fill="#111113" />
			<rect x="14" y="10" width="4" height="2" fill="#111113" />
			<rect x="4" y="9" width="9" height="6" fill="#f97316" />
			<rect x="19" y="9" width="9" height="6" fill="#f97316" />
			<rect x="5" y="10" width="3" height="1" fill="#fde047" />
			<rect x="20" y="10" width="3" height="1" fill="#fde047" />
		{:else if artId === 'auraloop-ring'}
			<!-- Glowing Titanium Smart Ring -->
			<rect width="32" height="24" fill="#09090b" />
			<rect x="10" y="4" width="12" height="2" fill="#cbd5e1" />
			<rect x="8" y="6" width="3" height="12" fill="#94a3b8" />
			<rect x="21" y="6" width="3" height="12" fill="#cbd5e1" />
			<rect x="10" y="18" width="12" height="2" fill="#64748b" />
			<rect x="14" y="5" width="4" height="2" fill="#38bdf8" />
			<rect x="15" y="11" width="2" height="2" fill="#38bdf8" />
		{:else if artId === 'creatine-magnesium'}
			<!-- Plain minimalist white supplement tub + scoop -->
			<rect width="32" height="24" fill="#f1f5f9" />
			<rect x="9" y="4" width="14" height="3" fill="#18181b" />
			<rect x="8" y="7" width="16" height="13" fill="#ffffff" />
			<rect x="8" y="11" width="16" height="5" fill="#007aff" />
			<rect x="11" y="13" width="10" height="1" fill="#ffffff" />
		{:else if artId === 'cold-shower-protocol'}
			<!-- Shower head + icy blue droplets -->
			<rect width="32" height="24" fill="#0c4a6e" />
			<rect x="0" y="4" width="14" height="2" fill="#cbd5e1" />
			<rect x="12" y="5" width="6" height="3" fill="#e2e8f0" />
			<rect x="12" y="10" width="2" height="3" fill="#7dd3fc" />
			<rect x="16" y="11" width="2" height="3" fill="#bae6fd" />
			<rect x="20" y="10" width="2" height="3" fill="#38bdf8" />
			<rect x="10" y="16" width="2" height="3" fill="#38bdf8" />
			<rect x="15" y="17" width="2" height="3" fill="#7dd3fc" />
			<rect x="21" y="16" width="2" height="3" fill="#bae6fd" />
		{:else if artId === 'standing-desk-treadmill'}
			<!-- Desk + under-desk walking treadmill pad -->
			<rect width="32" height="24" fill="#e2e8f0" />
			<rect x="6" y="7" width="20" height="2" fill="#92400e" />
			<rect x="7" y="9" width="2" height="10" fill="#334155" />
			<rect x="23" y="9" width="2" height="10" fill="#334155" />
			<rect x="12" y="3" width="8" height="4" fill="#007aff" />
			<rect x="8" y="17" width="16" height="3" fill="#18181b" />
			<rect x="10" y="18" width="12" height="1" fill="#22c55e" />
		{:else if artId === 'ozempik-metabomist'}
			<!-- Neon Peptide Dropper / Spray Vial -->
			<rect width="32" height="24" fill="#fdf2f8" />
			<rect x="13" y="3" width="6" height="3" fill="#18181b" />
			<rect x="14" y="6" width="4" height="2" fill="#94a3b8" />
			<rect x="10" y="8" width="12" height="12" fill="#ec4899" />
			<rect x="11" y="11" width="10" height="6" fill="#ffffff" />
			<rect x="13" y="13" width="6" height="2" fill="#06b6d4" />
		{:else if artId === 'cgm-banana-panic'}
			<!-- White CGM Sensor Patch + Red Glucose Spike -->
			<rect width="32" height="24" fill="#faf5ff" />
			<rect x="5" y="7" width="10" height="10" fill="#ffffff" />
			<rect x="7" y="9" width="6" height="6" fill="#e2e8f0" />
			<rect x="9" y="11" width="2" height="2" fill="#007aff" />
			<!-- Panic Red Spike Graph -->
			<rect x="18" y="16" width="3" height="2" fill="#22c55e" />
			<rect x="21" y="11" width="2" height="6" fill="#f59e0b" />
			<rect x="23" y="5" width="2" height="7" fill="#ef4444" />
			<rect x="25" y="9" width="3" height="2" fill="#ef4444" />
		{:else if artId === 'looksmaxx-jaw-chisel'}
			<!-- Metallic Titanium Jaw Chew Block + Sparkles -->
			<rect width="32" height="24" fill="#18181b" />
			<rect x="9" y="7" width="14" height="10" fill="#94a3b8" />
			<rect x="10" y="8" width="12" height="3" fill="#e2e8f0" />
			<rect x="11" y="12" width="10" height="3" fill="#475569" />
			<rect x="5" y="5" width="2" height="2" fill="#38bdf8" />
			<rect x="25" y="6" width="2" height="2" fill="#fde047" />
			<rect x="24" y="17" width="2" height="2" fill="#38bdf8" />
		{:else if artId === 'heightmaxx-insoles'}
			<!-- Chunky Boost Insole + Up Arrows -->
			<rect width="32" height="24" fill="#fef3c7" />
			<rect x="5" y="14" width="20" height="5" fill="#18181b" />
			<rect x="6" y="12" width="14" height="3" fill="#007aff" />
			<rect x="7" y="10" width="8" height="2" fill="#60a5fa" />
			<rect x="24" y="5" width="2" height="6" fill="#16a34a" />
			<rect x="22" y="7" width="6" height="2" fill="#16a34a" />
		{:else if artId === 'mouth-tape-sealer'}
			<!-- Silver X Mouth Tape Strip -->
			<rect width="32" height="24" fill="#e0e7ff" />
			<rect x="7" y="7" width="18" height="10" fill="#f8fafc" />
			<rect x="9" y="9" width="14" height="6" fill="#cbd5e1" />
			<rect x="14" y="8" width="4" height="8" fill="#6366f1" />
			<rect x="11" y="11" width="10" height="2" fill="#6366f1" />
		{:else if artId === 'bryan-47-pill-stack'}
			<!-- Mountain of Colorful Longevity Pills -->
			<rect width="32" height="24" fill="#0f172a" />
			<rect x="5" y="14" width="6" height="6" fill="#38bdf8" />
			<rect x="12" y="14" width="6" height="6" fill="#ef4444" />
			<rect x="19" y="14" width="6" height="6" fill="#f59e0b" />
			<rect x="8" y="9" width="6" height="5" fill="#22c55e" />
			<rect x="16" y="9" width="6" height="5" fill="#a855f7" />
			<rect x="12" y="4" width="6" height="5" fill="#fde047" />
		{:else if artId === 'raw-ancestral-liver'}
			<!-- Ancestral Red Powder Tub + Flame -->
			<rect width="32" height="24" fill="#450a0a" />
			<rect x="9" y="4" width="14" height="3" fill="#18181b" />
			<rect x="8" y="7" width="16" height="13" fill="#b91c1c" />
			<rect x="10" y="10" width="12" height="7" fill="#fca5a5" />
			<rect x="14" y="11" width="4" height="5" fill="#7f1d1d" />
		{:else if artId === 'balcony-cryo-barrel'}
			<!-- Blue Inflatable Cryo Barrel + White Ice Cubes -->
			<rect width="32" height="24" fill="#e0f2fe" />
			<rect x="8" y="8" width="16" height="13" fill="#0284c7" />
			<rect x="7" y="7" width="18" height="3" fill="#38bdf8" />
			<rect x="10" y="4" width="4" height="4" fill="#ffffff" />
			<rect x="16" y="5" width="4" height="3" fill="#f0f9ff" />
			<rect x="20" y="3" width="3" height="4" fill="#ffffff" />
		{:else if artId === 'red-light-visor'}
			<!-- Glowing Crimson Cyber LED Face Mask -->
			<rect width="32" height="24" fill="#18080c" />
			<rect x="8" y="4" width="16" height="16" fill="#dc2626" />
			<rect x="10" y="6" width="12" height="12" fill="#f87171" />
			<rect x="11" y="9" width="4" height="2" fill="#18181b" />
			<rect x="17" y="9" width="4" height="2" fill="#18181b" />
			<rect x="13" y="14" width="6" height="2" fill="#fee2e2" />
		{:else if artId === 'detox-flat-tummy-tea'}
			<!-- Botanical Green Elixir Bottle -->
			<rect width="32" height="24" fill="#dcfce7" />
			<rect x="13" y="3" width="6" height="3" fill="#166534" />
			<rect x="10" y="6" width="12" height="14" fill="#22c55e" />
			<rect x="12" y="10" width="8" height="6" fill="#ffffff" />
			<rect x="14" y="12" width="4" height="2" fill="#15803d" />
		{:else if artId === 'paylater-wellness-pass'}
			<!-- Pastel-Pink VIP Split-in-4 Card -->
			<rect width="32" height="24" fill="#18181b" />
			<rect x="4" y="5" width="24" height="14" fill="#ffb3c7" />
			<rect x="6" y="8" width="5" height="4" fill="#fde047" />
			<rect x="14" y="9" width="11" height="2" fill="#111113" />
			<rect x="6" y="14" width="14" height="2" fill="#111113" />
		{:else if artId === 'cortisol-mushroom-latte'}
			<!-- Pixel Mushroom + Steaming Latte Cup -->
			<rect width="32" height="24" fill="#fef3c7" />
			<rect x="6" y="7" width="8" height="4" fill="#dc2626" />
			<rect x="8" y="8" width="2" height="1" fill="#ffffff" />
			<rect x="11" y="9" width="1" height="1" fill="#ffffff" />
			<rect x="8" y="11" width="4" height="7" fill="#fef08a" />
			<rect x="17" y="10" width="9" height="8" fill="#78350f" />
			<rect x="18" y="10" width="7" height="2" fill="#ffffff" />
			<rect x="26" y="12" width="2" height="4" fill="#78350f" />
		{:else}
			<!-- Generic Clean Product Box Fallback -->
			<rect width="32" height="24" fill="#e4e4ea" />
			<rect x="9" y="5" width="14" height="14" fill="#007aff" />
			<rect x="12" y="9" width="8" height="6" fill="#ffffff" />
		{/if}
	</svg>

	<!-- Tiny Corner Tag (AD / TIP / GEAR / 4X) -->
	<span
		class={cn(
			'metric-num absolute right-0.5 bottom-0.5 border border-border px-1 text-[8px] leading-tight uppercase',
			shownCategory === 'grift'
				? 'bg-[#ffb3c7] text-[#111113]'
				: shownCategory === 'fundamental'
					? 'bg-system-green text-white'
					: 'bg-card text-foreground'
		)}
	>
		{badgeText}
	</span>
</div>
