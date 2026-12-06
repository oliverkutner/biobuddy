<script lang="ts">
	import { Progress as ProgressPrimitive } from "bits-ui";
	import { cn, type WithoutChildrenOrChild } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		max = 100,
		value,
		tone = "default",
		...restProps
	}: WithoutChildrenOrChild<ProgressPrimitive.RootProps> & {
		tone?: "default" | "success" | "warning" | "destructive";
	} = $props();

	const toneClass = $derived(
		tone === "success"
			? "bg-system-green"
			: tone === "warning"
				? "bg-system-orange"
				: tone === "destructive"
					? "bg-system-red"
					: "bg-foreground"
	);
</script>

<ProgressPrimitive.Root
	bind:ref
	data-slot="progress"
	class={cn("bg-secondary h-1.5 rounded-none relative flex w-full items-center overflow-hidden", className)}
	{value}
	{max}
	{...restProps}
>
	<div
		data-slot="progress-indicator"
		class={cn("size-full flex-1 rounded-none transition-transform duration-300 ease-out", toneClass)}
		style="transform: translateX(-{100 - (100 * (value ?? 0)) / (max ?? 1)}%)"
	></div>
</ProgressPrimitive.Root>
