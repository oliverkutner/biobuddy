<script lang="ts">
	import { Spring } from 'svelte/motion';
	import type {
		BodyType,
		Expression,
		HairColor,
		HairStyle,
		Outfit,
		SkinTone
	} from '#lib/schemas/onboarding.js';
	import type { RunStatus, VisualGearTag } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		bodyType: BodyType;
		skinTone: SkinTone;
		hairStyle: HairStyle;
		hairColor: HairColor;
		expression: Expression;
		outfit: Outfit;
		vitality?: number;
		energy?: number;
		stress?: number;
		debt?: number;
		routineMinutes?: number;
		frictionTolerance?: number;
		gearTags?: VisualGearTag[];
		status?: RunStatus;
		/** Portrait close-up crop for head/hair/mood tiles */
		portrait?: boolean;
		/** Disable micro-bounce for static picker tiles */
		thumbnail?: boolean;
		class?: string;
	}

	let {
		bodyType,
		skinTone,
		hairStyle,
		hairColor,
		expression,
		outfit,
		vitality = 64,
		energy = 60,
		stress = 38,
		debt = 0,
		routineMinutes = 10,
		frictionTolerance = 50,
		gearTags = [],
		status = 'active',
		portrait = false,
		thumbnail = false,
		class: className
	}: Props = $props();

	const rawUid = $props.id();
	const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

	const popScale = new Spring(1, { stiffness: 0.22, damping: 0.6 });
	const nodTilt = new Spring(0, { stiffness: 0.18, damping: 0.65 });

	$effect(() => {
		void [bodyType, skinTone, hairStyle, hairColor, expression, outfit, gearTags.length];
		if (thumbnail) return;
		void popScale.set(1.02, { instant: true });
		void popScale.set(1);
		void nodTilt.set(1.6, { instant: true });
		void nodTilt.set(0);
	});

	const SKIN_PALETTE: Record<
		SkinTone,
		{
			hi: string;
			base: string;
			mid: string;
			shade: string;
			blush: string;
			lip: string;
			iris: string;
			irisDark: string;
		}
	> = {
		porcelain: {
			hi: '#FFF4EC',
			base: '#FADAC6',
			mid: '#E6B79E',
			shade: '#C69076',
			blush: '#EE867E',
			lip: '#C66D67',
			iris: '#467491',
			irisDark: '#1F3D50'
		},
		warm: {
			hi: '#FDE7D4',
			base: '#EEBD96',
			mid: '#D3986E',
			shade: '#AC724B',
			blush: '#E0796A',
			lip: '#B35D53',
			iris: '#654832',
			irisDark: '#332114'
		},
		olive: {
			hi: '#EED0B4',
			base: '#D3A278',
			mid: '#B58157',
			shade: '#8B5B38',
			blush: '#C8695B',
			lip: '#984C43',
			iris: '#523E2B',
			irisDark: '#261B11'
		},
		caramel: {
			hi: '#CA9672',
			base: '#AA6F49',
			mid: '#8A5433',
			shade: '#63371E',
			blush: '#AD4E40',
			lip: '#783831',
			iris: '#462F1F',
			irisDark: '#1E120A'
		},
		deep: {
			hi: '#936349',
			base: '#6E422C',
			mid: '#522E1D',
			shade: '#351B0F',
			blush: '#84362C',
			lip: '#5A2823',
			iris: '#341F14',
			irisDark: '#160B06'
		}
	};

	const HAIR_PALETTE: Record<
		HairColor,
		{ hi: string; base: string; shade: string; brow: string }
	> = {
		espresso: { hi: '#4A4441', base: '#252120', shade: '#121010', brow: '#231F1E' },
		chestnut: { hi: '#8A5938', base: '#5B371F', shade: '#381F10', brow: '#492B17' },
		blonde: { hi: '#F1D693', base: '#CFA652', shade: '#9E762C', brow: '#967231' },
		copper: { hi: '#D97547', base: '#AC4722', shade: '#742910', brow: '#853517' },
		silver: { hi: '#E2E8F0', base: '#94A3B8', shade: '#64748B', brow: '#64748B' }
	};

	const OUTFIT_PALETTE: Record<
		Outfit,
		{
			topHi: string;
			topBase: string;
			topShade: string;
			sleeve: string;
			accent: string;
			pantsHi: string;
			pantsBase: string;
			shoe: string;
		}
	> = {
		hoodie: {
			topHi: '#5A6778',
			topBase: '#3E4856',
			topShade: '#232A34',
			sleeve: '#3A4452',
			accent: '#CBD5E1',
			pantsHi: '#2E3440',
			pantsBase: '#1C2028',
			shoe: '#E2E8F0'
		},
		athleisure: {
			topHi: '#26B3A3',
			topBase: '#0E877B',
			topShade: '#0B554F',
			sleeve: '#0F7F74',
			accent: '#99F6E4',
			pantsHi: '#2A2F37',
			pantsBase: '#191C22',
			shoe: '#F1F5F9'
		},
		linen: {
			topHi: '#F7F3EA',
			topBase: '#E3DACE',
			topShade: '#C2B6A4',
			sleeve: '#DDD4C6',
			accent: '#9E9280',
			pantsHi: '#4A4640',
			pantsBase: '#302D29',
			shoe: '#D6CEC0'
		},
		techvest: {
			topHi: '#3E4652',
			topBase: '#202630',
			topShade: '#11151B',
			sleeve: '#ECEFF4',
			accent: '#64748B',
			pantsHi: '#5A554C',
			pantsBase: '#3F3B34',
			shoe: '#F8FAFC'
		}
	};

	// Full-height anatomical proportions anchored cleanly to the floor at y = 438
	const BODY_GEOM: Record<
		BodyType,
		{
			headW: number;
			headH: number;
			jawSoft: number;
			shoulderW: number;
			waistW: number;
			hipW: number;
			armW: number;
			legW: number;
			legGap: number;
			neckW: number;
			heightScale: number;
		}
	> = {
		lean: {
			headW: 0.94,
			headH: 1.03,
			jawSoft: -3,
			shoulderW: 78,
			waistW: 60,
			hipW: 66,
			armW: 14,
			legW: 21,
			legGap: 16,
			neckW: 20,
			heightScale: 1.03
		},
		average: {
			headW: 1.0,
			headH: 1.0,
			jawSoft: 0,
			shoulderW: 92,
			waistW: 76,
			hipW: 80,
			armW: 16.5,
			legW: 24,
			legGap: 18,
			neckW: 23,
			heightScale: 1.0
		},
		plus: {
			headW: 1.08,
			headH: 0.98,
			jawSoft: 6,
			shoulderW: 112,
			waistW: 108,
			hipW: 112,
			armW: 20,
			legW: 30,
			legGap: 22,
			neckW: 28,
			heightScale: 0.99
		},
		compact: {
			headW: 1.0,
			headH: 0.97,
			jawSoft: 1,
			shoulderW: 88,
			waistW: 74,
			hipW: 78,
			armW: 16,
			legW: 23,
			legGap: 17,
			neckW: 22,
			heightScale: 0.87
		}
	};

	const skin = $derived(SKIN_PALETTE[skinTone]);
	const hair = $derived(HAIR_PALETTE[hairColor]);
	const clothes = $derived(OUTFIT_PALETTE[outfit]);
	const geom = $derived(BODY_GEOM[bodyType]);
	const gearSet = $derived(new Set(gearTags));

	const isJittery = $derived(!thumbnail && (stress >= 72 || status === 'burnout'));
	const isFatigued = $derived(!thumbnail && (energy < 45 || status === 'burnout'));
	const isOverloaded = $derived(!thumbnail && routineMinutes > frictionTolerance);

	const postureSlouchY = $derived(isFatigued ? 6 : isOverloaded ? 3 : 0);
	const headTilt = $derived(
		(status === 'burnout' || status === 'bankrupt'
			? -6
			: isFatigued
				? -3.5
				: isJittery
					? 1.8
					: 0) + nodTilt.current
	);

	const effectiveMood = $derived.by(() => {
		if (thumbnail) return expression;
		if (status === 'burnout' || status === 'bankrupt') return 'wrecked';
		if (stress >= 72) return 'wired';
		if (energy < 40) return 'exhausted';
		if (vitality >= 75 && stress <= 38 && debt <= 50) return 'radiant';
		return expression;
	});

	const viewBox = $derived(portrait ? '54 18 132 138' : '0 0 240 456');
	// Keep feet planted on y = 438 regardless of body heightScale
	const floorAnchorTransform = $derived(
		portrait
			? ''
			: `translate(120, 438) scale(${geom.heightScale}) translate(-120, -438)`
	);
</script>

<div
	class={cn('relative mx-auto flex items-center justify-center select-none', className)}
	style={thumbnail ? undefined : `transform: scale(${popScale.current});`}
>
	<svg
		{viewBox}
		class={cn('h-full w-full overflow-visible', isJittery && 'animate-cortisol-jitter')}
		role="img"
		aria-label="Biobuddy full-height character"
	>
		<defs>
			<radialGradient id={`${uid}-skin`} cx="42%" cy="32%" r="68%">
				<stop offset="0%" stop-color={skin.hi} />
				<stop offset="52%" stop-color={skin.base} />
				<stop offset="86%" stop-color={skin.mid} />
				<stop offset="100%" stop-color={skin.shade} />
			</radialGradient>

			<linearGradient id={`${uid}-neck`} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color={skin.shade} />
				<stop offset="38%" stop-color={skin.mid} />
				<stop offset="100%" stop-color={skin.base} />
			</linearGradient>

			<linearGradient id={`${uid}-hair`} x1="25%" y1="0%" x2="75%" y2="100%">
				<stop offset="0%" stop-color={hair.hi} />
				<stop offset="48%" stop-color={hair.base} />
				<stop offset="100%" stop-color={hair.shade} />
			</linearGradient>

			<radialGradient id={`${uid}-hair-shine`} cx="40%" cy="22%" r="50%">
				<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22" />
				<stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
			</radialGradient>

			<linearGradient id={`${uid}-top`} x1="20%" y1="0%" x2="80%" y2="100%">
				<stop offset="0%" stop-color={clothes.topHi} />
				<stop offset="52%" stop-color={clothes.topBase} />
				<stop offset="100%" stop-color={clothes.topShade} />
			</linearGradient>

			<linearGradient id={`${uid}-pants`} x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color={clothes.pantsHi} />
				<stop offset="100%" stop-color={clothes.pantsBase} />
			</linearGradient>

			<radialGradient id={`${uid}-iris`} cx="45%" cy="35%" r="60%">
				<stop offset="0%" stop-color={skin.iris} />
				<stop offset="100%" stop-color={skin.irisDark} />
			</radialGradient>

			<radialGradient id={`${uid}-blush`} cx="50%" cy="50%" r="50%">
				<stop offset="0%" stop-color={skin.blush} stop-opacity="0.32" />
				<stop offset="100%" stop-color={skin.blush} stop-opacity="0" />
			</radialGradient>

			<linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="1" y2="1">
				<stop offset="0%" stop-color="#FDE68A" stop-opacity="0.72" />
				<stop offset="55%" stop-color="#F59E0B" stop-opacity="0.58" />
				<stop offset="100%" stop-color="#B45309" stop-opacity="0.68" />
			</linearGradient>
		</defs>

		<!-- Minimal Flat Ground Baseline (Full-Height Mode Only) -->
		{#if !portrait}
			<line x1="36" y1="438" x2="204" y2="438" stroke="currentColor" stroke-opacity="0.14" stroke-width="1" />

			<!-- Optional Balcony Ice Tub on Floor Behind Subject -->
			{#if gearSet.has('ice_tub')}
				<g transform="translate(166, 368)">
					<rect x="0" y="10" width="52" height="60" fill="#CBD5E1" />
					<rect x="0" y="10" width="52" height="8" fill="#E2E8F0" />
					<line x1="12" y1="4" x2="12" y2="-4" stroke="#94A3B8" stroke-width="1.5" />
					<line x1="26" y1="2" x2="26" y2="-7" stroke="#94A3B8" stroke-width="1.5" />
					<line x1="40" y1="4" x2="40" y2="-4" stroke="#94A3B8" stroke-width="1.5" />
				</g>
			{/if}

			<!-- Optional Supplement Clutter Tubs on Floor -->
			{#if gearSet.has('supplement_clutter')}
				<g transform="translate(18, 398)">
					<rect x="0" y="12" width="18" height="28" fill="#5856D6" />
					<rect x="2" y="7" width="14" height="5" fill="#E2E8F0" />
					<rect x="21" y="18" width="16" height="22" fill="#FF2D55" />
					<rect x="23" y="13" width="12" height="5" fill="#E2E8F0" />
				</g>
			{/if}
		{/if}

		<!-- FULL-HEIGHT CHARACTER ROOT (Feet anchored at y=438) -->
		<g transform={floorAnchorTransform}>
			{#if !portrait}
				<!-- LEGS & SHOES -->
				<g>
					<!-- Pelvis / Waist Base -->
					<path
						d={`M ${120 - geom.hipW / 2} 280 L ${120 + geom.hipW / 2} 280 L ${120 + geom.hipW / 2 - 4} 314 L ${120 - geom.hipW / 2 + 4} 314 Z`}
						fill={`url(#${uid}-pants)`}
					/>

					<!-- Left Leg -->
					<path
						d={`M ${120 - geom.legGap - geom.legW / 2} 302 L ${120 - geom.legGap + geom.legW / 2} 302 L ${120 - geom.legGap + geom.legW * 0.36} 422 L ${120 - geom.legGap - geom.legW * 0.42} 422 Z`}
						fill={`url(#${uid}-pants)`}
					/>
					<!-- Right Leg -->
					<path
						d={`M ${120 + geom.legGap - geom.legW / 2} 302 L ${120 + geom.legGap + geom.legW / 2} 302 L ${120 + geom.legGap + geom.legW * 0.42} 422 L ${120 + geom.legGap - geom.legW * 0.36} 422 Z`}
						fill={`url(#${uid}-pants)`}
					/>

					<!-- Left & Right Shoes -->
					<path
						d={`M ${120 - geom.legGap - geom.legW * 0.52} 422 L ${120 - geom.legGap + geom.legW * 0.44} 422 L ${120 - geom.legGap + geom.legW * 0.48} 438 L ${120 - geom.legGap - geom.legW * 0.72} 438 C ${120 - geom.legGap - geom.legW * 0.72} 429, ${120 - geom.legGap - geom.legW * 0.6} 424, ${120 - geom.legGap - geom.legW * 0.52} 422 Z`}
						fill={gearSet.has('walking_shoes') ? '#22C55E' : clothes.shoe}
					/>
					<path
						d={`M ${120 + geom.legGap - geom.legW * 0.44} 422 L ${120 + geom.legGap + geom.legW * 0.52} 422 C ${120 + geom.legGap + geom.legW * 0.6} 424, ${120 + geom.legGap + geom.legW * 0.72} 429, ${120 + geom.legGap + geom.legW * 0.72} 438 L ${120 + geom.legGap - geom.legW * 0.48} 438 Z`}
						fill={gearSet.has('walking_shoes') ? '#22C55E' : clothes.shoe}
					/>
					<!-- Subtle Shoe Soles -->
					<rect
						x={120 - geom.legGap - geom.legW * 0.72}
						y="435"
						width={geom.legW * 1.2}
						height="3"
						fill="#1E293B"
						opacity="0.3"
					/>
					<rect
						x={120 + geom.legGap - geom.legW * 0.48}
						y="435"
						width={geom.legW * 1.2}
						height="3"
						fill="#1E293B"
						opacity="0.3"
					/>
				</g>

				<!-- UPPER BODY (Reacts to Fatigue/Overload Posture) -->
				<g transform={`translate(0, ${postureSlouchY})`}>
					<!-- Left Arm -->
					<path
						d={`M ${120 - geom.shoulderW / 2 + 2} 174 C ${120 - geom.shoulderW / 2 - 14} 206, ${120 - geom.shoulderW / 2 - 15} 248, ${120 - geom.shoulderW / 2 - 9} 288`}
						fill="none"
						stroke={clothes.sleeve}
						stroke-width={geom.armW}
						stroke-linecap="round"
					/>
					<!-- Left Hand -->
					<ellipse
						cx={120 - geom.shoulderW / 2 - 9}
						cy="296"
						rx={geom.armW * 0.45}
						ry={geom.armW * 0.52}
						fill={`url(#${uid}-skin)`}
					/>

					<!-- Water Bottle Held in Left Hand -->
					{#if gearSet.has('water_bottle')}
						<g transform={`translate(${120 - geom.shoulderW / 2 - 18}, 296)`}>
							<rect x="0" y="6" width="14" height="30" fill="#38BDF8" />
							<rect x="3" y="0" width="8" height="6" fill="#1E293B" />
						</g>
					{/if}

					<!-- CGM Sensor Patch on Left Upper Arm -->
					{#if gearSet.has('cgm_patch')}
						<g transform={`translate(${120 - geom.shoulderW / 2 - 10}, 208)`}>
							<circle cx="0" cy="0" r="6" fill="#FFFFFF" />
							<circle cx="0" cy="0" r="2" fill="#0071E3" />
						</g>
					{/if}

					<!-- Right Arm -->
					<path
						d={`M ${120 + geom.shoulderW / 2 - 2} 174 C ${120 + geom.shoulderW / 2 + 14} 206, ${120 + geom.shoulderW / 2 + 15} 248, ${120 + geom.shoulderW / 2 + 9} 288`}
						fill="none"
						stroke={clothes.sleeve}
						stroke-width={geom.armW}
						stroke-linecap="round"
					/>
					<!-- Right Hand -->
					<ellipse
						cx={120 + geom.shoulderW / 2 + 9}
						cy="296"
						rx={geom.armW * 0.45}
						ry={geom.armW * 0.52}
						fill={`url(#${uid}-skin)`}
					/>

					<!-- AuraLoop Smart Ring on Right Hand -->
					{#if gearSet.has('smart_ring')}
						<rect
							x={120 + geom.shoulderW / 2 + 6}
							y="296"
							width="7"
							height="3.5"
							fill="#38BDF8"
						/>
					{/if}

					<!-- Sculpted Torso / Top -->
					<path
						d={`M ${120 - geom.shoulderW / 2} 174 C ${120 - geom.shoulderW / 2} 162, ${120 - geom.neckW / 2 - 12} 158, 120 158 C ${120 + geom.neckW / 2 + 12} 158, ${120 + geom.shoulderW / 2} 162, ${120 + geom.shoulderW / 2} 174 L ${120 + geom.waistW / 2 + 4} 288 L ${120 - geom.waistW / 2 - 4} 288 Z`}
						fill={`url(#${uid}-top)`}
					/>

					<!-- Outfit Tailoring Details -->
					{#if outfit === 'hoodie'}
						<path d="M102 160 Q120 176 138 160 Q128 168 120 168 Q112 168 102 160 Z" fill={clothes.topShade} opacity="0.55" />
						<line x1="112" y1="168" x2="111" y2="196" stroke={clothes.accent} stroke-width="1.8" stroke-linecap="round" opacity="0.8" />
						<line x1="128" y1="168" x2="129" y2="196" stroke={clothes.accent} stroke-width="1.8" stroke-linecap="round" opacity="0.8" />
						<!-- Kangaroo Pocket Seam -->
						<path d={`M ${120 - geom.waistW * 0.34} 248 L ${120 + geom.waistW * 0.34} 248 L ${120 + geom.waistW * 0.38} 276 L ${120 - geom.waistW * 0.38} 276 Z`} fill={clothes.topShade} opacity="0.22" />
					{:else if outfit === 'techvest'}
						<line x1="120" y1="162" x2="120" y2="288" stroke="#94A3B8" stroke-width="1.5" opacity="0.5" />
						<rect x={120 + geom.waistW * 0.14} y="192" width="12" height="3.5" fill="#38BDF8" opacity="0.85" />
					{:else if outfit === 'athleisure'}
						<path d="M106 161 Q120 172 134 161" fill="none" stroke={clothes.accent} stroke-width="2.2" opacity="0.65" />
						<line x1="120" y1="167" x2="120" y2="194" stroke={clothes.accent} stroke-width="1.8" opacity="0.75" />
					{:else}
						<path d="M106 159 L120 182 L134 159 Z" fill={skin.mid} opacity="0.4" />
						<circle cx="120" cy="194" r="1.8" fill={clothes.accent} />
						<circle cx="120" cy="214" r="1.8" fill={clothes.accent} />
						<circle cx="120" cy="234" r="1.8" fill={clothes.accent} />
					{/if}
				</g>
			{/if}

			<!-- NECK + MEMOJI HEAD (Shared cleanly across full-height & portrait views) -->
			<g transform={`translate(0, ${portrait ? 0 : postureSlouchY})`}>
				<!-- Neck -->
				<path
					d={`M ${120 - geom.neckW / 2} 134 L ${120 + geom.neckW / 2} 134 L ${120 + geom.neckW / 2 + 2.5} 165 Q120 173 ${120 - geom.neckW / 2 - 2.5} 165 Z`}
					fill={`url(#${uid}-neck)`}
				/>

				<!-- Head Group -->
				<g transform={`rotate(${headTilt}, 120, 96)`}>
					<!-- Back Hair Layer -->
					{#if hairStyle === 'bob'}
						<path
							d="M78 88 C76 46, 164 46, 162 88 C164 114, 158 134, 146 138 C134 142, 106 142, 94 138 C82 134, 76 114, 78 88 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{:else if hairStyle === 'curly'}
						<path
							d="M76 98 C67 86, 69 68, 80 58 C84 44, 101 34, 120 34 C139 34, 156 44, 160 58 C171 68, 173 86, 164 98 C166 112, 158 122, 149 123 L91 123 C82 122, 74 112, 76 98 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{:else if hairStyle === 'bun'}
						<path
							d="M104 44 C101 26, 112 18, 120 18 C128 18, 139 26, 136 44 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{/if}

					<!-- Ears -->
					<ellipse cx={120 - 37 * geom.headW} cy="96" rx="6.5" ry="10" fill={`url(#${uid}-skin)`} />
					<ellipse cx={120 + 37 * geom.headW} cy="96" rx="6.5" ry="10" fill={`url(#${uid}-skin)`} />

					<!-- Sculpted Face -->
					<g transform={`translate(120, 94) scale(${geom.headW}, ${geom.headH}) translate(-120, -94)`}>
						{#if gearSet.has('jaw_trainer')}
							<path
								d="M84 85 C84 52, 156 52, 156 85 L154 113 L138 135 L120 140 L102 135 L86 113 Z"
								fill={`url(#${uid}-skin)`}
							/>
						{:else}
							<path
								d={`M84 85 C84 51, 156 51, 156 85 C${156 + geom.jawSoft * 0.4} 114, ${146 + geom.jawSoft * 0.55} 137, 120 139 C${94 - geom.jawSoft * 0.55} 137, ${84 - geom.jawSoft * 0.4} 114, 84 85 Z`}
								fill={`url(#${uid}-skin)`}
							/>
						{/if}

						<ellipse cx="115" cy="70" rx="16" ry="7" fill="#FFFFFF" opacity="0.12" />
						<ellipse cx="96" cy="106" rx="10" ry="6.5" fill={`url(#${uid}-blush)`} />
						<ellipse cx="144" cy="106" rx="10" ry="6.5" fill={`url(#${uid}-blush)`} />

						{#if isFatigued}
							<path d="M97 100 Q105 104 113 100" fill="none" stroke="#6B5B95" stroke-width="2.2" stroke-linecap="round" opacity="0.28" />
							<path d="M127 100 Q135 104 143 100" fill="none" stroke="#6B5B95" stroke-width="2.2" stroke-linecap="round" opacity="0.28" />
						{/if}

						<!-- Eyes -->
						{#if effectiveMood === 'wrecked'}
							<g stroke="#252528" stroke-width="2.2" stroke-linecap="round" opacity="0.82">
								<path d="M100 89 L109 97 M109 89 L100 97" />
								<path d="M131 89 L140 97 M140 89 L131 97" />
							</g>
						{:else if effectiveMood === 'chill'}
							<path d="M97 93 Q105 88 113 93" fill="none" stroke="#252528" stroke-width="2.4" stroke-linecap="round" />
							<path d="M127 93 Q135 88 143 93" fill="none" stroke="#252528" stroke-width="2.4" stroke-linecap="round" />
						{:else}
							{@const eyeRy = effectiveMood === 'wired' ? 7 : effectiveMood === 'exhausted' ? 4.4 : 5.8}
							{@const irisR = effectiveMood === 'wired' ? 3.7 : 4.4}
							<g>
								<ellipse cx="105" cy="93" rx="8" ry={eyeRy} fill="#FFFFFF" />
								<circle cx="105.2" cy="93.2" r={irisR} fill={`url(#${uid}-iris)`} />
								<circle cx="105.2" cy="93.2" r={irisR * 0.5} fill="#141416" />
								<circle cx="103.5" cy="91.3" r="1.4" fill="#FFFFFF" />
								<path
									d={`M97 ${93 - eyeRy * 0.1} Q105 ${93 - eyeRy * 1.45} 113 ${93 - eyeRy * 0.1}`}
									fill="none"
									stroke="#1D1D1F"
									stroke-width="2"
									stroke-linecap="round"
									opacity="0.85"
								/>
							</g>
							<g>
								<ellipse cx="135" cy="93" rx="8" ry={eyeRy} fill="#FFFFFF" />
								<circle cx="134.8" cy="93.2" r={irisR} fill={`url(#${uid}-iris)`} />
								<circle cx="134.8" cy="93.2" r={irisR * 0.5} fill="#141416" />
								<circle cx="133.1" cy="91.3" r="1.4" fill="#FFFFFF" />
								<path
									d={`M127 ${93 - eyeRy * 0.1} Q135 ${93 - eyeRy * 1.45} 143 ${93 - eyeRy * 0.1}`}
									fill="none"
									stroke="#1D1D1F"
									stroke-width="2"
									stroke-linecap="round"
									opacity="0.85"
								/>
							</g>
						{/if}

						<!-- Brows -->
						{#if effectiveMood === 'skeptical'}
							<path d="M97 82 Q105 81 113 82" fill="none" stroke={hair.brow} stroke-width="2.7" stroke-linecap="round" />
							<path d="M127 81 Q135 76 143 80" fill="none" stroke={hair.brow} stroke-width="2.7" stroke-linecap="round" />
						{:else if effectiveMood === 'wired'}
							<path d="M97 79 Q105 77 113 81" fill="none" stroke={hair.brow} stroke-width="2.6" stroke-linecap="round" />
							<path d="M127 81 Q135 77 143 79" fill="none" stroke={hair.brow} stroke-width="2.6" stroke-linecap="round" />
						{:else}
							<path d="M97 81 Q105 78 113 80.5" fill="none" stroke={hair.brow} stroke-width="2.7" stroke-linecap="round" />
							<path d="M127 80.5 Q135 78 143 81" fill="none" stroke={hair.brow} stroke-width="2.7" stroke-linecap="round" />
						{/if}

						<!-- Nose -->
						<path d="M117.5 106 Q120 108.5 122.5 106" fill="none" stroke={skin.shade} stroke-width="1.8" stroke-linecap="round" opacity="0.65" />

						<!-- Mouth / Mouth Tape -->
						{#if gearSet.has('mouth_tape')}
							<rect x="106" y="115" width="28" height="10" fill="#F0E2CC" stroke="#CDB89A" stroke-width="1" />
						{:else if effectiveMood === 'optimistic' || effectiveMood === 'radiant'}
							<path d="M108 117 Q120 127 132 117 Q120 120 108 117 Z" fill="#8E353F" />
							<path d="M111 118 Q120 120.5 129 118 Q126 122 120 122 Q114 122 111 118 Z" fill="#FFFFFF" />
						{:else if effectiveMood === 'chill'}
							<path d="M111 119 Q120 123 129 119" fill="none" stroke={skin.lip} stroke-width="2.4" stroke-linecap="round" />
						{:else if effectiveMood === 'skeptical'}
							<path d="M111 120 Q121 119 130 117" fill="none" stroke={skin.lip} stroke-width="2.4" stroke-linecap="round" />
						{:else if effectiveMood === 'wired'}
							<rect x="110" y="116" width="20" height="6.5" fill="#FFFFFF" stroke={skin.lip} stroke-width="1.4" />
						{:else}
							<path d="M112 122 Q120 118 128 122" fill="none" stroke={skin.lip} stroke-width="2.4" stroke-linecap="round" />
						{/if}

						<!-- Amber Glasses -->
						{#if gearSet.has('amber_glasses')}
							<g>
								<rect x="91" y="84" width="25" height="17" fill={`url(#${uid}-amber)`} stroke="#451A03" stroke-width="1.5" />
								<rect x="124" y="84" width="25" height="17" fill={`url(#${uid}-amber)`} stroke="#451A03" stroke-width="1.5" />
								<line x1="116" y1="91" x2="124" y2="91" stroke="#451A03" stroke-width="1.5" />
							</g>
						{/if}

						<!-- Red-Light Visor -->
						{#if gearSet.has('red_light')}
							<rect x="88" y="80" width="64" height="40" fill="#FF3B30" fill-opacity="0.22" stroke="#FF3B30" stroke-opacity="0.55" stroke-width="1.2" />
						{/if}
					</g>

					<!-- Front Hair Layer -->
					{#if hairStyle === 'messy'}
						<path
							d="M80 86 C78 50, 104 38, 122 39 C144 40, 162 53, 160 86 C154 72, 142 65, 132 68 C124 61, 113 69, 105 63 C95 70, 86 72, 80 86 Z"
							fill={`url(#${uid}-hair)`}
						/>
						<path d="M93 52 Q118 42 142 53 Q122 55 102 60 Z" fill={`url(#${uid}-hair-shine)`} />
					{:else if hairStyle === 'buzz'}
						<path
							d="M84 83 C84 50, 156 50, 156 83 C145 68, 95 68, 84 83 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{:else if hairStyle === 'bob'}
						<path
							d="M80 85 C80 47, 160 47, 160 85 C147 66, 130 64, 118 68 C106 64, 91 66, 80 85 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{:else if hairStyle === 'bun'}
						<path
							d="M82 84 C82 48, 158 48, 158 84 C146 67, 94 67, 82 84 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{:else if hairStyle === 'curly'}
						<path
							d="M82 84 C82 55, 100 46, 120 46 C140 46, 158 55, 158 84 C151 70, 143 66, 135 69 C129 62, 120 67, 113 64 C105 60, 96 67, 91 69 C86 71, 84 76, 82 84 Z"
							fill={`url(#${uid}-hair)`}
						/>
					{/if}

					<!-- Cortisol Sweat Bead -->
					{#if !thumbnail && stress >= 62}
						<path
							d="M155 72 C155 72 159 79 159 81.5 A4 4 0 0 1 151 81.5 C151 79 155 72 155 72 Z"
							fill="#38BDF8"
							opacity="0.85"
						/>
					{/if}
				</g>
			</g>
		</g>
	</svg>
</div>
