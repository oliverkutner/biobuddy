<script lang="ts">
	import type {
		Expression,
		HairColor,
		HairStyle,
		Outfit,
		SkinTone,
		StarterItemId
	} from '#lib/schemas/onboarding.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		kind: 'hair' | 'mood' | 'outfit' | 'gear';
		value: HairStyle | Expression | Outfit | StarterItemId;
		skinTone?: SkinTone;
		hairColor?: HairColor;
		class?: string;
	}

	let {
		kind,
		value,
		skinTone = 'warm',
		hairColor = 'espresso',
		class: className
	}: Props = $props();

	const SKIN_HEX: Record<SkinTone, string> = {
		porcelain: '#f7d6c3',
		warm: '#ebb78e',
		olive: '#cf9d72',
		caramel: '#a86c45',
		deep: '#6e422b'
	};

	const HAIR_HEX: Record<HairColor, string> = {
		espresso: '#231e1d',
		chestnut: '#5d371e',
		blonde: '#d6ae55',
		copper: '#b44a22',
		silver: '#9aa8ba'
	};

	const skin = $derived(SKIN_HEX[skinTone]);
	const hair = $derived(HAIR_HEX[hairColor]);
</script>

<svg
	viewBox="0 0 16 16"
	shape-rendering="crispEdges"
	aria-hidden="true"
	class={cn('size-10 shrink-0', className)}
>
	{#if kind === 'hair'}
		<!-- Pixel Head Base -->
		<rect x="4" y="5" width="8" height="8" fill={skin} />
		<rect x="5" y="13" width="6" height="1" fill={skin} />
		<!-- Eyes -->
		<rect x="6" y="8" width="1" height="2" fill="#111113" />
		<rect x="9" y="8" width="1" height="2" fill="#111113" />
		{#if value === 'buzz'}
			<rect x="4" y="3" width="8" height="3" fill={hair} />
			<rect x="3" y="4" width="1" height="3" fill={hair} />
			<rect x="12" y="4" width="1" height="3" fill={hair} />
		{:else if value === 'messy'}
			<rect x="3" y="3" width="10" height="3" fill={hair} />
			<rect x="4" y="2" width="4" height="1" fill={hair} />
			<rect x="9" y="2" width="3" height="1" fill={hair} />
			<rect x="3" y="6" width="2" height="2" fill={hair} />
			<rect x="11" y="6" width="2" height="1" fill={hair} />
		{:else if value === 'bob'}
			<rect x="3" y="3" width="10" height="3" fill={hair} />
			<rect x="2" y="4" width="2" height="9" fill={hair} />
			<rect x="12" y="4" width="2" height="9" fill={hair} />
			<rect x="4" y="2" width="8" height="1" fill={hair} />
		{:else if value === 'bun'}
			<rect x="6" y="0" width="4" height="3" fill={hair} />
			<rect x="4" y="3" width="8" height="3" fill={hair} />
			<rect x="3" y="4" width="1" height="3" fill={hair} />
			<rect x="12" y="4" width="1" height="3" fill={hair} />
		{:else}
			<!-- Curly Crown -->
			<rect x="3" y="2" width="10" height="4" fill={hair} />
			<rect x="5" y="1" width="6" height="1" fill={hair} />
			<rect x="2" y="3" width="2" height="5" fill={hair} />
			<rect x="12" y="3" width="2" height="5" fill={hair} />
			<rect x="4" y="5" width="2" height="1" fill={hair} />
			<rect x="10" y="5" width="2" height="1" fill={hair} />
		{/if}
	{:else if kind === 'mood'}
		<!-- Pixel Face Tile -->
		<rect x="3" y="2" width="10" height="11" fill={skin} />
		<rect x="4" y="13" width="8" height="1" fill={skin} />
		{#if value === 'optimistic'}
			<rect x="5" y="5" width="2" height="1" fill="#111113" />
			<rect x="9" y="5" width="2" height="1" fill="#111113" />
			<rect x="5" y="7" width="2" height="2" fill="#111113" />
			<rect x="9" y="7" width="2" height="2" fill="#111113" />
			<rect x="5" y="10" width="1" height="1" fill="#9f3f3a" />
			<rect x="6" y="11" width="4" height="1" fill="#9f3f3a" />
			<rect x="10" y="10" width="1" height="1" fill="#9f3f3a" />
		{:else if value === 'skeptical'}
			<rect x="5" y="6" width="2" height="1" fill="#111113" />
			<rect x="9" y="4" width="2" height="1" fill="#111113" />
			<rect x="5" y="7" width="2" height="2" fill="#111113" />
			<rect x="9" y="7" width="2" height="2" fill="#111113" />
			<rect x="6" y="11" width="3" height="1" fill="#9f3f3a" />
			<rect x="9" y="10" width="2" height="1" fill="#9f3f3a" />
		{:else if value === 'wired'}
			<rect x="5" y="4" width="2" height="1" fill="#111113" />
			<rect x="9" y="4" width="2" height="1" fill="#111113" />
			<rect x="4" y="6" width="3" height="3" fill="#ffffff" />
			<rect x="9" y="6" width="3" height="3" fill="#ffffff" />
			<rect x="5" y="7" width="1" height="1" fill="#111113" />
			<rect x="10" y="7" width="1" height="1" fill="#111113" />
			<rect x="6" y="10" width="4" height="2" fill="#9f3f3a" />
		{:else}
			<!-- Chill -->
			<rect x="5" y="6" width="2" height="1" fill="#111113" />
			<rect x="9" y="6" width="2" height="1" fill="#111113" />
			<rect x="5" y="8" width="2" height="1" fill="#111113" />
			<rect x="9" y="8" width="2" height="1" fill="#111113" />
			<rect x="6" y="11" width="4" height="1" fill="#9f3f3a" />
		{/if}
	{:else if kind === 'outfit'}
		{#if value === 'hoodie'}
			<rect x="4" y="3" width="8" height="10" fill="#445063" />
			<rect x="2" y="4" width="2" height="7" fill="#3e4a5c" />
			<rect x="12" y="4" width="2" height="7" fill="#3e4a5c" />
			<rect x="6" y="3" width="4" height="2" fill="#2a3342" />
			<rect x="6" y="5" width="1" height="4" fill="#e2e8f0" />
			<rect x="9" y="5" width="1" height="4" fill="#e2e8f0" />
			<rect x="5" y="10" width="6" height="2" fill="#333e4f" />
		{:else if value === 'athleisure'}
			<rect x="4" y="3" width="8" height="10" fill="#118a7e" />
			<rect x="2" y="4" width="2" height="7" fill="#0f7e73" />
			<rect x="12" y="4" width="2" height="7" fill="#0f7e73" />
			<rect x="7" y="3" width="2" height="5" fill="#5eead4" />
			<rect x="4" y="12" width="8" height="2" fill="#1e232c" />
		{:else if value === 'linen'}
			<rect x="4" y="3" width="8" height="10" fill="#e7dfd2" />
			<rect x="2" y="4" width="2" height="7" fill="#dfd5c6" />
			<rect x="12" y="4" width="2" height="7" fill="#dfd5c6" />
			<rect x="7" y="4" width="2" height="8" fill="#c9baa4" />
			<rect x="4" y="12" width="8" height="2" fill="#3f3a33" />
		{:else}
			<!-- Tech Vest -->
			<rect x="2" y="4" width="2" height="7" fill="#f1f5f9" />
			<rect x="12" y="4" width="2" height="7" fill="#f1f5f9" />
			<rect x="4" y="3" width="8" height="10" fill="#1e2531" />
			<rect x="7" y="3" width="2" height="10" fill="#94a3b8" />
			<rect x="9" y="5" width="2" height="1" fill="#007aff" />
		{/if}
	{:else}
		<!-- Starter Gear 16x16 Pixel Sprites -->
		{#if value === 'water-bottle'}
			<rect x="6" y="1" width="4" height="2" fill="#1e293b" />
			<rect x="5" y="3" width="6" height="11" fill="#007aff" />
			<rect x="6" y="4" width="2" height="8" fill="#7dd3fc" />
			<rect x="5" y="13" width="6" height="1" fill="#0055ba" />
		{:else if value === 'cheap-sneakers'}
			<rect x="3" y="6" width="5" height="5" fill="#188a3b" />
			<rect x="8" y="8" width="5" height="3" fill="#188a3b" />
			<rect x="6" y="7" width="2" height="1" fill="#ffffff" />
			<rect x="2" y="11" width="12" height="2" fill="#ffffff" />
			<rect x="2" y="13" width="12" height="1" fill="#18181b" />
		{:else if value === 'knockoff-glasses'}
			<rect x="1" y="6" width="6" height="5" fill="#451a03" />
			<rect x="9" y="6" width="6" height="5" fill="#451a03" />
			<rect x="2" y="7" width="4" height="3" fill="#f59e0b" />
			<rect x="10" y="7" width="4" height="3" fill="#f59e0b" />
			<rect x="7" y="7" width="2" height="1" fill="#451a03" />
		{:else}
			<!-- Sleep Notebook -->
			<rect x="3" y="2" width="10" height="12" fill="#18181b" />
			<rect x="4" y="3" width="8" height="10" fill="#ffffff" />
			<rect x="4" y="3" width="2" height="10" fill="#007aff" />
			<rect x="7" y="5" width="4" height="1" fill="#52525b" />
			<rect x="7" y="7" width="4" height="1" fill="#52525b" />
			<rect x="7" y="9" width="3" height="1" fill="#52525b" />
		{/if}
	{/if}
</svg>
