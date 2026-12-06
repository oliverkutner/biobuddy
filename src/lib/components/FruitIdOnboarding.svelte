<script lang="ts">
	import { createForm, Field, Form } from '@formisch/svelte';
	import type { SubmitHandler } from '@formisch/svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as UiField from '#lib/components/ui/field/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import {
		FruitIdSignupSchema,
		type AccountPayloadSchema,
		type FruitIdSignupOutput
	} from '#lib/schemas/onboarding.js';
	import type * as v from 'valibot';

	type AccountPayload = v.InferOutput<typeof AccountPayloadSchema>;

	interface Props {
		onComplete: (account: AccountPayload) => void;
	}

	let { onComplete }: Props = $props();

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
		onComplete({
			mode: 'fruitid',
			...output
		});
	};

	function handleInstantGuest() {
		const guestSuffix = Math.floor(100 + Math.random() * 899);
		onComplete({
			mode: 'guest',
			handle: `guest_${guestSuffix}`,
			consentBiologicalBackup: false,
			consentAlgorithmicNudges: true
		});
	}
</script>

<div class="mx-auto flex min-h-[calc(100vh-3.25rem)] w-full max-w-[440px] flex-col justify-center gap-6 px-4 py-10">
	<header class="flex flex-col items-center gap-2 text-center">
		<div class="flex items-center gap-2.5">
			<PixelIcon name="heart" class="size-5 text-system-red" />
			<h1 class="apple-display uppercase text-foreground">Biobuddy</h1>
			<PixelIcon name="heart" class="size-5 text-system-red" />
		</div>
		<p class="text-xs leading-relaxed text-muted-foreground">
			Create your FruitID — one account for every wellness protocol you’ll abandon by Thursday.
		</p>
	</header>

	<Form of={signupForm} onsubmit={handleSubmit} class="pixel-panel flex flex-col gap-4 p-5">
		<UiField.FieldGroup class="gap-3">
			<Field of={signupForm} path={['handle']}>
				{#snippet children(field)}
					<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
						<UiField.FieldLabel for="fruitid-handle" class="text-xs uppercase text-muted-foreground">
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

			<Field of={signupForm} path={['email']}>
				{#snippet children(field)}
					<UiField.Field data-invalid={Boolean(field.errors) || undefined}>
						<UiField.FieldLabel for="fruitid-email" class="text-xs uppercase text-muted-foreground">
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
						<UiField.FieldLabel for="fruitid-password" class="text-xs uppercase text-muted-foreground">
							Password
						</UiField.FieldLabel>
						<input
							id="fruitid-password"
							type="password"
							name={field.props.name}
							placeholder="8+ chars, upper, num, symbol"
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
		</UiField.FieldGroup>

		<UiField.FieldSet class="pixel-inset gap-0">
			<UiField.FieldLegend class="sr-only">FruitCloud Consents</UiField.FieldLegend>
			<Field of={signupForm} path={['consentBiologicalBackup']}>
				{#snippet children(field)}
					<UiField.Field orientation="horizontal" class="items-center justify-between gap-4 px-3 py-2.5">
						<div class="flex flex-col">
							<UiField.FieldLabel for="consent-bio-backup" class="text-xs uppercase">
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
					<UiField.Field orientation="horizontal" class="items-center justify-between gap-4 px-3 py-2.5">
						<div class="flex flex-col">
							<UiField.FieldLabel for="consent-nudges" class="text-xs uppercase">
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

		<div class="flex flex-col gap-2 pt-1">
			<button type="submit" class="pixel-btn-blue flex min-h-11 w-full items-center justify-center gap-2 py-2 text-xs uppercase">
				<PixelIcon name="play" class="size-3.5" />
				Create FruitID
			</button>
			<button
				type="button"
				onclick={handleInstantGuest}
				class="pixel-btn flex min-h-11 w-full items-center justify-center gap-2 py-2 text-xs uppercase"
			>
				Play Local (No Account)
			</button>
		</div>
	</Form>

	<p class="apple-caption text-center text-muted-foreground">
		Satirical parody. FruitID, PayLater365, BrainTok, InstaGlow, Ozempik-Lite & LooksMaxx are fictional.
	</p>
</div>
