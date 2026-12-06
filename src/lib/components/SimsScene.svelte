<script lang="ts">
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { T, useTask, useThrelte } from '@threlte/core';
	import { interactivity, OrbitControls, type IntersectionEvent } from '@threlte/extras';
	import * as THREE from 'three';
	import type { OrbitControls as ThreeOrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
	import type {
		BodyType,
		BudgetPreset,
		Expression,
		HairColor,
		HairStyle,
		Outfit,
		Pants,
		Shoes,
		SkinTone
	} from '#lib/schemas/onboarding.js';
	import { HAIR_COLORS, mixHex, PANTS, SHOES, TOPS } from '#lib/avatar/wardrobe.js';
	import { FLOOR_STYLES, getRoomStyle, LIGHT_MOODS, WALL_PAINTS } from '#lib/room/decor.js';
	import type {
		FloorStyle,
		RoomObjectId,
		RoomStyle,
		RunStatus,
		VisualGearTag,
		WeatherKind
	} from '#lib/sim/types.js';

	interactivity();

	interface Props {
		bodyType: BodyType;
		heightCm?: number;
		muscle?: number;
		bodyFat?: number;
		skinTone: SkinTone;
		hairStyle: HairStyle;
		hairColor: HairColor;
		expression: Expression;
		outfit: Outfit;
		pants?: Pants;
		shoes?: Shoes;
		vitality?: number;
		energy?: number;
		stress?: number;
		debt?: number;
		routineMinutes?: number;
		frictionTolerance?: number;
		gearTags?: VisualGearTag[];
		activeHabitCount?: number;
		roomUpgrades?: string[];
		roomStyle?: RoomStyle;
		actionTrigger?: { id: RoomObjectId; seq: number } | null;
		status?: RunStatus;
		cameraMode?: 'full' | 'closeup';
		showRoom?: boolean;
		showFurniture?: boolean;
		interactiveRoom?: boolean;
		roomScenario?: BudgetPreset;
		hourOfDay?: number;
		weather?: WeatherKind;
		flowActive?: boolean;
		projectShipped?: boolean;
		completedTrophiesCount?: number;
		onObjectClick?: (id: RoomObjectId) => void;
		onObjectHover?: (id: RoomObjectId | null) => void;
		pointerX?: number;
		pointerY?: number;
		isDark?: boolean;
	}

	let {
		bodyType,
		heightCm,
		muscle,
		bodyFat,
		skinTone,
		hairStyle,
		hairColor,
		expression,
		outfit,
		pants = 'joggers',
		shoes = 'sneakers',
		vitality = 64,
		energy = 60,
		stress = 38,
		debt = 0,
		routineMinutes = 10,
		frictionTolerance = 50,
		gearTags = [],
		activeHabitCount = 1,
		roomUpgrades = [],
		roomStyle = undefined,
		actionTrigger = null,
		status = 'active',
		cameraMode = 'full',
		showRoom = true,
		showFurniture = false,
		interactiveRoom = false,
		roomScenario = 'mid-burnout',
		hourOfDay = 9,
		weather = 'sunny',
		flowActive = false,
		projectShipped = false,
		completedTrophiesCount = 0,
		onObjectClick,
		onObjectHover,
		pointerX = 0,
		pointerY = 0,
		isDark = false
	}: Props = $props();

	const SKIN_COLORS: Record<SkinTone, { skin: string; lip: string; iris: string }> = {
		porcelain: { skin: '#f7d6c3', lip: '#c76d69', iris: '#2e5d7a' },
		warm: { skin: '#ebb78e', lip: '#b65d54', iris: '#4e3522' },
		olive: { skin: '#cf9d72', lip: '#984e45', iris: '#3d2d1e' },
		caramel: { skin: '#a86c45', lip: '#783a33', iris: '#311f14' },
		deep: { skin: '#6e422b', lip: '#562621', iris: '#1f120b' }
	};

	const BODY_SCALES: Record<
		BodyType,
		{
			height: number;
			torsoX: number;
			torsoZ: number;
			hipX: number;
			limb: number;
			headX: number;
		}
	> = {
		lean: {
			height: 1.04,
			torsoX: 0.87,
			torsoZ: 0.85,
			hipX: 0.88,
			limb: 0.87,
			headX: 0.94
		},
		average: {
			height: 1.0,
			torsoX: 1.0,
			torsoZ: 1.0,
			hipX: 1.0,
			limb: 1.0,
			headX: 1.0
		},
		plus: {
			height: 0.99,
			torsoX: 1.24,
			torsoZ: 1.26,
			hipX: 1.22,
			limb: 1.18,
			headX: 1.08
		},
		compact: {
			height: 0.87,
			torsoX: 0.98,
			torsoZ: 0.98,
			hipX: 0.98,
			limb: 0.97,
			headX: 1.01
		}
	};

	// 4-band crisp nearest-neighbor toon ramp for retro cel-shaded 3D pixel look
	const toonGradient = (() => {
		const data = new Uint8Array([105, 165, 220, 255]);
		const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
		tex.minFilter = THREE.NearestFilter;
		tex.magFilter = THREE.NearestFilter;
		tex.generateMipmaps = false;
		tex.needsUpdate = true;
		return tex;
	})();

	function makeCheckerTexture(hexA: string, hexB: string): THREE.DataTexture {
		const a = new THREE.Color(hexA);
		const b = new THREE.Color(hexB);
		const toByte = (c: THREE.Color): [number, number, number, number] => [
			Math.round(c.r * 255),
			Math.round(c.g * 255),
			Math.round(c.b * 255),
			255
		];
		const ca = toByte(a);
		const cb = toByte(b);
		const data = new Uint8Array([...ca, ...cb, ...cb, ...ca]);
		const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
		tex.wrapS = THREE.RepeatWrapping;
		tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(16, 16);
		tex.minFilter = THREE.NearestFilter;
		tex.magFilter = THREE.NearestFilter;
		tex.generateMipmaps = false;
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.needsUpdate = true;
		return tex;
	}

	// Scenario-specific retro pixel floors (all 6 profiles)
	const floorTextures: Record<BudgetPreset, { light: THREE.DataTexture; dark: THREE.DataTexture }> =
		{
			'broke-intern': {
				light: makeCheckerTexture('#c4c7ce', '#b3b7bf'),
				dark: makeCheckerTexture('#1e2028', '#171920')
			},
			'mid-burnout': {
				light: makeCheckerTexture('#dcdce2', '#cfd0d8'),
				dark: makeCheckerTexture('#24242c', '#1c1c23')
			},
			'credit-curious': {
				light: makeCheckerTexture('#6e5c4e', '#5e4d40'),
				dark: makeCheckerTexture('#1e1a1b', '#161314')
			},
			'night-shift': {
				light: makeCheckerTexture('#9ea6b8', '#8d95a8'),
				dark: makeCheckerTexture('#171b28', '#111420')
			},
			'suburban-parent': {
				light: makeCheckerTexture('#d8c8b0', '#c8b69c'),
				dark: makeCheckerTexture('#282420', '#1e1b18')
			},
			'nomad-minimalist': {
				light: makeCheckerTexture('#e2e6ea', '#d3d8de'),
				dark: makeCheckerTexture('#20242a', '#181c21')
			}
		};

	// Decor floors (the 'scenario' entry keeps the apartment's own floor above)
	const decorFloorTextures = Object.fromEntries(
		(Object.keys(FLOOR_STYLES) as FloorStyle[])
			.filter((id) => id !== 'scenario')
			.map((id) => [
				id,
				{
					light: makeCheckerTexture(...FLOOR_STYLES[id].light),
					dark: makeCheckerTexture(...FLOOR_STYLES[id].dark)
				}
			])
	) as Record<Exclude<FloorStyle, 'scenario'>, { light: THREE.DataTexture; dark: THREE.DataTexture }>;

	// Low-poly 8-sided faceted LatheGeometry torso (PS1 / DS retro character proportions)
	const torsoGeometry = (() => {
		const pts = [
			new THREE.Vector2(0.0, 0.0),
			new THREE.Vector2(0.15, 0.02),
			new THREE.Vector2(0.168, 0.1),
			new THREE.Vector2(0.145, 0.24),
			new THREE.Vector2(0.175, 0.39),
			new THREE.Vector2(0.198, 0.49),
			new THREE.Vector2(0.145, 0.56),
			new THREE.Vector2(0.068, 0.575),
			new THREE.Vector2(0.0, 0.575)
		];
		const geo = new THREE.LatheGeometry(pts, 8);
		geo.scale(1.0, 1.0, 0.7);
		geo.computeVertexNormals();
		return geo;
	})();

	// Low-poly 8-sided faceted LatheGeometry head (chunky retro silhouette)
	const headGeometry = (() => {
		const pts = [
			new THREE.Vector2(0.0, -0.145),
			new THREE.Vector2(0.048, -0.135),
			new THREE.Vector2(0.095, -0.098),
			new THREE.Vector2(0.124, -0.035),
			new THREE.Vector2(0.13, 0.03),
			new THREE.Vector2(0.126, 0.095),
			new THREE.Vector2(0.104, 0.142),
			new THREE.Vector2(0.056, 0.164),
			new THREE.Vector2(0.0, 0.17)
		];
		const geo = new THREE.LatheGeometry(pts, 8);
		geo.scale(0.96, 1.0, 1.04);
		geo.computeVertexNormals();
		return geo;
	})();

	// Hair shells are cut from the head's own lathe profile (same 8 facets), inflated
	// outward. Unlike a generic sphere cap, the head can never poke through.
	const HEAD_PROFILE: [number, number][] = [
		[0.0, -0.145],
		[0.048, -0.135],
		[0.095, -0.098],
		[0.124, -0.035],
		[0.13, 0.03],
		[0.126, 0.095],
		[0.104, 0.142],
		[0.056, 0.164],
		[0.0, 0.17]
	];

	function hairShell(inflate: number, minY: number, phiStart = 0, phiLength = Math.PI * 2) {
		const pts: THREE.Vector2[] = [];
		for (let i = 0; i < HEAD_PROFILE.length; i++) {
			const [r, y] = HEAD_PROFILE[i];
			if (y < minY) {
				const next = HEAD_PROFILE[i + 1];
				if (next && next[1] > minY) {
					const t = (minY - y) / (next[1] - y);
					pts.push(new THREE.Vector2((r + (next[0] - r) * t) * inflate, minY * inflate));
				}
				continue;
			}
			pts.push(new THREE.Vector2(r * inflate, y * inflate + (inflate - 1) * 0.04));
		}
		const geo = new THREE.LatheGeometry(pts, 8, phiStart, phiLength);
		geo.scale(0.96, 1.0, 1.04);
		geo.computeVertexNormals();
		return geo;
	}

	// Crown stops above the brows; the back/sides piece skips the face (front 120°)
	const SIDES_START = Math.PI / 3;
	const SIDES_LENGTH = (Math.PI * 4) / 3;
	const HAIR_SHELLS = {
		tight: {
			crown: hairShell(1.025, 0.08),
			sides: hairShell(1.025, 0.0, SIDES_START, SIDES_LENGTH)
		},
		short: {
			crown: hairShell(1.065, 0.085),
			sides: hairShell(1.065, 0.0, SIDES_START, SIDES_LENGTH)
		},
		full: {
			crown: hairShell(1.085, 0.085),
			sides: hairShell(1.085, -0.02, SIDES_START, SIDES_LENGTH)
		},
		long: {
			crown: hairShell(1.1, 0.08),
			sides: hairShell(1.1, -0.125, Math.PI / 4, (Math.PI * 3) / 2)
		}
	};

	// Big soft clusters for the afro (kept off the face)
	const AFRO_CLUSTERS: [number, number, number, number][] = [
		[0, 0.2, -0.02, 0.11],
		[-0.1, 0.17, 0.01, 0.095],
		[0.1, 0.17, 0.01, 0.095],
		[-0.15, 0.08, -0.04, 0.09],
		[0.15, 0.08, -0.04, 0.09],
		[0, 0.15, -0.12, 0.11],
		[-0.11, 0.06, -0.12, 0.09],
		[0.11, 0.06, -0.12, 0.09],
		[0, 0.03, -0.16, 0.09],
		[-0.05, 0.21, 0.07, 0.07],
		[0.05, 0.21, 0.07, 0.07]
	];

	// Low-poly curly crown clusters (icosahedrons)
	const CURL_CLUSTERS: [number, number, number, number][] = [
		[0, 0.162, -0.01, 0.072],
		[-0.082, 0.14, 0.015, 0.062],
		[0.082, 0.14, 0.015, 0.062],
		[-0.12, 0.078, -0.01, 0.058],
		[0.12, 0.078, -0.01, 0.058],
		[-0.082, 0.118, -0.08, 0.064],
		[0.082, 0.118, -0.08, 0.064],
		[0, 0.118, -0.11, 0.068],
		[-0.118, 0.015, -0.058, 0.054],
		[0.118, 0.015, -0.058, 0.054],
		[0, 0.045, -0.128, 0.062],
		[-0.056, 0.148, 0.072, 0.046],
		[0.056, 0.148, 0.072, 0.046],
		[0, 0.156, 0.084, 0.048]
	];

	const skinMat = $derived(SKIN_COLORS[skinTone]);
	const hairHex = $derived((HAIR_COLORS[hairColor] ?? HAIR_COLORS.espresso).hex);
	const fadeHex = $derived(mixHex(hairHex, skinMat.skin, 0.55));
	const topMeta = $derived(TOPS[outfit] ?? TOPS.hoodie);
	const pantsMeta = $derived(PANTS[pants] ?? PANTS.joggers);
	const shoeMeta = $derived(SHOES[shoes] ?? SHOES.sneakers);
	// Sleeve length decides which arm segments show skin
	const armUpperColor = $derived(topMeta.sleeves === 'none' ? skinMat.skin : topMeta.sleeve);
	const armLowerColor = $derived(topMeta.sleeves === 'long' ? topMeta.sleeve : skinMat.skin);
	// Shorts show shins; a skirt shows both (the skirt itself hangs from the hips)
	const thighColor = $derived(pantsMeta.fit === 'skirt' ? skinMat.skin : pantsMeta.color);
	const shinColor = $derived(
		pantsMeta.fit === 'long' || pantsMeta.fit === 'tight' ? pantsMeta.color : skinMat.skin
	);
	const legFit = $derived(pantsMeta.fit === 'tight' ? 0.9 : 1);
	/**
	 * Arm rig derived from the torso actually drawn (lathe radius 0.198 at shoulder
	 * height, 0.168 at the hips, scaled by build and top bulk), so arms never sink
	 * into a broad build or a puffer, and hands always clear the hips.
	 */
	const armRig = $derived.by(() => {
		const bulk = topMeta.bulk;
		const upperR = 0.046 * body.limb * (topMeta.sleeves === 'none' ? 0.94 : 1) * bulk;
		const foreR = 0.039 * body.limb * bulk;
		const handW = 0.058 * body.limb;
		const torsoShoulder = 0.198 * body.torsoX * bulk;
		const shoulderX = torsoShoulder + upperR * 0.55;
		const upperLen = 0.25;
		const foreLen = 0.22;
		const reach = upperLen + foreLen + 0.04;
		// Widest thing the hand passes: torso hem or the top of the thighs
		const hipEdge = Math.max(0.168 * body.torsoX * bulk, 0.095 * body.hipX + 0.072 * body.limb);
		const needed = hipEdge + handW * 0.5 + 0.012 - shoulderX;
		const splay = Math.min(0.32, Math.max(0.07, Math.atan2(needed, reach)));
		return { upperR, foreR, handW, handH: 0.072 * body.limb, shoulderX, upperLen, foreLen, splay };
	});
	const body = $derived.by(() => {
		if (heightCm !== undefined || muscle !== undefined || bodyFat !== undefined) {
			const hNorm = Math.max(0, Math.min(1, ((heightCm ?? 175) - 150) / 50));
			const mNorm = Math.max(0, Math.min(1, (muscle ?? 45) / 100));
			const fNorm = Math.max(0, Math.min(1, (bodyFat ?? 35) / 100));
			return {
				height: 0.84 + hNorm * 0.26,
				torsoX: 0.82 + mNorm * 0.28 + fNorm * 0.34,
				torsoZ: 0.78 + mNorm * 0.16 + fNorm * 0.46,
				hipX: 0.84 + mNorm * 0.12 + fNorm * 0.34,
				limb: 0.82 + mNorm * 0.24 + fNorm * 0.24,
				headX: 0.92 + fNorm * 0.18
			};
		}
		return BODY_SCALES[bodyType];
	});
	const gearSet = $derived(new Set(gearTags));
	const upgradeSet = $derived(new Set(roomUpgrades));
	const decor = $derived(getRoomStyle(roomStyle));
	const lightMood = $derived(LIGHT_MOODS[decor.light]);
	const floorTex = $derived.by(() => {
		const set = decor.floor === 'scenario' ? floorTextures[roomScenario] : decorFloorTextures[decor.floor];
		return isDark ? set.dark : set.light;
	});
	const wallHex = $derived.by(() => {
		if (decor.wall !== 'scenario') {
			const paint = WALL_PAINTS[decor.wall];
			return isDark ? paint.dark : paint.light;
		}
		if (isDark) {
			if (roomScenario === 'night-shift') return '#121520';
			if (roomScenario === 'credit-curious') return '#1a181c';
			return '#18181f';
		}
		if (roomScenario === 'broke-intern') return '#d7dbe2';
		if (roomScenario === 'night-shift') return '#b8c0d0';
		if (roomScenario === 'credit-curious') return '#e3ded8';
		return '#f2f2f6';
	});
	const trimHex = $derived.by(() => {
		if (decor.wall !== 'scenario') return isDark ? '#2c2c38' : WALL_PAINTS[decor.wall].trim;
		if (isDark) return '#2c2c38';
		if (roomScenario === 'broke-intern') return '#9ba2ad';
		if (roomScenario === 'credit-curious') return '#3f352e';
		if (roomScenario === 'night-shift') return '#525b70';
		return '#bdbdc7';
	});
	const hasFurniture = $derived(interactiveRoom || showFurniture);

	const isFatigued = $derived(energy < 45 || status === 'burnout');
	const isStressed = $derived(stress >= 68 || status === 'burnout');
	const isOverloaded = $derived(routineMinutes > frictionTolerance);

	const effectiveMood = $derived.by(() => {
		if (status === 'burnout' || status === 'bankrupt') return 'wrecked';
		if (stress >= 72) return 'wired';
		if (energy < 40) return 'exhausted';
		if (vitality >= 75 && stress <= 38 && debt <= 50) return 'radiant';
		return expression;
	});

	const isDusk = $derived(interactiveRoom && hourOfDay >= 17 && hourOfDay < 20);
	const isNight = $derived(interactiveRoom && hourOfDay >= 20);
	const lampOn = $derived(isDusk || isNight || isDark || roomScenario === 'night-shift');

	// Realistic monochrome studio background + true blue daytime sky (never green!)
	const roomBgHex = $derived.by(() => {
		if (isDark) return '#111116';
		if (isNight) return '#161b2a';
		if (isDusk) return '#efe6dc';
		return '#ececf2';
	});

	const windowGlowHex = $derived.by(() => {
		if (roomScenario === 'night-shift' && !isNight) return '#2d3548';
		if (isNight) return '#141e33';
		if (isDusk || weather === 'golden') return '#fb923c';
		if (weather === 'rainy') return '#64748b';
		if (weather === 'cloudy') return '#94a3b8';
		if (hourOfDay < 12) return '#8cd0fc';
		return '#6db8f7';
	});

	const RAIN_STREAKS: { nx: number; offset: number; speed: number }[] = [
		{ nx: -0.82, offset: 0.1, speed: 1.4 },
		{ nx: -0.62, offset: 0.65, speed: 1.6 },
		{ nx: -0.4, offset: 0.3, speed: 1.5 },
		{ nx: -0.18, offset: 0.85, speed: 1.7 },
		{ nx: 0.04, offset: 0.2, speed: 1.55 },
		{ nx: 0.24, offset: 0.72, speed: 1.45 },
		{ nx: 0.44, offset: 0.42, speed: 1.65 },
		{ nx: 0.64, offset: 0.9, speed: 1.5 },
		{ nx: 0.82, offset: 0.15, speed: 1.6 }
	];
	const rainWindowBounds = $derived.by(() => {
		if (roomScenario === 'broke-intern') return { y: 1.98, halfW: 0.62, spanY: 0.46 };
		if (roomScenario === 'credit-curious') return { y: 1.56, halfW: 1.44, spanY: 1.94 };
		if (roomScenario === 'night-shift') return { y: 1.56, halfW: 0.15, spanY: 1.78 };
		if (roomScenario === 'nomad-minimalist') return { y: 1.62, halfW: 0.72, spanY: 1.38 };
		return { y: 1.56, halfW: 0.92, spanY: 1.76 };
	});
	let rainClock = $state(0);

	const keyLightIntensity = $derived(isNight ? 0.95 : isDusk ? 1.45 : isDark ? 1.6 : 1.85);
	const keyLightColor = $derived(isNight ? '#cbd5e1' : isDusk ? '#fed7aa' : '#fffaf0');

	// Retro 14 FPS stepped character idle + walk animation + smooth 60 FPS camera orbit
	const OBJECT_SPOTS: Record<RoomObjectId, { x: number; z: number; faceYaw: number }> = {
		bed: { x: -0.7, z: -0.58, faceYaw: -Math.PI * 0.65 },
		kitchen: { x: 0.7, z: -0.58, faceYaw: Math.PI * 0.65 },
		workout: { x: 0.62, z: 0.22, faceYaw: Math.PI * 0.45 },
		desk: { x: -0.62, z: 0.22, faceYaw: -Math.PI * 0.45 },
		shelf: { x: -0.52, z: -1.16, faceYaw: -Math.PI * 0.92 },
		poster: { x: -0.92, z: -1.18, faceYaw: -Math.PI * 0.86 },
		pet: { x: 0.15, z: 0.15, faceYaw: 0 },
		mirror: { x: 1.15, z: -0.45, faceYaw: Math.PI * 0.45 }
	};

	let elapsed = 0;
	let nextBlink = 2.6;
	let blinkAmount = $state(0);
	let breatheY = $state(0);
	let swayZ = $state(0);
	let headYaw = $state(0);
	let headPitch = $state(0);
	let jitterX = $state(0);
	let reactHopY = $state(0);
	let reactTimer = 0;
	let activeAction = $state<RoomObjectId | null>(null);
	let actionAnimTimer = $state(0);
	let actionSquatY = $state(0);
	let actionArmLeftX = $state(0);
	let actionArmRightX = $state(0);
	/** Arms raised for an action (typing, lifting…): the bottle is set down until they drop */
	const armsBusy = $derived(Math.abs(actionArmLeftX) > 0.05 || Math.abs(actionArmRightX) > 0.05);
	let charX = $state(0);
	let charZ = $state(0);
	let charYaw = $state(0);
	let walkSwing = $state(0);
	let walkPhase = 0;
	let walkTargetX = 0;
	let walkTargetZ = 0;
	let walkTargetYaw = 0;
	let returnHomeDelay = 0;

	// Wandering 3D Pixel Cat (“Mochi”) state when adopted
	let catX = $state(0.42);
	let catZ = $state(0.45);
	let catYaw = $state(-0.5);
	let catTargetX = 0.42;
	let catTargetZ = 0.45;
	let catPauseTimer = 2.4;
	let catTailWag = $state(0);
	let catBounceY = $state(0);
	let lastTriggerSeq = 0;

	let hoveredObj = $state<RoomObjectId | null>(null);
	let pulseObj = $state<RoomObjectId | null>(null);

	function triggerWalkAndAnim(id: RoomObjectId) {
		const spot =
			id === 'pet'
				? {
						x: THREE.MathUtils.clamp(catX - 0.34, -0.8, 0.8),
						z: THREE.MathUtils.clamp(catZ + 0.12, -0.9, 0.8),
						faceYaw: Math.atan2(catX - (catX - 0.34), catZ - (catZ + 0.12))
					}
				: OBJECT_SPOTS[id];
		walkTargetX = spot.x;
		walkTargetZ = spot.z;
		walkTargetYaw = spot.faceYaw;
		returnHomeDelay = 1.9;
		reactTimer = 0.36;
		activeAction = id;
		actionAnimTimer = 2.1;
		pulseObj = id;
		setTimeout(() => {
			if (pulseObj === id) pulseObj = null;
		}, 240);
	}

	$effect(() => {
		if (actionTrigger && actionTrigger.seq !== lastTriggerSeq) {
			lastTriggerSeq = actionTrigger.seq;
			triggerWalkAndAnim(actionTrigger.id);
		}
	});

	function handleEnter(id: RoomObjectId, e: IntersectionEvent<PointerEvent>) {
		if (!interactiveRoom) return;
		e.stopPropagation();
		hoveredObj = id;
		onObjectHover?.(id);
	}

	function handleLeave(id: RoomObjectId, e: IntersectionEvent<PointerEvent>) {
		if (!interactiveRoom) return;
		e.stopPropagation();
		if (hoveredObj === id) {
			hoveredObj = null;
			onObjectHover?.(null);
		}
	}

	function handleObjClick(id: RoomObjectId, e: IntersectionEvent<MouseEvent>) {
		if (!interactiveRoom || e.delta > 6) return; // Ignore drag-to-orbit or non-interactive CAS preview
		e.stopPropagation();
		triggerWalkAndAnim(id);
		onObjectClick?.(id);
	}

	const { camera } = useThrelte();
	let controlsTarget = $state<[number, number, number]>([0, 0.9, -0.1]);
	let orbitRef = $state<ThreeOrbitControls | undefined>(undefined);

	onDestroy(() => {
		torsoGeometry.dispose();
		headGeometry.dispose();
		for (const set of Object.values(HAIR_SHELLS)) {
			set.crown.dispose();
			set.sides.dispose();
		}
		toonGradient.dispose();
		for (const pair of [...Object.values(floorTextures), ...Object.values(decorFloorTextures)]) {
			pair.light.dispose();
			pair.dark.dispose();
		}
	});

	function lerpAngle(current: number, target: number, t: number): number {
		let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
		if (diff < -Math.PI) diff += Math.PI * 2;
		return current + diff * t;
	}

	useTask((delta) => {
		const dt = Math.min(delta, 0.05);
		elapsed += dt;

		// Quantize idle animation clock to 14 fps for crisp retro game charm
		const qTime = Math.floor(elapsed * 14) / 14;
		if (weather === 'rainy') {
			rainClock = qTime;
		}

		// prefers-reduced-motion: no idle breathing/sway, no hops or bounces, walks snap to target
		const calm = prefersReducedMotion.current;
		const breatheSpeed = isStressed ? 3.2 : isFatigued ? 1.4 : 2.0;
		breatheY = calm ? 0 : Math.sin(qTime * breatheSpeed) * 0.015;
		swayZ = calm ? 0 : Math.sin(qTime * 0.95) * (isFatigued ? 0.014 : 0.025);

		// Walk toward clicked room object, pause, then stroll back to center
		if (interactiveRoom) {
			const dx = walkTargetX - charX;
			const dz = walkTargetZ - charZ;
			const dist = Math.hypot(dx, dz);

			if (calm && dist > 0.03) {
				charX = walkTargetX;
				charZ = walkTargetZ;
				charYaw = walkTargetYaw;
				walkSwing = 0;
			} else if (dist > 0.03) {
				const step = Math.min(dist, dt * 1.9);
				charX += (dx / dist) * step;
				charZ += (dz / dist) * step;
				const moveYaw = Math.atan2(dx, dz);
				charYaw = lerpAngle(charYaw, moveYaw, Math.min(1, dt * 12));
				walkPhase += dt * 13;
				const steppedWalk = Math.floor(walkPhase * 3) / 3;
				walkSwing = Math.sin(steppedWalk) * 0.42;
			} else {
				walkSwing *= Math.max(0, 1 - dt * 14);
				charYaw = lerpAngle(charYaw, walkTargetYaw, Math.min(1, dt * 8));
				if (returnHomeDelay > 0) {
					returnHomeDelay = Math.max(0, returnHomeDelay - dt);
					if (returnHomeDelay === 0) {
						walkTargetX = 0;
						walkTargetZ = 0;
						walkTargetYaw = 0;
					}
				}
			}
		} else {
			charX = 0;
			charZ = 0;
			charYaw = 0;
			walkSwing = 0;
		}

		// Playful retro hop & per-object mini-animations (workout squats, desk typing, bed Zzz, pet crouch)
		if (reactTimer > 0) {
			reactTimer = Math.max(0, reactTimer - dt);
			const p = 1 - reactTimer / 0.36;
			reactHopY = calm ? 0 : Math.sin(p * Math.PI) * 0.12;
		} else {
			reactHopY = 0;
		}

		if (actionAnimTimer > 0) {
			actionAnimTimer = Math.max(0, actionAnimTimer - dt);
			if (activeAction === 'workout') {
				const sq = Math.abs(Math.sin(qTime * 9.5));
				actionSquatY = -sq * 0.14;
				actionArmLeftX = -sq * 2.1;
				actionArmRightX = -sq * 2.1;
			} else if (activeAction === 'desk') {
				actionSquatY = -0.04;
				actionArmLeftX = -1.05 + Math.sin(qTime * 22) * 0.18;
				actionArmRightX = -1.05 - Math.sin(qTime * 22) * 0.18;
			} else if (activeAction === 'kitchen') {
				actionSquatY = 0;
				actionArmLeftX = -0.65;
				actionArmRightX = -0.85 + Math.sin(qTime * 11) * 0.25;
			} else if (activeAction === 'pet') {
				actionSquatY = -0.15;
				actionArmLeftX = -0.7;
				actionArmRightX = -0.9 + Math.sin(qTime * 12) * 0.2;
			} else {
				actionSquatY = 0;
				actionArmLeftX = 0;
				actionArmRightX = 0;
			}
			if (actionAnimTimer === 0) {
				activeAction = null;
				actionSquatY = 0;
				actionArmLeftX = 0;
				actionArmRightX = 0;
			}
		}

		// Autonomous wandering 3D pixel cat (“Mochi”) when adopted
		if (upgradeSet.has('upg-room-cat')) {
			catTailWag = calm ? 0 : Math.sin(qTime * 6.5) * 0.4;
			const cdx = catTargetX - catX;
			const cdz = catTargetZ - catZ;
			const cdist = Math.hypot(cdx, cdz);
			if (cdist > 0.03) {
				const cstep = Math.min(cdist, dt * 0.55);
				catX += (cdx / cdist) * cstep;
				catZ += (cdz / cdist) * cstep;
				catYaw = lerpAngle(catYaw, Math.atan2(cdx, cdz), Math.min(1, dt * 8));
				catBounceY = calm ? 0 : Math.abs(Math.sin(qTime * 12)) * 0.025;
			} else {
				catBounceY = 0;
				catPauseTimer -= dt;
				if (catPauseTimer <= 0) {
					catPauseTimer = 2.6 + Math.random() * 3.2;
					catTargetX = (Math.random() - 0.5) * 1.3;
					catTargetZ = -0.45 + Math.random() * 1.1;
				}
			}
		}

		// Crisp retro blink (snaps shut cleanly)
		nextBlink -= dt;
		if (nextBlink <= 0) {
			if (nextBlink > -0.13) {
				blinkAmount = 1;
			} else {
				blinkAmount = 0;
				nextBlink = 2.5 + Math.random() * 2.8;
			}
		}

		// Head tracks pointer when facing front + nervous stress glances
		const stressGlance = isStressed ? Math.sin(qTime * 5.0) * 0.14 : 0;
		const isAtHome = Math.hypot(charX, charZ) < 0.08 && Math.abs(charYaw) < 0.25;
		const baseYaw = isAtHome ? pointerX * 0.34 + stressGlance : 0;
		const targetYaw = THREE.MathUtils.clamp(baseYaw, -0.5, 0.5);
		const fatiguePitch = isFatigued ? 0.16 : 0;
		const targetPitch = THREE.MathUtils.clamp(-pointerY * 0.18 + fatiguePitch, -0.22, 0.28);
		headYaw += (targetYaw - headYaw) * Math.min(1, dt * 8);
		headPitch += (targetPitch - headPitch) * Math.min(1, dt * 8);

		// Stepped cortisol jitter
		jitterX = isStressed ? Math.sin(qTime * 42) * 0.006 : 0;

		// Smooth 60 FPS camera glide between full-room, full-body, and CAS face close-up
		// Also adapts camera distance on narrow portrait phone viewports so the full room stays framed
		const cam = camera.current;
		if (cam) {
			const headCenterY = 1.56 * body.height;
			const aspect = cam instanceof THREE.PerspectiveCamera ? cam.aspect : 1;
			const portraitZoomOut =
				hasFurniture && aspect > 0 && aspect < 0.85 ? Math.min(2.15, (0.85 - aspect) * 4.2) : 0;
			const fullCamZ = (hasFurniture ? 4.05 : 3.25) + portraitZoomOut;
			const fullCamY = (hasFurniture ? 1.48 : 1.12) + portraitZoomOut * 0.16;
			const fullTargetY = (hasFurniture ? 0.86 : 0.94) + portraitZoomOut * 0.04;
			const desiredCamZ = cameraMode === 'closeup' ? 1.16 : fullCamZ;
			const desiredCamY = cameraMode === 'closeup' ? headCenterY + 0.02 : fullCamY;
			const desiredTargetY = cameraMode === 'closeup' ? headCenterY - 0.02 : fullTargetY;

			const horizDist = Math.hypot(cam.position.x, cam.position.z);
			if (horizDist > 0.001) {
				const nextDist = THREE.MathUtils.lerp(horizDist, desiredCamZ, Math.min(1, dt * 5));
				const scale = nextDist / horizDist;
				cam.position.x *= scale;
				cam.position.z *= scale;
			}
			cam.position.y = THREE.MathUtils.lerp(cam.position.y, desiredCamY, Math.min(1, dt * 5));
			if (orbitRef) {
				orbitRef.target.y = THREE.MathUtils.lerp(
					orbitRef.target.y,
					desiredTargetY,
					Math.min(1, dt * 5)
				);
				orbitRef.update();
			}
		}
	});

	const eyeScaleY = $derived.by(() => {
		if (blinkAmount > 0.5) return 0.12;
		if (effectiveMood === 'wired') return 1.25;
		if (effectiveMood === 'exhausted' || effectiveMood === 'wrecked') return 0.55;
		if (effectiveMood === 'chill') return 0.42;
		return 1.0;
	});

	const browTilt = $derived(
		effectiveMood === 'wired'
			? -0.22
			: effectiveMood === 'exhausted' || effectiveMood === 'wrecked'
				? 0.2
				: 0
	);

	const slouchPitch = $derived(isFatigued ? 0.12 : isOverloaded ? 0.055 : 0);
</script>

<!-- Retro Studio Background & Distance Fog -->
<T.Color attach="background" args={[roomBgHex]} />
<T.Fog attach="fog" args={[roomBgHex, 6.4, 15.5]} />

<!-- Camera + Drag-to-Rotate Turntable OrbitControls -->
<T.PerspectiveCamera
	makeDefault
	position={[0, hasFurniture ? 1.48 : 1.12, hasFurniture ? 4.05 : 3.25]}
	fov={hasFurniture ? 40 : 36}
>
	<OrbitControls
		bind:ref={orbitRef}
		target={controlsTarget}
		enablePan={false}
		enableZoom={false}
		enableDamping={!prefersReducedMotion.current}
		dampingFactor={0.09}
		minAzimuthAngle={-Math.PI * 0.24}
		maxAzimuthAngle={Math.PI * 0.24}
		minPolarAngle={Math.PI * 0.34}
		maxPolarAngle={Math.PI * 0.49}
	/>
</T.PerspectiveCamera>

<!-- Crisp Retro 3-Point Directional + Hemisphere Lighting (Dynamic Time-of-Day) -->
<T.HemisphereLight
	args={[
		lightMood.sky ?? (isNight ? '#94a3b8' : '#ffffff'),
		isDark || isNight ? '#1e2030' : '#cbd5e1',
		isNight ? 0.72 : isDark ? 1.0 : 1.25
	]}
/>
<T.DirectionalLight
	position={[2.6, 4.4, 3.6]}
	intensity={keyLightIntensity}
	color={lightMood.key ?? keyLightColor}
/>
{#if lightMood.accent && showRoom}
	<!-- Lighting-mood accent glow (Decorate dialog) -->
	<T.PointLight position={[-1.6, 2.4, -1.2]} color={lightMood.accent} intensity={1.4} distance={5.5} />
	{#if decor.light === 'neon'}
		<T.PointLight position={[1.6, 2.4, -1.2]} color="#22d3ee" intensity={1.2} distance={5.5} />
	{/if}
{/if}
<T.DirectionalLight position={[-2.6, 2.0, 1.6]} intensity={isNight ? 0.4 : 0.65} color="#dbeafe" />
<T.DirectionalLight
	position={[0, 2.4, -2.6]}
	intensity={isNight ? 0.35 : 0.55}
	color={windowGlowHex}
/>

<!-- RETRO PIXEL-3D ARCHITECTURAL STUDIO ROOM -->
{#if showRoom}
	<T.Group>
		<!-- Crisp Pixelated Checkered Floor -->
		<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
			<T.PlaneGeometry args={[16, 16]} />
			<T.MeshBasicMaterial map={floorTex} />
		</T.Mesh>

		<!-- Crisp Retro Drop Shadow Disc Under Feet (Follows Character) -->
		<T.Mesh
			rotation={[-Math.PI / 2, 0, 0]}
			position={[charX, 0.005, charZ + 0.02]}
			scale={[1.15 * body.hipX, 0.85, 1]}
		>
			<T.CircleGeometry args={[0.3, 10]} />
			<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark || isNight ? 0.48 : 0.18} />
		</T.Mesh>

		<!-- Flow State Golden/Blue Aura Ring Around Feet When 2+ Day Streak Is Active -->
		{#if flowActive}
			<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[charX, 0.012, charZ + 0.02]}>
				<T.RingGeometry args={[0.36, 0.44, 12]} />
				<T.MeshBasicMaterial color="#007aff" transparent opacity={0.85} />
			</T.Mesh>
			<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[charX, 0.014, charZ + 0.02]}>
				<T.RingGeometry args={[0.45, 0.49, 12]} />
				<T.MeshBasicMaterial color="#facc15" transparent opacity={0.7} />
			</T.Mesh>
		{/if}

		<!-- Back Studio Wall + Baseboard Trim -->
		<T.Mesh position={[0, 2.5, -2.2]}>
			<T.PlaneGeometry args={[16, 5.2]} />
			<T.MeshBasicMaterial color={wallHex} />
		</T.Mesh>
		<T.Mesh position={[0, 0.08, -2.18]}>
			<T.BoxGeometry args={[16, 0.16, 0.04]} />
			<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
		</T.Mesh>

		<!-- Scenario-Scaled Studio Window (Tiny Basement / Cozy Wood / Panoramic Loft) -->
		{#if roomScenario === 'broke-intern'}
			<!-- Cramped High Basement Window + Cardboard Moving Box Stack -->
			<T.Group position={[0, 1.98, -2.14]}>
				<T.Mesh>
					<T.PlaneGeometry args={[1.45, 0.72]} />
					<T.MeshBasicMaterial color={windowGlowHex} />
				</T.Mesh>
				<T.Mesh position={[0, 0.38, 0.02]}>
					<T.BoxGeometry args={[1.55, 0.06, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -0.38, 0.02]}>
					<T.BoxGeometry args={[1.55, 0.06, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-0.75, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 0.76, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.75, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 0.76, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0, 0.02]}>
					<T.BoxGeometry args={[0.05, 0.72, 0.04]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
			<!-- Unpacked Moving Cardboard Boxes Against Back Wall -->
			<T.Group position={[0.05, 0, -1.85]}>
				<T.Mesh position={[-0.22, 0.22, 0]}>
					<T.BoxGeometry args={[0.44, 0.44, 0.38]} />
					<T.MeshToonMaterial color="#c4955e" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-0.22, 0.22, 0.195]}>
					<T.BoxGeometry args={[0.42, 0.04, 0.01]} />
					<T.MeshBasicMaterial color="#9c7040" />
				</T.Mesh>
				<T.Mesh position={[0.24, 0.16, 0.04]} rotation={[0, 0.2, 0]}>
					<T.BoxGeometry args={[0.34, 0.32, 0.32]} />
					<T.MeshToonMaterial color="#b88852" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{:else if roomScenario === 'credit-curious'}
			<!-- Oversized Minimalist Panoramic Loft Window -->
			<T.Group position={[0, 1.56, -2.14]}>
				<T.Mesh>
					<T.PlaneGeometry args={[3.2, 2.3]} />
					<T.MeshBasicMaterial color={windowGlowHex} />
				</T.Mesh>
				<T.Mesh position={[0, 1.17, 0.02]}>
					<T.BoxGeometry args={[3.32, 0.06, 0.06]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -1.17, 0.02]}>
					<T.BoxGeometry args={[3.32, 0.06, 0.06]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-1.63, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 2.34, 0.06]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[1.63, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 2.34, 0.06]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-0.55, 0, 0.02]}>
					<T.BoxGeometry args={[0.04, 2.3, 0.04]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.55, 0, 0.02]}>
					<T.BoxGeometry args={[0.04, 2.3, 0.04]} />
					<T.MeshToonMaterial color="#1f232b" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{:else if roomScenario === 'night-shift'}
			<!-- Night-Shift Blackout Curtained Window -->
			<T.Group position={[0, 1.56, -2.14]}>
				<T.Mesh>
					<T.PlaneGeometry args={[2.1, 2.1]} />
					<T.MeshBasicMaterial color={windowGlowHex} />
				</T.Mesh>
				<!-- Heavy Navy Blackout Curtain Panels -->
				<T.Mesh position={[-0.64, 0, 0.04]}>
					<T.BoxGeometry args={[0.88, 2.2, 0.06]} />
					<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.64, 0, 0.04]}>
					<T.BoxGeometry args={[0.88, 2.2, 0.06]} />
					<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 1.12, 0.05]}>
					<T.BoxGeometry args={[2.3, 0.05, 0.05]} />
					<T.MeshToonMaterial color="#475569" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{:else if roomScenario === 'nomad-minimalist'}
			<!-- Compact Hostel Window + Hanging Travel Backpack -->
			<T.Group position={[0, 1.62, -2.14]}>
				<T.Mesh>
					<T.PlaneGeometry args={[1.7, 1.7]} />
					<T.MeshBasicMaterial color={windowGlowHex} />
				</T.Mesh>
				<T.Mesh position={[0, 0.87, 0.02]}>
					<T.BoxGeometry args={[1.82, 0.06, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -0.87, 0.02]}>
					<T.BoxGeometry args={[1.82, 0.06, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-0.88, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 1.74, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.88, 0, 0.02]}>
					<T.BoxGeometry args={[0.06, 1.74, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
			<!-- Carry-On Travel Backpack on Floor -->
			<T.Group position={[0.05, 0, -1.85]}>
				<T.Mesh position={[0, 0.28, 0]}>
					<T.BoxGeometry args={[0.34, 0.54, 0.22]} />
					<T.MeshToonMaterial color="#007aff" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0.2, 0.12]}>
					<T.BoxGeometry args={[0.24, 0.24, 0.06]} />
					<T.MeshToonMaterial color="#0055ba" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{:else}
			<!-- Clean Architectural Window (Mid-Burnout & Suburban Parent) + Night Stars -->
			<T.Group position={[0, 1.56, -2.14]}>
				<T.Mesh>
					<T.PlaneGeometry args={[2.1, 2.1]} />
					<T.MeshBasicMaterial color={windowGlowHex} />
				</T.Mesh>
				{#if isNight}
					<T.Mesh position={[-0.55, 0.55, 0.01]}>
						<T.BoxGeometry args={[0.05, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#ffffff" />
					</T.Mesh>
					<T.Mesh position={[0.45, 0.7, 0.01]}>
						<T.BoxGeometry args={[0.04, 0.04, 0.01]} />
						<T.MeshBasicMaterial color="#ffffff" />
					</T.Mesh>
					<T.Mesh position={[0.68, 0.25, 0.01]}>
						<T.BoxGeometry args={[0.05, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#fde68a" />
					</T.Mesh>
				{/if}
				<T.Mesh position={[0, 1.07, 0.02]}>
					<T.BoxGeometry args={[2.22, 0.07, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -1.07, 0.02]}>
					<T.BoxGeometry args={[2.22, 0.07, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-1.08, 0, 0.02]}>
					<T.BoxGeometry args={[0.07, 2.14, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[1.08, 0, 0.02]}>
					<T.BoxGeometry args={[0.07, 2.14, 0.06]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0, 0.02]}>
					<T.BoxGeometry args={[0.05, 2.1, 0.04]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -0.15, 0.02]}>
					<T.BoxGeometry args={[2.1, 0.05, 0.04]} />
					<T.MeshToonMaterial color={trimHex} gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
			{#if roomScenario === 'suburban-parent'}
				<!-- Nightstand with Baby Monitor + Glowing Green LED -->
				<T.Group position={[0.04, 0, -1.86]}>
					<T.Mesh position={[0, 0.24, 0]}>
						<T.BoxGeometry args={[0.38, 0.48, 0.34]} />
						<T.MeshToonMaterial color="#d4b896" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.54, 0.02]}>
						<T.BoxGeometry args={[0.14, 0.12, 0.08]} />
						<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.03, 0.56, 0.065]}>
						<T.BoxGeometry args={[0.03, 0.03, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
				</T.Group>
			{:else}
				<!-- Potted Pixel Plant by Window -->
				<T.Group position={[0, 0, -1.86]}>
					<T.Mesh position={[0, 0.14, 0]}>
						<T.CylinderGeometry args={[0.14, 0.11, 0.28, 6]} />
						<T.MeshToonMaterial color="#c46b3b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.36, 0]}>
						<T.IcosahedronGeometry args={[0.18, 0]} />
						<T.MeshToonMaterial color="#2f9e44" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.12, 0.45, 0.05]}>
						<T.IcosahedronGeometry args={[0.11, 0]} />
						<T.MeshToonMaterial color="#51cf66" gradientMap={toonGradient} />
					</T.Mesh>
				</T.Group>
			{/if}
		{/if}

		<!-- CLICKABLE STAT-BOOSTING 3D WALL POSTER (Back-Left Wall) + FLOATING WALL SHELVES (Back-Right Wall) -->
		{#if hasFurniture}
			{#if weather === 'rainy'}
				<!-- Animated 3D Pixel Raindrops Strictly Inside Window Glass Bounds (Behind Frame & Muntins) -->
				<T.Group position={[0, rainWindowBounds.y, -2.136]}>
					{#each RAIN_STREAKS as drop, idx (idx)}
						{@const progress = (rainClock * drop.speed + drop.offset) % 1}
						{@const dropX = drop.nx * rainWindowBounds.halfW}
						{@const dropY = rainWindowBounds.spanY * 0.5 - progress * rainWindowBounds.spanY}
						<T.Mesh position={[dropX, dropY, 0]} rotation={[0, 0, -0.09]}>
							<T.PlaneGeometry args={[0.018, 0.11]} />
							<T.MeshBasicMaterial color="#bae6fd" transparent opacity={0.78} />
						</T.Mesh>
					{/each}
				</T.Group>
			{/if}
			{@const posterX = roomScenario === 'credit-curious' ? -2.02 : -1.56}
			<T.Group
				position={[posterX, pulseObj === 'poster' ? 1.72 : 1.66, -2.14]}
				scale={hoveredObj === 'poster' ? 1.07 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('poster', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('poster', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('poster', e)}
			>
				<!-- Poster Frame / Hover Rim -->
				<T.Mesh position={[0, 0, 0]}>
					<T.BoxGeometry args={[0.72, 0.92, 0.035]} />
					<T.MeshToonMaterial
						color={hoveredObj === 'poster' ? '#007aff' : '#18181b'}
						gradientMap={toonGradient}
					/>
				</T.Mesh>

				{#if roomScenario === 'broke-intern'}
					<!-- SHIP IT Retro Terminal Poster (Green bars on dark ink) -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#0f172a" />
					</T.Mesh>
					<T.Mesh position={[-0.08, 0.22, 0.028]}>
						<T.BoxGeometry args={[0.32, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[0.02, 0.08, 0.028]}>
						<T.BoxGeometry args={[0.42, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#86efac" />
					</T.Mesh>
					<T.Mesh position={[-0.04, -0.06, 0.028]}>
						<T.BoxGeometry args={[0.36, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[0, -0.24, 0.028]}>
						<T.BoxGeometry args={[0.46, 0.14, 0.01]} />
						<T.MeshBasicMaterial color="#16a34a" />
					</T.Mesh>
				{:else if roomScenario === 'credit-curious'}
					<!-- COMPOUND > HYPE Rising Gold Chart Poster -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#18181b" />
					</T.Mesh>
					<T.Mesh position={[-0.18, -0.18, 0.028]}>
						<T.BoxGeometry args={[0.1, 0.14, 0.01]} />
						<T.MeshBasicMaterial color="#f59e0b" />
					</T.Mesh>
					<T.Mesh position={[-0.05, -0.1, 0.028]}>
						<T.BoxGeometry args={[0.1, 0.3, 0.01]} />
						<T.MeshBasicMaterial color="#fbbf24" />
					</T.Mesh>
					<T.Mesh position={[0.08, -0.02, 0.028]}>
						<T.BoxGeometry args={[0.1, 0.46, 0.01]} />
						<T.MeshBasicMaterial color="#fde047" />
					</T.Mesh>
					<T.Mesh position={[0.21, 0.08, 0.028]}>
						<T.BoxGeometry args={[0.1, 0.64, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
				{:else if roomScenario === 'night-shift'}
					<!-- CIRCADIAN STAR CHART Poster -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#1e1b4b" />
					</T.Mesh>
					<T.Mesh position={[0, 0.1, 0.028]}>
						<T.TorusGeometry args={[0.16, 0.03, 6, 8]} />
						<T.MeshBasicMaterial color="#38bdf8" />
					</T.Mesh>
					<T.Mesh position={[-0.14, 0.28, 0.028]}>
						<T.BoxGeometry args={[0.06, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#fde047" />
					</T.Mesh>
					<T.Mesh position={[0.18, -0.18, 0.028]}>
						<T.BoxGeometry args={[0.07, 0.07, 0.01]} />
						<T.MeshBasicMaterial color="#e0f2fe" />
					</T.Mesh>
					<T.Mesh position={[0, -0.28, 0.028]}>
						<T.BoxGeometry args={[0.42, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#7dd3fc" />
					</T.Mesh>
				{:else if roomScenario === 'suburban-parent'}
					<!-- BREATHE Botanical Print -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#f5f5f4" />
					</T.Mesh>
					<T.Mesh position={[0, 0.04, 0.028]}>
						<T.BoxGeometry args={[0.05, 0.44, 0.01]} />
						<T.MeshBasicMaterial color="#15803d" />
					</T.Mesh>
					<T.Mesh position={[-0.12, 0.12, 0.028]} rotation={[0, 0, 0.4]}>
						<T.BoxGeometry args={[0.18, 0.1, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[0.12, 0.02, 0.028]} rotation={[0, 0, -0.4]}>
						<T.BoxGeometry args={[0.18, 0.1, 0.01]} />
						<T.MeshBasicMaterial color="#16a34a" />
					</T.Mesh>
					<T.Mesh position={[0, -0.28, 0.028]}>
						<T.BoxGeometry args={[0.38, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#18181b" />
					</T.Mesh>
				{:else if roomScenario === 'nomad-minimalist'}
					<!-- WORLD MAP Pixel Print -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#0c4a6e" />
					</T.Mesh>
					<T.Mesh position={[-0.14, 0.14, 0.028]}>
						<T.BoxGeometry args={[0.2, 0.18, 0.01]} />
						<T.MeshBasicMaterial color="#fb923c" />
					</T.Mesh>
					<T.Mesh position={[0.14, 0.08, 0.028]}>
						<T.BoxGeometry args={[0.22, 0.24, 0.01]} />
						<T.MeshBasicMaterial color="#fdba74" />
					</T.Mesh>
					<T.Mesh position={[0.12, -0.18, 0.028]}>
						<T.BoxGeometry args={[0.14, 0.12, 0.01]} />
						<T.MeshBasicMaterial color="#fb923c" />
					</T.Mesh>
				{:else}
					<!-- MID-BURNOUT: 8 HOURS OR BUST Apple Blue Sleep Poster -->
					<T.Mesh position={[0, 0, 0.022]}>
						<T.PlaneGeometry args={[0.62, 0.82]} />
						<T.MeshBasicMaterial color="#0f172a" />
					</T.Mesh>
					<T.Mesh position={[0, 0.12, 0.028]}>
						<T.BoxGeometry args={[0.24, 0.24, 0.01]} />
						<T.MeshBasicMaterial color="#007aff" />
					</T.Mesh>
					<T.Mesh position={[0.07, 0.16, 0.032]}>
						<T.BoxGeometry args={[0.16, 0.16, 0.01]} />
						<T.MeshBasicMaterial color="#0f172a" />
					</T.Mesh>
					<T.Mesh position={[0, -0.16, 0.028]}>
						<T.BoxGeometry args={[0.42, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#f8fafc" />
					</T.Mesh>
					<T.Mesh position={[0, -0.27, 0.028]}>
						<T.BoxGeometry args={[0.3, 0.05, 0.01]} />
						<T.MeshBasicMaterial color="#60a5fa" />
					</T.Mesh>
				{/if}
			</T.Group>

			<!-- BACK-RIGHT WALL DECOR: Floating Wall Shelves (for cozy scenarios) + Purchasable Shop Boost Posters -->
			{@const rightWallX = roomScenario === 'credit-curious' ? 2.02 : 1.56}
			{#if roomScenario === 'mid-burnout' || roomScenario === 'suburban-parent' || roomScenario === 'nomad-minimalist' || roomScenario === 'credit-curious'}
				<!-- Floating Wall Shelf with Books & Mini Plant -->
				<T.Group position={[rightWallX, 1.52, -2.06]}>
					<T.Mesh position={[0, 0, 0]}>
						<T.BoxGeometry args={[0.76, 0.045, 0.2]} />
						<T.MeshToonMaterial
							color={roomScenario === 'credit-curious' ? '#27272a' : '#a67347'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Stacked Pixel Books -->
					<T.Mesh position={[-0.24, 0.11, 0]}>
						<T.BoxGeometry args={[0.06, 0.18, 0.14]} />
						<T.MeshToonMaterial color="#007aff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.17, 0.1, 0]}>
						<T.BoxGeometry args={[0.06, 0.16, 0.14]} />
						<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.1, 0.12, 0]}>
						<T.BoxGeometry args={[0.055, 0.2, 0.14]} />
						<T.MeshToonMaterial color="#ef4444" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Mini Succulent Pot -->
					<T.Mesh position={[0.2, 0.065, 0]}>
						<T.CylinderGeometry args={[0.06, 0.048, 0.09, 6]} />
						<T.MeshToonMaterial color="#e2e8f0" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.2, 0.14, 0]}>
						<T.IcosahedronGeometry args={[0.075, 0]} />
						<T.MeshToonMaterial color="#22c55e" gradientMap={toonGradient} />
					</T.Mesh>
				</T.Group>
			{/if}

			{#if completedTrophiesCount > 0}
				<!-- Persistent 3D Trophy Shelf (1 Golden Cup per Scenario Cleared Across Runs) -->
				<T.Group position={[rightWallX, 1.16, -2.06]}>
					<T.Mesh position={[0, 0, 0]}>
						<T.BoxGeometry args={[0.78, 0.04, 0.18]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					{#each Array.from({ length: Math.min(6, completedTrophiesCount) }, (_, i) => i) as tIdx (tIdx)}
						{@const tx = -0.28 + tIdx * 0.112}
						<T.Group position={[tx, 0.02, 0]}>
							<T.Mesh position={[0, 0.02, 0]}>
								<T.BoxGeometry args={[0.06, 0.03, 0.06]} />
								<T.MeshToonMaterial color="#475569" gradientMap={toonGradient} />
							</T.Mesh>
							<T.Mesh position={[0, 0.06, 0]}>
								<T.BoxGeometry args={[0.025, 0.05, 0.025]} />
								<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
							</T.Mesh>
							<T.Mesh position={[0, 0.11, 0]}>
								<T.BoxGeometry args={[0.07, 0.07, 0.07]} />
								<T.MeshBasicMaterial color="#facc15" />
							</T.Mesh>
						</T.Group>
					{/each}
				</T.Group>
			{/if}

			{#if projectShipped}
				<!-- Shipped Main Project Glowing Revenue Plaque on Back-Left Wall -->
				<T.Group position={[posterX, 1.02, -2.14]}>
					<T.Mesh>
						<T.BoxGeometry args={[0.62, 0.24, 0.035]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0, 0.02]}>
						<T.PlaneGeometry args={[0.56, 0.18]} />
						<T.MeshBasicMaterial color="#052e16" />
					</T.Mesh>
					<T.Mesh position={[-0.16, -0.02, 0.026]}>
						<T.BoxGeometry args={[0.06, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[-0.06, 0, 0.026]}>
						<T.BoxGeometry args={[0.06, 0.1, 0.01]} />
						<T.MeshBasicMaterial color="#4ade80" />
					</T.Mesh>
					<T.Mesh position={[0.04, 0.02, 0.026]}>
						<T.BoxGeometry args={[0.06, 0.14, 0.01]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[0.17, 0, 0.026]}>
						<T.BoxGeometry args={[0.12, 0.08, 0.01]} />
						<T.MeshBasicMaterial color="#facc15" />
					</T.Mesh>
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-poster-sleep') || upgradeSet.has('upg-poster-compound')}
				<!-- Shop-Purchased Boost Poster Hanging on Back-Right Wall -->
				<T.Group position={[rightWallX, 2.08, -2.14]}>
					<T.Mesh>
						<T.BoxGeometry args={[0.64, 0.72, 0.032]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0, 0.02]}>
						<T.PlaneGeometry args={[0.56, 0.64]} />
						<T.MeshBasicMaterial
							color={upgradeSet.has('upg-poster-compound') ? '#052e16' : '#172554'}
						/>
					</T.Mesh>
					<T.Mesh position={[0, 0.06, 0.026]}>
						<T.BoxGeometry args={[0.34, 0.16, 0.01]} />
						<T.MeshBasicMaterial
							color={upgradeSet.has('upg-poster-compound') ? '#22c55e' : '#38bdf8'}
						/>
					</T.Mesh>
					<T.Mesh position={[0, -0.14, 0.026]}>
						<T.BoxGeometry args={[0.4, 0.06, 0.01]} />
						<T.MeshBasicMaterial color="#f8fafc" />
					</T.Mesh>
				</T.Group>
			{/if}
		{/if}

		<!-- SCENARIO-SPECIFIC CLICKABLE 3D ROOM FURNITURE -->
		{#if hasFurniture}
			<!-- 1. SLEEP AREA (Back-Left): Floor Mattress / Platform Bed / Designer Recovery Bed -->
			<T.Group
				position={[-1.42, pulseObj === 'bed' ? 0.05 : 0, -1.08]}
				rotation={[0, 0.24, 0]}
				scale={hoveredObj === 'bed' ? 1.04 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('bed', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('bed', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('bed', e)}
			>
				{#if hoveredObj === 'bed'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
						<T.PlaneGeometry args={[1.22, 1.64]} />
						<T.MeshBasicMaterial color="#38bdf8" transparent opacity={0.28} />
					</T.Mesh>
				{/if}

				{#if roomScenario === 'broke-intern' && !upgradeSet.has('upg-bedframe')}
					<!-- SINGLE VIBE CODER: Bare Mattress Directly on the Floor (Lifts onto Oak Bedframe when upgraded!) -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[1.04, 1.44]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
					</T.Mesh>
					<T.Mesh position={[0, 0.085, 0]}>
						<T.BoxGeometry args={[0.96, 0.16, 1.38]} />
						<T.MeshToonMaterial color="#e5e7eb" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Slightly Rumpled Grey Blanket (draped cleanly proud of mattress) -->
					<T.Mesh position={[0.01, 0.17, 0.22]} rotation={[0, -0.04, 0]}>
						<T.BoxGeometry args={[0.99, 0.07, 0.92]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'bed' ? '#60a5fa' : '#4b5563'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Single Flat Slightly Crooked Pillow -->
					<T.Mesh position={[-0.06, 0.2, -0.46]} rotation={[0, 0.14, 0]}>
						<T.BoxGeometry args={[0.56, 0.08, 0.28]} />
						<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
					</T.Mesh>
				{:else if roomScenario === 'credit-curious'}
					<!-- LEVERAGED BIO-FOUNDER: Wide Low-Profile King Designer Bed + Warm LED Strip -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[1.24, 1.58]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.5 : 0.2} />
					</T.Mesh>
					<!-- Warm Underglow Strip -->
					<T.Mesh position={[0, 0.04, 0]}>
						<T.BoxGeometry args={[1.1, 0.04, 1.44]} />
						<T.MeshBasicMaterial color="#fbbf24" />
					</T.Mesh>
					<!-- Dark Walnut Platform Base & Wide Headboard -->
					<T.Mesh position={[0, 0.16, 0]}>
						<T.BoxGeometry args={[1.18, 0.2, 1.52]} />
						<T.MeshToonMaterial color="#3b2f2a" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.48, -0.73]}>
						<T.BoxGeometry args={[1.22, 0.54, 0.08]} />
						<T.MeshToonMaterial color="#2e2420" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Plush Designer Mattress & Charcoal Duvet (offset cleanly to prevent Z-fighting) -->
					<T.Mesh position={[0, 0.31, 0.01]}>
						<T.BoxGeometry args={[1.08, 0.15, 1.4]} />
						<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.385, 0.2]}>
						<T.BoxGeometry args={[1.13, 0.12, 1.06]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'bed' ? '#475569' : '#272b36'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Twin Plush White Pillows -->
					<T.Mesh position={[-0.27, 0.44, -0.49]}>
						<T.BoxGeometry args={[0.46, 0.12, 0.3]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.27, 0.44, -0.49]}>
						<T.BoxGeometry args={[0.46, 0.12, 0.3]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
				{:else}
					<!-- MID-LEVEL BURNOUT: Cozy Oak Platform Bed -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[1.08, 1.52]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
					</T.Mesh>
					<T.Mesh position={[0, 0.2, 0]}>
						<T.BoxGeometry args={[1.0, 0.18, 1.44]} />
						<T.MeshToonMaterial color="#8c5a35" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.45, 0.08, -0.66]}>
						<T.BoxGeometry args={[0.09, 0.16, 0.09]} />
						<T.MeshToonMaterial color="#6e4425" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.45, 0.08, -0.66]}>
						<T.BoxGeometry args={[0.09, 0.16, 0.09]} />
						<T.MeshToonMaterial color="#6e4425" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.45, 0.08, 0.66]}>
						<T.BoxGeometry args={[0.09, 0.16, 0.09]} />
						<T.MeshToonMaterial color="#6e4425" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.45, 0.08, 0.66]}>
						<T.BoxGeometry args={[0.09, 0.16, 0.09]} />
						<T.MeshToonMaterial color="#6e4425" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.5, -0.69]}>
						<T.BoxGeometry args={[1.02, 0.56, 0.08]} />
						<T.MeshToonMaterial color="#7b4d2c" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.35, 0.01]}>
						<T.BoxGeometry args={[0.92, 0.14, 1.34]} />
						<T.MeshToonMaterial color="#f1f5f9" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Duvet draped cleanly proud of mattress front (z=0.70 vs mattress z=0.68) -->
					<T.Mesh position={[0, 0.415, 0.21]}>
						<T.BoxGeometry args={[0.96, 0.12, 0.98]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'bed'
								? '#60a5fa'
								: roomScenario === 'night-shift'
									? '#1e293b'
									: roomScenario === 'nomad-minimalist'
										? '#f97316'
										: roomScenario === 'suburban-parent'
											? '#64748b'
											: '#007aff'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Folded top sheet offset cleanly behind duvet (no coplanar overlap) -->
					<T.Mesh position={[0, 0.425, -0.345]}>
						<T.BoxGeometry args={[0.94, 0.1, 0.12]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.475, -0.49]}>
						<T.BoxGeometry args={[0.64, 0.12, 0.28]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
			</T.Group>

			<!-- 2. FOOD / KITCHEN AREA (Back-Right): Milk-Crate Ramen / Mint Mini-Fridge / Smart Fridge -->
			<T.Group
				position={[1.45, pulseObj === 'kitchen' ? 0.05 : 0, -1.08]}
				rotation={[0, -0.26, 0]}
				scale={hoveredObj === 'kitchen' ? 1.04 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('kitchen', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('kitchen', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('kitchen', e)}
			>
				{#if hoveredObj === 'kitchen'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
						<T.PlaneGeometry args={[1.38, 0.72]} />
						<T.MeshBasicMaterial color="#22c55e" transparent opacity={0.28} />
					</T.Mesh>
				{/if}

				{#if roomScenario === 'broke-intern'}
					<!-- SINGLE VIBE CODER: Upturned Blue Milk Crate + Kettle + Ramen Cups + Big Water Jug -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[0.96, 0.56]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
					</T.Mesh>
					<!-- Plastic Milk Crate -->
					<T.Mesh position={[-0.1, 0.18, 0]}>
						<T.BoxGeometry args={[0.52, 0.36, 0.44]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'kitchen' ? '#60a5fa' : '#2563eb'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Electric Kettle -->
					<T.Mesh position={[-0.22, 0.48, 0]}>
						<T.CylinderGeometry args={[0.075, 0.085, 0.22, 6]} />
						<T.MeshToonMaterial color="#e2e8f0" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.22, 0.6, 0]}>
						<T.CylinderGeometry args={[0.07, 0.075, 0.03, 6]} />
						<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Stacked Instant Ramen Cups -->
					<T.Mesh position={[0.04, 0.42, 0.06]}>
						<T.CylinderGeometry args={[0.058, 0.046, 0.12, 6]} />
						<T.MeshToonMaterial color="#ef4444" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.04, 0.54, 0.06]}>
						<T.CylinderGeometry args={[0.058, 0.046, 0.12, 6]} />
						<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Big 5-Gallon Water Jug on Floor -->
					<T.Mesh position={[0.32, 0.2, 0.02]}>
						<T.CylinderGeometry args={[0.14, 0.14, 0.38, 6]} />
						<T.MeshToonMaterial color="#38bdf8" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.32, 0.42, 0.02]}>
						<T.CylinderGeometry args={[0.045, 0.06, 0.08, 6]} />
						<T.MeshToonMaterial color="#0284c7" gradientMap={toonGradient} />
					</T.Mesh>
				{:else if roomScenario === 'credit-curious'}
					<!-- LEVERAGED BIO-FOUNDER: Matte-Black Smart Fridge + Marble Island + Juicer -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[1.38, 0.66]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.18} />
					</T.Mesh>
					<T.Mesh position={[-0.34, 0.64, 0]}>
						<T.BoxGeometry args={[0.62, 1.28, 0.56]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'kitchen' ? '#334155' : '#181a20'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Smart Fridge Glowing Cyan Touchscreen -->
					<T.Mesh position={[-0.22, 0.86, 0.286]}>
						<T.PlaneGeometry args={[0.2, 0.32]} />
						<T.MeshBasicMaterial color="#38bdf8" />
					</T.Mesh>
					<!-- Marble Prep Island -->
					<T.Mesh position={[0.32, 0.38, 0]}>
						<T.BoxGeometry args={[0.66, 0.76, 0.54]} />
						<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.32, 0.79, 0]}>
						<T.BoxGeometry args={[0.7, 0.06, 0.58]} />
						<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Cold-Press Juicer & Organic Macro Bowl -->
					<T.Mesh position={[0.18, 0.92, -0.05]}>
						<T.BoxGeometry args={[0.14, 0.22, 0.14]} />
						<T.MeshToonMaterial color="#94a3b8" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.45, 0.86, 0.06]}>
						<T.CylinderGeometry args={[0.13, 0.09, 0.09, 6]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.45, 0.91, 0.06]}>
						<T.BoxGeometry args={[0.14, 0.05, 0.14]} />
						<T.MeshToonMaterial color="#22c55e" gradientMap={toonGradient} />
					</T.Mesh>
				{:else}
					<!-- MID-LEVEL BURNOUT: Mint Mini-Fridge + Butcher-Block Counter -->
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
						<T.PlaneGeometry args={[1.28, 0.62]} />
						<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
					</T.Mesh>
					<T.Mesh position={[-0.32, 0.48, 0]}>
						<T.BoxGeometry args={[0.56, 0.96, 0.54]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'kitchen' ? '#6ee7b7' : '#a7f3d0'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[-0.32, 0.68, 0.275]}>
						<T.BoxGeometry args={[0.54, 0.015, 0.01]} />
						<T.MeshBasicMaterial color="#065f46" />
					</T.Mesh>
					<T.Mesh position={[-0.1, 0.5, 0.285]}>
						<T.BoxGeometry args={[0.028, 0.18, 0.03]} />
						<T.MeshToonMaterial color="#cbd5e1" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.3, 0.36, 0]}>
						<T.BoxGeometry args={[0.64, 0.72, 0.52]} />
						<T.MeshToonMaterial color="#e2e8f0" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.3, 0.74, 0]}>
						<T.BoxGeometry args={[0.68, 0.05, 0.56]} />
						<T.MeshToonMaterial color="#b07d4f" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.18, 0.81, 0.04]}>
						<T.CylinderGeometry args={[0.12, 0.08, 0.09, 6]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.14, 0.86, 0.02]}>
						<T.BoxGeometry args={[0.07, 0.07, 0.07]} />
						<T.MeshToonMaterial color="#ef4444" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.22, 0.86, 0.05]}>
						<T.BoxGeometry args={[0.075, 0.07, 0.075]} />
						<T.MeshToonMaterial color="#22c55e" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.46, 0.86, -0.04]}>
						<T.CylinderGeometry args={[0.048, 0.06, 0.2, 6]} />
						<T.MeshToonMaterial color="#38bdf8" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
			</T.Group>

			<!-- 3. WORKOUT AREA (Front-Right): Floor Towel / Yoga Mat / Home Gym Rack -->
			<T.Group
				position={[1.18, pulseObj === 'workout' ? 0.05 : 0, 0.28]}
				rotation={[0, -0.32, 0]}
				scale={hoveredObj === 'workout' ? 1.05 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('workout', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('workout', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('workout', e)}
			>
				{#if hoveredObj === 'workout'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
						<T.PlaneGeometry args={[0.96, 1.38]} />
						<T.MeshBasicMaterial color="#10b981" transparent opacity={0.28} />
					</T.Mesh>
				{/if}

				{#if roomScenario === 'broke-intern'}
					<!-- SINGLE VIBE CODER: Worn Floor Towel + Two Makeshift Water-Jug Weights -->
					<T.Mesh position={[-0.08, 0.012, 0]}>
						<T.BoxGeometry args={[0.52, 0.016, 1.08]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'workout' ? '#93c5fd' : '#64748b'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[0.28, 0.1, 0.1]}>
						<T.BoxGeometry args={[0.12, 0.2, 0.12]} />
						<T.MeshToonMaterial color="#7dd3fc" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.28, 0.1, -0.14]}>
						<T.BoxGeometry args={[0.12, 0.2, 0.12]} />
						<T.MeshToonMaterial color="#7dd3fc" gradientMap={toonGradient} />
					</T.Mesh>
				{:else if roomScenario === 'credit-curious'}
					<!-- LEVERAGED BIO-FOUNDER: Black Rubber Gym Tile + Chrome Dumbbell Rack -->
					<T.Mesh position={[-0.06, 0.018, 0]}>
						<T.BoxGeometry args={[0.64, 0.028, 1.24]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'workout' ? '#334155' : '#18181b'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- 2-Tier Dumbbell Stand -->
					<T.Group position={[0.32, 0, -0.05]}>
						<T.Mesh position={[0, 0.24, 0]}>
							<T.BoxGeometry args={[0.2, 0.48, 0.52]} />
							<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
						</T.Mesh>
						<!-- Chrome Dumbbells -->
						<T.Mesh position={[0, 0.5, -0.14]} rotation={[0, 0, Math.PI / 2]}>
							<T.CylinderGeometry args={[0.05, 0.05, 0.24, 6]} />
							<T.MeshToonMaterial color="#cbd5e1" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0, 0.5, 0.14]} rotation={[0, 0, Math.PI / 2]}>
							<T.CylinderGeometry args={[0.05, 0.05, 0.24, 6]} />
							<T.MeshToonMaterial color="#cbd5e1" gradientMap={toonGradient} />
						</T.Mesh>
					</T.Group>
				{:else}
					<!-- MID-LEVEL BURNOUT: Sage Yoga Mat + Kettlebell -->
					<T.Mesh position={[-0.08, 0.016, 0]}>
						<T.BoxGeometry args={[0.56, 0.024, 1.2]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'workout' ? '#34d399' : '#10b981'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[-0.08, 0.045, -0.58]} rotation={[0, 0, Math.PI / 2]}>
						<T.CylinderGeometry args={[0.044, 0.044, 0.56, 6]} />
						<T.MeshToonMaterial color="#059669" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Group position={[0.3, 0, 0.14]}>
						<T.Mesh position={[0, 0.11, 0]}>
							<T.IcosahedronGeometry args={[0.115, 0]} />
							<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0, 0.24, 0]}>
							<T.BoxGeometry args={[0.14, 0.032, 0.036]} />
							<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[-0.056, 0.19, 0]}>
							<T.BoxGeometry args={[0.032, 0.1, 0.036]} />
							<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0.056, 0.19, 0]}>
							<T.BoxGeometry args={[0.032, 0.1, 0.036]} />
							<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
						</T.Mesh>
					</T.Group>
				{/if}
			</T.Group>

			<!-- 4. WORK DESK AREA (Front-Left): Vibe-Code Rig / Oak WFH Desk / Standing Podcast Desk -->
			<T.Group
				position={[-1.24, pulseObj === 'desk' ? 0.05 : 0, 0.22]}
				rotation={[0, 0.36, 0]}
				scale={hoveredObj === 'desk' ? 1.04 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('desk', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('desk', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('desk', e)}
			>
				{#if hoveredObj === 'desk'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.06]}>
						<T.PlaneGeometry args={[1.08, 0.88]} />
						<T.MeshBasicMaterial color="#f59e0b" transparent opacity={0.28} />
					</T.Mesh>
				{/if}
				<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
					<T.PlaneGeometry args={[0.92, 0.56]} />
					<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
				</T.Mesh>

				{#if roomScenario === 'broke-intern'}
					<!-- SINGLE VIBE CODER: Folding Plastic Table + Green Terminal Laptop + Energy Cans -->
					<T.Mesh position={[0, 0.66, 0]}>
						<T.BoxGeometry args={[0.88, 0.04, 0.48]} />
						<T.MeshToonMaterial color="#cbd5e1" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.38, 0.33, -0.18]}>
						<T.BoxGeometry args={[0.035, 0.66, 0.035]} />
						<T.MeshToonMaterial color="#64748b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.38, 0.33, -0.18]}>
						<T.BoxGeometry args={[0.035, 0.66, 0.035]} />
						<T.MeshToonMaterial color="#64748b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.38, 0.33, 0.18]}>
						<T.BoxGeometry args={[0.035, 0.66, 0.035]} />
						<T.MeshToonMaterial color="#64748b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.38, 0.33, 0.18]}>
						<T.BoxGeometry args={[0.035, 0.66, 0.035]} />
						<T.MeshToonMaterial color="#64748b" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Green-Terminal Vibe-Code Laptop -->
					<T.Mesh position={[-0.14, 0.7, 0.04]}>
						<T.BoxGeometry args={[0.32, 0.025, 0.22]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.14, 0.82, -0.06]} rotation={[-0.18, 0, 0]}>
						<T.BoxGeometry args={[0.32, 0.22, 0.022]} />
						<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.14, 0.82, -0.047]} rotation={[-0.18, 0, 0]}>
						<T.PlaneGeometry args={[0.27, 0.17]} />
						<T.MeshBasicMaterial color={hoveredObj === 'desk' ? '#86efac' : '#22c55e'} />
					</T.Mesh>
					<!-- Cardboard-Propped Second Monitor -->
					<T.Mesh position={[0.22, 0.74, -0.06]}>
						<T.BoxGeometry args={[0.22, 0.12, 0.18]} />
						<T.MeshToonMaterial color="#c4955e" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.22, 0.92, -0.08]}>
						<T.BoxGeometry args={[0.34, 0.22, 0.03]} />
						<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.22, 0.92, -0.063]}>
						<T.PlaneGeometry args={[0.3, 0.18]} />
						<T.MeshBasicMaterial color="#38bdf8" />
					</T.Mesh>
					<!-- Neon Energy Drink Cans -->
					<T.Mesh position={[0.34, 0.73, 0.12]}>
						<T.CylinderGeometry args={[0.026, 0.026, 0.11, 6]} />
						<T.MeshToonMaterial color="#a3e635" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.26, 0.73, 0.15]}>
						<T.CylinderGeometry args={[0.026, 0.026, 0.11, 6]} />
						<T.MeshToonMaterial color="#f43f5e" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Upturned Milk Crate Seat -->
					<T.Mesh position={[0, 0.2, 0.38]}>
						<T.BoxGeometry args={[0.34, 0.36, 0.34]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					{#if lampOn}
						<T.PointLight
							position={[0, 0.95, 0.05]}
							color="#86efac"
							intensity={0.95}
							distance={2.5}
						/>
					{/if}
				{:else if roomScenario === 'credit-curious'}
					<!-- LEVERAGED BIO-FOUNDER: Matte-Black Standing Desk + Ultrawide + Ring Light + Mic -->
					<T.Mesh position={[0, 0.76, 0]}>
						<T.BoxGeometry args={[0.98, 0.055, 0.54]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.38, 0.38, 0]}>
						<T.BoxGeometry args={[0.07, 0.76, 0.07]} />
						<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.38, 0.38, 0]}>
						<T.BoxGeometry args={[0.07, 0.76, 0.07]} />
						<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Ultrawide Monitor -->
					<T.Mesh position={[0, 0.85, -0.1]}>
						<T.BoxGeometry args={[0.07, 0.16, 0.07]} />
						<T.MeshToonMaterial color="#52525b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 1.0, -0.09]}>
						<T.BoxGeometry args={[0.64, 0.26, 0.035]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 1.0, -0.07]}>
						<T.PlaneGeometry args={[0.58, 0.21]} />
						<T.MeshBasicMaterial color={hoveredObj === 'desk' ? '#a5b4fc' : '#6366f1'} />
					</T.Mesh>
					<!-- Glowing Podcast Ring Light -->
					<T.Mesh position={[-0.34, 1.04, -0.04]}>
						<T.TorusGeometry args={[0.1, 0.018, 6, 8]} />
						<T.MeshBasicMaterial color={lampOn ? '#fef08a' : '#e2e8f0'} />
					</T.Mesh>
					{#if lampOn}
						<T.PointLight
							position={[-0.34, 1.04, 0.08]}
							color="#fef08a"
							intensity={1.15}
							distance={2.8}
						/>
					{/if}
					<!-- Podcast Boom Mic -->
					<T.Mesh position={[0.32, 0.9, 0.08]} rotation={[0.25, 0, 0.3]}>
						<T.CylinderGeometry args={[0.035, 0.035, 0.13, 6]} />
						<T.MeshToonMaterial color="#ef4444" gradientMap={toonGradient} />
					</T.Mesh>
				{:else}
					<!-- MID-LEVEL BURNOUT: Cozy Oak WFH Desk + Laptop + Desk Lamp + Mug -->
					<T.Mesh position={[0, 0.68, 0]}>
						<T.BoxGeometry args={[0.88, 0.05, 0.5]} />
						<T.MeshToonMaterial color="#a67347" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.39, 0.33, -0.2]}>
						<T.BoxGeometry args={[0.055, 0.66, 0.055]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.39, 0.33, -0.2]}>
						<T.BoxGeometry args={[0.055, 0.66, 0.055]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.39, 0.33, 0.2]}>
						<T.BoxGeometry args={[0.055, 0.66, 0.055]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.39, 0.33, 0.2]}>
						<T.BoxGeometry args={[0.055, 0.66, 0.055]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.02, 0.72, 0.04]}>
						<T.BoxGeometry args={[0.34, 0.025, 0.24]} />
						<T.MeshToonMaterial color="#cbd5e1" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.02, 0.84, -0.07]} rotation={[-0.18, 0, 0]}>
						<T.BoxGeometry args={[0.34, 0.24, 0.024]} />
						<T.MeshToonMaterial color="#94a3b8" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.02, 0.84, -0.056]} rotation={[-0.18, 0, 0]}>
						<T.PlaneGeometry args={[0.29, 0.19]} />
						<T.MeshBasicMaterial color={hoveredObj === 'desk' ? '#7dd3fc' : '#38bdf8'} />
					</T.Mesh>
					<T.Mesh position={[0.28, 0.75, 0.08]}>
						<T.CylinderGeometry args={[0.036, 0.034, 0.09, 6]} />
						<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Group position={[-0.3, 0.71, -0.1]}>
						<T.Mesh position={[0, 0.015, 0]}>
							<T.BoxGeometry args={[0.1, 0.03, 0.1]} />
							<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0, 0.13, -0.02]} rotation={[0.18, 0, 0]}>
							<T.BoxGeometry args={[0.022, 0.22, 0.022]} />
							<T.MeshToonMaterial color="#475569" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0.02, 0.24, 0.02]} rotation={[0.25, 0, -0.2]}>
							<T.CylinderGeometry args={[0.04, 0.085, 0.09, 6]} />
							<T.MeshToonMaterial
								color={lampOn ? '#fde047' : '#64748b'}
								gradientMap={toonGradient}
							/>
						</T.Mesh>
						{#if lampOn}
							<T.PointLight
								position={[0.04, 0.18, 0.06]}
								color="#fde68a"
								intensity={1.15}
								distance={2.8}
							/>
						{/if}
					</T.Group>
					<T.Mesh position={[0, 0.42, 0.36]}>
						<T.BoxGeometry args={[0.32, 0.05, 0.32]} />
						<T.MeshToonMaterial color="#475569" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.21, 0.36]}>
						<T.CylinderGeometry args={[0.03, 0.04, 0.4, 6]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
			</T.Group>

			<!-- 5. PROTOCOL STACK CUPBOARD / SHELF (Back-Center-Left): Click to open Active Stack -->
			<T.Group
				position={[-0.64, pulseObj === 'shelf' ? 0.05 : 0, -1.86]}
				scale={hoveredObj === 'shelf' ? 1.05 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('shelf', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('shelf', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('shelf', e)}
			>
				{#if hoveredObj === 'shelf'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.04]}>
						<T.PlaneGeometry args={[0.88, 0.56]} />
						<T.MeshBasicMaterial color="#007aff" transparent opacity={0.32} />
					</T.Mesh>
				{/if}
				<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
					<T.PlaneGeometry args={[0.74, 0.42]} />
					<T.MeshBasicMaterial color="#09090d" transparent opacity={isDark ? 0.45 : 0.16} />
				</T.Mesh>

				{#if roomScenario === 'broke-intern'}
					<!-- SINGLE VIBE CODER: Stacked Plastic Crates + Pine Plank Supplement Shelf -->
					<T.Mesh position={[-0.17, 0.18, 0]}>
						<T.BoxGeometry args={[0.3, 0.34, 0.32]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'shelf' ? '#3b82f6' : '#334155'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[0.17, 0.18, 0]}>
						<T.BoxGeometry args={[0.3, 0.34, 0.32]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'shelf' ? '#60a5fa' : '#475569'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[0, 0.37, 0]}>
						<T.BoxGeometry args={[0.7, 0.045, 0.35]} />
						<T.MeshToonMaterial color="#c4955e" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Second Tier Crate + Top Plank -->
					<T.Mesh position={[-0.25, 0.56, -0.02]}>
						<T.BoxGeometry args={[0.14, 0.34, 0.28]} />
						<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.25, 0.56, -0.02]}>
						<T.BoxGeometry args={[0.14, 0.34, 0.28]} />
						<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.75, -0.01]}>
						<T.BoxGeometry args={[0.7, 0.045, 0.34]} />
						<T.MeshToonMaterial color="#c4955e" gradientMap={toonGradient} />
					</T.Mesh>
				{:else if roomScenario === 'credit-curious'}
					<!-- LEVERAGED BIO-FOUNDER: Matte-Black & Walnut Apothecary Cupboard + LED Strip -->
					<T.Mesh position={[0, 0.44, 0]}>
						<T.BoxGeometry args={[0.68, 0.88, 0.34]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'shelf' ? '#27272a' : '#18181b'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Twin Walnut Cabinet Doors -->
					<T.Mesh position={[-0.16, 0.28, 0.176]}>
						<T.BoxGeometry args={[0.29, 0.48, 0.02]} />
						<T.MeshToonMaterial color="#3b2f2a" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.16, 0.28, 0.176]}>
						<T.BoxGeometry args={[0.29, 0.48, 0.02]} />
						<T.MeshToonMaterial color="#3b2f2a" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Brass Handles -->
					<T.Mesh position={[-0.04, 0.32, 0.195]}>
						<T.BoxGeometry args={[0.022, 0.1, 0.02]} />
						<T.MeshBasicMaterial color="#fbbf24" />
					</T.Mesh>
					<T.Mesh position={[0.04, 0.32, 0.195]}>
						<T.BoxGeometry args={[0.022, 0.1, 0.02]} />
						<T.MeshBasicMaterial color="#fbbf24" />
					</T.Mesh>
					<!-- Glowing Apple Blue Showcase Shelf Recess -->
					<T.Mesh position={[0, 0.71, 0.14]}>
						<T.BoxGeometry args={[0.6, 0.24, 0.08]} />
						<T.MeshBasicMaterial color="#0f172a" />
					</T.Mesh>
					<T.Mesh position={[0, 0.84, 0.15]}>
						<T.BoxGeometry args={[0.58, 0.022, 0.04]} />
						<T.MeshBasicMaterial color="#007aff" />
					</T.Mesh>
				{:else if roomScenario === 'night-shift'}
					<!-- NIGHT-SHIFT: Industrial Steel Medicine Locker -->
					<T.Mesh position={[0, 0.46, 0]}>
						<T.BoxGeometry args={[0.62, 0.92, 0.32]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'shelf' ? '#60a5fa' : '#334155'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<T.Mesh position={[0, 0.46, 0.168]}>
						<T.BoxGeometry args={[0.54, 0.82, 0.015]} />
						<T.MeshToonMaterial color="#475569" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Crisp White Medical Cross Accent -->
					<T.Mesh position={[0, 0.58, 0.18]}>
						<T.BoxGeometry args={[0.16, 0.05, 0.012]} />
						<T.MeshBasicMaterial color="#f8fafc" />
					</T.Mesh>
					<T.Mesh position={[0, 0.58, 0.18]}>
						<T.BoxGeometry args={[0.05, 0.16, 0.012]} />
						<T.MeshBasicMaterial color="#f8fafc" />
					</T.Mesh>
					<!-- Locker Handle -->
					<T.Mesh position={[0.21, 0.44, 0.185]}>
						<T.BoxGeometry args={[0.028, 0.12, 0.025]} />
						<T.MeshToonMaterial color="#e2e8f0" gradientMap={toonGradient} />
					</T.Mesh>
				{:else}
					<!-- MID-BURNOUT / SUBURBAN PARENT / NOMAD: Two-Tier Oak Supplement Cupboard -->
					<T.Mesh position={[0, 0.42, 0]}>
						<T.BoxGeometry args={[0.66, 0.84, 0.34]} />
						<T.MeshToonMaterial
							color={hoveredObj === 'shelf' ? '#c89463' : '#9c6b42'}
							gradientMap={toonGradient}
						/>
					</T.Mesh>
					<!-- Twin Cupboard Doors -->
					<T.Mesh position={[-0.155, 0.28, 0.175]}>
						<T.BoxGeometry args={[0.28, 0.48, 0.02]} />
						<T.MeshToonMaterial color="#b38052" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.155, 0.28, 0.175]}>
						<T.BoxGeometry args={[0.28, 0.48, 0.02]} />
						<T.MeshToonMaterial color="#b38052" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Apple Blue Accent Handles -->
					<T.Mesh position={[-0.04, 0.34, 0.194]}>
						<T.BoxGeometry args={[0.025, 0.08, 0.022]} />
						<T.MeshBasicMaterial color={hoveredObj === 'shelf' ? '#60a5fa' : '#007aff'} />
					</T.Mesh>
					<T.Mesh position={[0.04, 0.34, 0.194]}>
						<T.BoxGeometry args={[0.025, 0.08, 0.022]} />
						<T.MeshBasicMaterial color={hoveredObj === 'shelf' ? '#60a5fa' : '#007aff'} />
					</T.Mesh>
					<!-- Upper Top Shelf Trim -->
					<T.Mesh position={[0, 0.85, 0]}>
						<T.BoxGeometry args={[0.7, 0.04, 0.38]} />
						<T.MeshToonMaterial color="#7d5230" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}

				<!-- DYNAMIC PIXEL SUPPLEMENT BOTTLES & STACK JARS ON TOP OF CUPBOARD -->
				{@const bottleBaseY =
					roomScenario === 'broke-intern' ? 0.78 : roomScenario === 'night-shift' ? 0.92 : 0.88}
				<!-- Always visible anchor bottle + protocol binder -->
				<T.Mesh position={[-0.22, bottleBaseY + 0.075, 0.02]}>
					<T.CylinderGeometry args={[0.042, 0.042, 0.15, 6]} />
					<T.MeshToonMaterial color="#007aff" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[-0.22, bottleBaseY + 0.16, 0.02]}>
					<T.CylinderGeometry args={[0.032, 0.032, 0.026, 6]} />
					<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
				</T.Mesh>

				{#if activeHabitCount >= 2}
					<T.Mesh position={[-0.1, bottleBaseY + 0.06, 0.04]}>
						<T.CylinderGeometry args={[0.038, 0.038, 0.12, 6]} />
						<T.MeshToonMaterial color="#22c55e" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.1, bottleBaseY + 0.13, 0.04]}>
						<T.CylinderGeometry args={[0.028, 0.028, 0.022, 6]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}

				{#if activeHabitCount >= 3}
					<T.Mesh position={[0.03, bottleBaseY + 0.08, -0.02]}>
						<T.BoxGeometry args={[0.1, 0.16, 0.08]} />
						<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}

				{#if activeHabitCount >= 4}
					<T.Mesh position={[0.15, bottleBaseY + 0.065, 0.04]}>
						<T.CylinderGeometry args={[0.04, 0.04, 0.13, 6]} />
						<T.MeshToonMaterial color="#ef4444" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.15, bottleBaseY + 0.14, 0.04]}>
						<T.CylinderGeometry args={[0.03, 0.03, 0.022, 6]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}

				{#if activeHabitCount >= 5}
					<T.Mesh position={[0.25, bottleBaseY + 0.055, -0.01]}>
						<T.CylinderGeometry args={[0.036, 0.036, 0.11, 6]} />
						<T.MeshToonMaterial color="#8b5cf6" gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
			</T.Group>

			<!-- 6. STANDING VANITY MIRROR (Mid-Right): Click to edit hair, outfit & mood mid-run -->
			<T.Group
				position={[1.92, pulseObj === 'mirror' ? 0.05 : 0, -0.52]}
				rotation={[0, -0.55, 0]}
				scale={hoveredObj === 'mirror' ? 1.05 : 1}
				onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('mirror', e)}
				onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('mirror', e)}
				onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('mirror', e)}
			>
				{#if hoveredObj === 'mirror'}
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.06]}>
						<T.PlaneGeometry args={[0.68, 0.44]} />
						<T.MeshBasicMaterial color="#007aff" transparent opacity={0.3} />
					</T.Mesh>
				{/if}
				<!-- Mirror Frame & Kickstand -->
				<T.Mesh position={[0, 0.68, 0]} rotation={[-0.08, 0, 0]}>
					<T.BoxGeometry args={[0.5, 1.32, 0.05]} />
					<T.MeshToonMaterial
						color={hoveredObj === 'mirror' ? '#007aff' : '#18181b'}
						gradientMap={toonGradient}
					/>
				</T.Mesh>
				<!-- Reflective Mirror Glass + soft vertical reflection band (no hard glare stroke) -->
				<T.Mesh position={[0, 0.68, 0.03]} rotation={[-0.08, 0, 0]}>
					<T.PlaneGeometry args={[0.4, 1.2]} />
					<T.MeshBasicMaterial color={isDark ? '#334155' : '#dbeafe'} />
				</T.Mesh>
				<T.Mesh position={[-0.12, 0.68, 0.032]} rotation={[-0.08, 0, 0]}>
					<T.PlaneGeometry args={[0.07, 1.14]} />
					<T.MeshBasicMaterial color="#ffffff" transparent opacity={isDark ? 0.07 : 0.28} />
				</T.Mesh>
				<T.Mesh position={[-0.06, 0.68, 0.032]} rotation={[-0.08, 0, 0]}>
					<T.PlaneGeometry args={[0.025, 1.14]} />
					<T.MeshBasicMaterial color="#ffffff" transparent opacity={isDark ? 0.05 : 0.2} />
				</T.Mesh>
				<T.Mesh position={[0, 0.52, -0.22]} rotation={[0.26, 0, 0]}>
					<T.BoxGeometry args={[0.05, 1.06, 0.04]} />
					<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>

			<!-- PHYSICAL 3D ROOM GLOW-UP UPGRADES (Purchased in Shop) -->
			{#if upgradeSet.has('upg-cozy-rug')}
				<!-- Woven Monochrome + Apple Blue Pixel Rug Under Center Floor -->
				<T.Group position={[0, 0.003, -0.1]}>
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]}>
						<T.PlaneGeometry args={[1.95, 1.48]} />
						<T.MeshBasicMaterial color={isDark ? '#27272a' : '#18181b'} />
					</T.Mesh>
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
						<T.PlaneGeometry args={[1.76, 1.28]} />
						<T.MeshBasicMaterial color={isDark ? '#1e293b' : '#f4f4f8'} />
					</T.Mesh>
					<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
						<T.PlaneGeometry args={[1.48, 0.14]} />
						<T.MeshBasicMaterial color="#007aff" />
					</T.Mesh>
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-floor-lamp')}
				<!-- Warm Arc Standing Floor Lamp -->
				<T.Group position={[2.06, 0, -1.62]}>
					<T.Mesh position={[0, 0.03, 0]}>
						<T.CylinderGeometry args={[0.16, 0.18, 0.06, 8]} />
						<T.MeshToonMaterial color="#18181b" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.85, 0]}>
						<T.CylinderGeometry args={[0.025, 0.03, 1.66, 6]} />
						<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.12, 1.62, 0.06]}>
						<T.CylinderGeometry args={[0.11, 0.18, 0.24, 6]} />
						<T.MeshBasicMaterial color="#fef08a" />
					</T.Mesh>
					<T.PointLight
						position={[-0.12, 1.5, 0.12]}
						color="#fde68a"
						intensity={1.1}
						distance={3.8}
					/>
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-monstera')}
				<!-- Giant Monstera "Gerald" (in front of the window, right of center) -->
				<T.Group position={[0.62, 0, -1.72]}>
					<T.Mesh position={[0, 0.17, 0]}>
						<T.CylinderGeometry args={[0.2, 0.16, 0.34, 8]} />
						<T.MeshToonMaterial color="#c2410c" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0, 0.55, 0]}>
						<T.CylinderGeometry args={[0.025, 0.03, 0.5, 5]} />
						<T.MeshToonMaterial color="#166534" gradientMap={toonGradient} />
					</T.Mesh>
					{#each [[-0.22, 0.78, 0.05, 0.6], [0.2, 0.92, -0.04, -0.5], [0.02, 1.08, 0.08, 0.1], [-0.12, 0.62, -0.14, 1.1], [0.24, 0.66, 0.12, -1.0]] as [lx, ly, lz, rz] (`${lx}${ly}`)}
						<T.Mesh position={[lx, ly, lz]} rotation={[0.35, 0, rz]} scale={[1, 0.62, 0.16]}>
							<T.IcosahedronGeometry args={[0.2, 0]} />
							<T.MeshToonMaterial color={ly > 0.9 ? '#22c55e' : '#16a34a'} gradientMap={toonGradient} />
						</T.Mesh>
					{/each}
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-blackout-curtains')}
				<!-- Blackout curtains framing the window -->
				<T.Group position={[0, 0, -2.12]}>
					<T.Mesh position={[0, 3.18, 0.02]}>
						<T.BoxGeometry args={[2.9, 0.05, 0.05]} />
						<T.MeshToonMaterial color="#334155" gradientMap={toonGradient} />
					</T.Mesh>
					{#each [-1, 1] as side (side)}
						<T.Group position={[side * 1.3, 1.9, 0.05]}>
							{#each [-0.12, 0, 0.12] as fx (fx)}
								<T.Mesh position={[fx, 0, Math.abs(fx) > 0 ? 0.02 : 0]}>
									<T.BoxGeometry args={[0.13, 2.5, 0.05]} />
									<T.MeshToonMaterial
										color={fx === 0 ? '#312e81' : '#1e1b4b'}
										gradientMap={toonGradient}
									/>
								</T.Mesh>
							{/each}
						</T.Group>
					{/each}
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-neon-sign')}
				<!-- "TOUCH GRASS" neon hung in the window, above Gerald -->
				<T.Group position={[0.55, 2.2, -2.06]} scale={0.78}>
					<T.Mesh>
						<T.BoxGeometry args={[1.0, 0.36, 0.03]} />
						<T.MeshBasicMaterial color="#18181b" />
					</T.Mesh>
					{#each [0.15, -0.15] as by (by)}
						<T.Mesh position={[0, by, 0.02]}>
							<T.BoxGeometry args={[0.92, 0.025, 0.01]} />
							<T.MeshBasicMaterial color="#f0abfc" />
						</T.Mesh>
					{/each}
					{#each [-0.36, -0.22, -0.08, 0.1, 0.24, 0.38] as gx (gx)}
						<T.Mesh position={[gx, 0, 0.02]}>
							<T.BoxGeometry args={[0.09, 0.16, 0.01]} />
							<T.MeshBasicMaterial color="#4ade80" />
						</T.Mesh>
					{/each}
					<T.PointLight position={[0, 0, 0.35]} color="#d946ef" intensity={0.9} distance={2.6} />
				</T.Group>
			{/if}

			{#if upgradeSet.has('upg-room-cat')}
				<!-- WANDERING 3D PIXEL CAT (“MOCHI”): Click to pet (-8 Stress) -->
				<T.Group
					position={[catX, catBounceY + (pulseObj === 'pet' ? 0.06 : 0), catZ]}
					rotation={[0, catYaw, 0]}
					scale={hoveredObj === 'pet' ? 1.12 : 1}
					onpointerenter={(e: IntersectionEvent<PointerEvent>) => handleEnter('pet', e)}
					onpointerleave={(e: IntersectionEvent<PointerEvent>) => handleLeave('pet', e)}
					onclick={(e: IntersectionEvent<MouseEvent>) => handleObjClick('pet', e)}
				>
					{#if hoveredObj === 'pet'}
						<T.Mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
							<T.CircleGeometry args={[0.26, 8]} />
							<T.MeshBasicMaterial color="#ffb3c7" transparent opacity={0.45} />
						</T.Mesh>
					{/if}
					<!-- Cat Body -->
					<T.Mesh position={[0, 0.13, 0]}>
						<T.BoxGeometry args={[0.18, 0.14, 0.28]} />
						<T.MeshToonMaterial color="#f5e6d3" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Calico Patch -->
					<T.Mesh position={[0.04, 0.15, -0.02]}>
						<T.BoxGeometry args={[0.12, 0.12, 0.13]} />
						<T.MeshToonMaterial color="#d97706" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- 4 Little Paws -->
					<T.Mesh position={[-0.06, 0.04, 0.09]}>
						<T.BoxGeometry args={[0.05, 0.08, 0.05]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.06, 0.04, 0.09]}>
						<T.BoxGeometry args={[0.05, 0.08, 0.05]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[-0.06, 0.04, -0.09]}>
						<T.BoxGeometry args={[0.05, 0.08, 0.05]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<T.Mesh position={[0.06, 0.04, -0.09]}>
						<T.BoxGeometry args={[0.05, 0.08, 0.05]} />
						<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
					</T.Mesh>
					<!-- Cat Head, Ears & Pink Nose -->
					<T.Group position={[0, 0.23, 0.15]}>
						<T.Mesh>
							<T.BoxGeometry args={[0.17, 0.15, 0.15]} />
							<T.MeshToonMaterial color="#f5e6d3" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[-0.055, 0.1, 0]}>
							<T.BoxGeometry args={[0.05, 0.06, 0.04]} />
							<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0.055, 0.1, 0]}>
							<T.BoxGeometry args={[0.05, 0.06, 0.04]} />
							<T.MeshToonMaterial color="#d97706" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[-0.04, 0.01, 0.078]}>
							<T.BoxGeometry args={[0.025, 0.025, 0.01]} />
							<T.MeshBasicMaterial color="#111113" />
						</T.Mesh>
						<T.Mesh position={[0.04, 0.01, 0.078]}>
							<T.BoxGeometry args={[0.025, 0.025, 0.01]} />
							<T.MeshBasicMaterial color="#111113" />
						</T.Mesh>
						<T.Mesh position={[0, -0.02, 0.08]}>
							<T.BoxGeometry args={[0.03, 0.02, 0.01]} />
							<T.MeshBasicMaterial color="#fb7185" />
						</T.Mesh>
					</T.Group>
					<!-- Wagging Pixel Tail -->
					<T.Group position={[0, 0.17, -0.15]} rotation={[0.45, catTailWag, 0]}>
						<T.Mesh position={[0, 0.09, -0.03]}>
							<T.BoxGeometry args={[0.04, 0.2, 0.04]} />
							<T.MeshToonMaterial color="#27272a" gradientMap={toonGradient} />
						</T.Mesh>
					</T.Group>
					<!-- Floating Pink Pixel Heart When Petted -->
					{#if activeAction === 'pet' && actionAnimTimer > 0}
						<T.Mesh position={[0, 0.5 + (2.1 - actionAnimTimer) * 0.18, 0.08]}>
							<T.BoxGeometry args={[0.1, 0.1, 0.04]} />
							<T.MeshBasicMaterial color="#ff375f" />
						</T.Mesh>
					{/if}
				</T.Group>
			{/if}

			<!-- FLOATING 3D PIXEL ACTION PARTICLES (Bed Zzz, Desk $, Kitchen Steam) -->
			{#if activeAction === 'bed' && actionAnimTimer > 0}
				{@const lift = (2.1 - actionAnimTimer) * 0.22}
				<T.Group position={[charX, 1.85 + lift, charZ]}>
					<T.Mesh position={[-0.1, 0, 0]}>
						<T.BoxGeometry args={[0.08, 0.08, 0.04]} />
						<T.MeshBasicMaterial color="#38bdf8" />
					</T.Mesh>
					<T.Mesh position={[0.06, 0.16, 0]}>
						<T.BoxGeometry args={[0.1, 0.1, 0.04]} />
						<T.MeshBasicMaterial color="#60a5fa" />
					</T.Mesh>
					<T.Mesh position={[0.2, 0.34, 0]}>
						<T.BoxGeometry args={[0.12, 0.12, 0.04]} />
						<T.MeshBasicMaterial color="#93c5fd" />
					</T.Mesh>
				</T.Group>
			{:else if activeAction === 'desk' && actionAnimTimer > 0}
				{@const lift = (2.1 - actionAnimTimer) * 0.25}
				<T.Group position={[-1.1, 1.15 + lift, 0.2]}>
					<T.Mesh position={[-0.12, 0, 0]}>
						<T.BoxGeometry args={[0.09, 0.12, 0.03]} />
						<T.MeshBasicMaterial color="#22c55e" />
					</T.Mesh>
					<T.Mesh position={[0.14, 0.14, 0.04]}>
						<T.BoxGeometry args={[0.09, 0.12, 0.03]} />
						<T.MeshBasicMaterial color="#4ade80" />
					</T.Mesh>
				</T.Group>
			{:else if activeAction === 'kitchen' && actionAnimTimer > 0}
				{@const lift = (2.1 - actionAnimTimer) * 0.24}
				<T.Group position={[1.4, 1.1 + lift, -1.0]}>
					<T.Mesh position={[-0.08, 0, 0]}>
						<T.BoxGeometry args={[0.09, 0.09, 0.09]} />
						<T.MeshBasicMaterial color="#ffffff" transparent opacity={0.85} />
					</T.Mesh>
					<T.Mesh position={[0.09, 0.18, 0.04]}>
						<T.BoxGeometry args={[0.11, 0.11, 0.11]} />
						<T.MeshBasicMaterial color="#f1f5f9" transparent opacity={0.75} />
					</T.Mesh>
				</T.Group>
			{/if}
		{/if}

		<!-- RETRO LOW-POLY 3D ROOM PROPS (Appear when adopted) -->
		{#if gearSet.has('ice_tub')}
			<!-- Octagonal Retro Cryo-Plunge Barrel with Floating Blocky Ice Cubes -->
			<T.Group position={[0.64, 0, -1.52]}>
				<T.Mesh position={[0, 0.38, 0]}>
					<T.CylinderGeometry args={[0.31, 0.28, 0.76, 8]} />
					<T.MeshToonMaterial color="#38bdf8" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0.76, 0]}>
					<T.CylinderGeometry args={[0.33, 0.33, 0.05, 8]} />
					<T.MeshToonMaterial color="#e0f2fe" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0.786, 0]} rotation={[-Math.PI / 2, 0, 0]}>
					<T.CircleGeometry args={[0.28, 8]} />
					<T.MeshBasicMaterial color="#bae6fd" />
				</T.Mesh>
				<!-- Blocky Ice Cubes -->
				<T.Mesh position={[-0.08, 0.8, 0.05]} rotation={[0.2, 0.4, 0.1]}>
					<T.BoxGeometry args={[0.08, 0.06, 0.08]} />
					<T.MeshToonMaterial color="#f0f9ff" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.09, 0.795, -0.06]} rotation={[-0.1, 0.8, 0.2]}>
					<T.BoxGeometry args={[0.07, 0.05, 0.07]} />
					<T.MeshToonMaterial color="#ffffff" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{/if}

		{#if gearSet.has('supplement_clutter')}
			<!-- Blocky Retro Stack of Supplement Tubs on Floor beside Cupboard -->
			<T.Group position={[-0.95, 0, -1.52]}>
				<T.Mesh position={[0, 0.13, 0]}>
					<T.CylinderGeometry args={[0.09, 0.09, 0.26, 6]} />
					<T.MeshToonMaterial color="#6366f1" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0.275, 0]}>
					<T.CylinderGeometry args={[0.078, 0.078, 0.036, 6]} />
					<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
				</T.Mesh>

				<T.Mesh position={[0.17, 0.1, 0.07]}>
					<T.CylinderGeometry args={[0.075, 0.075, 0.2, 6]} />
					<T.MeshToonMaterial color="#f43f5e" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0.17, 0.215, 0.07]}>
					<T.CylinderGeometry args={[0.062, 0.062, 0.032, 6]} />
					<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
				</T.Mesh>

				<T.Mesh position={[0.06, 0.085, 0.17]}>
					<T.CylinderGeometry args={[0.066, 0.066, 0.17, 6]} />
					<T.MeshToonMaterial color="#f59e0b" gradientMap={toonGradient} />
				</T.Mesh>
			</T.Group>
		{/if}
	</T.Group>
{/if}

<!-- FULL-HEIGHT RETRO LOW-POLY 3D CHARACTER (Feet anchored at y=0, NO diamond) -->
<T.Group
	position={[charX + jitterX, reactHopY, charZ]}
	rotation={[0, charYaw, 0]}
	scale={[1, body.height, 1]}
>
	<!-- LEGS, BOTTOMS & SHOES (Pivoted at Hips for Retro Walk Cycle) -->
	{#snippet shoe()}
		{@const shoeColor = gearSet.has('walking_shoes') ? '#22c55e' : shoeMeta.color}
		<T.Group position={[0, 0.046, 0.032]}>
			{#if shoeMeta.kind === 'slide'}
				<!-- Socks & slides -->
				<T.Mesh position={[0, 0.07, -0.03]}>
					<T.CylinderGeometry args={[0.047 * body.limb, 0.045 * body.limb, 0.11, 6]} />
					<T.MeshToonMaterial color="#f8fafc" gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, 0.0, 0]}>
					<T.BoxGeometry args={[0.104 * body.limb, 0.03, 0.08 * body.limb]} />
					<T.MeshToonMaterial color={shoeColor} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -0.028, 0]}>
					<T.BoxGeometry args={[0.11 * body.limb, 0.03, 0.176 * body.limb]} />
					<T.MeshToonMaterial color={shoeMeta.sole} gradientMap={toonGradient} />
				</T.Mesh>
			{:else}
				<T.Mesh position={[0, shoeMeta.kind === 'flat' ? 0.0 : 0.012, 0]}>
					<T.BoxGeometry
						args={[0.105 * body.limb, shoeMeta.kind === 'flat' ? 0.042 : 0.065, 0.17 * body.limb]}
					/>
					<T.MeshToonMaterial color={shoeColor} gradientMap={toonGradient} />
				</T.Mesh>
				{#if shoeMeta.kind === 'high'}
					<!-- Boot shaft -->
					<T.Mesh position={[0, 0.085, -0.03]}>
						<T.BoxGeometry args={[0.1 * body.limb, 0.12, 0.11 * body.limb]} />
						<T.MeshToonMaterial color={shoeColor} gradientMap={toonGradient} />
					</T.Mesh>
				{:else if shoeMeta.kind === 'low'}
					<!-- Laces -->
					<T.Mesh position={[0, 0.046, 0.04]}>
						<T.BoxGeometry args={[0.05, 0.008, 0.06]} />
						<T.MeshBasicMaterial color="#f8fafc" />
					</T.Mesh>
				{:else if shoeMeta.kind === 'toe'}
					<!-- Five-toe "barefoot" shoes -->
					{#each [-0.036, -0.012, 0.012, 0.034] as tx (tx)}
						<T.Mesh position={[tx * body.limb, 0.0, 0.092 * body.limb]}>
							<T.BoxGeometry args={[0.018, 0.034, 0.02]} />
							<T.MeshToonMaterial color={shoeColor} gradientMap={toonGradient} />
						</T.Mesh>
					{/each}
				{/if}
				<T.Mesh position={[0, -0.032, 0]}>
					<T.BoxGeometry args={[0.112 * body.limb, 0.026, 0.178 * body.limb]} />
					<T.MeshToonMaterial color={shoeMeta.sole} gradientMap={toonGradient} />
				</T.Mesh>
			{/if}
		</T.Group>
	{/snippet}

	{#snippet leg(side: number)}
		<T.Group position={[side * 0.095 * body.hipX, 0.82, 0]} rotation={[-side * walkSwing, 0, 0]}>
			<T.Group position={[0, -0.82, 0]}>
				<T.Mesh position={[0, 0.65, 0]}>
					<T.CylinderGeometry
						args={[0.072 * body.limb * legFit, 0.056 * body.limb * legFit, 0.4, 6]}
					/>
					<T.MeshToonMaterial color={thighColor} gradientMap={toonGradient} />
				</T.Mesh>
				{#if pants === 'cargo'}
					<!-- Cargo pocket -->
					<T.Mesh position={[side * 0.066 * body.limb, 0.6, 0]}>
						<T.BoxGeometry args={[0.02, 0.1, 0.07]} />
						<T.MeshToonMaterial color={pantsMeta.accent} gradientMap={toonGradient} />
					</T.Mesh>
				{:else if pantsMeta.fit === 'shorts'}
					<!-- Shorts hem -->
					<T.Mesh position={[0, 0.47, 0]}>
						<T.CylinderGeometry args={[0.062 * body.limb, 0.062 * body.limb, 0.03, 6]} />
						<T.MeshToonMaterial color={pantsMeta.accent} gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
				<T.Mesh position={[0, 0.28, 0]}>
					<T.CylinderGeometry
						args={[0.054 * body.limb * legFit, 0.044 * body.limb * legFit, 0.38, 6]}
					/>
					<T.MeshToonMaterial color={shinColor} gradientMap={toonGradient} />
				</T.Mesh>
				{#if pants === 'jeans'}
					<!-- Rolled cuff -->
					<T.Mesh position={[0, 0.11, 0]}>
						<T.CylinderGeometry args={[0.05 * body.limb, 0.05 * body.limb, 0.034, 6]} />
						<T.MeshToonMaterial color={pantsMeta.accent} gradientMap={toonGradient} />
					</T.Mesh>
				{/if}
				{@render shoe()}
			</T.Group>
		</T.Group>
	{/snippet}

	<T.Group>
		{@render leg(-1)}
		{@render leg(1)}
		{#if pantsMeta.fit === 'skirt'}
			<T.Mesh position={[0, 0.68, 0]} scale={[body.hipX, 1, body.torsoZ * 0.85]}>
				<T.CylinderGeometry args={[0.16, 0.24, 0.3, 8]} />
				<T.MeshToonMaterial color={pantsMeta.color} gradientMap={toonGradient} />
			</T.Mesh>
		{/if}
	</T.Group>

	{#snippet arm(side: number)}
		<T.Group
			position={[side * armRig.shoulderX, 0.48, 0]}
			rotation={[
				0.06 + side * walkSwing * 0.7 + (side < 0 ? actionArmLeftX : actionArmRightX),
				0,
				side * armRig.splay
			]}
		>
			<!-- Shoulder cap -->
			<T.Mesh>
				<T.IcosahedronGeometry args={[armRig.upperR * 1.12, 0]} />
				<T.MeshToonMaterial color={armUpperColor} gradientMap={toonGradient} />
			</T.Mesh>
			<!-- Upper arm -->
			<T.Mesh position={[0, -armRig.upperLen / 2, 0]}>
				<T.CylinderGeometry args={[armRig.upperR, armRig.upperR * 0.86, armRig.upperLen, 6]} />
				<T.MeshToonMaterial color={armUpperColor} gradientMap={toonGradient} />
			</T.Mesh>
			{#if side < 0 && gearSet.has('cgm_patch')}
				<!-- CGM glucose sensor on the outer upper arm -->
				<T.Mesh
					position={[-armRig.upperR * 1.02, -armRig.upperLen * 0.4, 0]}
					rotation={[0, 0, Math.PI / 2]}
				>
					<T.CylinderGeometry args={[0.024, 0.024, 0.012, 8]} />
					<T.MeshBasicMaterial color="#ffffff" />
				</T.Mesh>
			{/if}
			<!-- Elbow pivot: forearm bends slightly forward -->
			<T.Group position={[0, -armRig.upperLen, 0]} rotation={[-0.16, 0, 0]}>
				<T.Mesh>
					<T.IcosahedronGeometry args={[armRig.upperR * 0.9, 0]} />
					<T.MeshToonMaterial color={armLowerColor} gradientMap={toonGradient} />
				</T.Mesh>
				<T.Mesh position={[0, -armRig.foreLen / 2, 0]}>
					<T.CylinderGeometry args={[armRig.foreR, armRig.foreR * 0.82, armRig.foreLen, 6]} />
					<T.MeshToonMaterial color={armLowerColor} gradientMap={toonGradient} />
				</T.Mesh>
				<!-- Blocky retro hand -->
				<T.Mesh position={[0, -armRig.foreLen - armRig.handH * 0.42, 0.006]}>
					<T.BoxGeometry args={[armRig.handW, armRig.handH, armRig.handW * 0.86]} />
					<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
				</T.Mesh>
				{#if side < 0 && gearSet.has('water_bottle') && !armsBusy}
					<!-- Hexagonal water bottle gripped in the fist: upright (cancels the elbow bend),
					     centered in the hand so cap and base poke out above and below the fingers -->
					<T.Group
						position={[0, -armRig.foreLen - armRig.handH * 0.42, armRig.handW * 0.18]}
						rotation={[0.16, 0, 0]}
					>
						<T.Mesh>
							<T.CylinderGeometry args={[0.028, 0.028, 0.17, 6]} />
							<T.MeshToonMaterial color="#38bdf8" gradientMap={toonGradient} />
						</T.Mesh>
						<T.Mesh position={[0, 0.1, 0]}>
							<T.CylinderGeometry args={[0.02, 0.024, 0.03, 6]} />
							<T.MeshToonMaterial color="#1e293b" gradientMap={toonGradient} />
						</T.Mesh>
					</T.Group>
				{/if}
				{#if side > 0 && gearSet.has('smart_ring')}
					<!-- Chunky cyan smart ring -->
					<T.Mesh position={[0.012, -armRig.foreLen - armRig.handH * 0.55, armRig.handW * 0.45]}>
						<T.BoxGeometry args={[0.032, 0.02, 0.032]} />
						<T.MeshBasicMaterial color="#38bdf8" />
					</T.Mesh>
				{/if}
			</T.Group>
		</T.Group>
	{/snippet}

	<!-- UPPER BODY (Stepped Retro Breathing, Sway, Action Squats & Fatigue Slouch) -->
	<T.Group position={[0, 0.82 + breatheY + actionSquatY, 0]} rotation={[slouchPitch, 0, swayZ]}>
		<!-- Low-Poly Faceted Torso -->
		<T.Mesh
			geometry={torsoGeometry}
			scale={[body.torsoX * topMeta.bulk, 1, body.torsoZ * topMeta.bulk]}
			position={[0, 0, 0]}
		>
			<T.MeshToonMaterial color={topMeta.top} gradientMap={toonGradient} />
		</T.Mesh>

		<!-- Top Details -->
		{#if outfit === 'hoodie'}
			<T.Mesh position={[0, 0.54, -0.03]} rotation={[0.35, 0, 0]} scale={[body.torsoX, 1, 1]}>
				<T.TorusGeometry args={[0.095, 0.034, 6, 8]} />
				<T.MeshToonMaterial color={topMeta.top} gradientMap={toonGradient} />
			</T.Mesh>
			<T.Mesh position={[-0.032, 0.44, 0.122 * body.torsoZ]}>
				<T.BoxGeometry args={[0.012, 0.14, 0.012]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
			<T.Mesh position={[0.032, 0.44, 0.122 * body.torsoZ]}>
				<T.BoxGeometry args={[0.012, 0.14, 0.012]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'techvest'}
			<T.Mesh position={[0, 0.28, 0.132 * body.torsoZ]}>
				<T.BoxGeometry args={[0.016, 0.48, 0.012]} />
				<T.MeshBasicMaterial color="#94a3b8" />
			</T.Mesh>
			<T.Mesh position={[0.065 * body.torsoX, 0.39, 0.128 * body.torsoZ]}>
				<T.BoxGeometry args={[0.048, 0.016, 0.012]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'athleisure'}
			<T.Mesh position={[0, 0.47, 0.124 * body.torsoZ]}>
				<T.BoxGeometry args={[0.018, 0.16, 0.014]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'linen'}
			<T.Mesh position={[0, 0.3, 0.13 * body.torsoZ]}>
				<T.BoxGeometry args={[0.02, 0.4, 0.01]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'tee'}
			<T.Mesh position={[0, 0.38, 0.13 * body.torsoZ]}>
				<T.BoxGeometry args={[0.06, 0.05, 0.01]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'turtleneck'}
			<T.Mesh position={[0, 0.6, 0]}>
				<T.CylinderGeometry args={[0.074 * body.headX, 0.08 * body.headX, 0.1, 8]} />
				<T.MeshToonMaterial color={topMeta.top} gradientMap={toonGradient} />
			</T.Mesh>
		{:else if outfit === 'blazer'}
			<!-- Open blazer over a white shirt -->
			<T.Mesh position={[0, 0.3, 0.133 * body.torsoZ]}>
				<T.BoxGeometry args={[0.06, 0.44, 0.01]} />
				<T.MeshBasicMaterial color="#f8fafc" />
			</T.Mesh>
			<T.Mesh position={[-0.045, 0.42, 0.136 * body.torsoZ]} rotation={[0, 0, -0.35]}>
				<T.BoxGeometry args={[0.03, 0.16, 0.012]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
			<T.Mesh position={[0.045, 0.42, 0.136 * body.torsoZ]} rotation={[0, 0, 0.35]}>
				<T.BoxGeometry args={[0.03, 0.16, 0.012]} />
				<T.MeshBasicMaterial color={topMeta.accent} />
			</T.Mesh>
		{:else if outfit === 'flannel'}
			<!-- Check pattern -->
			{#each [0.16, 0.3, 0.44] as y (y)}
				<T.Mesh position={[0, y, 0.128 * body.torsoZ]}>
					<T.BoxGeometry args={[0.26 * body.torsoX, 0.022, 0.01]} />
					<T.MeshBasicMaterial color={topMeta.accent} />
				</T.Mesh>
			{/each}
			{#each [-0.06, 0.06] as x (x)}
				<T.Mesh position={[x * body.torsoX, 0.3, 0.13 * body.torsoZ]}>
					<T.BoxGeometry args={[0.02, 0.48, 0.01]} />
					<T.MeshBasicMaterial color={topMeta.accent} />
				</T.Mesh>
			{/each}
		{:else if outfit === 'puffer'}
			<!-- Quilted bands -->
			{#each [[0.12, 0.17], [0.26, 0.152], [0.4, 0.18]] as [y, r] (y)}
				<T.Mesh
					position={[0, y, 0]}
					scale={[body.torsoX * topMeta.bulk * 1.03, 1, body.torsoZ * 0.7 * topMeta.bulk * 1.05]}
				>
					<T.CylinderGeometry args={[r, r, 0.022, 8, 1, true]} />
					<T.MeshToonMaterial color={topMeta.accent} gradientMap={toonGradient} />
				</T.Mesh>
			{/each}
		{/if}

		<!-- ARMS: shoulders sit on the torso's real edge, splayed just enough to clear the hips -->
		{@render arm(-1)}
		{@render arm(1)}

		<!-- NECK -->
		<T.Mesh position={[0, 0.61, 0]}>
			<T.CylinderGeometry args={[0.052 * body.headX, 0.062 * body.headX, 0.12, 6]} />
			<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
		</T.Mesh>

		<!-- LOW-POLY RETRO HEAD (Cursor Tracking, Crisp Pixel Eyes, Faceted Hair & Gear) -->
		<T.Group position={[0, 0.77, 0.01]} rotation={[headPitch, headYaw, 0]}>
			<!-- Faceted Head -->
			<T.Mesh
				geometry={headGeometry}
				scale={[gearSet.has('jaw_trainer') ? body.headX * 1.08 : body.headX, 1, 1]}
			>
				<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
			</T.Mesh>

			<!-- Blocky Retro Ears -->
			<T.Mesh position={[-0.125 * body.headX, 0.0, -0.01]}>
				<T.BoxGeometry args={[0.028, 0.058, 0.038]} />
				<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
			</T.Mesh>
			<T.Mesh position={[0.125 * body.headX, 0.0, -0.01]}>
				<T.BoxGeometry args={[0.028, 0.058, 0.038]} />
				<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
			</T.Mesh>

			<!-- Faceted Retro Nose -->
			<T.Mesh position={[0, -0.016, 0.132]}>
				<T.BoxGeometry args={[0.026, 0.036, 0.028]} />
				<T.MeshToonMaterial color={skinMat.skin} gradientMap={toonGradient} />
			</T.Mesh>

			<!-- CRISP RETRO PIXEL EYES (Super Readable at Pixel Resolution!) -->
			<T.Group position={[-0.046 * body.headX, 0.02, 0.122]} scale={[1, eyeScaleY, 1]}>
				<!-- Eye White -->
				<T.Mesh>
					<T.BoxGeometry args={[0.042, 0.034, 0.012]} />
					<T.MeshBasicMaterial color="#ffffff" />
				</T.Mesh>
				<!-- Pixel Iris/Pupil -->
				<T.Mesh position={[0, 0, 0.005]}>
					<T.BoxGeometry args={[0.022, 0.028, 0.008]} />
					<T.MeshBasicMaterial color="#111116" />
				</T.Mesh>
				<!-- 1-Pixel Specular Highlight -->
				<T.Mesh position={[-0.005, 0.006, 0.009]}>
					<T.BoxGeometry args={[0.008, 0.008, 0.004]} />
					<T.MeshBasicMaterial color="#ffffff" />
				</T.Mesh>
			</T.Group>

			<T.Group position={[0.046 * body.headX, 0.02, 0.122]} scale={[1, eyeScaleY, 1]}>
				<T.Mesh>
					<T.BoxGeometry args={[0.042, 0.034, 0.012]} />
					<T.MeshBasicMaterial color="#ffffff" />
				</T.Mesh>
				<T.Mesh position={[0, 0, 0.005]}>
					<T.BoxGeometry args={[0.022, 0.028, 0.008]} />
					<T.MeshBasicMaterial color="#111116" />
				</T.Mesh>
				<T.Mesh position={[-0.005, 0.006, 0.009]}>
					<T.BoxGeometry args={[0.008, 0.008, 0.004]} />
					<T.MeshBasicMaterial color="#ffffff" />
				</T.Mesh>
			</T.Group>

			<!-- Crisp Blocky Eyebrows -->
			<T.Mesh position={[-0.046 * body.headX, 0.056, 0.124]} rotation={[0, 0.12, browTilt]}>
				<T.BoxGeometry args={[0.044, 0.012, 0.012]} />
				<T.MeshBasicMaterial color={hairHex} />
			</T.Mesh>
			<T.Mesh
				position={[0.046 * body.headX, effectiveMood === 'skeptical' ? 0.066 : 0.056, 0.124]}
				rotation={[0, -0.12, effectiveMood === 'skeptical' ? 0.16 : -browTilt]}
			>
				<T.BoxGeometry args={[0.044, 0.012, 0.012]} />
				<T.MeshBasicMaterial color={hairHex} />
			</T.Mesh>

			<!-- Blocky Retro Mouth OR Hostage Mouth-Tape -->
			{#if gearSet.has('mouth_tape')}
				<T.Mesh position={[0, -0.066, 0.128]}>
					<T.BoxGeometry args={[0.082, 0.028, 0.01]} />
					<T.MeshToonMaterial color="#eee0c9" gradientMap={toonGradient} />
				</T.Mesh>
			{:else if effectiveMood === 'optimistic' || effectiveMood === 'radiant'}
				<T.Group position={[0, -0.068, 0.124]}>
					<T.Mesh>
						<T.BoxGeometry args={[0.042, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
					<T.Mesh position={[-0.024, 0.008, 0]}>
						<T.BoxGeometry args={[0.012, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
					<T.Mesh position={[0.024, 0.008, 0]}>
						<T.BoxGeometry args={[0.012, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
				</T.Group>
			{:else if effectiveMood === 'exhausted' || effectiveMood === 'wrecked'}
				<T.Group position={[0, -0.068, 0.124]}>
					<T.Mesh>
						<T.BoxGeometry args={[0.04, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
					<T.Mesh position={[-0.022, -0.008, 0]}>
						<T.BoxGeometry args={[0.012, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
					<T.Mesh position={[0.022, -0.008, 0]}>
						<T.BoxGeometry args={[0.012, 0.012, 0.01]} />
						<T.MeshBasicMaterial color={skinMat.lip} />
					</T.Mesh>
				</T.Group>
			{:else if effectiveMood === 'wired'}
				<T.Mesh position={[0, -0.068, 0.124]}>
					<T.BoxGeometry args={[0.032, 0.026, 0.01]} />
					<T.MeshBasicMaterial color={skinMat.lip} />
				</T.Mesh>
			{:else}
				<T.Mesh
					position={[0, -0.068, 0.124]}
					rotation={[0, 0, effectiveMood === 'skeptical' ? 0.12 : 0]}
				>
					<T.BoxGeometry args={[0.044, 0.012, 0.01]} />
					<T.MeshBasicMaterial color={skinMat.lip} />
				</T.Mesh>
			{/if}

			<!-- HAIRSTYLES: shells share the head's facets, details sit on top -->
			{#snippet shells(
				set: { crown: THREE.BufferGeometry; sides: THREE.BufferGeometry },
				color: string
			)}
				<T.Mesh geometry={set.crown}>
					<T.MeshToonMaterial {color} gradientMap={toonGradient} side={THREE.DoubleSide} />
				</T.Mesh>
				<T.Mesh geometry={set.sides}>
					<T.MeshToonMaterial {color} gradientMap={toonGradient} side={THREE.DoubleSide} />
				</T.Mesh>
			{/snippet}
			{#snippet hairBox(
				pos: [number, number, number],
				size: [number, number, number],
				rot: [number, number, number] = [0, 0, 0]
			)}
				<T.Mesh position={pos} rotation={rot}>
					<T.BoxGeometry args={size} />
					<T.MeshToonMaterial color={hairHex} gradientMap={toonGradient} />
				</T.Mesh>
			{/snippet}

			<T.Group scale={[body.headX, 1, 1]}>
				{#if hairStyle === 'buzz'}
					{@render shells(HAIR_SHELLS.tight, hairHex)}
				{:else if hairStyle === 'crew'}
					{@render shells(HAIR_SHELLS.short, hairHex)}
					{@render hairBox([0, 0.15, 0.1], [0.15, 0.035, 0.05], [0.5, 0, 0])}
				{:else if hairStyle === 'messy'}
					{@render shells(HAIR_SHELLS.full, hairHex)}
					{@render hairBox([-0.04, 0.17, 0.08], [0.11, 0.05, 0.08], [0.55, -0.2, -0.35])}
					{@render hairBox([0.05, 0.175, 0.06], [0.08, 0.045, 0.07], [0.35, 0.25, 0.4])}
					{@render hairBox([0.0, 0.19, -0.03], [0.09, 0.045, 0.08], [-0.3, 0.4, 0.15])}
				{:else if hairStyle === 'sidepart'}
					{@render shells(HAIR_SHELLS.short, hairHex)}
					{@render hairBox([0.02, 0.165, 0.085], [0.2, 0.04, 0.09], [0.45, 0, -0.18])}
					{@render hairBox([-0.1, 0.13, 0.07], [0.05, 0.05, 0.08], [0.3, 0, 0.5])}
				{:else if hairStyle === 'quiff'}
					{@render shells(HAIR_SHELLS.short, hairHex)}
					{@render hairBox([0, 0.2, 0.08], [0.15, 0.07, 0.1], [-0.45, 0, 0])}
					{@render hairBox([0, 0.19, 0.0], [0.13, 0.05, 0.1], [-0.15, 0, 0])}
				{:else if hairStyle === 'mohawk'}
					{@render shells(HAIR_SHELLS.tight, fadeHex)}
					{#each [[0.12, 0.06], [0.19, 0.0], [0.17, -0.07], [0.1, -0.13]] as [y, z] (z)}
						{@render hairBox([0, y + 0.035, z], [0.035, 0.09, 0.075])}
					{/each}
				{:else if hairStyle === 'bob'}
					{@render shells(HAIR_SHELLS.long, hairHex)}
					{@render hairBox([0, 0.13, 0.115], [0.2, 0.05, 0.03], [0.25, 0, 0])}
				{:else if hairStyle === 'long'}
					{@render shells(HAIR_SHELLS.long, hairHex)}
					{@render hairBox([0, -0.2, -0.1], [0.24, 0.24, 0.06], [0.12, 0, 0])}
					{@render hairBox([-0.132, -0.13, 0.0], [0.04, 0.24, 0.09])}
					{@render hairBox([0.132, -0.13, 0.0], [0.04, 0.24, 0.09])}
				{:else if hairStyle === 'ponytail'}
					{@render shells(HAIR_SHELLS.full, hairHex)}
					<T.Mesh position={[0, 0.07, -0.148]}>
						<T.BoxGeometry args={[0.05, 0.03, 0.03]} />
						<T.MeshBasicMaterial color="#111827" />
					</T.Mesh>
					{@render hairBox([0, -0.05, -0.18], [0.06, 0.2, 0.055], [0.35, 0, 0])}
				{:else if hairStyle === 'bun'}
					{@render shells(HAIR_SHELLS.full, hairHex)}
					<T.Mesh position={[0, 0.2, -0.07]}>
						<T.IcosahedronGeometry args={[0.068, 1]} />
						<T.MeshToonMaterial color={hairHex} gradientMap={toonGradient} />
					</T.Mesh>
				{:else if hairStyle === 'curly'}
					{@render shells(HAIR_SHELLS.full, hairHex)}
					{#each CURL_CLUSTERS as [cx, cy, cz, cr], idx (idx)}
						<T.Mesh position={[cx, cy, cz]}>
							<T.IcosahedronGeometry args={[cr, 0]} />
							<T.MeshToonMaterial color={hairHex} gradientMap={toonGradient} />
						</T.Mesh>
					{/each}
				{:else if hairStyle === 'afro'}
					{@render shells(HAIR_SHELLS.full, hairHex)}
					{#each AFRO_CLUSTERS as [cx, cy, cz, cr], idx (idx)}
						<T.Mesh position={[cx, cy, cz]}>
							<T.IcosahedronGeometry args={[cr, 1]} />
							<T.MeshToonMaterial color={hairHex} gradientMap={toonGradient} />
						</T.Mesh>
					{/each}
				{/if}
			</T.Group>

			<!-- CHUNKY RETRO AMBER BLUE-BLOCKER GLASSES -->
			{#if gearSet.has('amber_glasses')}
				<T.Group position={[0, 0.02, 0.136]}>
					<T.Mesh position={[-0.048, 0, 0]}>
						<T.BoxGeometry args={[0.062, 0.044, 0.008]} />
						<T.MeshBasicMaterial color="#f59e0b" transparent opacity={0.72} />
					</T.Mesh>
					<T.Mesh position={[0.048, 0, 0]}>
						<T.BoxGeometry args={[0.062, 0.044, 0.008]} />
						<T.MeshBasicMaterial color="#f59e0b" transparent opacity={0.72} />
					</T.Mesh>
					<T.Mesh position={[0, 0.006, 0]}>
						<T.BoxGeometry args={[0.036, 0.01, 0.01]} />
						<T.MeshBasicMaterial color="#451a03" />
					</T.Mesh>
					<T.Mesh position={[-0.086, 0.004, -0.055]}>
						<T.BoxGeometry args={[0.01, 0.01, 0.115]} />
						<T.MeshBasicMaterial color="#451a03" />
					</T.Mesh>
					<T.Mesh position={[0.086, 0.004, -0.055]}>
						<T.BoxGeometry args={[0.01, 0.01, 0.115]} />
						<T.MeshBasicMaterial color="#451a03" />
					</T.Mesh>
				</T.Group>
			{/if}

			<!-- CHUNKY RETRO RED-LIGHT LED VISOR -->
			{#if gearSet.has('red_light')}
				<T.Group position={[0, 0.004, 0.14]}>
					<T.Mesh>
						<T.BoxGeometry args={[0.17, 0.115, 0.014]} />
						<T.MeshBasicMaterial color="#ef4444" transparent opacity={0.5} />
					</T.Mesh>
					<T.PointLight color="#ef4444" intensity={0.55} distance={0.75} />
				</T.Group>
			{/if}
		</T.Group>
	</T.Group>
</T.Group>
