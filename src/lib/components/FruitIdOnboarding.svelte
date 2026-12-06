<script lang="ts">
	import { createForm, Field, Form } from '@formisch/svelte';
	import type { SubmitHandler } from '@formisch/svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import SimsStage3D from '#lib/components/SimsStage3D.svelte';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as UiField from '#lib/components/ui/field/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		FruitIdSignupSchema,
		type AccountPayloadSchema,
		type BudgetPreset,
		type FruitIdSignupOutput
	} from '#lib/schemas/onboarding.js';
	import { BUDGET_PRESETS } from '#lib/sim/deck.js';
	import { getScenarioStory } from '#lib/sim/stories.js';
	import { cn } from '#lib/utils.js';
	import type * as v from 'valibot';

	type AccountPayload = v.InferOutput<typeof AccountPayloadSchema>;

	interface Props {
		onComplete: (account: AccountPayload, initialPreset?: BudgetPreset) => void;
		onInstantPlay: (preset: BudgetPreset) => void;
	}

	let { onComplete, onInstantPlay }: Props = $props();

	let selectedPreset = $state<BudgetPreset>('broke-intern');
	let showFruitIdForm = $state(false);

	const activePresetMeta = $derived(BUDGET_PRESETS[selectedPreset]);
	const activeStory = $derived(getScenarioStory(selectedPreset));

	const signupForm = createForm({
		schema: FruitIdSignupSchema,
		validate: 'submit',
		revalidate: 'input',
		initialInput: {
			handle: '',
			email: '',
			password: '',
			consentBiologicalBackup: true,
			consentAlgorithmicNudges: true,
			acceptTerms: false
		}
	});

	const handleSubmit: SubmitHandler<typeof FruitIdSignupSchema> = (output: FruitIdSignupOutput) => {
		onComplete(
			{
				mode: 'fruitid',
				...output
			},
			selectedPreset
		);
	};

	function handleCustomize() {
		const guestSuffix = Math.floor(100 + Math.random() * 899);
		onComplete(
			{
				mode: 'guest',
				handle: `player_${guestSuffix}`,
				consentBiologicalBackup: false,
				consentAlgorithmicNudges: true
			},
			selectedPreset
		);
	}
</script>

<div class="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-6xl flex-col justify-center gap-5 px-4 py-5 sm:px-6 sm:py-8">
	<div class="grid items-stretch gap-5 lg:grid-cols-12">
		<!-- LEFT: LIVE PIXEL 3D ROOM & CHARACTER HERO STAGE -->
		<div class="pixel-panel flex flex-col gap-3 p-3 lg:col-span-6">
			<div class="pixel-inset relative h-[240px] w-full overflow-hidden sm:h-[340px] lg:h-[450px]">
				<SimsStage3D
					bodyType="average"
					heightCm={175}
					muscle={48}
					bodyFat={30}
					skinTone="warm"
					hairStyle="messy"
					hairColor="espresso"
					expression="optimistic"
					outfit={selectedPreset === 'credit-curious'
						? 'techvest'
						: selectedPreset === 'mid-burnout'
							? 'linen'
							: 'hoodie'}
					vitality={72}
					energy={68}
					stress={28}
					debt={activePresetMeta.startingDebt}
					gearTags={['water_bottle', 'amber_glasses']}
					cameraMode="full"
					showRoom={true}
					showFurniture={true}
					interactiveRoom={false}
					roomScenario={selectedPreset}
					hourOfDay={10}
					weather="sunny"
				/>
				<div class="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-card/90 px-2 py-1 text-[10px] uppercase text-foreground border border-border">
					<PixelIcon name="sparkles" class="size-3 text-primary" />
					{activePresetMeta.title}
				</div>
				<div class="pointer-events-none absolute right-2.5 bottom-2.5 bg-card/90 px-2 py-1 text-[10px] uppercase text-muted-foreground border border-border">
					Drag to orbit 3D room
				</div>
			</div>

			<div class="pixel-inset flex flex-col gap-1 p-3 text-xs">
				<div class="flex items-center justify-between gap-2 text-[10px] uppercase">
					<span class="text-primary">{activeStory.projectName}</span>
					<span class="metric-num text-muted-foreground">vs {activeStory.rivalHandle}</span>
				</div>
				<p class="apple-caption leading-relaxed text-muted-foreground">{activeStory.introStory}</p>
			</div>
		</div>

		<!-- RIGHT: INSTANT PLAY + SCENARIO SELECTOR + OPTIONAL FRUITID PARODY -->
		<div class="flex flex-col justify-between gap-4 lg:col-span-6">
			<header class="flex flex-col gap-2 text-left">
				<div class="flex items-center gap-2">
					<PixelIcon name="heart-solid" class="size-5 text-system-red" />
					<h1 class="apple-display uppercase text-foreground">Biobuddy</h1>
					<span class="border border-primary/50 bg-primary/10 px-2 py-0.5 text-[10px] uppercase text-primary">
						3D Life Sim
					</span>
				</div>
				<p class="text-xs leading-relaxed text-muted-foreground sm:text-sm">
					Survive 15 days of rent, biohacking grifts, crypto FOMO, and your rival founder — without frying your Bio-Age.
				</p>
			</header>

			{#if !showFruitIdForm}
				<div class="pixel-panel flex flex-col gap-3.5 p-4">
					<div class="flex items-center justify-between text-[10px] uppercase">
						<span class="text-muted-foreground">Pick Your Starting Scenario</span>
						<span class="metric-num text-primary">100% Local · 3 Save Slots</span>
					</div>

					<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{#each Object.values(BUDGET_PRESETS) as preset (preset.id)}
							{@const active = selectedPreset === preset.id}
							<button
								type="button"
								aria-pressed={active}
								onclick={() => (selectedPreset = preset.id)}
								class={cn(
									'flex min-h-14 flex-col justify-between gap-1 px-3 py-2 text-left',
									active ? 'pixel-btn-blue' : 'pixel-btn'
								)}
							>
								<div class="flex items-baseline justify-between gap-2">
									<span class="truncate text-xs uppercase">{preset.title}</span>
									<span class="metric-num shrink-0 text-[10px]">
										${preset.startingCash}
										{#if preset.startingDebt > 0}
											<span class={active ? 'text-white/90' : 'text-system-red'}>
												/-${preset.startingDebt}
											</span>
										{/if}
									</span>
								</div>
								<span class="line-clamp-1 text-[10px] opacity-85">{preset.subtitle}</span>
							</button>
						{/each}
					</div>

					<div class="flex flex-col gap-2 pt-1 sm:flex-row">
						<button
							type="button"
							onclick={() => onInstantPlay(selectedPreset)}
							class="pixel-btn-blue flex min-h-12 flex-1 items-center justify-center gap-2 px-4 py-2 text-xs uppercase"
						>
							<PixelIcon name="play" class="size-3.5" />
							Play Now (Instant)
						</button>
						<button
							type="button"
							onclick={handleCustomize}
							class="pixel-btn flex min-h-12 items-center justify-center gap-2 px-4 py-2 text-xs uppercase"
						>
							<PixelIcon name="user" class="size-3.5 text-primary" />
							Customize Look
						</button>
					</div>

					<div class="flex items-center justify-between border-t border-border/25 pt-2.5 text-[10px] text-muted-foreground">
						<span>Want the full parody FruitID intake?</span>
						<button
							type="button"
							onclick={() => (showFruitIdForm = true)}
							class="uppercase text-primary hover:underline"
						>
							FruitID Signup →
						</button>
					</div>
				</div>
			{:else}
				<Form of={signupForm} onsubmit={handleSubmit} class="pixel-panel flex flex-col gap-3.5 p-4">
					<div class="flex items-center justify-between border-b border-border/25 pb-2">
						<span class="text-xs uppercase text-foreground">FruitID Parody Intake</span>
						<button
							type="button"
							onclick={() => (showFruitIdForm = false)}
							class="pixel-btn flex h-7 items-center gap-1 px-2 text-[10px] uppercase"
						>
							<PixelIcon name="chevron-left" class="size-3" />
							Quick Play
						</button>
					</div>

					<UiField.FieldGroup class="gap-2.5">
						<Field of={signupForm} path={['handle']}>
							{#snippet children(field)}
								<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
									<UiField.FieldLabel for="fruitid-handle" class="text-[10px] uppercase text-muted-foreground">
										Handle
									</UiField.FieldLabel>
									<input
										id="fruitid-handle"
										name={field.props.name}
										placeholder="alex_99"
										autocomplete="username"
										value={field.input ?? ''}
										aria-invalid={Boolean(field.errors) || undefined}
										oninput={(e: Event & { currentTarget: HTMLInputElement }) =>
											field.onInput(e.currentTarget.value)}
										onblur={field.props.onblur}
										onfocus={field.props.onfocus}
										class="pixel-inset h-10 w-full px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
									/>
									{#if field.errors}
										<UiField.FieldError>{field.errors[0]}</UiField.FieldError>
									{/if}
								</UiField.Field>
							{/snippet}
						</Field>

						<div class="grid gap-2.5 sm:grid-cols-2">
							<Field of={signupForm} path={['email']}>
								{#snippet children(field)}
									<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
										<UiField.FieldLabel for="fruitid-email" class="text-[10px] uppercase text-muted-foreground">
											Email
										</UiField.FieldLabel>
										<input
											id="fruitid-email"
											type="email"
											name={field.props.name}
											placeholder="name@fruitid.bio"
											autocomplete="email"
											value={field.input ?? ''}
											aria-invalid={Boolean(field.errors) || undefined}
											oninput={(e: Event & { currentTarget: HTMLInputElement }) =>
												field.onInput(e.currentTarget.value)}
											onblur={field.props.onblur}
											onfocus={field.props.onfocus}
											class="pixel-inset h-10 w-full px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
										/>
										{#if field.errors}
											<UiField.FieldError>{field.errors[0]}</UiField.FieldError>
										{/if}
									</UiField.Field>
								{/snippet}
							</Field>

							<Field of={signupForm} path={['password']}>
								{#snippet children(field)}
									<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
										<UiField.FieldLabel for="fruitid-password" class="text-[10px] uppercase text-muted-foreground">
											Password
										</UiField.FieldLabel>
										<input
											id="fruitid-password"
											type="password"
											name={field.props.name}
											placeholder="8+ chars, upper, num"
											autocomplete="new-password"
											value={field.input ?? ''}
											aria-invalid={Boolean(field.errors) || undefined}
											oninput={(e: Event & { currentTarget: HTMLInputElement }) =>
												field.onInput(e.currentTarget.value)}
											onblur={field.props.onblur}
											onfocus={field.props.onfocus}
											class="pixel-inset h-10 w-full px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
										/>
										{#if field.errors}
											<UiField.FieldError>{field.errors[0]}</UiField.FieldError>
										{/if}
									</UiField.Field>
								{/snippet}
							</Field>
						</div>
					</UiField.FieldGroup>

					<UiField.FieldSet class="pixel-inset gap-0">
						<UiField.FieldLegend class="sr-only">FruitCloud Consents</UiField.FieldLegend>
						<Field of={signupForm} path={['consentBiologicalBackup']}>
							{#snippet children(field)}
								<UiField.Field orientation="horizontal" class="items-center justify-between gap-4 px-3 py-2">
									<div class="flex flex-col">
										<UiField.FieldLabel for="consent-bio-backup" class="text-[11px] uppercase">
											Biological Backup
										</UiField.FieldLabel>
										<UiField.FieldDescription class="apple-caption">
											Sync 3 AM snoring and cortisol spikes.
										</UiField.FieldDescription>
									</div>
									<Switch
										id="consent-bio-backup"
										checked={Boolean(field.input)}
										onCheckedChange={(checked) => field.onInput(checked)}
									/>
								</UiField.Field>
							{/snippet}
						</Field>

						<Separator />

						<Field of={signupForm} path={['consentAlgorithmicNudges']}>
							{#snippet children(field)}
								<UiField.Field orientation="horizontal" class="items-center justify-between gap-4 px-3 py-2">
									<div class="flex flex-col">
										<UiField.FieldLabel for="consent-nudges" class="text-[11px] uppercase">
											BrainTok Diagnostics
										</UiField.FieldLabel>
										<UiField.FieldDescription class="apple-caption">
											Daily alerts for deficiencies you don’t have.
										</UiField.FieldDescription>
									</div>
									<Switch
										id="consent-nudges"
										checked={Boolean(field.input)}
										onCheckedChange={(checked) => field.onInput(checked)}
									/>
								</UiField.Field>
							{/snippet}
						</Field>
					</UiField.FieldSet>

					<Field of={signupForm} path={['acceptTerms']}>
						{#snippet children(field)}
							<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
								<div class="flex items-start gap-2.5">
									<Checkbox
										id="accept-terms"
										checked={Boolean(field.input)}
										aria-invalid={Boolean(field.errors) || undefined}
										onCheckedChange={(checked) => field.onInput(Boolean(checked))}
										class="mt-0.5"
									/>
									<UiField.FieldLabel
										for="accept-terms"
										class="apple-caption leading-relaxed font-normal text-muted-foreground"
									>
										I waive my right to sue if mouth tape and $80 mushroom dust fail to grant immortality.
									</UiField.FieldLabel>
								</div>
								{#if field.errors}
									<UiField.FieldError>{field.errors[0]}</UiField.FieldError>
								{/if}
							</UiField.Field>
						{/snippet}
					</Field>

					<button
						type="submit"
						class="pixel-btn-blue flex min-h-11 w-full items-center justify-center gap-2 py-2 text-xs uppercase"
					>
						<PixelIcon name="play" class="size-3.5" />
						Create FruitID &amp; Customize
					</button>
				</Form>
			{/if}

			<p class="apple-caption text-center text-muted-foreground lg:text-left">
				Satirical parody. FruitID, PayLater365, BrainTok, InstaGlow &amp; LooksMaxx are fictional. Zero server accounts required.
			</p>
		</div>
	</div>
</div>
