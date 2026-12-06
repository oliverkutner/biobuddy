<script lang="ts">
	import { bodyEffectLines } from '#lib/sim/body.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		heightCm?: number;
		muscle?: number;
		bodyFat?: number;
		roomUpgrades?: readonly string[];
		class?: string;
	}

	let {
		heightCm = 175,
		muscle = 45,
		bodyFat = 35,
		roomUpgrades = [],
		class: className
	}: Props = $props();

	const lines = $derived(bodyEffectLines({ heightCm, muscle, bodyFat }, roomUpgrades));
</script>

<!-- How this build plays, versus an average build. Numbers come straight from the sim. -->
<div class={cn('flex flex-col gap-1', className)}>
	<span class="text-[10px] text-muted-foreground uppercase">
		How this build plays (vs. average)
	</span>
	<ul class="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2">
		{#each lines as line (line.label)}
			<li class="flex items-center justify-between gap-2 text-[11px]">
				<span class="text-foreground">{line.label}</span>
				<span
					class={cn(
						'metric-num shrink-0',
						line.value === '±0%'
							? 'text-muted-foreground'
							: line.good
								? 'text-system-green'
								: 'text-system-red'
					)}
				>
					{line.value}
				</span>
			</li>
		{/each}
	</ul>
</div>
