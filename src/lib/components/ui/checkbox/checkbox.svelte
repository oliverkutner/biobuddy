<script lang="ts">
	import { Checkbox as CheckboxPrimitive } from "bits-ui";
	import PixelIcon from "#lib/components/PixelIcon.svelte";
	import { cn, type WithoutChildrenOrChild } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> = $props();
</script>

<CheckboxPrimitive.Root
	bind:ref
	data-slot="checkbox"
	class={cn(
		"border-input data-checked:bg-primary data-checked:text-primary-foreground data-checked:border-primary aria-invalid:border-destructive focus-visible:border-foreground flex size-4 items-center justify-center rounded-none border shadow-none transition-colors peer relative shrink-0 outline-none disabled:cursor-not-allowed disabled:opacity-50",
		className
	)}
	bind:checked
	bind:indeterminate
	{...restProps}
>
	{#snippet children({ checked, indeterminate })}
		<div
			data-slot="checkbox-indicator"
			class="[&>svg]:size-3.5 grid place-content-center text-current transition-none"
		>
			{#if checked}
				<PixelIcon name="check" class="size-3" />
			{:else if indeterminate}
				<span class="block h-0.5 w-2.5 bg-current"></span>
			{/if}
		</div>
	{/snippet}
</CheckboxPrimitive.Root>
