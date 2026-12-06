<script lang="ts">
	import { PIXEL_ICON_PATHS, type PixelIconName } from '#lib/pixel-icons.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		name: PixelIconName;
		class?: string;
	}

	let { name, class: className }: Props = $props();
	const paths = $derived(PIXEL_ICON_PATHS[name]);
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	fill="currentColor"
	shape-rendering="crispEdges"
	aria-hidden="true"
	class={cn('size-4 shrink-0', className)}
>
	{#each paths as d, idx (idx)}
		<path {d} fill-rule="evenodd" />
	{/each}
</svg>
