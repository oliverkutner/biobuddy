<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import type { PixelIconName } from '#lib/pixel-icons.js';
	import type { PlatformSource } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		platform: PlatformSource;
		handle: string;
		class?: string;
	}

	let { platform, handle, class: className }: Props = $props();

	interface FaceSpec {
		bg: string;
		skin: string;
		hair: string;
		shirt: string;
		hairStyle: 'short' | 'long' | 'spiky' | 'bald' | 'bob';
		accessory?: 'shades' | 'glasses' | 'headphones' | 'beard' | 'headband' | 'tape';
		smile: 'grin' | 'smug' | 'neutral';
	}

	const NAMED_FACES: Record<string, FaceSpec> = {
		'@DrPodcastBroClipz': {
			bg: '#dbeafe',
			skin: '#ebb78e',
			hair: '#3b2416',
			shirt: '#18181b',
			hairStyle: 'short',
			accessory: 'headphones',
			smile: 'smug'
		},
		'@DopamineMonk99': {
			bg: '#e0e7ff',
			skin: '#f7d6c3',
			hair: '#52525b',
			shirt: '#334155',
			hairStyle: 'bald',
			smile: 'neutral'
		},
		'@DeskZenFounder': {
			bg: '#fce7f3',
			skin: '#cf9d72',
			hair: '#231e1d',
			shirt: '#0f172a',
			hairStyle: 'short',
			accessory: 'glasses',
			smile: 'grin'
		},
		'@NasalOracle': {
			bg: '#ede9fe',
			skin: '#ebb78e',
			hair: '#b44a22',
			shirt: '#581c87',
			hairStyle: 'long',
			accessory: 'tape',
			smile: 'neutral'
		},
		'@ImmortalBillionaireOS': {
			bg: '#e2e8f0',
			skin: '#fde8dc',
			hair: '#a16207',
			shirt: '#09090b',
			hairStyle: 'short',
			smile: 'neutral'
		},
		'@PrimalLiverDuke': {
			bg: '#ffedd5',
			skin: '#d99666',
			hair: '#451a03',
			shirt: '#991b1b',
			hairStyle: 'spiky',
			accessory: 'beard',
			smile: 'grin'
		},
		'@SubZeroFounders': {
			bg: '#cffafe',
			skin: '#f7d6c3',
			hair: '#d6ae55',
			shirt: '#0284c7',
			hairStyle: 'spiky',
			accessory: 'shades',
			smile: 'smug'
		},
		'@LooksMaxxLab': {
			bg: '#f1f5f9',
			skin: '#ebb78e',
			hair: '#1e293b',
			shirt: '#18181b',
			hairStyle: 'spiky',
			accessory: 'shades',
			smile: 'smug'
		},
		'@HeightMaxxProtocol': {
			bg: '#fef3c7',
			skin: '#a86c45',
			hair: '#1f1614',
			shirt: '#2563eb',
			hairStyle: 'short',
			accessory: 'headband',
			smile: 'grin'
		},
		'@GlowClinicTeleMed': {
			bg: '#fce7f3',
			skin: '#f7d6c3',
			hair: '#b44a22',
			shirt: '#db2777',
			hairStyle: 'bob',
			accessory: 'glasses',
			smile: 'grin'
		},
		'@SkinnyBotanicalsCo': {
			bg: '#dcfce7',
			skin: '#cf9d72',
			hair: '#3f2314',
			shirt: '#15803d',
			hairStyle: 'long',
			smile: 'grin'
		},
		'@MitoGlowClinic': {
			bg: '#fee2e2',
			skin: '#f7d6c3',
			hair: '#9aa8ba',
			shirt: '#dc2626',
			hairStyle: 'bob',
			accessory: 'shades',
			smile: 'smug'
		},
		'@ShroomFoamHaus': {
			bg: '#fef9c3',
			skin: '#a86c45',
			hair: '#231e1d',
			shirt: '#78350f',
			hairStyle: 'long',
			accessory: 'headband',
			smile: 'grin'
		},
		'@AuraLoopOfficial': {
			bg: '#dbeafe',
			skin: '#ebb78e',
			hair: '#5d371e',
			shirt: '#1e3a8a',
			hairStyle: 'bob',
			smile: 'smug'
		},
		'@EvidenceIshLab': {
			bg: '#e0f2fe',
			skin: '#6e422b',
			hair: '#18181b',
			shirt: '#0f766e',
			hairStyle: 'short',
			accessory: 'glasses',
			smile: 'neutral'
		},
		'@SpikeWatchBio': {
			bg: '#f3e8ff',
			skin: '#f7d6c3',
			hair: '#231e1d',
			shirt: '#4c1d95',
			hairStyle: 'short',
			accessory: 'glasses',
			smile: 'smug'
		},
		'Boring Doctor Newsletter': {
			bg: '#dcfce7',
			skin: '#cf9d72',
			hair: '#9aa8ba',
			shirt: '#ffffff',
			hairStyle: 'short',
			accessory: 'glasses',
			smile: 'grin'
		},
		'Quiet Strength Lab': {
			bg: '#dcfce7',
			skin: '#6e422b',
			hair: '#18181b',
			shirt: '#166534',
			hairStyle: 'bald',
			accessory: 'headband',
			smile: 'grin'
		}
	};

	function hashStr(str: string): number {
		let h = 2166136261;
		for (let i = 0; i < str.length; i++) {
			h ^= str.charCodeAt(i);
			h = Math.imul(h, 16777619);
		}
		return h >>> 0;
	}

	const isPersonSender = $derived(
		handle.startsWith('@') || handle in NAMED_FACES
	);

	const face = $derived.by<FaceSpec | null>(() => {
		if (!isPersonSender) return null;
		const preset = NAMED_FACES[handle];
		if (preset) return preset;
		const h = hashStr(handle);
		const skins = ['#f7d6c3', '#ebb78e', '#cf9d72', '#a86c45', '#6e422b'];
		const hairs = ['#231e1d', '#5d371e', '#d6ae55', '#b44a22', '#9aa8ba'];
		const bgs = ['#dbeafe', '#fce7f3', '#dcfce7', '#fef3c7', '#e0e7ff'];
		const shirts = ['#18181b', '#007aff', '#15803d', '#991b1b', '#4338ca'];
		const styles: FaceSpec['hairStyle'][] = ['short', 'long', 'spiky', 'bald', 'bob'];
		const accs: FaceSpec['accessory'][] = [undefined, 'glasses', 'shades', 'headphones', 'beard'];
		return {
			bg: bgs[h % bgs.length],
			skin: skins[(h >>> 3) % skins.length],
			hair: hairs[(h >>> 6) % hairs.length],
			shirt: shirts[(h >>> 9) % shirts.length],
			hairStyle: styles[(h >>> 12) % styles.length],
			accessory: accs[(h >>> 15) % accs.length],
			smile: (h & 1) === 0 ? 'grin' : 'smug'
		};
	});

	function platformIcon(p: PlatformSource): PixelIconName {
		switch (p) {
			case 'BrainTok':
				return 'video';
			case 'InstaGlow':
				return 'camera';
			case 'PodBro FM':
				return 'mic';
			case 'PayLater365':
				return 'credit-card';
			case 'FruitHealth':
				return 'heart-solid';
			case 'RealityCheck':
				return 'leaf';
		}
	}

	function platformDotColor(p: PlatformSource): string {
		switch (p) {
			case 'BrainTok':
				return 'bg-foreground text-background';
			case 'InstaGlow':
				return 'bg-system-pink text-white';
			case 'PodBro FM':
				return 'bg-system-indigo text-white';
			case 'PayLater365':
				return 'bg-[#ffb3c7] text-[#111113]';
			case 'FruitHealth':
				return 'bg-system-blue text-white';
			case 'RealityCheck':
				return 'bg-system-green text-white';
		}
	}

	// Clean 20x20 stepped-pixel circle clip polygon
	const PIXEL_CIRCLE_PATH =
		'M6 1h8v1h2v1h1v1h1v2h1v8h-1v2h-1v1h-1v1h-2v1H6v-1H4v-1H3v-1H2v-2H1V6h1V4h1V3h1V2h2V1z';
	const clipId = $derived(`px-av-${hashStr(`${platform}:${handle}`).toString(36)}`);
</script>

<div class={cn('relative flex size-9 shrink-0 items-center justify-center sm:size-10', className)}>
	{#if face}
		<svg
			viewBox="0 0 20 20"
			class="size-full"
			shape-rendering="crispEdges"
			aria-hidden="true"
		>
			<defs>
				<clipPath id={clipId}>
					<path d={PIXEL_CIRCLE_PATH} />
				</clipPath>
			</defs>

			<!-- Outer stepped-pixel circle border -->
			<path
				d="M6 0h8v1h2v1h1v1h1v1h1v2h1v8h-1v2h-1v1h-1v1h-1v1h-2v1H6v-1H4v-1H3v-1H2v-1H1v-2H0V6h1V4h1V3h1V2h1V1h2V0z"
				class="fill-border"
			/>

			<g clip-path={`url(#${clipId})`}>
				<!-- Round Portrait Background -->
				<rect x="0" y="0" width="20" height="20" fill={face.bg} />

				<!-- Shoulders / Shirt -->
				<rect x="4" y="15" width="12" height="5" fill={face.shirt} />
				<rect x="6" y="14" width="8" height="2" fill={face.shirt} />

				<!-- Neck -->
				<rect x="8" y="13" width="4" height="2" fill={face.skin} />

				<!-- Back Hair for Long / Bob -->
				{#if face.hairStyle === 'long'}
					<rect x="4" y="5" width="12" height="10" fill={face.hair} />
				{:else if face.hairStyle === 'bob'}
					<rect x="4" y="5" width="12" height="8" fill={face.hair} />
				{/if}

				<!-- Head / Face -->
				<rect x="6" y="5" width="8" height="8" fill={face.skin} />
				<rect x="5" y="7" width="10" height="4" fill={face.skin} />

				<!-- Top Hair Styles -->
				{#if face.hairStyle === 'short'}
					<rect x="6" y="3" width="8" height="3" fill={face.hair} />
					<rect x="5" y="4" width="2" height="3" fill={face.hair} />
					<rect x="13" y="4" width="2" height="2" fill={face.hair} />
				{:else if face.hairStyle === 'spiky'}
					<rect x="6" y="2" width="2" height="3" fill={face.hair} />
					<rect x="9" y="2" width="2" height="3" fill={face.hair} />
					<rect x="12" y="3" width="2" height="2" fill={face.hair} />
					<rect x="5" y="4" width="10" height="2" fill={face.hair} />
				{:else if face.hairStyle === 'long' || face.hairStyle === 'bob'}
					<rect x="5" y="3" width="10" height="3" fill={face.hair} />
					<rect x="5" y="5" width="1" height="4" fill={face.hair} />
					<rect x="14" y="5" width="1" height="4" fill={face.hair} />
				{/if}

				<!-- Accessories: Headband -->
				{#if face.accessory === 'headband'}
					<rect x="5" y="5" width="10" height="1" fill="#007aff" />
				{/if}

				<!-- Accessories: Headphones -->
				{#if face.accessory === 'headphones'}
					<rect x="4" y="3" width="12" height="1" fill="#18181b" />
					<rect x="3" y="4" width="1" height="4" fill="#18181b" />
					<rect x="16" y="4" width="1" height="4" fill="#18181b" />
					<rect x="3" y="7" width="2" height="4" fill="#007aff" />
					<rect x="15" y="7" width="2" height="4" fill="#007aff" />
				{/if}

				<!-- Eyes or Shades / Glasses -->
				{#if face.accessory === 'shades'}
					<rect x="6" y="8" width="3" height="2" fill="#111113" />
					<rect x="11" y="8" width="3" height="2" fill="#111113" />
					<rect x="9" y="8" width="2" height="1" fill="#111113" />
					<rect x="6" y="8" width="1" height="1" fill="#38bdf8" />
					<rect x="11" y="8" width="1" height="1" fill="#38bdf8" />
				{:else}
					<rect x="7" y="8" width="2" height="2" fill="#111113" />
					<rect x="11" y="8" width="2" height="2" fill="#111113" />
					{#if face.accessory === 'glasses'}
						<rect x="6" y="7" width="4" height="1" fill="#334155" />
						<rect x="10" y="7" width="4" height="1" fill="#334155" />
						<rect x="6" y="10" width="4" height="1" fill="#334155" />
						<rect x="10" y="10" width="4" height="1" fill="#334155" />
						<rect x="9" y="8" width="2" height="1" fill="#334155" />
					{/if}
				{/if}

				<!-- Beard / Mouth Tape / Smile -->
				{#if face.accessory === 'beard'}
					<rect x="6" y="11" width="8" height="3" fill={face.hair} />
					<rect x="8" y="11" width="4" height="1" fill="#ffffff" />
				{:else if face.accessory === 'tape'}
					<rect x="7" y="11" width="6" height="2" fill="#e2e8f0" />
					<rect x="9" y="11" width="2" height="2" fill="#94a3b8" />
				{:else if face.smile === 'grin'}
					<rect x="8" y="11" width="4" height="1" fill="#ffffff" />
					<rect x="8" y="12" width="4" height="1" fill="#7c2d12" />
				{:else if face.smile === 'smug'}
					<rect x="8" y="11" width="3" height="1" fill="#7c2d12" />
					<rect x="11" y="10" width="1" height="1" fill="#7c2d12" />
				{:else}
					<rect x="8" y="11" width="4" height="1" fill="#7c2d12" />
				{/if}
			</g>
		</svg>
	{:else}
		<!-- Branded System / App Avatar: same stepped pixel circle as person portraits -->
		<div class="pixel-circle relative size-full bg-border">
			<div
				class={cn(
					'pixel-circle-fill absolute inset-0 flex items-center justify-center',
					platformDotColor(platform)
				)}
			>
				<PixelIcon name={platformIcon(platform)} class="size-4" />
			</div>
		</div>
	{/if}

	<!-- Tiny Platform Corner Badge on Person Avatars -->
	{#if face}
		<div class="pixel-circle absolute -right-0.5 -bottom-0.5 size-4 bg-border" aria-hidden="true">
			<div
				class={cn(
					'pixel-circle-fill absolute inset-0 flex items-center justify-center',
					platformDotColor(platform)
				)}
			>
				<PixelIcon name={platformIcon(platform)} class="size-2.5" />
			</div>
		</div>
	{/if}
</div>
