<script lang="ts">
	import type { VisualGearTag } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		id?: string;
		visualTag?: VisualGearTag;
		title?: string;
		class?: string;
	}

	let { id = '', visualTag, title = '', class: className = '' }: Props = $props();

	type ArtKind =
		| 'oats'
		| 'bowl'
		| 'ramen'
		| 'espresso'
		| 'sneakers'
		| 'glasses'
		| 'ring'
		| 'cryo'
		| 'redlight'
		| 'supps'
		| 'mattress'
		| 'airfryer'
		| 'poster-sleep'
		| 'poster-chart'
		| 'bedframe'
		| 'rug'
		| 'lamp'
		| 'monstera'
		| 'curtains'
		| 'neon'
		| 'cat'
		| 'bottle'
		| 'notebook'
		| 'code'
		| 'sprint'
		| 'shift'
		| 'clutter'
		| 'walk'
		| 'kettlebell'
		| 'generic';

	const kind = $derived.by((): ArtKind => {
		if (id === 'del-grocery-oats') return 'oats';
		if (id === 'del-salad-dash') return 'bowl';
		if (id === 'del-ramen-crate') return 'ramen';
		if (id === 'del-double-espresso') return 'espresso';
		if (id === 'gear-walking-shoes' || id === 'cheap-sneakers' || visualTag === 'walking_shoes')
			return 'sneakers';
		if (id === 'gear-amber-glasses' || id === 'knockoff-glasses' || visualTag === 'amber_glasses')
			return 'glasses';
		if (id === 'gear-smart-ring' || visualTag === 'smart_ring') return 'ring';
		if (id === 'gear-cryo-tub' || visualTag === 'ice_tub') return 'cryo';
		if (id === 'gear-red-light' || visualTag === 'red_light') return 'redlight';
		if (id === 'gear-supp-wall' || visualTag === 'supplement_clutter') return 'supps';
		if (id === 'upg-mattress-topper') return 'mattress';
		if (id === 'upg-air-fryer') return 'airfryer';
		if (id === 'upg-poster-sleep') return 'poster-sleep';
		if (id === 'upg-poster-compound') return 'poster-chart';
		if (id === 'upg-bedframe') return 'bedframe';
		if (id === 'upg-cozy-rug') return 'rug';
		if (id === 'upg-floor-lamp') return 'lamp';
		if (id === 'upg-monstera') return 'monstera';
		if (id === 'upg-blackout-curtains') return 'curtains';
		if (id === 'upg-neon-sign') return 'neon';
		if (id === 'upg-room-cat') return 'cat';
		if (id === 'water-bottle' || visualTag === 'water_bottle') return 'bottle';
		if (id === 'notebook' || visualTag === 'sleep_notebook') return 'notebook';
		if (id === 'micro-gig') return 'code';
		if (id === 'freelance-sprint') return 'sprint';
		if (id === 'overtime-shift') return 'shift';
		if (id === 'sell-clutter') return 'clutter';

		const lower = `${id} ${title}`.toLowerCase();
		if (lower.includes('water') || lower.includes('hydrat')) return 'bottle';
		if (lower.includes('sleep') || lower.includes('log') || lower.includes('journal')) return 'notebook';
		if (lower.includes('walk') || lower.includes('step') || lower.includes('sneaker')) return 'walk';
		if (lower.includes('coffee') || lower.includes('espresso') || lower.includes('caffeine'))
			return 'espresso';
		if (lower.includes('ramen') || lower.includes('noodle')) return 'ramen';
		if (lower.includes('salad') || lower.includes('meal') || lower.includes('bowl') || lower.includes('cook'))
			return 'bowl';
		if (lower.includes('oat') || lower.includes('grocer') || lower.includes('produce')) return 'oats';
		if (lower.includes('ring') || lower.includes('watch') || lower.includes('track')) return 'ring';
		if (lower.includes('cold') || lower.includes('ice') || lower.includes('cryo')) return 'cryo';
		if (lower.includes('red') || lower.includes('laser') || lower.includes('led')) return 'redlight';
		if (lower.includes('glass') || lower.includes('amber') || lower.includes('blue')) return 'glasses';
		if (lower.includes('powder') || lower.includes('supp') || lower.includes('pill') || lower.includes('vitamin'))
			return 'supps';
		if (lower.includes('gym') || lower.includes('lift') || lower.includes('strength')) return 'kettlebell';
		if (lower.includes('cat') || lower.includes('mochi')) return 'cat';
		return 'generic';
	});
</script>

<div
	class={cn(
		'pixel-panel flex size-11 shrink-0 items-center justify-center overflow-hidden bg-secondary p-1',
		className
	)}
	aria-hidden="true"
>
	<svg viewBox="0 0 16 16" class="size-full" shape-rendering="crispEdges">
		{#if kind === 'oats'}
			<!-- Brown Paper Grocery Bag + Leafy Greens + Carrot -->
			<rect x="4" y="3" width="3" height="4" fill="#22c55e" />
			<rect x="3" y="4" width="2" height="2" fill="#4ade80" />
			<rect x="9" y="2" width="2" height="5" fill="#f97316" />
			<rect x="9" y="1" width="2" height="1" fill="#22c55e" />
			<rect x="3" y="6" width="10" height="8" fill="#c28e5c" />
			<rect x="3" y="6" width="10" height="2" fill="#d9a977" />
			<rect x="5" y="9" width="6" height="3" fill="#fef3c7" />
			<rect x="6" y="10" width="4" height="1" fill="#92400e" />
		{:else if kind === 'bowl'}
			<!-- Artisanal Grain & Avocado Bowl -->
			<rect x="3" y="5" width="4" height="3" fill="#22c55e" />
			<rect x="7" y="4" width="4" height="4" fill="#fb7185" />
			<rect x="10" y="5" width="3" height="3" fill="#fde047" />
			<rect x="5" y="6" width="3" height="2" fill="#4ade80" />
			<rect x="2" y="8" width="12" height="3" fill="#f8fafc" />
			<rect x="3" y="11" width="10" height="2" fill="#cbd5e1" />
			<rect x="5" y="13" width="6" height="1" fill="#94a3b8" />
		{:else if kind === 'ramen'}
			<!-- 3 AM Ramen Cup + Neon Energy Can -->
			<rect x="2" y="2" width="1" height="2" fill="#e2e8f0" />
			<rect x="5" y="1" width="1" height="3" fill="#e2e8f0" />
			<rect x="1" y="5" width="8" height="2" fill="#facc15" />
			<rect x="2" y="7" width="6" height="7" fill="#ef4444" />
			<rect x="2" y="9" width="6" height="2" fill="#ffffff" />
			<!-- Neon Energy Can -->
			<rect x="10" y="5" width="5" height="9" fill="#0f172a" />
			<rect x="11" y="4" width="3" height="1" fill="#94a3b8" />
			<rect x="11" y="7" width="3" height="4" fill="#22d3ee" />
			<rect x="12" y="8" width="1" height="2" fill="#a3e635" />
		{:else if kind === 'espresso'}
			<!-- Double Espresso Cup + Lightning Steam -->
			<rect x="6" y="1" width="2" height="2" fill="#facc15" />
			<rect x="7" y="3" width="2" height="2" fill="#f59e0b" />
			<rect x="3" y="6" width="8" height="7" fill="#f8fafc" />
			<rect x="4" y="7" width="6" height="2" fill="#451a03" />
			<rect x="11" y="7" width="2" height="4" fill="#cbd5e1" />
			<rect x="11" y="8" width="1" height="2" fill="#18181b" />
			<rect x="2" y="13" width="10" height="1" fill="#94a3b8" />
		{:else if kind === 'sneakers' || kind === 'walk'}
			<!-- Fresh Walking Sneakers -->
			<rect x="3" y="4" width="4" height="5" fill="#3b82f6" />
			<rect x="4" y="6" width="6" height="4" fill="#2563eb" />
			<rect x="8" y="8" width="5" height="3" fill="#60a5fa" />
			<rect x="6" y="7" width="2" height="1" fill="#ffffff" />
			<rect x="8" y="8" width="2" height="1" fill="#ffffff" />
			<rect x="2" y="10" width="12" height="3" fill="#f8fafc" />
			<rect x="2" y="12" width="12" height="1" fill="#94a3b8" />
		{:else if kind === 'glasses'}
			<!-- Amber Blue-Blocker Shades -->
			<rect x="1" y="6" width="14" height="1" fill="#18181b" />
			<rect x="1" y="6" width="6" height="5" fill="#18181b" />
			<rect x="9" y="6" width="6" height="5" fill="#18181b" />
			<rect x="2" y="7" width="4" height="3" fill="#f59e0b" />
			<rect x="10" y="7" width="4" height="3" fill="#f59e0b" />
			<rect x="2" y="7" width="2" height="1" fill="#fde68a" />
			<rect x="10" y="7" width="2" height="1" fill="#fde68a" />
			<rect x="7" y="7" width="2" height="1" fill="#18181b" />
		{:else if kind === 'ring'}
			<!-- AuraLoop Glowing Smart Ring -->
			<rect x="4" y="3" width="8" height="2" fill="#cbd5e1" />
			<rect x="3" y="5" width="2" height="6" fill="#94a3b8" />
			<rect x="11" y="5" width="2" height="6" fill="#94a3b8" />
			<rect x="4" y="11" width="8" height="2" fill="#64748b" />
			<rect x="6" y="3" width="4" height="2" fill="#38bdf8" />
			<rect x="7" y="2" width="2" height="1" fill="#007aff" />
			<rect x="7" y="11" width="2" height="1" fill="#22c55e" />
		{:else if kind === 'cryo'}
			<!-- Indoor Cryo-Plunge Ice Barrel -->
			<rect x="4" y="2" width="8" height="3" fill="#bae6fd" />
			<rect x="5" y="3" width="2" height="1" fill="#ffffff" />
			<rect x="9" y="3" width="2" height="1" fill="#ffffff" />
			<rect x="3" y="5" width="10" height="9" fill="#0ea5e9" />
			<rect x="3" y="7" width="10" height="1" fill="#1e293b" />
			<rect x="3" y="11" width="10" height="1" fill="#1e293b" />
			<rect x="5" y="5" width="2" height="9" fill="#38bdf8" opacity="0.6" />
		{:else if kind === 'redlight'}
			<!-- PhotonGlow Red LED Therapy Visor -->
			<rect x="2" y="4" width="12" height="8" fill="#18181b" />
			<rect x="3" y="5" width="10" height="6" fill="#dc2626" />
			<rect x="4" y="6" width="2" height="2" fill="#fca5a5" />
			<rect x="7" y="6" width="2" height="2" fill="#fca5a5" />
			<rect x="10" y="6" width="2" height="2" fill="#fca5a5" />
			<rect x="5" y="9" width="6" height="1" fill="#f87171" />
		{:else if kind === 'supps'}
			<!-- Neon Influencer Supplement Tubs -->
			<rect x="2" y="4" width="6" height="2" fill="#18181b" />
			<rect x="2" y="6" width="6" height="8" fill="#a855f7" />
			<rect x="3" y="8" width="4" height="3" fill="#f8fafc" />
			<rect x="9" y="6" width="5" height="2" fill="#18181b" />
			<rect x="9" y="8" width="5" height="6" fill="#22c55e" />
			<rect x="10" y="10" width="3" height="2" fill="#fef08a" />
		{:else if kind === 'mattress'}
			<!-- Memory Foam Mattress Topper -->
			<rect x="2" y="6" width="12" height="4" fill="#f8fafc" />
			<rect x="3" y="5" width="4" height="2" fill="#e2e8f0" />
			<rect x="2" y="10" width="12" height="2" fill="#93c5fd" />
			<rect x="4" y="7" width="1" height="1" fill="#cbd5e1" />
			<rect x="8" y="7" width="1" height="1" fill="#cbd5e1" />
			<rect x="11" y="7" width="1" height="1" fill="#cbd5e1" />
		{:else if kind === 'airfryer'}
			<!-- Countertop Air Fryer -->
			<rect x="4" y="2" width="8" height="12" fill="#334155" />
			<rect x="5" y="3" width="6" height="3" fill="#0f172a" />
			<rect x="6" y="4" width="2" height="1" fill="#38bdf8" />
			<rect x="9" y="4" width="1" height="1" fill="#22c55e" />
			<rect x="5" y="8" width="6" height="5" fill="#1e293b" />
			<rect x="7" y="9" width="2" height="3" fill="#94a3b8" />
		{:else if kind === 'poster-sleep'}
			<!-- SLEEP > GRIND Wall Poster -->
			<rect x="3" y="1" width="10" height="14" fill="#18181b" />
			<rect x="4" y="2" width="8" height="12" fill="#1e3a8a" />
			<rect x="6" y="4" width="4" height="4" fill="#fde047" />
			<rect x="8" y="4" width="2" height="3" fill="#1e3a8a" />
			<rect x="5" y="10" width="6" height="1" fill="#ffffff" />
			<rect x="6" y="12" width="4" height="1" fill="#93c5fd" />
		{:else if kind === 'poster-chart'}
			<!-- COMPOUNDING Chart Poster -->
			<rect x="3" y="1" width="10" height="14" fill="#18181b" />
			<rect x="4" y="2" width="8" height="12" fill="#f8fafc" />
			<rect x="5" y="10" width="2" height="2" fill="#22c55e" />
			<rect x="7" y="8" width="2" height="4" fill="#22c55e" />
			<rect x="9" y="4" width="2" height="8" fill="#007aff" />
		{:else if kind === 'bedframe'}
			<!-- Solid Oak Bedframe -->
			<rect x="2" y="3" width="2" height="11" fill="#92400e" />
			<rect x="12" y="7" width="2" height="7" fill="#92400e" />
			<rect x="4" y="5" width="4" height="3" fill="#ffffff" />
			<rect x="4" y="7" width="8" height="4" fill="#3b82f6" />
			<rect x="2" y="10" width="12" height="2" fill="#b45309" />
		{:else if kind === 'rug'}
			<!-- Monochrome Pixel Rug -->
			<rect x="1" y="4" width="14" height="8" fill="#18181b" />
			<rect x="2" y="5" width="12" height="6" fill="#f8fafc" />
			<rect x="4" y="6" width="8" height="4" fill="#007aff" />
			<rect x="6" y="7" width="4" height="2" fill="#f8fafc" />
		{:else if kind === 'lamp'}
			<!-- Warm Arc Floor Lamp -->
			<rect x="4" y="13" width="5" height="2" fill="#334155" />
			<rect x="6" y="4" width="1" height="9" fill="#64748b" />
			<rect x="6" y="3" width="5" height="1" fill="#64748b" />
			<rect x="9" y="4" width="4" height="3" fill="#f59e0b" />
			<rect x="10" y="7" width="2" height="2" fill="#fef08a" opacity="0.85" />
		{:else if kind === 'monstera'}
			<!-- Giant Monstera -->
			<rect x="5" y="11" width="6" height="4" fill="#c2410c" />
			<rect x="7" y="7" width="2" height="4" fill="#166534" />
			<rect x="2" y="4" width="5" height="4" fill="#22c55e" />
			<rect x="9" y="2" width="5" height="5" fill="#16a34a" />
			<rect x="5" y="1" width="4" height="4" fill="#4ade80" />
			<rect x="4" y="5" width="1" height="1" fill="#14532d" />
			<rect x="11" y="4" width="1" height="1" fill="#14532d" />
		{:else if kind === 'curtains'}
			<!-- Blackout Curtains -->
			<rect x="1" y="2" width="14" height="1" fill="#475569" />
			<rect x="5" y="3" width="6" height="11" fill="#fde68a" />
			<rect x="2" y="3" width="4" height="12" fill="#1e1b4b" />
			<rect x="10" y="3" width="4" height="12" fill="#1e1b4b" />
			<rect x="3" y="3" width="1" height="12" fill="#312e81" />
			<rect x="12" y="3" width="1" height="12" fill="#312e81" />
		{:else if kind === 'neon'}
			<!-- TOUCH GRASS Neon -->
			<rect x="1" y="4" width="14" height="8" fill="#18181b" />
			<rect x="2" y="5" width="12" height="1" fill="#f0abfc" />
			<rect x="2" y="10" width="12" height="1" fill="#f0abfc" />
			<rect x="3" y="7" width="3" height="2" fill="#4ade80" />
			<rect x="7" y="7" width="2" height="2" fill="#4ade80" />
			<rect x="10" y="7" width="3" height="2" fill="#4ade80" />
		{:else if kind === 'cat'}
			<!-- Cute Pixel Cat Mochi -->
			<rect x="3" y="3" width="2" height="3" fill="#f8fafc" />
			<rect x="11" y="3" width="2" height="3" fill="#f8fafc" />
			<rect x="3" y="5" width="10" height="8" fill="#f8fafc" />
			<rect x="3" y="5" width="4" height="3" fill="#f97316" />
			<rect x="10" y="5" width="3" height="4" fill="#334155" />
			<rect x="5" y="8" width="1" height="2" fill="#111113" />
			<rect x="10" y="8" width="1" height="2" fill="#111113" />
			<rect x="7" y="10" width="2" height="1" fill="#fb7185" />
		{:else if kind === 'bottle'}
			<!-- Dented Tap-Water Bottle -->
			<rect x="6" y="1" width="4" height="2" fill="#1e293b" />
			<rect x="5" y="3" width="6" height="2" fill="#94a3b8" />
			<rect x="4" y="5" width="8" height="9" fill="#38bdf8" />
			<rect x="5" y="6" width="2" height="7" fill="#bae6fd" />
			<rect x="10" y="9" width="2" height="2" fill="#0284c7" />
		{:else if kind === 'notebook'}
			<!-- Dollar-Store Sleep Log Notebook -->
			<rect x="3" y="2" width="10" height="12" fill="#1e293b" />
			<rect x="4" y="2" width="8" height="12" fill="#f8fafc" />
			<rect x="3" y="2" width="2" height="12" fill="#007aff" />
			<rect x="6" y="4" width="5" height="2" fill="#fde047" />
			<rect x="6" y="8" width="5" height="1" fill="#94a3b8" />
			<rect x="6" y="10" width="4" height="1" fill="#94a3b8" />
		{:else if kind === 'code'}
			<!-- Quick Bug Fix Laptop -->
			<rect x="2" y="3" width="12" height="8" fill="#1e293b" />
			<rect x="3" y="4" width="10" height="6" fill="#0f172a" />
			<rect x="4" y="5" width="4" height="1" fill="#22c55e" />
			<rect x="4" y="7" width="6" height="1" fill="#38bdf8" />
			<rect x="1" y="11" width="14" height="2" fill="#94a3b8" />
		{:else if kind === 'sprint'}
			<!-- Freelance Client Sprint Rocket/Briefcase -->
			<rect x="5" y="3" width="6" height="2" fill="#475569" />
			<rect x="2" y="5" width="12" height="8" fill="#007aff" />
			<rect x="2" y="8" width="12" height="1" fill="#1d4ed8" />
			<rect x="7" y="7" width="2" height="3" fill="#fde047" />
		{:else if kind === 'shift'}
			<!-- Overtime Shift Clock & Coins -->
			<rect x="3" y="3" width="10" height="10" fill="#f59e0b" />
			<rect x="4" y="4" width="8" height="8" fill="#fef3c7" />
			<rect x="7" y="5" width="1" height="4" fill="#18181b" />
			<rect x="7" y="8" width="3" height="1" fill="#18181b" />
		{:else if kind === 'clutter'}
			<!-- Sell Old Clutter Box + Price Tag -->
			<rect x="2" y="5" width="10" height="8" fill="#c28e5c" />
			<rect x="2" y="5" width="10" height="2" fill="#d9a977" />
			<rect x="10" y="3" width="4" height="4" fill="#22c55e" />
			<rect x="11" y="4" width="2" height="2" fill="#ffffff" />
		{:else if kind === 'kettlebell'}
			<!-- Cast-Iron Kettlebell -->
			<rect x="5" y="2" width="6" height="2" fill="#475569" />
			<rect x="5" y="4" width="1" height="2" fill="#475569" />
			<rect x="10" y="4" width="1" height="2" fill="#475569" />
			<rect x="4" y="6" width="8" height="7" fill="#1e293b" />
			<rect x="5" y="7" width="2" height="2" fill="#64748b" />
		{:else}
			<!-- Generic Protocol / Biohack Star Badge -->
			<rect x="3" y="3" width="10" height="10" fill="#007aff" />
			<rect x="5" y="5" width="6" height="6" fill="#ffffff" />
			<rect x="7" y="6" width="2" height="4" fill="#007aff" />
			<rect x="6" y="7" width="4" height="2" fill="#007aff" />
		{/if}
	</svg>
</div>
