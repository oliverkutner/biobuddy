<script lang="ts">
	import { onMount } from 'svelte';
	import PixelIcon from '#lib/components/PixelIcon.svelte';

	interface Props {
		stageLabel: string;
		subjectName?: string;
		day?: number;
		showReset?: boolean;
		resetDisabled?: boolean;
		onReset?: () => void;
	}

	let {
		stageLabel,
		subjectName,
		day,
		showReset = false,
		resetDisabled = false,
		onReset
	}: Props = $props();

	let isDark = $state(false);

	onMount(() => {
		const saved = localStorage.getItem('biobuddy-theme');
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		isDark = saved ? saved === 'dark' : prefersDark;
		document.documentElement.classList.toggle('dark', isDark);
	});

	function toggleTheme() {
		isDark = !isDark;
		document.documentElement.classList.toggle('dark', isDark);
		localStorage.setItem('biobuddy-theme', isDark ? 'dark' : 'light');
	}
</script>

<nav aria-label="Biobuddy navigation" class="sticky top-0 z-30 w-full border-b-2 border-border bg-card">
	<div class="mx-auto flex h-13 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
		<div class="flex min-w-0 items-center gap-2.5">
			<PixelIcon name="heart" class="size-4 text-system-red" />
			<span class="text-sm uppercase text-foreground">Biobuddy</span>
			<span class="hidden text-xs text-muted-foreground sm:inline">· {stageLabel}</span>
		</div>

		<div class="flex items-center gap-2">
			{#if subjectName && day !== undefined}
				<span class="metric-num mr-1 hidden text-xs text-muted-foreground sm:inline">
					{subjectName} · Day {day}
				</span>
			{/if}

			{#if showReset && onReset}
				<button
					type="button"
					disabled={resetDisabled}
					onclick={onReset}
					class="pixel-btn flex items-center gap-1.5 px-2.5 py-0.5 text-xs uppercase disabled:opacity-45"
				>
					<PixelIcon name="reload" class="size-3.5" />
					New Run
				</button>
			{/if}

			<button
				type="button"
				aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
				onclick={toggleTheme}
				class="pixel-btn flex size-9 items-center justify-center"
			>
				<PixelIcon name={isDark ? 'sun' : 'moon'} class="size-4" />
			</button>
		</div>
	</div>
</nav>
