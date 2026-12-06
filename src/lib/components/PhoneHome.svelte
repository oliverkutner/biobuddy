<script lang="ts">
	import PhoneAppIcon from '#lib/components/PhoneAppIcon.svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import { DOCK_APPS, GRID_APPS, PHONE_APPS, type PhoneAppId } from '#lib/phone/apps.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		/** Red badge count per app (0 hides it) */
		badges: Partial<Record<PhoneAppId, number>>;
		cash: number;
		netPerDay: number;
		debt: number;
		nextBill: { label: string; amount: number; days: number };
		story: { actTitle: string; done: number; total: number };
		dayLabel: string;
		onOpen: (app: PhoneAppId) => void;
		onClose: () => void;
	}

	let { badges, cash, netPerDay, debt, nextBill, story, dayLabel, onOpen, onClose }: Props =
		$props();

	const billShort = $derived(nextBill.days <= 1 && cash < nextBill.amount);
	const storyPct = $derived(story.total > 0 ? Math.round((story.done / story.total) * 100) : 0);

	const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(0)}`;
</script>

{#snippet appButton(app: PhoneAppId, showLabel: boolean)}
	{@const badge = badges[app] ?? 0}
	<button
		type="button"
		onclick={() => onOpen(app)}
		aria-label={badge > 0 ? `${PHONE_APPS[app].label}, ${badge} new` : PHONE_APPS[app].label}
		class="group flex flex-col items-center gap-1 outline-none"
	>
		<span class="relative">
			<PhoneAppIcon
				{app}
				class="size-14 transition-transform group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-primary group-active:scale-95"
			/>
			{#if badge > 0}
				<span
					class="metric-num absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-system-red px-1 text-[10px] text-white ring-2 ring-background"
				>
					{badge > 9 ? '9+' : badge}
				</span>
			{/if}
		</span>
		{#if showLabel}
			<span class="text-[10px] leading-none text-foreground">{PHONE_APPS[app].label}</span>
		{/if}
	</button>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col">
	<div class="flex items-center justify-between px-1 pb-2">
		<span class="text-[11px] text-muted-foreground uppercase">{dayLabel}</span>
		<button
			type="button"
			aria-label="Close phone"
			onclick={onClose}
			class="flex size-7 items-center justify-center rounded-full border border-border/35 bg-secondary text-foreground transition-colors hover:bg-muted"
		>
			<PixelIcon name="close" class="size-3.5" />
		</button>
	</div>

	<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-2">
		<!-- Widgets: tap to jump into the app behind them -->
		<div class="grid grid-cols-2 gap-2">
			<button
				type="button"
				onclick={() => onOpen('work')}
				class="flex flex-col gap-1 rounded-2xl border border-border/30 bg-card/90 p-3 text-left transition-colors hover:bg-secondary/80"
			>
				<span class="text-[9px] text-muted-foreground uppercase">Wallet</span>
				<span class="metric-num text-xl leading-none text-foreground">{money(cash)}</span>
				<span
					class={cn(
						'metric-num text-[10px]',
						netPerDay < 0 ? 'text-system-red' : 'text-system-green'
					)}
				>
					{netPerDay >= 0 ? '+' : ''}{money(netPerDay)}/day
				</span>
				<span
					class={cn(
						'text-[10px] leading-tight',
						billShort ? 'text-system-red' : 'text-muted-foreground'
					)}
				>
					{nextBill.label} -${nextBill.amount}
					{nextBill.days <= 1 ? 'tomorrow' : `in ${nextBill.days}d`}
				</span>
				{#if debt > 0}
					<span class="metric-num text-[10px] text-system-red">Debt {money(debt)}</span>
				{/if}
			</button>

			<button
				type="button"
				onclick={() => onOpen('goals')}
				class="flex flex-col gap-1 rounded-2xl border border-border/30 bg-card/90 p-3 text-left transition-colors hover:bg-secondary/80"
			>
				<span class="text-[9px] text-muted-foreground uppercase">Story</span>
				<span class="line-clamp-2 text-[11px] leading-tight text-foreground">{story.actTitle}</span>
				<span class="metric-num text-xl leading-none text-primary">{story.done}/{story.total}</span>
				<span class="text-[10px] text-muted-foreground">goals done</span>
				<span class="mt-auto h-1.5 w-full border border-border bg-muted">
					<span class="block h-full bg-primary" style={`width:${storyPct}%`}></span>
				</span>
			</button>
		</div>

		<!-- App grid -->
		<div class="grid grid-cols-4 justify-items-center gap-x-2 gap-y-4">
			{#each GRID_APPS as app (app)}
				{@render appButton(app, true)}
			{/each}
		</div>
	</div>

	<!-- Dock -->
	<div
		class="mt-2 grid grid-cols-4 justify-items-center rounded-[26px] border border-border/25 bg-secondary/70 px-2 py-2.5 backdrop-blur-md"
	>
		{#each DOCK_APPS as app (app)}
			{@render appButton(app, true)}
		{/each}
	</div>
</div>
