<script lang="ts">
	import { HAIR_COLORS, mixHex, PANTS, SHOES, TOPS } from '#lib/avatar/wardrobe.js';
	import type {
		Expression,
		HairColor,
		HairStyle,
		Outfit,
		Pants,
		Shoes,
		SkinTone,
		StarterItemId
	} from '#lib/schemas/onboarding.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		skinTone?: SkinTone;
		hairColor?: HairColor;
		class?: string;
	} & (
		| { kind: 'hair'; value: HairStyle }
		| { kind: 'mood'; value: Expression }
		| { kind: 'top'; value: Outfit }
		| { kind: 'pants'; value: Pants }
		| { kind: 'shoes'; value: Shoes }
		| { kind: 'gear'; value: StarterItemId }
	);

	const props: Props = $props();
	// Read kind/value through `props` so TypeScript keeps them paired (narrowing)
	const kind = $derived(props.kind);
	const value = $derived(props.value);
	const skinTone = $derived(props.skinTone ?? 'warm');
	const hairColor = $derived(props.hairColor ?? 'espresso');
	const className = $derived(props.class);

	const SKIN_HEX: Record<SkinTone, string> = {
		porcelain: '#f7d6c3',
		warm: '#ebb78e',
		olive: '#cf9d72',
		caramel: '#a86c45',
		deep: '#6e422b'
	};

	/** [x, y, w, h, color role]: roles resolve to the item's real colors below */
	type Px = [number, number, number, number, string];

	const HAIR_PX: Record<HairStyle, Px[]> = {
		buzz: [[4, 3, 8, 3, 'h'], [3, 4, 1, 3, 'h'], [12, 4, 1, 3, 'h']],
		crew: [[4, 3, 8, 3, 'h'], [5, 2, 6, 1, 'h'], [3, 4, 1, 3, 'h'], [12, 4, 1, 3, 'h'], [5, 6, 3, 1, 'h']],
		messy: [[3, 3, 10, 3, 'h'], [4, 2, 4, 1, 'h'], [9, 2, 3, 1, 'h'], [3, 6, 2, 2, 'h'], [11, 6, 2, 1, 'h']],
		sidepart: [[3, 3, 10, 2, 'h'], [4, 2, 8, 1, 'h'], [3, 5, 6, 1, 'h'], [3, 4, 1, 4, 'h'], [12, 4, 1, 3, 'h'], [9, 3, 1, 1, 's']],
		quiff: [[4, 3, 8, 3, 'h'], [5, 1, 7, 2, 'h'], [8, 0, 4, 1, 'h'], [3, 4, 1, 3, 'h'], [12, 4, 1, 3, 'h']],
		mohawk: [[4, 4, 8, 2, 'f'], [3, 5, 1, 2, 'f'], [12, 5, 1, 2, 'f'], [7, 0, 2, 5, 'h']],
		bob: [[3, 3, 10, 3, 'h'], [4, 2, 8, 1, 'h'], [2, 4, 2, 9, 'h'], [12, 4, 2, 9, 'h']],
		long: [[3, 3, 10, 3, 'h'], [4, 2, 8, 1, 'h'], [2, 4, 2, 12, 'h'], [12, 4, 2, 12, 'h']],
		ponytail: [[4, 3, 8, 3, 'h'], [3, 4, 1, 3, 'h'], [12, 4, 1, 3, 'h'], [13, 5, 2, 1, 'd'], [13, 6, 2, 7, 'h']],
		bun: [[6, 0, 4, 3, 'h'], [4, 3, 8, 3, 'h'], [3, 4, 1, 3, 'h'], [12, 4, 1, 3, 'h']],
		curly: [[3, 2, 10, 4, 'h'], [5, 1, 6, 1, 'h'], [2, 3, 2, 5, 'h'], [12, 3, 2, 5, 'h'], [4, 5, 2, 1, 'h'], [10, 5, 2, 1, 'h']],
		afro: [[2, 1, 12, 5, 'h'], [3, 0, 10, 1, 'h'], [1, 2, 2, 8, 'h'], [13, 2, 2, 8, 'h']],
		bald: [[5, 6, 2, 1, 'w']]
	};

	const TOP_DETAIL_PX: Record<Outfit, Px[]> = {
		hoodie: [[6, 3, 4, 2, 'd'], [6, 5, 1, 4, 'a'], [9, 5, 1, 4, 'a']],
		tee: [[6, 3, 4, 1, 's'], [7, 6, 2, 2, 'a']],
		athleisure: [[7, 3, 2, 5, 'a']],
		linen: [[7, 4, 2, 8, 'a']],
		techvest: [[7, 3, 2, 10, 'g'], [9, 5, 2, 1, 'a']],
		turtleneck: [[5, 1, 6, 2, 't']],
		blazer: [[7, 3, 2, 10, 'w'], [6, 3, 1, 4, 'a'], [9, 3, 1, 4, 'a']],
		flannel: [[4, 6, 8, 1, 'a'], [4, 10, 8, 1, 'a'], [6, 3, 1, 10, 'a'], [9, 3, 1, 10, 'a']],
		puffer: [[3, 5, 10, 1, 'a'], [3, 8, 10, 1, 'a'], [3, 11, 10, 1, 'a']],
		tank: [[6, 3, 4, 2, 's']]
	};

	const PANTS_DETAIL_PX: Record<Pants, Px[]> = {
		joggers: [[4, 13, 3, 1, 'a'], [9, 13, 3, 1, 'a']],
		jeans: [[4, 13, 3, 1, 'a'], [9, 13, 3, 1, 'a'], [5, 3, 1, 1, 'a']],
		chinos: [[7, 2, 2, 1, 'a']],
		shorts: [],
		cargo: [[4, 7, 2, 2, 'a'], [10, 7, 2, 2, 'a']],
		leggings: [],
		trousers: [[5, 4, 1, 10, 'a'], [10, 4, 1, 10, 'a']],
		skirt: []
	};

	const skin = $derived(SKIN_HEX[skinTone]);
	const hair = $derived(HAIR_COLORS[hairColor].hex);

	function color(role: string, palette: Record<string, string>): string {
		return palette[role] ?? role;
	}

	const sprite = $derived.by((): Px[] => {
		const p = props;
		if (p.kind === 'hair') {
			const head: Px[] = [
				[4, 5, 8, 8, 's'],
				[5, 13, 6, 1, 's'],
				[6, 8, 1, 2, 'k'],
				[9, 8, 1, 2, 'k']
			];
			return [...head, ...HAIR_PX[p.value]];
		}
		if (p.kind === 'top') {
			const t = TOPS[p.value];
			const wide = t.bulk > 1.05;
			const base: Px[] = [[wide ? 3 : 4, 3, wide ? 10 : 8, 10, 't']];
			if (t.sleeves === 'long') base.push([2, 4, 2, 7, 'l'], [12, 4, 2, 7, 'l']);
			else if (t.sleeves === 'short') base.push([2, 4, 2, 3, 'l'], [12, 4, 2, 3, 'l'], [2, 7, 2, 4, 's'], [12, 7, 2, 4, 's']);
			else base.push([2, 4, 2, 7, 's'], [12, 4, 2, 7, 's']);
			return [...base, ...TOP_DETAIL_PX[p.value]];
		}
		if (p.kind === 'pants') {
			const fit = PANTS[p.value].fit;
			if (fit === 'skirt') {
				return [
					[4, 2, 8, 2, 'p'],
					[3, 4, 10, 2, 'p'],
					[2, 6, 12, 3, 'p'],
					[5, 9, 2, 5, 's'],
					[9, 9, 2, 5, 's']
				];
			}
			const legW = fit === 'tight' ? 2 : 3;
			const legH = fit === 'shorts' ? 4 : 10;
			const px: Px[] = [
				[4, 2, 8, 2, 'p'],
				[fit === 'tight' ? 5 : 4, 4, legW, legH, 'p'],
				[9, 4, legW, legH, 'p']
			];
			if (fit === 'shorts') px.push([5, 8, 2, 6, 's'], [9, 8, 2, 6, 's']);
			return [...px, ...PANTS_DETAIL_PX[p.value]];
		}
		if (p.kind === 'shoes') {
			const k = SHOES[p.value].kind;
			if (k === 'high') return [[4, 3, 7, 9, 'c'], [11, 8, 3, 4, 'c'], [3, 12, 12, 2, 'o']];
			if (k === 'flat') return [[3, 9, 10, 3, 'c'], [5, 8, 6, 1, 'c'], [2, 12, 12, 1, 'o']];
			if (k === 'slide') return [[4, 3, 5, 8, 'w'], [3, 9, 9, 2, 'c'], [2, 11, 12, 2, 'o']];
			if (k === 'toe')
				return [[3, 8, 10, 4, 'c'], [11, 7, 1, 1, 'c'], [13, 8, 1, 1, 'c'], [13, 10, 2, 2, 'c'], [2, 12, 13, 1, 'o']];
			return [[3, 7, 9, 5, 'c'], [12, 9, 2, 3, 'c'], [5, 8, 3, 1, 'w'], [2, 12, 12, 2, 'o']];
		}
		return [];
	});

	const palette = $derived.by((): Record<string, string> => {
		const p = props;
		const base = { s: skin, k: '#111113', w: '#f8fafc', d: '#1f2733', g: '#94a3b8', h: hair };
		if (p.kind === 'hair') return { ...base, f: mixHex(hair, skin, 0.55) };
		if (p.kind === 'top') {
			const t = TOPS[p.value];
			return { ...base, t: t.top, l: t.sleeve, a: t.accent };
		}
		if (p.kind === 'pants') return { ...base, p: PANTS[p.value].color, a: PANTS[p.value].accent };
		if (p.kind === 'shoes') return { ...base, c: SHOES[p.value].color, o: SHOES[p.value].sole };
		return base;
	});
</script>

<svg
	viewBox="0 0 16 16"
	shape-rendering="crispEdges"
	aria-hidden="true"
	class={cn('size-10 shrink-0', className)}
>
	{#if kind === 'mood'}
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
	{:else if kind === 'gear'}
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
	{:else}
		{#if kind !== 'hair'}
			<!-- Light tile so dark clothes (black leggings, navy joggers) stay visible on dark buttons -->
			<rect x="0" y="0" width="16" height="16" fill="#cbd5e1" opacity="0.28" />
		{/if}
		{#each sprite as [x, y, w, h, role], i (i)}
			<rect {x} {y} width={w} height={h} fill={color(role, palette)} />
		{/each}
	{/if}
</svg>
