<script lang="ts">
	import { PHONE_APPS, type PhoneAppId } from '#lib/phone/apps.js';
	import { cn } from '#lib/utils.js';

	interface Props {
		app: PhoneAppId;
		class?: string;
	}

	let { app, class: className }: Props = $props();

	const tile = $derived(PHONE_APPS[app].tile);
</script>

<!-- 16x16 pixel-art glyph on a rounded app tile, drawn in the same style as shop item art -->
<span
	class={cn(
		'relative inline-flex items-center justify-center overflow-hidden rounded-[24%] shadow-[0_2px_0_rgba(0,0,0,0.35)]',
		className
	)}
	style={`background:${tile};`}
	aria-hidden="true"
>
	<svg viewBox="0 0 16 16" class="size-[62%]" shape-rendering="crispEdges">
		{#if app === 'messages'}
			<rect x="1" y="2" width="14" height="9" fill="#fff" />
			<rect x="3" y="11" width="3" height="2" fill="#fff" />
			<rect x="3" y="13" width="1" height="1" fill="#fff" />
			<rect x="4" y="6" width="2" height="2" fill={tile} />
			<rect x="7" y="6" width="2" height="2" fill={tile} />
			<rect x="10" y="6" width="2" height="2" fill={tile} />
		{:else if app === 'work'}
			<rect x="5" y="2" width="6" height="1" fill="#fff" />
			<rect x="5" y="3" width="1" height="2" fill="#fff" />
			<rect x="10" y="3" width="1" height="2" fill="#fff" />
			<rect x="1" y="5" width="14" height="9" fill="#fff" />
			<rect x="1" y="8" width="14" height="1" fill={tile} />
			<rect x="7" y="7" width="2" height="3" fill="#fbbf24" />
		{:else if app === 'shop'}
			<rect x="5" y="2" width="6" height="1" fill="#fff" />
			<rect x="4" y="3" width="1" height="3" fill="#fff" />
			<rect x="11" y="3" width="1" height="3" fill="#fff" />
			<rect x="2" y="6" width="12" height="9" fill="#fff" />
			<rect x="5" y="8" width="1" height="2" fill={tile} />
			<rect x="10" y="8" width="1" height="2" fill={tile} />
			<rect x="6" y="10" width="4" height="1" fill={tile} />
		{:else if app === 'invest'}
			<rect x="1" y="14" width="14" height="1" fill="#3f3f46" />
			<rect x="1" y="11" width="3" height="2" fill="#22c55e" />
			<rect x="4" y="9" width="2" height="2" fill="#22c55e" />
			<rect x="6" y="10" width="2" height="2" fill="#ef4444" />
			<rect x="8" y="6" width="2" height="3" fill="#22c55e" />
			<rect x="10" y="4" width="2" height="2" fill="#22c55e" />
			<rect x="12" y="1" width="3" height="3" fill="#22c55e" />
		{:else if app === 'health'}
			<rect x="2" y="3" width="4" height="2" fill="#ff2d55" />
			<rect x="10" y="3" width="4" height="2" fill="#ff2d55" />
			<rect x="1" y="5" width="14" height="3" fill="#ff2d55" />
			<rect x="2" y="8" width="12" height="2" fill="#ff2d55" />
			<rect x="4" y="10" width="8" height="2" fill="#ff2d55" />
			<rect x="6" y="12" width="4" height="1" fill="#ff2d55" />
			<rect x="7" y="13" width="2" height="1" fill="#ff2d55" />
			<rect x="3" y="5" width="2" height="1" fill="#ff8fa6" />
		{:else if app === 'goals'}
			<rect x="1" y="1" width="14" height="14" fill="#fff" />
			<rect x="3" y="3" width="10" height="10" fill={tile} />
			<rect x="5" y="5" width="6" height="6" fill="#fff" />
			<rect x="7" y="7" width="2" height="2" fill="#ef4444" />
		{:else if app === 'trophies'}
			<rect x="3" y="2" width="10" height="5" fill="#fff" />
			<rect x="1" y="3" width="2" height="3" fill="#fff" />
			<rect x="13" y="3" width="2" height="3" fill="#fff" />
			<rect x="4" y="7" width="8" height="2" fill="#fff" />
			<rect x="7" y="9" width="2" height="3" fill="#fff" />
			<rect x="4" y="12" width="8" height="2" fill="#fff" />
			<rect x="7" y="3" width="2" height="3" fill={tile} />
		{:else if app === 'friends'}
			<!-- back friend (yellow): round head + shoulders -->
			<rect x="10" y="2" width="3" height="1" fill="#fde68a" />
			<rect x="9" y="3" width="5" height="3" fill="#fde68a" />
			<rect x="10" y="6" width="3" height="1" fill="#fde68a" />
			<rect x="9" y="8" width="5" height="1" fill="#fde68a" />
			<rect x="8" y="9" width="7" height="4" fill="#fde68a" />
			<!-- front friend (white), overlapping -->
			<rect x="4" y="4" width="3" height="1" fill="#fff" />
			<rect x="3" y="5" width="5" height="3" fill="#fff" />
			<rect x="4" y="8" width="3" height="1" fill="#fff" />
			<rect x="3" y="10" width="5" height="1" fill="#fff" />
			<rect x="2" y="11" width="7" height="4" fill="#fff" />
			<rect x="8" y="11" width="1" height="4" fill={tile} />
		{:else if app === 'log'}
			<rect x="3" y="1" width="10" height="14" fill="#fff" />
			<rect x="5" y="4" width="6" height="1" fill={tile} />
			<rect x="5" y="7" width="6" height="1" fill={tile} />
			<rect x="5" y="10" width="4" height="1" fill={tile} />
		{:else if app === 'saves'}
			<rect x="2" y="2" width="12" height="12" fill="#fff" />
			<rect x="4" y="2" width="7" height="4" fill="#c7c7cc" />
			<rect x="9" y="3" width="1" height="2" fill={tile} />
			<rect x="4" y="9" width="8" height="5" fill={tile} />
			<rect x="5" y="10" width="6" height="1" fill="#fff" />
		{/if}
	</svg>
</span>
