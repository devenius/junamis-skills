# Svelte family implementation guide

## When to load this reference

Load when you are running stack discovery, deciding between runes and legacy syntax, choosing children, or planning a runes migration slice.

## Stack discovery checklist

1. **Manifest and lockfile.** Read `package.json` and the lockfile. Record `svelte`, `@sveltejs/kit` (if any), `@sveltejs/vite-plugin-svelte`, `vite`, `svelte-check`, `vitest` and `@testing-library/svelte` with resolved versions.
2. **Compiler configuration.** Read `svelte.config.js` and `vite.config.*`. Note compiler options, preprocessing, aliases and any `runes` mode setting.
3. **Syntax generation.** Open three to five components across the app. Mark each as runes (uses `$state`, `$derived`, `$effect`, `$props`, `$bindable`, `$inspect`), legacy (uses `export let`, `$:`, `<slot>`, `on:`, `createEventDispatcher`) or mixed.
4. **Rendering model.** If SvelteKit is present, read `src/routes/`, the adapter and any `ssr`/`csr`/`prerender` exports. Otherwise classify the Vite app as SPA or SSR and find the entry point.
5. **State and data.** Locate store modules (`*.svelte.js`, `stores.ts`), context providers and the source of truth for session data. Check whether stores are module-level or request-scoped.
6. **Tooling and conventions.** Record the test runner, setup files, lint/format rules, import aliases and the nearest comparable feature.

Do not advise on an API until the Svelte major and syntax generation are recorded.

## Runes versus legacy matrix

| Concern | Svelte 5 runes | Svelte 3/4 legacy | Notes |
|---|---|---|---|
| Local state | `$state`, `$state.raw` | `let` | `$state` deep-proxies objects and arrays; `$state.raw` is shallow |
| Derived value | `$derived`, `$derived.by` | `$:` | Prefer derivation over effect in both |
| Side effect | `$effect`, `$effect.pre` | `$:` (for effects), `afterUpdate` | Effects need cleanup; never compute state in them |
| Props | `$props()`, `$bindable()` | `export let` | Do not mix in one component |
| Children | `children` snippet, `{#snippet}`, `{@render}` | `<slot>`, `let:` | Snippets are values; slots are markup placeholders |
| Events | Event attributes (`onclick`), callback props | `on:click`, `createEventDispatcher` | Pick one per component |
| Component mount | `mount`, `hydrate`, `unmount` | `new Component({ target })` | Check the entry point of the app |
| Dynamic component | Direct component value | `<svelte:component this={...}>` | `<svelte:component>` is deprecated in Svelte 5 |

Svelte 5 still compiles legacy components. A mixed *project* is normal; a mixed *component* is usually a defect.

## Child selection worksheet

For each request, fill in:

- **Primary concern:** the one thing that must be correct for the outcome.
- **Selected child:** the single best match, or two only when they genuinely interact.
- **Rejected children:** name each and give the reason.
- **Adjacent skill:** at most one cross-domain skill, with the reason.
- **Verification:** the narrowest check that proves the outcome.

## Migration slice template

For incremental runes adoption:

1. Inventory the component: props, events, slots, stores, lifecycle, tests and consumers.
2. Freeze the public contract: prop names, event names or callback props, slot or snippet names.
3. Convert one component at a time: `export let` → `$props()`, `<slot>` → snippets, `createEventDispatcher` → callback props, `$:` → `$derived` or `$effect`.
4. Keep interop explicit: a runes component can pass props and callbacks to a legacy child and vice versa.
5. Pin behavior with tests before and after; compare rendered output and event payloads.
6. Record the rollback point (a commit or branch) and the remaining legacy components.

Do not migrate the whole app as a side effect of an unrelated fix.
