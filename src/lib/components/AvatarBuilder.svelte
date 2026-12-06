<script lang="ts">
	import { untrack } from 'svelte';
	import {
		createForm,
		Field,
		Form,
		getInput,
		setErrors,
		setInput,
		useField
	} from '@formisch/svelte';
	import type { SubmitHandler } from '@formisch/svelte';
	import * as v from 'valibot';
	import BodyEffects from '#lib/components/BodyEffects.svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import {
		HAIR_COLOR_OPTIONS,
		HAIR_STYLE_OPTIONS,
		PANTS_OPTIONS,
		SHOE_OPTIONS,
		TOP_OPTIONS
	} from '#lib/avatar/wardrobe.js';
	import PixelOptionThumb from '#lib/components/PixelOptionThumb.svelte';
	import SimsStage3D from '#lib/components/SimsStage3D.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as UiField from '#lib/components/ui/field/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import {
		AvatarBuilderSchema,
		AvatarStep1Schema,
		AvatarStep2Schema,
		AvatarStep3Schema,
		deriveBodyTypeFromSliders,
		type AvatarBuilderOutput,
		type BodyType,
		type BudgetPreset,
		type Expression,
		type HairColor,
		type HairStyle,
		type Outfit,
		type Pants,
		type Shoes,
		type PrimaryGoal,
		type Sex,
		type SkinTone,
		type StarterItemId
	} from '#lib/schemas/onboarding.js';
	import {
		BIO_BACKUP_DAILY_DIVIDEND,
		BODY_TYPE_META,
		BUDGET_PRESETS,
		GOAL_PERKS,
		STARTER_ITEMS
	} from '#lib/sim/deck.js';
	import { getRoomObjectsForPreset } from '#lib/sim/engine.js';
	import type { RunOptions, VisualGearTag } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		accountHandle: string;
		initialPreset?: BudgetPreset;
		isSubmitting: boolean;
		serverError: string | null;
		onBackToAccount: () => void;
		onComplete: (avatar: AvatarBuilderOutput, options: RunOptions) => Promise<void> | void;
	}

	let {
		accountHandle,
		initialPreset = 'broke-intern',
		isSubmitting,
		serverError,
		onBackToAccount,
		onComplete
	}: Props = $props();

	let step = $state<1 | 2 | 3>(1);
	let manualZoom = $state<'auto' | 'full' | 'closeup'>('auto');
	let focusZone = $state<'room' | 'face'>('room');
	let hardcoreMode = $state(false);
	let consentNudges = $state(false);
	let consentBioBackup = $state(false);

	const initialDisplayName = untrack(() =>
		accountHandle === 'guest_subject' || accountHandle.startsWith('player_')
			? 'Alex'
			: accountHandle
	);

	const avatarForm = createForm({
		schema: AvatarBuilderSchema,
		validate: 'submit',
		revalidate: 'input',
		initialInput: {
			displayName: initialDisplayName,
			bodyType: 'average' as BodyType,
			sex: 'unspecified' as Sex,
			heightCm: 175,
			muscle: 45,
			bodyFat: 35,
			skinTone: 'warm' as SkinTone,
			hairStyle: 'messy' as HairStyle,
			hairColor: 'espresso' as HairColor,
			expression: 'optimistic' as Expression,
			outfit: 'hoodie' as Outfit,
			pants: 'joggers' as Pants,
			shoes: 'sneakers' as Shoes,
			starterItems: ['water-bottle'] as StarterItemId[],
			budgetPreset: untrack(() => initialPreset),
			primaryGoal: 'sanity' as PrimaryGoal
		}
	});

	const starterItemsField = useField(avatarForm, { path: ['starterItems'] });

	const liveDisplayName = $derived(getInput(avatarForm, { path: ['displayName'] }) ?? 'Alex');
	const liveHeightCm = $derived(getInput(avatarForm, { path: ['heightCm'] }) ?? 175);
	const liveMuscle = $derived(getInput(avatarForm, { path: ['muscle'] }) ?? 45);
	const liveBodyFat = $derived(getInput(avatarForm, { path: ['bodyFat'] }) ?? 35);
	const liveBodyType = $derived<BodyType>(
		deriveBodyTypeFromSliders(liveHeightCm, liveMuscle, liveBodyFat)
	);
	const liveSkinTone = $derived(getInput(avatarForm, { path: ['skinTone'] }) ?? 'warm');
	const liveHairStyle = $derived(getInput(avatarForm, { path: ['hairStyle'] }) ?? 'messy');
	const liveHairColor = $derived(getInput(avatarForm, { path: ['hairColor'] }) ?? 'espresso');
	const liveExpression = $derived(getInput(avatarForm, { path: ['expression'] }) ?? 'optimistic');
	const liveOutfit = $derived(getInput(avatarForm, { path: ['outfit'] }) ?? 'hoodie');
	const livePants = $derived(getInput(avatarForm, { path: ['pants'] }) ?? 'joggers');
	const liveShoes = $derived(getInput(avatarForm, { path: ['shoes'] }) ?? 'sneakers');
	const liveStarterItems = $derived(
		(starterItemsField.input ?? []).filter((id): id is StarterItemId => Boolean(id))
	);
	const liveBudgetPreset = $derived(
		getInput(avatarForm, { path: ['budgetPreset'] }) ?? 'broke-intern'
	);

	// Keep derived bodyType synced into Formisch state for algorithm weighting & validation
	$effect(() => {
		setInput(avatarForm, { path: ['bodyType'], input: liveBodyType });
	});

	const liveGearTags = $derived<VisualGearTag[]>(
		liveStarterItems.map((id) => STARTER_ITEMS[id].visualTag)
	);
	const activeBudgetMeta = $derived(BUDGET_PRESETS[liveBudgetPreset]);
	const activeBodyMeta = $derived(BODY_TYPE_META[liveBodyType]);
	const activeRoomObjects = $derived(Object.values(getRoomObjectsForPreset(liveBudgetPreset)));

	const casCameraMode = $derived<'full' | 'closeup'>(
		manualZoom !== 'auto' ? manualZoom : step === 2 && focusZone === 'face' ? 'closeup' : 'full'
	);

	const SKIN_SWATCHES: { id: SkinTone; label: string; hex: string }[] = [
		{ id: 'porcelain', label: 'Porcelain', hex: '#F7D5C0' },
		{ id: 'warm', label: 'Warm', hex: '#E8B68F' },
		{ id: 'olive', label: 'Olive', hex: '#CCA077' },
		{ id: 'caramel', label: 'Caramel', hex: '#A46A46' },
		{ id: 'deep', label: 'Deep', hex: '#6A3E29' }
	];

	const EXPRESSIONS: { id: Expression; label: string }[] = [
		{ id: 'optimistic', label: 'Bright' },
		{ id: 'skeptical', label: 'Skeptical' },
		{ id: 'wired', label: 'Wired' },
		{ id: 'chill', label: 'Chill' }
	];

	const SEXES: { id: Sex; label: string }[] = [
		{ id: 'female', label: 'Female' },
		{ id: 'male', label: 'Male' },
		{ id: 'unspecified', label: 'Skip' }
	];

	const terms = $derived([
		{
			id: 'bio',
			title: 'Biological Backup',
			effect: `+$${BIO_BACKUP_DAILY_DIVIDEND}/day data dividend · ads hunt you harder when you're tired`,
			on: consentBioBackup,
			toggle: () => (consentBioBackup = !consentBioBackup)
		},
		{
			id: 'nudges',
			title: 'Algorithmic Nudges',
			effect: 'Grift ads ×1.5. Upside: a free trial of nothing.',
			on: consentNudges,
			toggle: () => (consentNudges = !consentNudges)
		}
	]);

	const GOALS: { id: PrimaryGoal; label: string }[] = [
		{ id: 'sleep', label: 'Sleep like a mammal' },
		{ id: 'longevity', label: 'Outlive my enemies' },
		{ id: 'aesthetics', label: 'Survive BrainTok' },
		{ id: 'sanity', label: 'Stay debt-free' }
	];

	function randomizeLook() {
		const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
		setInput(avatarForm, { path: ['heightCm'], input: Math.floor(155 + Math.random() * 40) });
		setInput(avatarForm, { path: ['muscle'], input: Math.floor(15 + Math.random() * 75) });
		setInput(avatarForm, { path: ['bodyFat'], input: Math.floor(15 + Math.random() * 70) });
		setInput(avatarForm, { path: ['skinTone'], input: pick(SKIN_SWATCHES).id });
		setInput(avatarForm, { path: ['hairStyle'], input: pick(HAIR_STYLE_OPTIONS).id });
		setInput(avatarForm, { path: ['hairColor'], input: pick(HAIR_COLOR_OPTIONS).id });
		setInput(avatarForm, { path: ['expression'], input: pick(EXPRESSIONS).id });
		setInput(avatarForm, { path: ['outfit'], input: pick(TOP_OPTIONS).id });
		setInput(avatarForm, { path: ['pants'], input: pick(PANTS_OPTIONS).id });
		setInput(avatarForm, { path: ['shoes'], input: pick(SHOE_OPTIONS).id });
	}

	function toggleStarterItem(id: StarterItemId) {
		focusZone = 'room';
		const current = [...liveStarterItems];
		const idx = current.indexOf(id);
		if (idx >= 0) {
			current.splice(idx, 1);
			setInput(avatarForm, { path: ['starterItems'], input: current });
			return;
		}
		if (current.length >= 2) {
			setErrors(avatarForm, {
				path: ['starterItems'],
				errors: ['Pick up to 2 starter items.']
			});
			return;
		}
		current.push(id);
		setErrors(avatarForm, { path: ['starterItems'], errors: null });
		setInput(avatarForm, { path: ['starterItems'], input: current });
	}

	function validateCurrentStep(): boolean {
		if (step === 1) {
			const res = v.safeParse(AvatarStep1Schema, {
				displayName: getInput(avatarForm, { path: ['displayName'] }),
				bodyType: liveBodyType,
				sex: getInput(avatarForm, { path: ['sex'] }),
				heightCm: liveHeightCm,
				muscle: liveMuscle,
				bodyFat: liveBodyFat
			});
			setErrors(avatarForm, { path: ['displayName'], errors: null });
			if (!res.success) {
				const flat = v.flatten(res.issues).nested;
				if (flat?.displayName?.[0]) {
					setErrors(avatarForm, { path: ['displayName'], errors: [flat.displayName[0]] });
				}
				return false;
			}
			return true;
		}

		if (step === 2) {
			const res = v.safeParse(AvatarStep2Schema, {
				skinTone: liveSkinTone,
				hairStyle: liveHairStyle,
				hairColor: liveHairColor,
				expression: liveExpression,
				outfit: liveOutfit,
				pants: livePants,
				shoes: liveShoes,
				starterItems: liveStarterItems
			});
			setErrors(avatarForm, { path: ['starterItems'], errors: null });
			if (!res.success) {
				const flat = v.flatten(res.issues).nested;
				if (flat?.starterItems?.[0]) {
					setErrors(avatarForm, { path: ['starterItems'], errors: [flat.starterItems[0]] });
				}
				return false;
			}
			return true;
		}

		const res = v.safeParse(AvatarStep3Schema, {
			budgetPreset: liveBudgetPreset,
			primaryGoal: getInput(avatarForm, { path: ['primaryGoal'] })
		});
		return res.success;
	}

	function handleNext() {
		if (!validateCurrentStep()) return;
		manualZoom = 'auto';
		if (step === 1) {
			step = 2;
			focusZone = 'face';
		} else if (step === 2) {
			step = 3;
			focusZone = 'room';
		}
	}

	function handleBack() {
		manualZoom = 'auto';
		if (step === 3) {
			step = 2;
			focusZone = 'face';
		} else if (step === 2) {
			step = 1;
			focusZone = 'room';
		} else {
			onBackToAccount();
		}
	}

	const handleSubmit: SubmitHandler<typeof AvatarBuilderSchema> = async (output) => {
		await onComplete(
			{
				...output,
				bodyType: liveBodyType,
				heightCm: liveHeightCm,
				muscle: liveMuscle,
				bodyFat: liveBodyFat
			},
			{
				hardcoreMode,
				consentAlgorithmicNudges: consentNudges,
				consentBiologicalBackup: consentBioBackup
			}
		);
	};
</script>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
	<!-- Accessible Stepper Bar -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<PixelIcon name="user" class="size-5 text-primary" />
			<h1 class="apple-title uppercase text-foreground">Create Your Character</h1>
		</div>

		<nav aria-label="Setup steps" class="flex flex-wrap items-center gap-1.5">
			{#each [
				{ n: 1 as const, label: '1. Body' },
				{ n: 2 as const, label: '2. Look & Gear' },
				{ n: 3 as const, label: '3. Goal & Terms' }
			] as item (item.n)}
				<button
					type="button"
					aria-current={step === item.n ? 'step' : undefined}
					onclick={() => {
						if (item.n < step || validateCurrentStep()) {
							step = item.n;
							manualZoom = 'auto';
							focusZone = item.n === 2 ? 'face' : 'room';
						}
					}}
					class={cn(
						'min-h-9 px-2.5 py-1 text-xs uppercase',
						step === item.n ? 'pixel-btn-blue' : 'pixel-btn'
					)}
				>
					{item.label}
				</button>
			{/each}
		</nav>
	</div>

	{#if serverError}
		<Alert.Root variant="destructive" class="pixel-panel">
			<Alert.Title>Couldn’t start run</Alert.Title>
			<Alert.Description>{serverError}</Alert.Description>
		</Alert.Root>
	{/if}

	<Form of={avatarForm} onsubmit={handleSubmit} class="grid items-start gap-4 lg:grid-cols-12">
		<!-- LEFT / TOP (Sticky Compact on Mobile, Full Stage on Desktop): LIVE 3D CHARACTER + SCENARIO ROOM -->
		<div class="pixel-panel sticky top-14 z-10 flex flex-col gap-2.5 p-2.5 sm:static sm:p-3 lg:sticky lg:top-16 lg:col-span-5">
			<div class="pixel-inset relative h-[210px] w-full overflow-hidden sm:h-[360px] lg:h-[460px]">
				<SimsStage3D
					bodyType={liveBodyType}
					heightCm={liveHeightCm}
					muscle={liveMuscle}
					bodyFat={liveBodyFat}
					skinTone={liveSkinTone}
					hairStyle={liveHairStyle}
					hairColor={liveHairColor}
					expression={liveExpression}
					outfit={liveOutfit}
					pants={livePants}
					shoes={liveShoes}
					vitality={activeBodyMeta.startingVitality}
					energy={activeBodyMeta.startingEnergy}
					stress={activeBodyMeta.startingStress}
					debt={activeBudgetMeta.startingDebt}
					gearTags={liveGearTags}
					cameraMode={casCameraMode}
					showRoom={true}
					showFurniture={true}
					roomScenario={liveBudgetPreset}
					pixelDpr={0.4}
				/>

				<!-- Scenario Badge -->
				<div class="pixel-panel pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 text-[11px] text-foreground">
					<PixelIcon name="home" class="size-3.5 text-primary" />
					<span>{activeBudgetMeta.title}</span>
				</div>

				<!-- Quick View & Randomize Controls -->
				<div class="absolute top-2 right-2 flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => {
							manualZoom = casCameraMode === 'closeup' ? 'full' : 'closeup';
						}}
						class="pixel-btn min-h-8 px-2 py-0.5 text-[11px] uppercase"
					>
						{casCameraMode === 'closeup' ? 'Room' : 'Face'}
					</button>
					<button
						type="button"
						aria-label="Randomize character look"
						onclick={randomizeLook}
						class="pixel-btn-blue flex min-h-8 items-center gap-1 px-2 py-0.5 text-[11px] uppercase"
					>
						<PixelIcon name="shuffle" class="size-3.5" />
						Dice
					</button>
				</div>

				<span class="pixel-panel pointer-events-none absolute bottom-2 left-2 px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
					Drag to angle view
				</span>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-2 px-1">
				<div class="flex flex-col">
					<span class="text-sm text-foreground">{liveDisplayName || 'Unnamed'}</span>
					<span class="metric-num apple-caption text-muted-foreground">
						{liveHeightCm}cm · {activeBodyMeta.label}
					</span>
				</div>
				<div class="metric-num flex items-center gap-1.5 text-xs text-foreground">
					<PixelIcon name="coins" class="size-4 text-primary" />
					<span>${activeBudgetMeta.startingCash}</span>
					{#if activeBudgetMeta.startingDebt > 0}
						<span class="text-system-red">(-${activeBudgetMeta.startingDebt})</span>
					{/if}
				</div>
			</div>
		</div>

		<!-- RIGHT / BOTTOM: ACCESSIBLE CONTROLS -->
		<div class="pixel-panel flex flex-col justify-between gap-5 p-4 sm:p-5 lg:col-span-7">
			{#if step === 1}
				<UiField.FieldGroup class="gap-5">
					<!-- Name -->
					<Field of={avatarForm} path={['displayName']}>
						{#snippet children(field)}
							<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
								<UiField.FieldLabel for="subject-name" class="text-xs uppercase text-muted-foreground">
									Character Name
								</UiField.FieldLabel>
								<input
									id="subject-name"
									name={field.props.name}
									placeholder="Alex"
									value={field.input ?? ''}
									aria-invalid={Boolean(field.errors) || undefined}
									oninput={(e: Event & { currentTarget: HTMLInputElement }) =>
										field.onInput(e.currentTarget.value)}
									onblur={field.props.onblur}
									onfocus={field.props.onfocus}
									class="pixel-inset h-11 w-full px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
								/>
								{#if field.errors}
									<UiField.FieldError>{field.errors[0]}</UiField.FieldError>
								{/if}
							</UiField.Field>
						{/snippet}
					</Field>

					<!-- Sex: only changes which advertisers target you -->
					<Field of={avatarForm} path={['sex']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<div class="flex items-center justify-between gap-2">
									<span class="text-xs uppercase text-muted-foreground">Sex</span>
									<span class="apple-caption text-muted-foreground">
										Only changes which ads hunt you
									</span>
								</div>
								<div class="grid grid-cols-3 gap-2" role="group" aria-label="Sex">
									{#each SEXES as opt (opt.id)}
										{@const selected = (field.input ?? 'unspecified') === opt.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => field.onInput(opt.id)}
											class={cn(
												'min-h-11 px-2 text-[11px] uppercase',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											{opt.label}
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Continuous Body Sliders: Height, Muscle, Body Fat -->
					<div class="pixel-inset flex flex-col gap-4 p-3.5">
						<div class="flex items-center justify-between">
							<span class="flex items-center gap-1.5 text-xs uppercase text-foreground">
								<PixelIcon name="sliders" class="size-3.5 text-primary" />
								Body Proportions
							</span>
							<span class="apple-caption text-muted-foreground">
								Feed profile: {activeBodyMeta.label}
							</span>
						</div>

						<Field of={avatarForm} path={['heightCm']}>
							{#snippet children(field)}
								<label class="flex flex-col gap-1.5">
									<div class="flex items-center justify-between text-xs">
										<span class="uppercase text-muted-foreground">Height</span>
										<span class="metric-num text-foreground">{liveHeightCm} cm</span>
									</div>
									<input
										type="range"
										min={150}
										max={200}
										step={1}
										value={field.input ?? 175}
										oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
											field.onInput(Number(e.currentTarget.value));
											focusZone = 'room';
										}}
										class="pixel-slider"
									/>
								</label>
							{/snippet}
						</Field>

						<Field of={avatarForm} path={['muscle']}>
							{#snippet children(field)}
								<label class="flex flex-col gap-1.5">
									<div class="flex items-center justify-between text-xs">
										<span class="uppercase text-muted-foreground">Muscle</span>
										<span class="metric-num text-foreground">{liveMuscle}%</span>
									</div>
									<input
										type="range"
										min={0}
										max={100}
										step={1}
										value={field.input ?? 45}
										oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
											field.onInput(Number(e.currentTarget.value));
											focusZone = 'room';
										}}
										class="pixel-slider"
									/>
								</label>
							{/snippet}
						</Field>

						<Field of={avatarForm} path={['bodyFat']}>
							{#snippet children(field)}
								<label class="flex flex-col gap-1.5">
									<div class="flex items-center justify-between text-xs">
										<span class="uppercase text-muted-foreground">Body Fat</span>
										<span class="metric-num text-foreground">{liveBodyFat}%</span>
									</div>
									<input
										type="range"
										min={0}
										max={100}
										step={1}
										value={field.input ?? 35}
										oninput={(e: Event & { currentTarget: HTMLInputElement }) => {
											field.onInput(Number(e.currentTarget.value));
											focusZone = 'room';
										}}
										class="pixel-slider"
									/>
								</label>
							{/snippet}
						</Field>

						<BodyEffects heightCm={liveHeightCm} muscle={liveMuscle} bodyFat={liveBodyFat} />

						<p class="apple-caption text-muted-foreground">
							{activeBodyMeta.algorithmBias}
						</p>
					</div>
				</UiField.FieldGroup>
			{:else if step === 2}
				<div class="flex flex-col gap-5">
					<!-- Skin & Hair Color Swatches -->
					<div class="grid gap-4">
						<Field of={avatarForm} path={['skinTone']}>
							{#snippet children(field)}
								<div class="flex flex-col gap-2">
									<span class="text-xs uppercase text-muted-foreground">Skin Tone</span>
									<div class="flex flex-wrap gap-2">
										{#each SKIN_SWATCHES as swatch (swatch.id)}
											{@const selected = field.input === swatch.id}
											<button
												type="button"
												title={swatch.label}
												aria-label={`Skin tone ${swatch.label}`}
												aria-pressed={selected}
												onclick={() => {
													field.onInput(swatch.id);
													focusZone = 'face';
													manualZoom = 'auto';
												}}
												class={cn(
													'apple-pressable size-10 border-2',
													selected ? 'border-primary ring-2 ring-primary' : 'border-border'
												)}
												style={`background-color: ${swatch.hex}`}
											></button>
										{/each}
									</div>
								</div>
							{/snippet}
						</Field>

						<Field of={avatarForm} path={['hairColor']}>
							{#snippet children(field)}
								<div class="flex flex-col gap-2">
									<span class="text-xs uppercase text-muted-foreground">Hair Color</span>
									<div class="grid grid-cols-6 gap-2 sm:grid-cols-12">
										{#each HAIR_COLOR_OPTIONS as swatch (swatch.id)}
											{@const selected = field.input === swatch.id}
											<button
												type="button"
												title={swatch.label}
												aria-label={`Hair color ${swatch.label}`}
												aria-pressed={selected}
												onclick={() => {
													field.onInput(swatch.id);
													focusZone = 'face';
													manualZoom = 'auto';
												}}
												class={cn(
													'apple-pressable aspect-square w-full min-w-9 border-2',
													selected ? 'border-primary ring-2 ring-primary' : 'border-border'
												)}
												style={`background-color: ${swatch.hex}`}
											></button>
										{/each}
									</div>
								</div>
							{/snippet}
						</Field>
					</div>

					<!-- Visual Grid: Hair Styles -->
					<Field of={avatarForm} path={['hairStyle']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<span class="text-xs uppercase text-muted-foreground">Hair Style</span>
								<div class="grid grid-cols-4 gap-2 sm:grid-cols-5">
									{#each HAIR_STYLE_OPTIONS as style (style.id)}
										{@const selected = field.input === style.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => {
												field.onInput(style.id);
												focusZone = 'face';
												manualZoom = 'auto';
											}}
											class={cn(
												'flex flex-col items-center gap-1 p-2',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<PixelOptionThumb
												kind="hair"
												value={style.id}
												skinTone={liveSkinTone}
												hairColor={liveHairColor}
											/>
											<span class="text-[11px] uppercase">{style.label}</span>
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Visual Grid: Expression / Mood -->
					<Field of={avatarForm} path={['expression']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<span class="text-xs uppercase text-muted-foreground">Mood</span>
								<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
									{#each EXPRESSIONS as exp (exp.id)}
										{@const selected = field.input === exp.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => {
												field.onInput(exp.id);
												focusZone = 'face';
												manualZoom = 'auto';
											}}
											class={cn(
												'flex flex-col items-center gap-1 p-2',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<PixelOptionThumb kind="mood" value={exp.id} skinTone={liveSkinTone} />
											<span class="text-[11px] uppercase">{exp.label}</span>
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Visual Grid: Top -->
					<Field of={avatarForm} path={['outfit']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<span class="text-xs uppercase text-muted-foreground">Top</span>
								<div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
									{#each TOP_OPTIONS as o (o.id)}
										{@const selected = field.input === o.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => {
												field.onInput(o.id);
												focusZone = 'room';
												manualZoom = 'full';
											}}
											class={cn(
												'flex flex-col items-center gap-1 p-2',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<PixelOptionThumb kind="top" value={o.id} skinTone={liveSkinTone} />
											<span class="text-[10px] leading-tight uppercase">{o.label}</span>
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Visual Grid: Bottoms -->
					<Field of={avatarForm} path={['pants']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<span class="text-xs uppercase text-muted-foreground">Bottoms</span>
								<div class="grid grid-cols-4 gap-2">
									{#each PANTS_OPTIONS as o (o.id)}
										{@const selected = field.input === o.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => {
												field.onInput(o.id);
												focusZone = 'room';
												manualZoom = 'full';
											}}
											class={cn(
												'flex flex-col items-center gap-1 p-2',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<PixelOptionThumb kind="pants" value={o.id} skinTone={liveSkinTone} />
											<span class="text-[10px] leading-tight uppercase">{o.label}</span>
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Visual Grid: Shoes -->
					<Field of={avatarForm} path={['shoes']}>
						{#snippet children(field)}
							<div class="flex flex-col gap-2">
								<span class="text-xs uppercase text-muted-foreground">Shoes</span>
								<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">
									{#each SHOE_OPTIONS as o (o.id)}
										{@const selected = field.input === o.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => {
												field.onInput(o.id);
												focusZone = 'room';
												manualZoom = 'full';
											}}
											class={cn(
												'flex flex-col items-center gap-1 p-2',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<PixelOptionThumb kind="shoes" value={o.id} skinTone={liveSkinTone} />
											<span class="text-[10px] leading-tight uppercase">{o.label}</span>
										</button>
									{/each}
								</div>
							</div>
						{/snippet}
					</Field>

					<!-- Visual Grid: Starter Gear (1–2 picks) -->
					<UiField.Field data-invalid={Boolean(starterItemsField.errors) || undefined}>
						<div class="flex items-center justify-between">
							<span class="text-xs uppercase text-muted-foreground">Starter Gear</span>
							<span class="metric-num apple-caption text-muted-foreground">
								{liveStarterItems.length}/2 equipped
							</span>
						</div>
						<div class="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
							{#each Object.values(STARTER_ITEMS) as item (item.id)}
								{@const isPicked = liveStarterItems.includes(item.id)}
								{@const lockedOut = !isPicked && liveStarterItems.length >= 2}
								<button
									type="button"
									disabled={lockedOut}
									aria-pressed={isPicked}
									onclick={() => toggleStarterItem(item.id)}
									class={cn(
										'flex flex-col items-center gap-1.5 p-2 text-center',
										isPicked ? 'pixel-btn-blue' : 'pixel-btn',
										lockedOut && 'cursor-not-allowed opacity-40'
									)}
								>
									<PixelOptionThumb kind="gear" value={item.id} />
									<span class="line-clamp-2 text-[10px] leading-tight uppercase">{item.name}</span>
									<span class="metric-num text-[10px] opacity-80">{item.dailyMinutes}m/d</span>
								</button>
							{/each}
						</div>
						{#if starterItemsField.errors}
							<UiField.FieldError>{starterItemsField.errors[0]}</UiField.FieldError>
						{/if}
					</UiField.Field>
				</div>
			{:else}
				<UiField.FieldGroup class="gap-4">
					<!-- Goal Selector -->
					<Field of={avatarForm} path={['primaryGoal']}>
						{#snippet children(field)}
							<UiField.Field>
								<div class="flex items-center justify-between gap-2">
									<UiField.FieldLabel class="text-xs uppercase text-muted-foreground">
										Your Goal
									</UiField.FieldLabel>
									<span class="apple-caption text-muted-foreground">
										Perk now · graded at the finale
									</span>
								</div>
								<div class="grid gap-2 sm:grid-cols-2">
									{#each GOALS as goal (goal.id)}
										{@const selected = field.input === goal.id}
										<button
											type="button"
											aria-pressed={selected}
											onclick={() => field.onInput(goal.id)}
											class={cn(
												'flex min-h-14 flex-col gap-0.5 px-3 py-2 text-left text-xs',
												selected ? 'pixel-btn-blue' : 'pixel-btn'
											)}
										>
											<span class="uppercase">{goal.label}</span>
											<span class="apple-caption opacity-85">{GOAL_PERKS[goal.id].perk}</span>
										</button>
									{/each}
								</div>
							</UiField.Field>
						{/snippet}
					</Field>

					<!-- Starting Room & Inventory Summary -->
					<div class="pixel-inset flex flex-col gap-3 p-4 text-xs">
						<div class="flex flex-wrap items-center justify-between gap-2 border-b border-border/25 pb-2">
							<span class="uppercase text-muted-foreground">Starting Room</span>
							<span class="uppercase text-foreground">{activeBudgetMeta.title}</span>
						</div>
						<div class="grid gap-2.5 sm:grid-cols-2">
							{#each activeRoomObjects as obj (obj.id)}
								<div class="flex flex-col">
									<span class="text-foreground">{obj.name}</span>
									<span class="metric-num apple-caption text-muted-foreground">
										{obj.effectSummary}
									</span>
								</div>
							{/each}
						</div>
						<div class="metric-num flex flex-wrap items-center justify-between gap-2 border-t border-border/25 pt-2 text-xs text-muted-foreground">
							<span>Cash: ${activeBudgetMeta.startingCash}</span>
							<span>Debt: ${activeBudgetMeta.startingDebt}</span>
							<span>Slots: {activeBudgetMeta.maxSlots}</span>
							<span>Cap: {activeBudgetMeta.frictionTolerance}m/d</span>
						</div>
					</div>

					<!-- Parody Terms: each consent is a real trade-off, off by default -->
					<fieldset class="pixel-inset flex flex-col text-xs">
						<legend class="sr-only">Terms of Service</legend>
						<div class="flex items-center justify-between gap-2 border-b border-border/25 px-3.5 py-2">
							<span class="uppercase text-foreground">Terms of Service</span>
							<span class="apple-caption text-muted-foreground">Read them. Nobody does.</span>
						</div>
						{#each terms as term (term.id)}
							<div class="flex items-center justify-between gap-3 px-3.5 py-2.5">
								<div class="min-w-0">
									<div class="uppercase text-foreground">{term.title}</div>
									<p class="apple-caption mt-0.5 text-muted-foreground">{term.effect}</p>
								</div>
								<button
									type="button"
									aria-pressed={term.on}
									aria-label={`${term.title}: ${term.on ? 'agreed' : 'declined'}`}
									onclick={term.toggle}
									class={cn(
										'min-h-9 shrink-0 px-3 py-1 text-[10px] uppercase',
										term.on ? 'pixel-btn-blue' : 'pixel-btn'
									)}
								>
									{term.on ? 'Agree' : 'Decline'}
								</button>
							</div>
						{/each}
					</fieldset>

					<!-- Optional Hardcore Mode Modifier -->
					<div class="pixel-inset flex items-center justify-between gap-3 p-3.5 text-xs">
						<div class="min-w-0">
							<div class="flex items-center gap-1.5 uppercase text-foreground">
								<PixelIcon name="fire-solid" class="size-3.5 text-system-red" />
								Hardcore Challenge Mode
							</div>
							<p class="apple-caption mt-0.5 text-muted-foreground">
								No Pay-in-4 credit safety net · 1.4x higher bills · Stamped on your Life Receipt.
							</p>
						</div>
						<button
							type="button"
							aria-pressed={hardcoreMode}
							onclick={() => (hardcoreMode = !hardcoreMode)}
							class={cn(
								'min-h-9 shrink-0 px-3 py-1 text-[10px] uppercase',
								hardcoreMode ? 'pixel-btn-red' : 'pixel-btn'
							)}
						>
							{hardcoreMode ? 'ON' : 'OFF'}
						</button>
					</div>
				</UiField.FieldGroup>
			{/if}

			<!-- Accessible Navigation Row -->
			<div class="flex items-center justify-between gap-3 pt-2">
				<button
					type="button"
					disabled={isSubmitting}
					onclick={handleBack}
					class="pixel-btn flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs uppercase disabled:opacity-45"
				>
					<PixelIcon name="chevron-left" class="size-4" />
					Back
				</button>

				{#if step < 3}
					<button
						type="button"
						onclick={handleNext}
						class="pixel-btn-blue flex min-h-11 items-center gap-1.5 px-5 py-2 text-xs uppercase"
					>
						Next
						<PixelIcon name="chevron-right" class="size-4" />
					</button>
				{:else}
					<button
						type="submit"
						disabled={isSubmitting}
						class="pixel-btn-blue flex min-h-11 items-center gap-2 px-6 py-2 text-xs uppercase disabled:opacity-50"
					>
						{#if isSubmitting}
							<Spinner class="size-3.5" />
							Starting...
						{:else}
							<PixelIcon name="play" class="size-3.5" />
							Start Game
						{/if}
					</button>
				{/if}
			</div>
		</div>
	</Form>
</div>
