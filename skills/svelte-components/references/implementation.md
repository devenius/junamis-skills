# Svelte components implementation guide

## When to load this reference

Load when implementing a component, migrating a legacy component to runes/snippets, or checking SSR and identity behavior before finishing.

## Component anatomy

```svelte
<script lang="ts">
  // module-level code runs once per module, on the server too
</script>

<script lang="ts">
  // instance code runs per component instance
</script>

<!-- markup -->

<style>
  /* scoped by default */
</style>
```

In Svelte 5, module-level code uses `<script module>`. In Svelte 3/4 it is `<script context="module">`. Module scope is shared across SSR requests: never put request data there.

## Runes component template

```svelte
<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    open = $bindable(false),
    children,
    actions,
    onclose
  }: {
    title: string;
    open?: boolean;
    children: Snippet;
    actions?: Snippet;
    onclose?: () => void;
  } = $props();
</script>

<section aria-labelledby="dialog-title">
  <h2 id="dialog-title">{title}</h2>
  {@render children()}
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
  <button onclick={() => { open = false; onclose?.(); }}>Close</button>
</section>
```

## Legacy component template

```svelte
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  export let title: string;
  export let open = false;
  const dispatch = createEventDispatcher<{ close: void }>();
  function close() { open = false; dispatch('close'); }
</script>

<section aria-labelledby="dialog-title">
  <h2 id="dialog-title">{title}</h2>
  <slot />
  <button on:click={close}>Close</button>
</section>
```

Do not copy the runes template into a legacy component or the reverse.

## Migration table: slots and events to snippets and callbacks

| Legacy | Runes |
|---|---|
| `<slot />` | `children` snippet + `{@render children()}` |
| `<slot name="actions" />` | `actions` snippet prop |
| `<slot item let:value>` | `{#snippet row(value)}` passed as a prop |
| `dispatch('close', payload)` | `onclose?.(payload)` callback prop |
| `on:click` | `onclick` event attribute |
| `<svelte:component this={C}>` | render `C` directly |

Steps:

1. Inventory the component's props, events, slots and consumers.
2. Add the new surface alongside the old one (dual API) if consumers cannot migrate at once.
3. Deprecate the old surface in docs and, where the project supports it, at runtime.
4. Migrate consumers one at a time with a test per consumer.
5. Remove the old surface in a later breaking release.

## SSR and identity checklist

- No `window`, `document`, `localStorage` or `matchMedia` at module or instance initialization.
- Ids used for `aria-labelledby`/`id` are deterministic or generated with a hydration-safe helper.
- `{#each}` over reorderable or stateful rows is keyed.
- Client-only branches render a consistent placeholder on the server.
- Transitions do not run on the server and do not leave focus in hidden content.
- No random or time-based markup on the first render.

## Verification

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm test
pnpm build
```

Add a keyboard pass (open, tab, escape, close) and a consumer test for each public behavior.
