<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import PhoneAppIcon from '#lib/components/PhoneAppIcon.svelte';
	import PhoneHome from '#lib/components/PhoneHome.svelte';
	import PixelItemArt from '#lib/components/PixelItemArt.svelte';
	import SenderAvatar from '#lib/components/SenderAvatar.svelte';
	import TelemetryChart from '#lib/components/TelemetryChart.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { getUpcomingBills, MAX_GIGS_PER_DAY, WORK_GIGS } from '#lib/sim/bills.js';
	import { ACHIEVEMENTS, getCareerInfo } from '#lib/sim/events.js';
	import {
		computePortfolioSummary,
		ensureMarketState,
		formatAssetPrice,
		MARKET_ASSETS
	} from '#lib/sim/markets.js';
	import { effectParts, SHOP_CATALOG, type ShopCategory } from '#lib/sim/shop.js';
	import { countUnreadChats, ensureChatThreads } from '#lib/sim/chats.js';
	import { ensureRelationships, NPC_CONTACTS, type NpcContactMeta } from '#lib/sim/social.js';
	import { PHONE_APPS, type PhoneAppId } from '#lib/phone/apps.js';
	import { evaluateStoryProgress } from '#lib/sim/stories.js';
	import type {
		AuditLogEntry,
		ChatSenderId,
		ExecutiveAudit,
		GameState,
		MarketAssetId,
		MarketAssetKind,
		NpcId,
		PhoneAppTab,
		PlayerMetaProfile,
		SaveSlotSummary,
		TelemetryPoint,
		VisualGearTag,
		WorkGigId
	} from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		open?: boolean;
		activeTab?: PhoneAppTab;
		game: GameState;
		metaProfile: PlayerMetaProfile;
		snapshots: TelemetryPoint[];
		audits: AuditLogEntry[];
		currentClock: string;
		dailyRecurringCost: number;
		dailyLivingSavings: number;
		busyAction: string | null;
		activeSlot: 1 | 2 | 3;
		saveSlots: SaveSlotSummary[];
		onWorkGig: (gigId: WorkGigId) => void;
		onShopBuy: (itemId: string, usePayLater: boolean) => void;
		onMarketBuy: (assetId: MarketAssetId, usdAmount: number) => void;
		onMarketSell: (assetId: MarketAssetId, fraction: number) => void;
		onMarketSellAll: () => void;
		onPayDebt: (amount: number) => void;
		onNpcAction: (npcId: NpcId, actionId: 'chat' | 'hangout' | 'perk') => void;
		onChatReply: (threadId: ChatSenderId, replyId: string) => void;
		onChatRead: (threadId: ChatSenderId) => void;
		onSwitchSlot: (slot: 1 | 2 | 3) => void;
		onOpenReceipt: () => void;
	}

	let {
		open = $bindable(false),
		activeTab = $bindable<PhoneAppTab>('home'),
		game,
		metaProfile,
		snapshots,
		audits,
		currentClock,
		dailyRecurringCost,
		dailyLivingSavings,
		busyAction,
		activeSlot,
		saveSlots,
		onWorkGig,
		onShopBuy,
		onMarketBuy,
		onMarketSell,
		onMarketSellAll,
		onPayDebt,
		onNpcAction,
		onChatReply,
		onChatRead,
		onSwitchSlot,
		onOpenReceipt
	}: Props = $props();

	let shopTab = $state<ShopCategory>('delivery');
	let marketFilter = $state<'all' | MarketAssetKind>('all');
	let activeChatId = $state<ChatSenderId | null>(null);

	const relationships = $derived(ensureRelationships(game));
	const chatThreads = $derived(ensureChatThreads(game));
	const unreadChatCount = $derived(countUnreadChats(game));
	const activeChatThread = $derived(
		activeChatId ? (chatThreads.find((t) => t.id === activeChatId) ?? null) : null
	);
	const activeNpcMeta = $derived(
		activeChatId && activeChatId !== 'rival'
			? (NPC_CONTACTS.find((c) => c.id === activeChatId) ?? null)
			: null
	);

	const shopItemsForTab = $derived(SHOP_CATALOG.filter((item) => item.category === shopTab));
	const market = $derived(ensureMarketState(game));
	const portfolio = $derived(computePortfolioSummary(market));
	const filteredAssets = $derived(
		marketFilter === 'all' ? MARKET_ASSETS : MARKET_ASSETS.filter((a) => a.kind === marketFilter)
	);
	const netWorth = $derived(game.cash + portfolio.totalValue - game.debt);
	const storyProgress = $derived(evaluateStoryProgress(game));
	const career = $derived(getCareerInfo(game.skillXp));
	const upcomingBills = $derived(getUpcomingBills(game));
	const gigsRemaining = $derived(Math.max(0, MAX_GIGS_PER_DAY - (game.gigsDoneToday ?? 0)));
	const dailyNetLiving = $derived(Math.max(0, game.dailyLivingCost - dailyLivingSavings));
	const dailyNetCashflow = $derived(game.dailyIncome - dailyNetLiving - dailyRecurringCost);

	const nextBill = $derived.by(() => {
		const { schedule, utilityInDays, rentInDays } = upcomingBills;
		return rentInDays <= utilityInDays
			? { label: schedule.rentName, amount: schedule.rentAmount, days: rentInDays }
			: { label: schedule.utilityName, amount: schedule.utilityAmount, days: utilityInDays };
	});
	/** Perks off cooldown with enough bond: worth a red badge on Friends */
	const perksReady = $derived(
		NPC_CONTACTS.filter((npc) => {
			const rel = relationships[npc.id];
			const perk = npc.actions.find((a) => a.id === 'perk');
			if (!perk || !rel) return false;
			const cd = perk.perkCooldownDays ?? 4;
			return rel.bond >= (perk.minBond ?? 0) && game.day - rel.lastPerkDay >= cd;
		}).length
	);
	const homeBadges = $derived<Partial<Record<PhoneAppId, number>>>({
		messages: unreadChatCount,
		friends: perksReady,
		work: nextBill.days <= 1 && game.cash < nextBill.amount ? 1 : 0
	});

	function openApp(app: PhoneAppId) {
		activeTab = app;
	}

	function openChat(id: ChatSenderId) {
		activeTab = 'messages';
		activeChatId = id;
		const thread = chatThreads.find((t) => t.id === id);
		if (thread?.unread) onChatRead(id);
	}

	function goHome() {
		activeTab = 'home';
		activeChatId = null;
	}

	function formatCurrency(val: number): string {
		const sign = val < 0 ? '-' : '';
		return `${sign}$${Math.abs(val).toFixed(2)}`;
	}

	function formatSignedUsd(val: number): string {
		const sign = val >= 0 ? '+' : '-';
		return `${sign}$${Math.abs(val).toFixed(2)}`;
	}

	function buildSparklinePoints(points: number[]): string {
		if (points.length < 2) return '0,12 64,12';
		const min = Math.min(...points);
		const max = Math.max(...points);
		const span = max - min || 1;
		return points
			.map((val, idx) => {
				const x = Math.round((idx / (points.length - 1)) * 64);
				const y = Math.round(22 - ((val - min) / span) * 18);
				return `${x},${y}`;
			})
			.join(' ');
	}

	function isShopItemOwned(itemId: string, visualTag?: VisualGearTag): boolean {
		if ((game.roomUpgrades ?? []).includes(itemId)) return true;
		if (game.activeHabits.some((h) => h.id === itemId)) return true;
		if (visualTag && game.activeHabits.some((h) => h.visualTag === visualTag)) return true;
		return false;
	}
</script>

{#snippet bondHeader(npc: NpcContactMeta)}
	{@const rel = relationships[npc.id]}
	<div class="flex items-center justify-between text-[9px] uppercase">
		<span class="text-primary">Hangouts &amp; perks</span>
		<span class="metric-num text-muted-foreground">Bond {rel.bond}/100</span>
	</div>
	<div class="h-1.5 w-full border border-border bg-muted">
		<div class="h-full bg-primary" style={`width: ${rel.bond}%;`}></div>
	</div>
{/snippet}

{#snippet npcActions(npc: NpcContactMeta)}
	{@const rel = relationships[npc.id]}
	{@const contactedToday = rel.lastContactDay >= game.day}
	{#each npc.actions as act (act.id)}
		{@const isPerk = act.id === 'perk'}
		{@const perkLocked = Boolean(act.minBond && rel.bond < act.minBond)}
		{@const perkCd = act.perkCooldownDays ?? 4}
		{@const perkWait = isPerk ? Math.max(0, perkCd - (game.day - rel.lastPerkDay)) : 0}
		{@const cantAfford = act.cost > 0 && game.cash < act.cost}
		{@const isDisabled =
			busyAction !== null ||
			(!isPerk && contactedToday) ||
			perkLocked ||
			perkWait > 0 ||
			cantAfford}
		<div class="flex items-center justify-between gap-2 pt-1">
			<div class="min-w-0">
				<div class="text-[10px] text-foreground uppercase">{act.label}</div>
				<div class="metric-num text-[9px] text-muted-foreground">
					{act.effectLabel}
				</div>
			</div>
			<button
				type="button"
				disabled={isDisabled}
				onclick={() => onNpcAction(npc.id, act.id)}
				class={cn(
					'metric-num min-h-8 shrink-0 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40',
					isPerk ? 'pixel-btn-green' : act.cost > 0 ? 'pixel-btn-blue' : 'pixel-btn'
				)}
			>
				{#if !isPerk && contactedToday}
					Done
				{:else if perkLocked}
					Bond {act.minBond}+
				{:else if perkWait > 0}
					{perkWait}d
				{:else if cantAfford}
					${act.cost}
				{:else if act.cost > 0}
					${act.cost}
				{:else}
					Go
				{/if}
			</button>
		</div>
	{/each}
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content
		showCloseButton={false}
		onEscapeKeydown={(e: KeyboardEvent) => {
			if (activeTab !== 'home') {
				e.preventDefault();
				goHome();
			}
		}}
		class="fixed inset-0 top-0 left-0 flex h-[100dvh] max-h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 shadow-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(760px,88dvh)] sm:max-h-[88dvh] sm:w-[416px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:overflow-visible sm:rounded-[42px] sm:border-[5px] sm:border-[#9a9aa0] sm:bg-[#09090b] sm:p-[6px] sm:shadow-[0_24px_64px_rgba(0,0,0,0.65)] dark:sm:border-[#68686e]"
	>
		<!-- FruitPhone Physical Titanium Side Hardware Buttons (Desktop & Tablet) -->
		<div
			class="pointer-events-none absolute top-20 -left-[8px] hidden h-6 w-[3px] rounded-l bg-[#8e8e93] sm:block"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute top-32 -left-[8px] hidden h-11 w-[3px] rounded-l bg-[#8e8e93] sm:block"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute top-46 -left-[8px] hidden h-11 w-[3px] rounded-l bg-[#8e8e93] sm:block"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute top-36 -right-[8px] hidden h-16 w-[3px] rounded-r bg-[#8e8e93] sm:block"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute -right-[7px] bottom-32 hidden h-10 w-[2px] rounded-r bg-[#a1a1aa] sm:block"
			aria-hidden="true"
		></div>

		<!-- INNER FruitPhone OLED SCREEN (Edge-to-Edge on Mobile, Rounded OLED on Desktop) -->
		<div
			class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0 bg-background sm:rounded-[34px] sm:border sm:border-white/10"
		>
			<!-- Accessible Dialog Title & Description -->
			<Dialog.Header class="sr-only">
				<Dialog.Title>Biobuddy fPhone</Dialog.Title>
				<Dialog.Description>
					Home screen with apps for messages, work, shop, investing, health, story goals, trophies,
					friends, activity log and saves.
				</Dialog.Description>
			</Dialog.Header>

			<!-- iOS STATUS BAR + DYNAMIC ISLAND (Shown on Desktop/Tablet Frame; Hidden on Real Phones) -->
			<div
				class="relative hidden shrink-0 items-center justify-between bg-card/90 px-5 pt-2.5 pb-2 sm:flex"
			>
				<div class="metric-num flex items-center gap-1 text-[11px] font-bold text-foreground">
					<span>{currentClock}</span>
				</div>

				<!-- FruitPhone Dynamic Island Pill (Face ID Sensor + Sapphire Front Camera Lens) -->
				<div
					class="flex h-[22px] w-[96px] items-center justify-between rounded-full border border-white/10 bg-black px-2.5"
					aria-hidden="true"
				>
					<span class="h-1.5 w-6 rounded-full bg-[#15151a]"></span>
					<span
						class="relative flex size-2.5 items-center justify-center rounded-full bg-[#18181f] ring-1 ring-white/15"
					>
						<span class="size-1 rounded-full bg-[#1d4ed8]"></span>
					</span>
				</div>

				<div class="flex items-center gap-1.5 text-foreground">
					<span class="metric-num text-[9px] font-bold text-muted-foreground">5G</span>
					<PixelIcon name="cellular-signal" class="size-3.5 text-foreground" />
					<PixelIcon name="wifi" class="size-3.5 text-foreground" />
					<div
						class="flex items-center gap-0.5 rounded-[4px] border border-foreground/70 px-0.5 py-0.5"
						aria-hidden="true"
					>
						<span class="h-2 w-3.5 rounded-[1px] bg-system-green"></span>
					</div>
				</div>
			</div>

			<!-- APP HEADER: back to Home, app name, wallet -->
			{#if activeTab !== 'home'}
				<div
					class="flex shrink-0 flex-col gap-2 border-b border-border/20 bg-card/85 px-3 pt-1 pb-2.5"
				>
					<div class="flex items-center justify-between gap-2">
						<div class="flex min-w-0 items-center gap-1.5">
							<button
								type="button"
								onclick={goHome}
								class="flex min-h-8 shrink-0 items-center gap-0.5 rounded-full pr-1.5 text-xs text-primary transition-opacity hover:opacity-75"
							>
								<PixelIcon name="chevron-left" class="size-3.5" />
								Home
							</button>
							<PhoneAppIcon app={activeTab} class="size-6 shrink-0" />
							<span class="truncate text-sm font-bold tracking-tight text-foreground uppercase">
								{PHONE_APPS[activeTab].title}
							</span>
						</div>
						<div class="flex shrink-0 items-center gap-2">
							<span
								class="metric-num flex items-center gap-1 rounded-full border border-border/30 bg-secondary px-2.5 py-1 text-xs text-foreground"
							>
								<PixelIcon name="coins" class="size-3.5 text-primary" />
								{formatCurrency(game.cash)}
							</span>
							<button
								type="button"
								aria-label="Close phone"
								onclick={() => (open = false)}
								class="flex size-7 items-center justify-center rounded-full border border-border/35 bg-secondary text-foreground transition-colors hover:bg-muted"
							>
								<PixelIcon name="close" class="size-3.5" />
							</button>
						</div>
					</div>
					{#if game.debt > 0 && activeTab === 'work'}
						<div class="pixel-inset flex items-center justify-between gap-2 px-2.5 py-1.5">
							<div class="flex items-baseline gap-2">
								<span class="text-[10px] text-muted-foreground uppercase">PayLater365</span>
								<span class="metric-num text-xs text-system-red">-{formatCurrency(game.debt)}</span>
							</div>
							<div class="flex items-center gap-1">
								<button
									type="button"
									disabled={busyAction !== null || game.cash < 10}
									onclick={() => onPayDebt(Math.min(50, game.cash, game.debt))}
									class="pixel-btn min-h-7 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
								>
									Pay $50
								</button>
								<button
									type="button"
									disabled={busyAction !== null || game.cash < 10}
									onclick={() => onPayDebt(Math.min(game.cash, game.debt))}
									class="pixel-btn-blue min-h-7 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
								>
									Pay All
								</button>
							</div>
						</div>
					{/if}
				</div>
			{/if}

			<!-- PHONE SCREEN VIEWPORT -->
			<div class="flex min-h-0 flex-1 flex-col overflow-hidden bg-background/60 p-3">
				{#if activeTab === 'home'}
					<PhoneHome
						badges={homeBadges}
						cash={game.cash}
						netPerDay={dailyNetCashflow}
						debt={game.debt}
						{nextBill}
						story={{
							actTitle: storyProgress.act.title,
							done: storyProgress.items.filter((g) => g.done).length,
							total: storyProgress.items.length
						}}
						dayLabel={`Day ${game.day} · ${currentClock}`}
						onOpen={openApp}
						onClose={() => (open = false)}
					/>
				{:else if activeTab === 'work'}
					<!-- Upcoming Recurring Bills Card -->
					<div class="pixel-inset mb-2.5 flex flex-col gap-1.5 p-2.5">
						<div class="flex items-center justify-between text-[10px] uppercase">
							<span class="text-primary">Upcoming Bills</span>
							<span class="metric-num text-muted-foreground">
								Base Pay +${game.dailyIncome}/d
							</span>
						</div>
						<div class="grid grid-cols-2 gap-1.5 text-[11px]">
							<div class="border border-border/30 bg-card px-2 py-1.5">
								<div class="truncate text-[9px] text-muted-foreground uppercase">
									{upcomingBills.schedule.utilityName}
								</div>
								<div class="metric-num mt-0.5 flex items-baseline justify-between">
									<span class="text-system-red">-${upcomingBills.schedule.utilityAmount}</span>
									<span class="text-[10px] text-muted-foreground">
										in {upcomingBills.utilityInDays}d
									</span>
								</div>
							</div>
							<div class="border border-border/30 bg-card px-2 py-1.5">
								<div class="truncate text-[9px] text-muted-foreground uppercase">
									{upcomingBills.schedule.rentName}
								</div>
								<div class="metric-num mt-0.5 flex items-baseline justify-between">
									<span class="text-system-red">-${upcomingBills.schedule.rentAmount}</span>
									<span class="text-[10px] text-muted-foreground">
										in {upcomingBills.rentInDays}d
									</span>
								</div>
							</div>
						</div>
					</div>

					<!-- Main Scenario Project Launch Bar + Career XP -->
					<div class="pixel-inset mb-2 flex flex-col gap-1.5 px-2.5 py-2">
						<div class="flex items-center justify-between gap-2 text-[10px] uppercase">
							<span class="truncate text-foreground">
								{storyProgress.story.projectName}
							</span>
							<span class="metric-num shrink-0 text-primary">
								{game.projectShipped
									? `+$${storyProgress.story.projectPassivePay}/D LIVE`
									: `${game.projectProgress ?? 0}%`}
							</span>
						</div>
						<div class="h-1.5 w-full border border-border bg-muted">
							<div
								class={cn('h-full', game.projectShipped ? 'bg-system-green' : 'bg-primary')}
								style={`width: ${game.projectProgress ?? 0}%;`}
							></div>
						</div>
						<div
							class="flex items-center justify-between text-[9px] text-muted-foreground uppercase"
						>
							<span>
								Lv.{career.level}
								{career.title} · {career.payMultiplier.toFixed(2)}x Pay
							</span>
							<span class="metric-num">
								{career.nextLevelXp ? `${career.xp}/${career.nextLevelXp} XP` : `${career.xp} XP`}
							</span>
						</div>
					</div>

					<!-- Earn Money Side Gigs Header -->
					<div class="mb-2 flex items-center justify-between text-[10px] uppercase">
						<span class="text-foreground">Earn Money Gigs</span>
						<span class="metric-num text-muted-foreground">
							{gigsRemaining}/{MAX_GIGS_PER_DAY} shifts left today
						</span>
					</div>

					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-2">
							{#each WORK_GIGS as gig (gig.id)}
								{@const payBonus =
									game.avatar.budgetPreset === 'broke-intern' && gig.id !== 'sell-clutter'
										? 1.15
										: 1}
								{@const actualPay = Math.round(gig.pay * payBonus * career.payMultiplier)}
								{@const canWork = gigsRemaining > 0 && game.energy >= gig.energyCost}
								<div class="pixel-inset flex flex-col gap-2 p-2.5">
									<div class="flex items-start gap-2.5">
										<PixelItemArt id={gig.id} title={gig.name} />
										<div class="min-w-0 flex-1">
											<div class="text-xs text-foreground uppercase">{gig.name}</div>
											<p class="apple-caption text-muted-foreground">{gig.tagline}</p>
											<div class="metric-num mt-0.5 text-[10px] text-muted-foreground">
												-{gig.energyCost} Energy · +{gig.stressCost} Stress · +{gig.hours}h
											</div>
										</div>
									</div>
									<div class="flex items-center justify-end border-t border-border/20 pt-2">
										<button
											type="button"
											disabled={busyAction !== null || !canWork}
											onclick={() => onWorkGig(gig.id)}
											class="pixel-btn-blue metric-num min-h-9 px-3 py-1 text-xs uppercase disabled:opacity-40"
										>
											{game.energy < gig.energyCost
												? 'Need Energy'
												: gigsRemaining <= 0
													? 'Done Today'
													: `Work +$${actualPay}`}
										</button>
									</div>
								</div>
							{/each}
						</div>
					</ScrollArea>
				{:else if activeTab === 'shop'}
					<!-- Shop Category Sub-Tabs -->
					<div
						class="mr-2 mb-2.5 grid grid-cols-3 gap-1 rounded-[13px] border border-border/25 bg-secondary/70 p-1"
					>
						{#each [{ id: 'delivery' as const, label: 'Deliveries' }, { id: 'gear' as const, label: '3D Gear' }, { id: 'upgrade' as const, label: 'Upgrades' }] as tab (tab.id)}
							<button
								type="button"
								onclick={() => (shopTab = tab.id)}
								class={cn(
									'min-h-8 rounded-[10px] py-1 text-[10px] uppercase transition-colors',
									shopTab === tab.id
										? 'bg-primary text-white shadow-sm'
										: 'text-muted-foreground hover:text-foreground'
								)}
							>
								{tab.label}
							</button>
						{/each}
					</div>

					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-2 pb-4">
							{#each shopItemsForTab as item (item.id)}
								{@const total = item.price + (item.deliveryFee ?? 0)}
								{@const owned = isShopItemOwned(item.id, item.visualTag)}
								{@const canAfford = game.cash >= total}
								<div class="pixel-inset flex flex-col gap-1 p-2">
									<div class="flex items-start gap-2.5">
										<PixelItemArt id={item.id} visualTag={item.visualTag} title={item.name} />
										<div class="min-w-0 flex-1">
											<div class="text-xs text-foreground uppercase">{item.name}</div>
											<p
												class="apple-caption line-clamp-1 text-muted-foreground"
												title={item.tagline}
											>
												{item.tagline}
											</p>
											<div class="metric-num mt-0.5 text-[11px]">
												{#each effectParts(item.effectLabel).filter((p) => !/^3D (Gear|Prop)$/.test(p.text.trim())) as part, i (i)}
													{#if i > 0}<span class="text-muted-foreground"> · </span>{/if}<span
														class={part.tone === 'good'
															? 'text-system-green'
															: part.tone === 'bad'
																? 'text-system-red'
																: 'text-muted-foreground'}
													>
														{part.text}
													</span>
												{/each}
												{#if item.deliveryFee}
													<span class="text-muted-foreground"> (+${item.deliveryFee} fee)</span>
												{/if}
											</div>
										</div>
									</div>

									<div class="-mt-1 flex items-center justify-end gap-1.5">
										{#if owned}
											<span class="pixel-panel px-2.5 py-1 text-[10px] text-system-green uppercase">
												Owned
											</span>
										{:else}
											{#if item.payLaterEligible && !game.hardcoreMode}
												<button
													type="button"
													title="Split into 4 installments via PayLater365 (high interest if unpaid)"
													disabled={busyAction !== null}
													onclick={() => onShopBuy(item.id, true)}
													class="pixel-btn-paylater metric-num min-h-8 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
												>
													<span class="font-bold">Pay in 4</span> · ${(total * 0.25).toFixed(0)}
												</button>
											{/if}
											<button
												type="button"
												disabled={busyAction !== null || !canAfford}
												onclick={() => onShopBuy(item.id, false)}
												class="pixel-btn-blue metric-num min-h-8 px-3 py-0.5 text-xs uppercase disabled:opacity-40"
											>
												Buy ${total}
											</button>
										{/if}
									</div>
								</div>
							{/each}
						</div>
					</ScrollArea>
				{:else if activeTab === 'invest'}
					<!-- Breaking Market News Alert (If Active Today) -->
					{#if game.lastMarketNews}
						<div
							class="pixel-inset mb-2 flex items-center justify-between gap-2 border-l-4 border-l-primary px-2.5 py-1.5 text-[10px]"
						>
							<span class="min-w-0 truncate text-foreground">
								<strong class="text-primary uppercase">News:</strong>
								{game.lastMarketNews.headline}
							</span>
							<span
								class={cn(
									'metric-num shrink-0 font-bold',
									game.lastMarketNews.impactPct >= 0 ? 'text-system-green' : 'text-system-red'
								)}
							>
								{game.lastMarketNews.assetId}
								{game.lastMarketNews.impactPct >= 0 ? '+' : ''}{Math.round(
									game.lastMarketNews.impactPct * 100
								)}%
							</span>
						</div>
					{/if}

					<!-- Portfolio Summary Card -->
					<div class="pixel-inset mb-2.5 flex flex-col gap-2 p-2.5">
						<div class="flex items-center justify-between gap-2">
							<div>
								<div class="text-[9px] text-muted-foreground uppercase">Portfolio Value</div>
								<div class="metric-num text-lg leading-tight text-foreground">
									{formatCurrency(portfolio.totalValue)}
								</div>
							</div>
							<div class="text-right">
								<div class="text-[9px] text-muted-foreground uppercase">Open P&amp;L</div>
								<div
									class={cn(
										'metric-num text-xs',
										portfolio.unrealizedPnl > 0
											? 'text-system-green'
											: portfolio.unrealizedPnl < 0
												? 'text-system-red'
												: 'text-muted-foreground'
									)}
								>
									{formatSignedUsd(portfolio.unrealizedPnl)}
									{#if portfolio.totalCostBasis > 0}
										({portfolio.unrealizedPct >= 0 ? '+' : ''}{portfolio.unrealizedPct.toFixed(1)}%)
									{/if}
								</div>
							</div>
						</div>

						<div
							class="flex flex-wrap items-center justify-between gap-2 border-t border-border/20 pt-1.5 text-[10px]"
						>
							<div class="metric-num flex items-center gap-2 text-muted-foreground">
								<span>
									Realized:
									<span
										class={cn(
											market.realizedPnl > 0
												? 'text-system-green'
												: market.realizedPnl < 0
													? 'text-system-red'
													: 'text-foreground'
										)}
									>
										{formatSignedUsd(market.realizedPnl)}
									</span>
								</span>
								{#if market.dividendsEarned > 0}
									<span>
										· Yield: <span class="text-system-green">
											+${market.dividendsEarned.toFixed(2)}
										</span>
									</span>
								{/if}
							</div>
							{#if portfolio.holdingCount > 0}
								<button
									type="button"
									disabled={busyAction !== null}
									onclick={onMarketSellAll}
									class="pixel-btn-red px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
								>
									Cash Out All
								</button>
							{/if}
						</div>
					</div>

					<!-- Stocks / Crypto Filter Tabs -->
					<div
						class="mr-2 mb-2.5 grid grid-cols-3 gap-1 rounded-[13px] border border-border/25 bg-secondary/70 p-1"
					>
						{#each [{ id: 'all' as const, label: 'All' }, { id: 'stock' as const, label: 'Stocks' }, { id: 'crypto' as const, label: 'Crypto' }] as tab (tab.id)}
							<button
								type="button"
								onclick={() => (marketFilter = tab.id)}
								class={cn(
									'min-h-8 rounded-[10px] py-1 text-[10px] uppercase transition-colors',
									marketFilter === tab.id
										? 'bg-primary text-white shadow-sm'
										: 'text-muted-foreground hover:text-foreground'
								)}
							>
								{tab.label}
							</button>
						{/each}
					</div>

					<!-- Asset Market Cards -->
					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-2">
							{#each filteredAssets as asset (asset.id)}
								{@const price = market.prices[asset.id] ?? asset.basePrice}
								{@const prevPrice = market.prevPrices[asset.id] ?? price}
								{@const dayChangePct = prevPrice > 0 ? ((price - prevPrice) / prevPrice) * 100 : 0}
								{@const hist = market.history[asset.id] ?? [price]}
								{@const holding = market.holdings[asset.id]}
								{@const posVal = holding ? holding.shares * price : 0}
								{@const posPnl = holding ? posVal - holding.costBasis : 0}
								{@const posPnlPct =
									holding && holding.costBasis > 0 ? (posPnl / holding.costBasis) * 100 : 0}
								{@const isUp = dayChangePct >= 0}
								{@const buySmall = game.cash >= 25 ? 25 : Math.floor(game.cash)}
								{@const buyMed = game.cash >= 100 ? 100 : Math.floor(game.cash * 0.5)}

								<div class="pixel-inset flex flex-col gap-2 p-2.5">
									<div class="flex items-start justify-between gap-2">
										<div class="min-w-0">
											<div class="flex items-center gap-1.5">
												<span class="text-xs text-foreground uppercase">{asset.id}</span>
												<span
													class="border border-border/40 px-1 py-0.5 text-[9px] text-muted-foreground uppercase"
												>
													{asset.kind}
												</span>
												<span
													class={cn(
														'px-1 py-0.5 text-[9px] uppercase',
														asset.risk === 'DEGEN'
															? 'text-system-red'
															: asset.risk === 'HIGH'
																? 'text-system-orange'
																: asset.risk === 'LOW'
																	? 'text-system-green'
																	: 'text-primary'
													)}
												>
													{asset.risk}
												</span>
											</div>
											<div class="truncate text-[11px] text-muted-foreground">{asset.name}</div>
										</div>

										<!-- Mini Pixel Sparkline + Price -->
										<div class="flex shrink-0 items-center gap-2">
											<svg
												viewBox="0 0 64 24"
												class="h-6 w-14 shrink-0"
												shape-rendering="crispEdges"
												aria-hidden="true"
											>
												<polyline
													fill="none"
													stroke-width="2"
													points={buildSparklinePoints(hist)}
													class={isUp ? 'stroke-system-green' : 'stroke-system-red'}
												/>
											</svg>
											<div class="text-right">
												<div class="metric-num text-xs text-foreground">
													{formatAssetPrice(price)}
												</div>
												<div
													class={cn(
														'metric-num text-[10px]',
														isUp ? 'text-system-green' : 'text-system-red'
													)}
												>
													{isUp ? '+' : ''}{dayChangePct.toFixed(1)}%
												</div>
											</div>
										</div>
									</div>

									<p class="apple-caption text-muted-foreground">{asset.tagline}</p>

									{#if holding && holding.shares > 0}
										<div
											class="flex items-center justify-between gap-2 border-y border-border/20 py-1.5 text-[11px]"
										>
											<span class="metric-num text-foreground">
												Held: {formatCurrency(posVal)}
											</span>
											<span
												class={cn(
													'metric-num',
													posPnl >= 0 ? 'text-system-green' : 'text-system-red'
												)}
											>
												{formatSignedUsd(posPnl)} ({posPnlPct >= 0 ? '+' : ''}{posPnlPct.toFixed(
													1
												)}%)
											</span>
										</div>
									{/if}

									<!-- 1-Tap Buy / Sell Controls -->
									<div class="flex flex-wrap items-center justify-between gap-1.5">
										<div class="flex items-center gap-1">
											<button
												type="button"
												disabled={busyAction !== null || game.cash < 1}
												onclick={() => onMarketBuy(asset.id, buySmall)}
												class="pixel-btn-blue metric-num min-h-8 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
											>
												+{buySmall >= 25 ? '$25' : `$${buySmall}`}
											</button>
											{#if game.cash >= 50}
												<button
													type="button"
													disabled={busyAction !== null}
													onclick={() => onMarketBuy(asset.id, buyMed)}
													class="pixel-btn metric-num min-h-8 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
												>
													+${buyMed}
												</button>
											{/if}
										</div>

										{#if holding && holding.shares > 0}
											<div class="flex items-center gap-1">
												<button
													type="button"
													disabled={busyAction !== null}
													onclick={() => onMarketSell(asset.id, 0.5)}
													class="pixel-btn min-h-8 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
												>
													Sell 50%
												</button>
												<button
													type="button"
													disabled={busyAction !== null}
													onclick={() => onMarketSell(asset.id, 1)}
													class="pixel-btn-red metric-num min-h-8 px-2 py-0.5 text-[10px] uppercase disabled:opacity-40"
												>
													Sell ${posVal.toFixed(0)}
												</button>
											</div>
										{/if}
									</div>
								</div>
							{/each}
						</div>
					</ScrollArea>
				{:else if activeTab === 'goals'}
					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-3">
							<div class="pixel-inset flex flex-col gap-1.5 p-2.5">
								<div class="flex items-center justify-between gap-2">
									<span class="truncate text-[10px] text-primary uppercase">
										{storyProgress.act.title}
									</span>
									<span class="metric-num shrink-0 text-[10px] text-muted-foreground">
										vs {storyProgress.story.rivalHandle}
									</span>
								</div>
								<p class="text-[10px] text-muted-foreground">{storyProgress.act.objective}</p>
								<div class="flex flex-col gap-1 border-t border-border/20 pt-1.5">
									{#each storyProgress.items as goal (goal.id)}
										<div class="flex items-center justify-between gap-2 text-[11px]">
											<span
												class={cn(
													'flex items-center gap-1.5',
													goal.done ? 'text-system-green' : 'text-foreground'
												)}
											>
												<PixelIcon
													name={goal.done ? 'check' : 'chevron-right'}
													class="size-3 shrink-0"
												/>
												{goal.label}
											</span>
											<span class="metric-num text-[10px] text-muted-foreground">
												{goal.currentText}
											</span>
										</div>
									{/each}
								</div>
							</div>
							<div class="pixel-inset grid grid-cols-2 gap-2 p-2.5 text-center">
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Career</div>
									<div class="text-xs text-foreground">{career.title}</div>
								</div>
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Stories won</div>
									<div class="metric-num text-xs text-foreground">
										{metaProfile.completedScenarios.length}/6
									</div>
								</div>
							</div>
						</div>
					</ScrollArea>
				{:else if activeTab === 'health'}
					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-3">
							<!-- Longevity Bio-Age, Flow Streak & BS Detector Strip -->
							<div class="pixel-inset grid grid-cols-3 gap-2 p-2.5 text-center">
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Bio-Age</div>
									<div
										class={cn(
											'metric-num text-xs',
											(game.bioAge ?? 30) < 29.5
												? 'text-system-green'
												: (game.bioAge ?? 30) > 31.5
													? 'text-system-red'
													: 'text-foreground'
										)}
									>
										{(game.bioAge ?? 30).toFixed(1)}y
									</div>
								</div>
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Flow Streak</div>
									<div
										class={cn(
											'metric-num text-xs',
											(game.flowStreak ?? 0) >= 2 ? 'text-primary' : 'text-foreground'
										)}
									>
										{game.flowStreak ?? 0}D{(game.flowStreak ?? 0) >= 2 ? ' ★' : ''}
									</div>
								</div>
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">BS X-Ray</div>
									<div
										class={cn(
											'metric-num text-xs',
											(game.bsImmunity ?? 0) >= 40 ? 'text-system-green' : 'text-muted-foreground'
										)}
									>
										{game.bsImmunity ?? 0}%
									</div>
								</div>
							</div>

							<!-- 2x2 Key Telemetry Cards -->
							<div class="grid grid-cols-2 gap-2">
								<div class="pixel-inset p-2.5">
									<div
										class="flex items-center justify-between text-[10px] text-muted-foreground uppercase"
									>
										<span>Health</span>
										<PixelIcon name="heart-solid" class="size-3.5 text-system-green" />
									</div>
									<div class="metric-num mt-1 text-lg text-foreground">
										{game.vitality.toFixed(0)}<span class="text-xs text-muted-foreground">
											/100
										</span>
									</div>
								</div>

								<div class="pixel-inset p-2.5">
									<div
										class="flex items-center justify-between text-[10px] text-muted-foreground uppercase"
									>
										<span>Energy</span>
										<PixelIcon name="zap-solid" class="size-3.5 text-system-blue" />
									</div>
									<div class="metric-num mt-1 text-lg text-foreground">
										{game.energy.toFixed(0)}<span class="text-xs text-muted-foreground">/100</span>
									</div>
								</div>

								<div class="pixel-inset p-2.5">
									<div
										class="flex items-center justify-between text-[10px] text-muted-foreground uppercase"
									>
										<span>Stress</span>
										<PixelIcon
											name="fire-solid"
											class={cn(
												'size-3.5',
												game.stress >= 60 ? 'text-system-red' : 'text-system-orange'
											)}
										/>
									</div>
									<div class="metric-num mt-1 text-lg text-foreground">
										{game.stress.toFixed(0)}<span class="text-xs text-muted-foreground">/100</span>
									</div>
								</div>

								<div class="pixel-inset p-2.5">
									<div
										class="flex items-center justify-between text-[10px] text-muted-foreground uppercase"
									>
										<span>Net Worth</span>
										<PixelIcon name="coins" class="size-3.5 text-primary" />
									</div>
									<div
										class={cn(
											'metric-num mt-1 text-lg',
											netWorth < 0 ? 'text-system-red' : 'text-foreground'
										)}
									>
										{formatCurrency(netWorth)}
									</div>
								</div>
							</div>

							<!-- Daily Burn & Cashflow Breakdown -->
							<div class="pixel-inset grid grid-cols-3 gap-2 p-2.5 text-center">
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Income/d</div>
									<div class="metric-num text-xs text-system-green">
										+${game.dailyIncome.toFixed(0)}
									</div>
								</div>
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Burn/d</div>
									<div class="metric-num text-xs text-foreground">
										-${(dailyNetLiving + dailyRecurringCost).toFixed(0)}
									</div>
								</div>
								<div>
									<div class="text-[9px] text-muted-foreground uppercase">Net/d</div>
									<div
										class={cn(
											'metric-num text-xs',
											dailyNetCashflow < 0 ? 'text-system-red' : 'text-system-green'
										)}
									>
										{dailyNetCashflow >= 0 ? '+' : '-'}${Math.abs(dailyNetCashflow).toFixed(0)}
									</div>
								</div>
							</div>

							<!-- Shareable Thermal-Printer Life Receipt Button -->
							<button
								type="button"
								onclick={() => {
									open = false;
									onOpenReceipt();
								}}
								class="pixel-btn-blue flex min-h-10 w-full items-center justify-center gap-2 text-xs uppercase"
							>
								<PixelIcon name="download" class="size-4" />
								Print &amp; Share Life Receipt
							</button>

							<!-- Live Trajectory Chart -->
							<div class="pixel-inset p-2.5">
								<div class="mb-2 text-[10px] text-muted-foreground uppercase">
									Trajectory · Day 1–{game.day}
								</div>
								<TelemetryChart {snapshots} />
							</div>
						</div>
					</ScrollArea>
				{:else if activeTab === 'trophies'}
					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="pixel-inset flex flex-col gap-2 p-2.5">
							<div class="flex items-center justify-between text-[10px] uppercase">
								<span class="flex items-center gap-1.5 text-primary">
									<PixelIcon name="trophy" class="size-3.5" />
									Trophies ({metaProfile.unlockedAchievements.length}/{ACHIEVEMENTS.length})
								</span>
								<span class="metric-num text-muted-foreground">
									Stories Won: {metaProfile.completedScenarios.length}/6
								</span>
							</div>
							<div class="grid grid-cols-2 gap-1.5">
								{#each ACHIEVEMENTS as ach (ach.id)}
									{@const unlocked = metaProfile.unlockedAchievements.includes(ach.id)}
									<div
										class={cn(
											'border p-1.5',
											unlocked
												? 'border-primary bg-primary/10 text-foreground'
												: 'border-border/25 bg-card/50 text-muted-foreground opacity-60'
										)}
									>
										<div class="flex items-center gap-1 text-[10px] uppercase">
											<PixelIcon
												name={unlocked ? 'check' : 'trophy'}
												class={cn('size-3 shrink-0', unlocked && 'text-primary')}
											/>
											<span class="truncate">{ach.title}</span>
										</div>
										<div class="mt-0.5 text-[9px] leading-tight opacity-85">
											{ach.description}
										</div>
									</div>
								{/each}
							</div>
						</div>
					</ScrollArea>
				{:else if activeTab === 'messages'}
					{#if activeChatThread}
						<!-- Active iOS Message Thread View -->
						<div
							class="mb-2 flex items-center justify-between gap-2 border-b border-border/25 pb-2"
						>
							<button
								type="button"
								onclick={() => (activeChatId = null)}
								class="pixel-btn flex h-7 items-center gap-1 px-2 text-[10px] uppercase"
							>
								<PixelIcon name="chevron-left" class="size-3" />
								Inbox
							</button>
							<div class="flex min-w-0 items-center gap-2">
								<SenderAvatar
									platform={activeChatThread.platform}
									handle={activeChatThread.handle}
									class="size-7 shrink-0"
								/>
								<div class="min-w-0">
									<div class="truncate text-xs text-foreground uppercase">
										{activeChatThread.name}
									</div>
									<div class="text-[9px] text-muted-foreground uppercase">
										{activeChatThread.role}
										{#if activeNpcMeta}
											· Bond {relationships[activeNpcMeta.id].bond}/100
										{/if}
									</div>
								</div>
							</div>
						</div>

						<ScrollArea class="min-h-0 flex-1 pr-2">
							<div class="flex flex-col gap-2 pb-2">
								{#each activeChatThread.messages as msg (msg.id)}
									<div
										class={cn(
											'flex flex-col gap-0.5',
											msg.from === 'player' ? 'items-end' : 'items-start'
										)}
									>
										<div
											class={cn(
												'max-w-[85%] px-2.5 py-2 text-[11px] leading-snug',
												msg.from === 'player'
													? 'rounded-2xl rounded-br-sm bg-primary text-white'
													: 'rounded-2xl rounded-bl-sm border border-border/35 bg-secondary text-foreground'
											)}
										>
											{msg.text}
										</div>
										<span class="metric-num px-1 text-[9px] text-muted-foreground uppercase">
											Day {msg.day}
										</span>
									</div>
								{/each}

								<!-- Branching iMessage Reply Choices -->
								{#if activeChatThread.pendingReplies && activeChatThread.pendingReplies.length > 0}
									<div class="mt-2 flex flex-col gap-1.5 border-t border-border/25 pt-2">
										<span class="text-[9px] text-primary uppercase">Choose Reply</span>
										{#each activeChatThread.pendingReplies as reply (reply.id)}
											<button
												type="button"
												disabled={busyAction !== null}
												onclick={() => onChatReply(activeChatThread.id, reply.id)}
												class="pixel-btn-blue flex flex-col items-start gap-0.5 px-2.5 py-2 text-left disabled:opacity-45"
											>
												<span class="text-[11px] leading-snug">{reply.label}</span>
												<span class="metric-num text-[9px] opacity-85">{reply.effectHint}</span>
											</button>
										{/each}
									</div>
								{/if}

								<!-- Hangouts & bond perks for this contact -->
								{#if activeNpcMeta}
									<div class="pixel-inset mt-2 flex flex-col gap-1.5 p-2.5">
										{@render bondHeader(activeNpcMeta)}
										{@render npcActions(activeNpcMeta)}
									</div>
								{/if}
							</div>
						</ScrollArea>
					{:else}
						<!-- iOS Messages Inbox List (Rival + Maya + Kyle + Mom) -->
						<ScrollArea class="min-h-0 flex-1 pr-2">
							<div class="flex flex-col gap-2">
								{#each chatThreads as thread (thread.id)}
									{@const lastMsg = thread.messages[thread.messages.length - 1]}
									{@const hasPending = Boolean(
										thread.pendingReplies && thread.pendingReplies.length > 0
									)}
									<button
										type="button"
										onclick={() => {
											activeChatId = thread.id;
											if (thread.unread) onChatRead(thread.id);
										}}
										class={cn(
											'pixel-inset flex items-start gap-2.5 p-2.5 text-left transition-colors hover:bg-secondary/70',
											(thread.unread || hasPending) && 'border-primary bg-primary/5'
										)}
									>
										<div class="relative shrink-0">
											<SenderAvatar platform={thread.platform} handle={thread.handle} />
											{#if thread.unread || hasPending}
												<span
													class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-system-red ring-2 ring-background"
												></span>
											{/if}
										</div>
										<div class="min-w-0 flex-1">
											<div class="flex items-center justify-between gap-2">
												<span class="truncate text-xs text-foreground uppercase">
													{thread.name}
												</span>
												<span
													class={cn(
														'metric-num shrink-0 text-[9px] uppercase',
														hasPending ? 'text-system-red' : 'text-primary'
													)}
												>
													{hasPending
														? 'Reply!'
														: thread.id === 'rival'
															? 'Rival'
															: `Bond ${relationships[thread.id].bond}`}
												</span>
											</div>
											<div class="text-[9px] text-muted-foreground uppercase">{thread.role}</div>
											{#if lastMsg}
												<p class="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
													{lastMsg.from === 'player' ? 'You: ' : ''}{lastMsg.text}
												</p>
											{/if}
										</div>
										<PixelIcon
											name="chevron-right"
											class="mt-2 size-3.5 shrink-0 text-muted-foreground"
										/>
									</button>
								{/each}
							</div>
						</ScrollArea>
					{/if}
				{:else if activeTab === 'friends'}
					<ScrollArea class="min-h-0 flex-1 pr-2">
						<div class="flex flex-col gap-2.5">
							<p class="apple-caption text-muted-foreground">
								One hangout per friend per day raises bond. High bond unlocks perks.
							</p>
							{#each NPC_CONTACTS as npc (npc.id)}
								<div class="pixel-inset flex flex-col gap-1.5 p-2.5">
									<div class="flex items-center gap-2">
										<SenderAvatar
											platform={npc.platform}
											handle={npc.handle}
											class="size-8 shrink-0"
										/>
										<div class="min-w-0 flex-1">
											<div class="truncate text-xs text-foreground uppercase">{npc.name}</div>
											<div class="text-[9px] text-muted-foreground uppercase">{npc.role}</div>
										</div>
										<button
											type="button"
											onclick={() => openChat(npc.id)}
											class="pixel-btn flex min-h-8 items-center gap-1 px-2 text-[10px] uppercase"
										>
											Chat
										</button>
									</div>
									{@render bondHeader(npc)}
									{@render npcActions(npc)}
								</div>
							{/each}
						</div>
					</ScrollArea>
				{:else if activeTab === 'saves'}
					<!-- Local 3 Save Slots Manager -->
					<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
						<p class="apple-caption text-muted-foreground">
							Keep up to 3 independent scenarios saved locally in your browser without losing
							progress.
						</p>
						{#each saveSlots as slotItem (slotItem.slot)}
							{@const isCurrent = slotItem.slot === activeSlot}
							<div
								class={cn(
									'pixel-inset flex items-center justify-between gap-2.5 p-3',
									isCurrent && 'border-primary bg-primary/5'
								)}
							>
								<div class="min-w-0 flex-1">
									<div class="flex items-center gap-1.5">
										<span class="text-xs text-foreground uppercase">Slot {slotItem.slot}</span>
										{#if isCurrent}
											<span class="bg-primary px-1.5 py-0.5 text-[9px] text-white uppercase">
												Active
											</span>
										{/if}
									</div>
									{#if slotItem.empty}
										<div class="mt-0.5 text-[11px] text-muted-foreground">
											Empty — start a fresh character &amp; scenario
										</div>
									{:else}
										<div class="mt-0.5 truncate text-[11px] text-foreground">
											{slotItem.displayName} · {slotItem.scenarioTitle}
										</div>
										<div class="metric-num text-[10px] text-muted-foreground">
											Day {slotItem.day ?? 1} · {formatCurrency(slotItem.cash ?? 0)}
											{#if slotItem.status && slotItem.status !== 'active'}
												· {slotItem.status.toUpperCase()}
											{/if}
										</div>
									{/if}
								</div>

								<button
									type="button"
									disabled={isCurrent || busyAction !== null}
									onclick={() => {
										open = false;
										onSwitchSlot(slotItem.slot);
									}}
									class={cn(
										'min-h-9 shrink-0 px-3 py-1 text-[10px] uppercase disabled:opacity-45',
										slotItem.empty ? 'pixel-btn-blue' : 'pixel-btn'
									)}
								>
									{isCurrent ? 'Loaded' : slotItem.empty ? 'New Run' : 'Switch'}
								</button>
							</div>
						{/each}
					</div>
				{:else}
					<!-- Activity & Executive Audit Log -->
					<ScrollArea class="pixel-inset min-h-0 flex-1 p-3">
						<div class="flex flex-col">
							{#each audits as entry, idx (entry.id)}
								{#if idx > 0}
									<Separator class="my-3" />
								{/if}
								<div class="flex flex-col gap-1">
									<div class="flex items-baseline justify-between gap-2">
										<span class="text-xs text-foreground uppercase">{entry.title}</span>
										<span class="metric-num apple-caption shrink-0 text-muted-foreground">
											{entry.dayStart === entry.dayEnd
												? `D${entry.dayEnd}`
												: `D${entry.dayStart}–${entry.dayEnd}`}
										</span>
									</div>
									{#if entry.kind === 'fast_forward'}
										{@const auditData = entry.summary as ExecutiveAudit}
										{#each auditData.findings as finding (finding)}
											<p class="apple-caption text-muted-foreground">{finding}</p>
										{/each}
									{:else}
										<p class="apple-caption text-muted-foreground">
											{(entry.summary as { message: string }).message}
										</p>
									{/if}
								</div>
							{/each}
							{#if audits.length === 0}
								<p class="py-10 text-center text-xs text-muted-foreground">No activity yet.</p>
							{/if}
						</div>
					</ScrollArea>
				{/if}
			</div>
			<!-- HOME INDICATOR: tap to go Home (or close when already Home) -->
			<div class="shrink-0 bg-card/90 px-2.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
				<button
					type="button"
					aria-label={activeTab === 'home' ? 'Close phone' : 'Go to Home screen'}
					onclick={() => (activeTab === 'home' ? (open = false) : goHome())}
					class="mx-auto block h-1.5 w-28 rounded-full bg-foreground/35 transition-colors hover:bg-foreground/60"
				></button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
