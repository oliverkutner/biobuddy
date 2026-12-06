<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import type * as v from 'valibot';
	import AppleTopNav from '#lib/components/AppleTopNav.svelte';
	import AvatarBuilder from '#lib/components/AvatarBuilder.svelte';
	import FruitIdOnboarding from '#lib/components/FruitIdOnboarding.svelte';
	import SandboxDashboard from '#lib/components/SandboxDashboard.svelte';
	import {
		clearLocalRun,
		createLocalRun,
		getActiveSlot,
		listSaveSlots,
		loadLocalRun,
		loadLocalSlot,
		setActiveSlot,
		type StoredRunData
	} from '#lib/local-store.js';
	import type {
		AccountPayloadSchema,
		AvatarBuilderOutput,
		BudgetPreset
	} from '#lib/schemas/onboarding.js';
	import type { SaveSlotSummary } from '#lib/sim/types.js';
	import type { PageProps } from './$types';

	type AccountPayload = v.InferOutput<typeof AccountPayloadSchema>;

	let { data }: PageProps = $props();

	let activeRun = $state<StoredRunData | null>(untrack(() => data.activeRun));
	let storageMode = $state<'local' | 'cloud'>(untrack(() => (data.activeRun ? 'cloud' : 'local')));
	let activeSlot = $state<1 | 2 | 3>(1);
	let savedSlots = $state<SaveSlotSummary[]>([]);

	let pendingAccount = $state<AccountPayload | null>(null);
	let pendingPreset = $state<BudgetPreset>('broke-intern');
	let isSubmittingOnboarding = $state(false);
	let onboardingError = $state<string | null>(null);

	const populatedOtherSlots = $derived(
		savedSlots.filter((s) => !s.empty && s.slot !== activeSlot)
	);

	const stageLabel = $derived(
		pendingAccount ? `Slot ${activeSlot} · Character Setup` : `Slot ${activeSlot} · FruitID`
	);

	onMount(() => {
		activeSlot = getActiveSlot();
		savedSlots = listSaveSlots();
		if (!activeRun) {
			const saved = loadLocalRun();
			if (saved) {
				activeRun = saved;
				storageMode = 'local';
			}
		}
	});

	function handleSwitchSlot(slot: 1 | 2 | 3) {
		setActiveSlot(slot);
		activeSlot = slot;
		savedSlots = listSaveSlots();
		const loaded = loadLocalSlot(slot);
		if (loaded) {
			activeRun = loaded;
			storageMode = 'local';
			pendingAccount = null;
			onboardingError = null;
		} else {
			activeRun = null;
			storageMode = 'local';
			pendingAccount = null;
			onboardingError = null;
		}
	}

	function handleInstantPlay(preset: BudgetPreset) {
		const guestSuffix = Math.floor(100 + Math.random() * 899);
		const account: AccountPayload = {
			mode: 'guest',
			handle: `player_${guestSuffix}`,
			consentBiologicalBackup: false,
			consentAlgorithmicNudges: true
		};
		const avatar: AvatarBuilderOutput = {
			displayName: 'Alex',
			bodyType: 'average',
			heightCm: 175,
			muscle: 48,
			bodyFat: 30,
			skinTone: 'warm',
			hairStyle: 'messy',
			hairColor: 'espresso',
			expression: 'optimistic',
			outfit:
				preset === 'credit-curious'
					? 'techvest'
					: preset === 'mid-burnout'
						? 'linen'
						: 'hoodie',
			budgetPreset: preset,
			starterItems: ['water-bottle', 'notebook'],
			primaryGoal: 'sanity'
		};
		const result = createLocalRun(account, avatar, false);
		if (result.ok) {
			activeRun = result.data;
			storageMode = 'local';
			pendingAccount = null;
			onboardingError = null;
		}
	}

	function handleFinishAvatar(avatar: AvatarBuilderOutput, hardcoreMode = false) {
		if (!pendingAccount) return;
		isSubmittingOnboarding = true;
		onboardingError = null;

		try {
			// Avatar creation & simulation run locally in the browser — zero Cloudflare quota used
			const result = createLocalRun(pendingAccount, avatar, hardcoreMode);
			if (!result.ok) {
				onboardingError = result.error;
				return;
			}
			activeRun = result.data;
			storageMode = 'local';
			pendingAccount = null;
		} finally {
			isSubmittingOnboarding = false;
		}
	}

	async function handleResetRun() {
		clearLocalRun();
		if (storageMode === 'cloud') {
			await fetch('/api/run/reset', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: '{}'
			});
		}
		activeRun = null;
		storageMode = 'local';
		pendingAccount = null;
		onboardingError = null;
		savedSlots = listSaveSlots();
	}
</script>

{#if activeRun}
	<!-- Full-Viewport 3D Game World (No Website Navbar) -->
	{#key activeRun.state.runId}
		<SandboxDashboard
			initialState={activeRun.state}
			initialSnapshots={activeRun.snapshots}
			initialAudits={activeRun.audits}
			initialFeed={activeRun.feed}
			{storageMode}
			{activeSlot}
			onSwitchSlot={handleSwitchSlot}
			onResetRun={handleResetRun}
		/>
	{/key}
{:else}
	<div class="min-h-screen bg-background">
		<AppleTopNav {stageLabel} />
		{#if populatedOtherSlots.length > 0}
			<div class="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-2 px-4 pt-3">
				<span class="text-[10px] uppercase text-muted-foreground">Resume Saved Run:</span>
				{#each populatedOtherSlots as s (s.slot)}
					<button
						type="button"
						onclick={() => handleSwitchSlot(s.slot)}
						class="pixel-btn px-2.5 py-1 text-[10px] uppercase"
					>
						Slot {s.slot}: {s.displayName} (D{s.day ?? 1})
					</button>
				{/each}
			</div>
		{/if}
		<main>
			{#if pendingAccount}
				<AvatarBuilder
					accountHandle={pendingAccount.handle ?? 'guest_subject'}
					initialPreset={pendingPreset}
					isSubmitting={isSubmittingOnboarding}
					serverError={onboardingError}
					onBackToAccount={() => {
						pendingAccount = null;
						onboardingError = null;
					}}
					onComplete={handleFinishAvatar}
				/>
			{:else}
				<FruitIdOnboarding
					onComplete={(account: AccountPayload, preset?: BudgetPreset) => {
						if (preset) pendingPreset = preset;
						pendingAccount = account;
					}}
					onInstantPlay={handleInstantPlay}
				/>
			{/if}
		</main>
	</div>
{/if}
