<script lang="ts">
	import { LineChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { TelemetryPoint } from '#lib/sim/types.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		snapshots: TelemetryPoint[];
	}

	let { snapshots }: Props = $props();

	let mode = $state<'biometrics' | 'finance'>('biometrics');

	const biometricConfig = {
		vitality: { label: 'Health', color: 'var(--chart-1)' },
		energy: { label: 'Energy', color: 'var(--chart-2)' },
		stress: { label: 'Stress', color: 'var(--chart-4)' }
	} satisfies Chart.ChartConfig;

	const financeConfig = {
		cash: { label: 'Cash ($)', color: 'var(--chart-1)' },
		debt: { label: 'PayLater365 Debt ($)', color: 'var(--chart-4)' },
		netWorth: { label: 'Net Worth ($)', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;

	// Ensure chart always has at least 2 points for clean rendering even on Day 1
	const chartData = $derived.by(() => {
		if (snapshots.length === 0) return [];
		if (snapshots.length === 1) {
			const first = snapshots[0];
			return [first, { ...first, day: first.day + 0.1 }];
		}
		return snapshots;
	});
</script>

<div class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="metric-num apple-caption uppercase text-muted-foreground">
			{snapshots.length} Checkpoints
		</div>
		<div class="flex items-center gap-1">
			<button
				type="button"
				onclick={() => (mode = 'biometrics')}
				class={cn(
					'px-2.5 py-1 text-[10px] uppercase',
					mode === 'biometrics' ? 'pixel-btn-blue' : 'pixel-btn'
				)}
			>
				Biometrics
			</button>
			<button
				type="button"
				onclick={() => (mode = 'finance')}
				class={cn(
					'px-2.5 py-1 text-[10px] uppercase',
					mode === 'finance' ? 'pixel-btn-blue' : 'pixel-btn'
				)}
			>
				Cash vs Debt
			</button>
		</div>
	</div>

	{#if mode === 'biometrics'}
		<Chart.Container config={biometricConfig} class="h-56 w-full aspect-auto">
			<LineChart
				data={chartData}
				x="day"
				yDomain={[0, 100]}
				series={[
					{ key: 'vitality', label: 'Health', color: 'var(--color-vitality)' },
					{ key: 'energy', label: 'Energy', color: 'var(--color-energy)' },
					{ key: 'stress', label: 'Stress', color: 'var(--color-stress)' }
				]}
				points={{ r: 3 }}
				legend
				props={{
					spline: { strokeWidth: 2.5 },
					xAxis: { format: (d: number) => `D${Math.round(d)}` },
					yAxis: { format: (v: number) => `${Math.round(v)}` }
				}}
			>
				{#snippet tooltip()}
					<Chart.Tooltip
						labelFormatter={(val) => `Day ${Math.round(Number(val))}`}
					/>
				{/snippet}
			</LineChart>
		</Chart.Container>
	{:else}
		<Chart.Container config={financeConfig} class="h-56 w-full aspect-auto">
			<LineChart
				data={chartData}
				x="day"
				series={[
					{ key: 'cash', label: 'Cash', color: 'var(--color-cash)' },
					{ key: 'debt', label: 'Debt', color: 'var(--color-debt)' },
					{ key: 'netWorth', label: 'Net Worth', color: 'var(--color-netWorth)' }
				]}
				points={{ r: 3 }}
				legend
				props={{
					spline: { strokeWidth: 2.5 },
					xAxis: { format: (d: number) => `D${Math.round(d)}` },
					yAxis: { format: (v: number) => `$${Math.round(v)}` }
				}}
			>
				{#snippet tooltip()}
					<Chart.Tooltip
						labelFormatter={(val) => `Day ${Math.round(Number(val))}`}
					/>
				{/snippet}
			</LineChart>
		</Chart.Container>
	{/if}
</div>
