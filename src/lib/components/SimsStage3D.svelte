<script lang="ts">
	import { onMount } from 'svelte';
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
	import type { RoomObjectId, RoomStyle, RunStatus, VisualGearTag, WeatherKind } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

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
		pixelDpr?: number;
		isDark?: boolean;
		class?: string;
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
		pants,
		shoes,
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
		pixelDpr = 0.34,
		isDark,
		class: className
	}: Props = $props();

	let pointerX = $state(0);
	let pointerY = $state(0);
	let detectedDark = $state(false);
	let isHoveringObject = $state(false);

	// Client-only dynamic imports keep Three.js & Threlte completely out of the Cloudflare Workers SSR bundle
	let CanvasComp = $state<typeof import('@threlte/core').Canvas | null>(null);
	let SceneComp = $state<typeof import('#lib/components/SimsScene.svelte').default | null>(null);
	let createRetroRenderer = $state<
		((canvas: HTMLCanvasElement) => import('three').WebGLRenderer) | null
	>(null);

	const resolvedDark = $derived(isDark ?? detectedDark);

	onMount(() => {
		const syncTheme = () => {
			detectedDark = document.documentElement.classList.contains('dark');
		};
		syncTheme();

		const observer = new MutationObserver(syncTheme);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class']
		});

		let active = true;
		void Promise.all([
			import('@threlte/core'),
			import('#lib/components/SimsScene.svelte'),
			import('three')
		]).then(([threlteMod, sceneMod, threeMod]) => {
			if (!active) return;
			createRetroRenderer = (canvas: HTMLCanvasElement) =>
				new threeMod.WebGLRenderer({
					canvas,
					antialias: false,
					alpha: false,
					powerPreference: 'high-performance'
				});
			CanvasComp = threlteMod.Canvas;
			SceneComp = sceneMod.default;
		});

		return () => {
			active = false;
			observer.disconnect();
		};
	});

	function handlePointerMove(e: PointerEvent) {
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return;
		pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
		pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
	}
	function handleHover(id: RoomObjectId | null) {
		isHoveringObject = id !== null;
		onObjectHover?.(id);
	}
</script>

<div
	role="presentation"
	onpointermove={handlePointerMove}
	class={cn(
		'relative h-full w-full [&_canvas]:[image-rendering:pixelated]',
		isHoveringObject ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing',
		className
	)}
>
	{#if CanvasComp && SceneComp && createRetroRenderer}
		{@const Canvas = CanvasComp}
		{@const SimsScene = SceneComp}
		<Canvas
			dpr={pixelDpr}
			createRenderer={createRetroRenderer}
			toneMapping={0}
			shadows={false}
		>
			<SimsScene
				{bodyType}
				{heightCm}
				{muscle}
				{bodyFat}
				{skinTone}
				{hairStyle}
				{hairColor}
				{expression}
				{outfit}
				{pants}
				{shoes}
				{vitality}
				{energy}
				{stress}
				{debt}
				{routineMinutes}
				{frictionTolerance}
				{gearTags}
				{activeHabitCount}
				{roomUpgrades}
				{roomStyle}
				{actionTrigger}
				{status}
				{cameraMode}
				{showRoom}
				{showFurniture}
				{interactiveRoom}
				{roomScenario}
				{hourOfDay}
				{weather}
				{flowActive}
				{projectShipped}
				{completedTrophiesCount}
				{onObjectClick}
				onObjectHover={handleHover}
				{pointerX}
				{pointerY}
				isDark={resolvedDark}
			/>
		</Canvas>
	{:else}
		<div
			class="flex h-full w-full items-center justify-center bg-secondary/35 text-xs text-muted-foreground"
		>
			Loading 3D studio...
		</div>
	{/if}
</div>
