<script lang="ts">
	import { LineChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import type { TelemetryPoint } from '#lib/sim/types.js';

	interface Props {
		snapshots: TelemetryPoint[];
	}

	let { snapshots }: Props = $props();

	let mode = $state<'biometrics' | 'finance'>('biometrics');

	const biometricConfig = {
		vitality: { label: 'Vitality', color: 'var(--chart-1)' },
		energy: { label: 'Energy', color: 'var(--chart-2)' },
		stress: { label: 'Stress / Cortisol', color: 'var(--chart-4)' }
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
		<div class="metric-num apple-caption text-muted-foreground">
			{snapshots.length} checkpoints
		</div>
		<ToggleGroup.Root
			type="single"
			variant="outline"
			size="sm"
			value={mode}
			onValueChange={(val: string) => {
				if (val === 'biometrics' || val === 'finance') mode = val;
			}}
			class="rounded-none border border-border bg-card p-0"
		>
			<ToggleGroup.Item value="biometrics" class="rounded-none border-0 px-3">
				Biometrics
			</ToggleGroup.Item>
			<ToggleGroup.Item value="finance" class="rounded-none border-0 px-3">
				Cash vs. Debt
			</ToggleGroup.Item>
		</ToggleGroup.Root>
	</div>

	{#if mode === 'biometrics'}
		<Chart.Container config={biometricConfig} class="h-64 w-full aspect-auto">
			<LineChart
				data={chartData}
				x="day"
				yDomain={[0, 100]}
				series={[
					{ key: 'vitality', label: 'Vitality', color: 'var(--color-vitality)' },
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
		<Chart.Container config={financeConfig} class="h-64 w-full aspect-auto">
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
