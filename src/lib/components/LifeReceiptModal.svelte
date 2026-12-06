<script lang="ts">
	import PixelIcon from '#lib/components/PixelIcon.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { computeEndingArchetype } from '#lib/sim/chats.js';
	import { BUDGET_PRESETS } from '#lib/sim/deck.js';
	import { ACHIEVEMENTS, getCareerInfo } from '#lib/sim/events.js';
	import { computePortfolioSummary, ensureMarketState } from '#lib/sim/markets.js';
	import type { GameState, PlayerMetaProfile } from '#lib/sim/types.js';

	interface Props {
		open?: boolean;
		game: GameState;
		metaProfile: PlayerMetaProfile;
	}

	let { open = $bindable(false), game, metaProfile }: Props = $props();
	let copied = $state(false);

	const market = $derived(ensureMarketState(game));
	const portfolio = $derived(computePortfolioSummary(market));
	const netWorth = $derived(game.cash + portfolio.totalValue - game.debt);
	const totalMarketPnl = $derived(
		market.realizedPnl + portfolio.unrealizedPnl + market.dividendsEarned
	);
	const career = $derived(getCareerInfo(game.skillXp));
	const scenarioTitle = $derived(BUDGET_PRESETS[game.avatar.budgetPreset]?.title ?? 'Biobuddy');
	const bioAge = $derived(game.bioAge ?? 30.0);
	const bsImmunity = $derived(game.bsImmunity ?? 0);
	const projectProgress = $derived(game.projectProgress ?? 0);
	const archetype = $derived(computeEndingArchetype(game));

	const statusVerdict = $derived(
		game.status === 'enlightened'
			? 'STORY CLEARED ★'
			: game.status === 'bankrupt'
				? 'BIO-BANKRUPT'
				: game.status === 'burnout'
					? 'CORTISOL BURNOUT'
					: game.status === 'deadline'
						? 'DEADLINE MISSED'
						: 'IN PROGRESS'
	);

	function fmtMoney(n: number): string {
		const sign = n < 0 ? '-' : '';
		return `${sign}$${Math.abs(n).toFixed(2)}`;
	}

	function fmtSigned(n: number): string {
		const sign = n >= 0 ? '+' : '-';
		return `${sign}$${Math.abs(n).toFixed(2)}`;
	}

	function buildTextReceipt(): string {
		return [
			'================================',
			'       BIOBUDDY LABS RECEIPT    ',
			'================================',
			`SUBJECT:  ${game.displayName}`,
			`SCENARIO: ${scenarioTitle}`,
			`DAY:      ${game.day}  |  ${statusVerdict}${game.hardcoreMode ? ' [HARDCORE]' : ''}`,
			...(game.dailySeed ? [`DAILY:    Protocol ${game.dailySeed}`] : []),
			`TITLE:    ${archetype.title}`,
			'--------------------------------',
			`HEALTH:   ${game.vitality.toFixed(0)}/100`,
			`ENERGY:   ${game.energy.toFixed(0)}/100`,
			`STRESS:   ${game.stress.toFixed(0)}/100`,
			`BIO-AGE:  ${bioAge.toFixed(1)} YRS`,
			`PROJECT:  ${game.projectShipped ? 'SHIPPED ★' : `${projectProgress}%`}`,
			`BS-XRAY:  ${bsImmunity}%`,
			`CAREER:   Lv.${career.level} ${career.title}`,
			'--------------------------------',
			`CASH:     ${fmtMoney(game.cash)}`,
			`INVESTED: ${fmtMoney(portfolio.totalValue)} (${fmtSigned(totalMarketPnl)})`,
			`PAY-IN-4: -${fmtMoney(game.debt)}`,
			`GRIFTS:   $${game.totalSpentOnGrifts.toFixed(0)} spent`,
			'--------------------------------',
			`NET WORTH: ${fmtMoney(netWorth)}`,
			`TROPHIES:  ${metaProfile.unlockedAchievements.length}/${ACHIEVEMENTS.length}`,
			'================================',
			'Sleep remains non-monetizable.',
			'Satire. Not medical or financial advice.'
		].join('\n');
	}

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(buildTextReceipt());
			copied = true;
			setTimeout(() => {
				copied = false;
			}, 1800);
		} catch {
			// Ignore clipboard permission failure
		}
	}

	function handleDownloadPng() {
		const canvas = document.createElement('canvas');
		canvas.width = 480;
		canvas.height = 764;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		// Crisp thermal receipt paper background + border
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.strokeStyle = '#111113';
		ctx.lineWidth = 6;
		ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

		// Header band
		ctx.fillStyle = '#111113';
		ctx.fillRect(28, 28, canvas.width - 56, 56);
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 24px "Departure Mono", monospace';
		ctx.textAlign = 'center';
		ctx.fillText('BIOBUDDY LIFE RECEIPT', canvas.width / 2, 64);

		ctx.textAlign = 'left';
		ctx.fillStyle = '#111113';
		ctx.font = '16px "Departure Mono", monospace';

		const lines: [string, string][] = [
			['SUBJECT', game.displayName.slice(0, 18)],
			['SCENARIO', scenarioTitle.slice(0, 18)],
			['DAY', `DAY ${game.day}${game.dailySeed ? ` · DAILY ${game.dailySeed.slice(5)}` : ''}`],
			['VERDICT', `${statusVerdict}${game.hardcoreMode ? ' [HC]' : ''}`],
			['ARCHETYPE', archetype.title],
			['---', '---'],
			['HEALTH', `${game.vitality.toFixed(0)} / 100`],
			['ENERGY', `${game.energy.toFixed(0)} / 100`],
			['STRESS', `${game.stress.toFixed(0)} / 100`],
			['BIO-AGE', `${bioAge.toFixed(1)} YRS`],
			['BS IMMUNITY', `${bsImmunity}%`],
			['CAREER', `LV.${career.level} ${career.title.toUpperCase()}`],
			['---', '---'],
			['CASH', fmtMoney(game.cash)],
			['PORTFOLIO', fmtMoney(portfolio.totalValue)],
			['MARKET P&L', fmtSigned(totalMarketPnl)],
			['PAY-IN-4 DEBT', `-${fmtMoney(game.debt)}`],
			['GRIFT SPEND', `$${game.totalSpentOnGrifts.toFixed(0)}`],
			['---', '---'],
			['NET WORTH', fmtMoney(netWorth)],
			['TROPHIES', `${metaProfile.unlockedAchievements.length}/${ACHIEVEMENTS.length}`]
		];

		let y = 120;
		for (const [k, v] of lines) {
			if (k === '---') {
				ctx.fillStyle = '#a1a1aa';
				ctx.fillText('------------------------------------', 32, y);
				ctx.fillStyle = '#111113';
				y += 22;
				continue;
			}
			ctx.fillStyle = '#52525b';
			ctx.fillText(k, 32, y);
			ctx.textAlign = 'right';
			ctx.fillStyle = k === 'NET WORTH' ? '#007aff' : '#111113';
			ctx.fillText(v, canvas.width - 32, y);
			ctx.textAlign = 'left';
			y += 26;
		}

		// Pixel barcode footer
		const barY = 646;
		ctx.fillStyle = '#111113';
		for (let i = 0; i < 42; i++) {
			const w = (i * 7 + game.day) % 3 === 0 ? 6 : 3;
			ctx.fillRect(46 + i * 9, barY, w, 36);
		}
		ctx.textAlign = 'center';
		ctx.fillStyle = '#52525b';
		ctx.font = '12px "Departure Mono", monospace';
		ctx.fillText('SLEEP REMAINS NON-MONETIZABLE', canvas.width / 2, 704);
		ctx.font = '10px "Departure Mono", monospace';
		ctx.fillText('SATIRE. NOT MEDICAL OR FINANCIAL ADVICE.', canvas.width / 2, 726);

		const url = canvas.toDataURL('image/png');
		const a = document.createElement('a');
		a.href = url;
		a.download = `biobuddy-receipt-day-${game.day}.png`;
		a.click();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content showCloseButton={false} class="pixel-panel max-w-sm">
		<div class="flex items-center justify-between gap-2">
			<Dialog.Header class="text-left">
				<Dialog.Title class="apple-title text-sm uppercase">Life Receipt</Dialog.Title>
				<Dialog.Description class="sr-only">
					Shareable thermal receipt summary of your current run.
				</Dialog.Description>
			</Dialog.Header>
			<button
				type="button"
				aria-label="Close receipt"
				onclick={() => (open = false)}
				class="pixel-btn flex size-8 shrink-0 items-center justify-center"
			>
				<PixelIcon name="close" class="size-3.5" />
			</button>
		</div>

		<!-- Crisp Thermal Paper Receipt -->
		<div class="border-2 border-border bg-white p-4 text-[#111113]">
			<div class="bg-[#111113] px-2 py-1.5 text-center text-xs uppercase text-white">
				Biobuddy Life Receipt
			</div>

			<div class="mt-2.5 flex flex-col gap-1 text-[11px]">
				<div class="flex justify-between gap-2">
					<span class="text-[#52525b]">SUBJECT</span>
					<span class="truncate uppercase">{game.displayName}</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-[#52525b]">SCENARIO</span>
					<span class="truncate uppercase">{scenarioTitle}</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-[#52525b]">STATUS</span>
					<span class="metric-num uppercase text-[#007aff]">
						D{game.day} · {statusVerdict}{game.hardcoreMode ? ' [HC]' : ''}{game.dailySeed
							? ` · DAILY ${game.dailySeed.slice(5)}`
							: ''}
					</span>
				</div>
				<div class="flex justify-between gap-2">
					<span class="text-[#52525b]">ARCHETYPE</span>
					<span class="truncate uppercase">{archetype.title}</span>
				</div>
			</div>

			<div class="my-2.5 border-t-2 border-dashed border-[#111113]/35"></div>

			<div class="metric-num flex flex-col gap-1 text-[11px]">
				<div class="flex justify-between">
					<span class="text-[#52525b]">HEALTH / ENERGY / STRESS</span>
					<span>{game.vitality.toFixed(0)} / {game.energy.toFixed(0)} / {game.stress.toFixed(0)}</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">BIO-AGE / BS IMMUNITY</span>
					<span class="text-[#007aff]">{bioAge.toFixed(1)} YRS · {bsImmunity}%</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">MAIN PROJECT</span>
					<span>{game.projectShipped ? 'SHIPPED ★' : `${projectProgress}%`}</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">CAREER RANK</span>
					<span>LV.{career.level} {career.title.toUpperCase()}</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">CASH</span>
					<span>{fmtMoney(game.cash)}</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">STOCKS &amp; CRYPTO</span>
					<span>{fmtMoney(portfolio.totalValue)} ({fmtSigned(totalMarketPnl)})</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">PAY-IN-4 DEBT</span>
					<span class="text-[#d92d20]">-{fmtMoney(game.debt)}</span>
				</div>
				<div class="flex justify-between">
					<span class="text-[#52525b]">BIO-GRIFTS SPENT</span>
					<span>${game.totalSpentOnGrifts.toFixed(0)}</span>
				</div>
			</div>

			<div class="my-2.5 border-t-2 border-dashed border-[#111113]/35"></div>

			<div class="metric-num flex items-baseline justify-between text-sm">
				<span class="uppercase">NET WORTH</span>
				<span class="text-[#007aff]">{fmtMoney(netWorth)}</span>
			</div>
			<div class="metric-num mt-0.5 flex justify-between text-[10px] text-[#52525b]">
				<span>TROPHIES UNLOCKED</span>
				<span>{metaProfile.unlockedAchievements.length}/{ACHIEVEMENTS.length}</span>
			</div>

			<!-- Decorative Pixel Barcode -->
			<div class="mt-3 flex h-7 items-stretch justify-center gap-0.5" aria-hidden="true">
				{#each Array.from({ length: 28 }, (_, i) => i) as idx (idx)}
					<span
						class="bg-[#111113]"
						style={`width: ${(idx * 5 + game.day) % 3 === 0 ? 4 : 2}px;`}
					></span>
				{/each}
			</div>
			<p class="mt-1.5 text-center text-[9px] uppercase text-[#52525b]">
				Sleep remains stubbornly non-monetizable
			</p>
			<p class="mt-0.5 text-center text-[9px] uppercase text-[#52525b]">
				Satire · Not medical or financial advice
			</p>
		</div>

		<Dialog.Footer class="grid grid-cols-2 gap-2">
			<button
				type="button"
				onclick={() => void handleCopy()}
				class="pixel-btn flex min-h-10 items-center justify-center gap-1.5 text-xs uppercase"
			>
				<PixelIcon name={copied ? 'check' : 'copy'} class="size-3.5" />
				{copied ? 'Copied!' : 'Copy Text'}
			</button>
			<button
				type="button"
				onclick={handleDownloadPng}
				class="pixel-btn-blue flex min-h-10 items-center justify-center gap-1.5 text-xs uppercase"
			>
				<PixelIcon name="download" class="size-3.5" />
				Save PNG
			</button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
