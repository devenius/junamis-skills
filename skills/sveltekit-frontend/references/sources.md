# Sources

## When to load this reference

Load when confirming which official page supports a claim about layouts, forms, navigation, hydration or errors, or when recording dated evidence for a review.

## Version register

Checked 2026-12-08 against the npm registry. Prefer the project's installed versions.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `@sveltejs/kit` | 3.5.1 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fkit |
| `svelte` | 5.60.2 | 2026-12-08 | https://registry.npmjs.org/svelte |
| `vite` | 8.4.2 | 2026-12-08 | https://registry.npmjs.org/vite |
| `@sveltejs/vite-plugin-svelte` | 7.3.3 | 2026-12-08 | https://registry.npmjs.org/@sveltejs%2Fvite-plugin-svelte |

Kit 3.5.1 requires Node >= 22.17 and peer Svelte ^5.57.1 / Vite ^8.0.12. Svelte 5 uses runes and snippets; Svelte 4 uses `export let`, slots and stores.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Loading data](https://svelte.dev/docs/kit/load) | `load`, `data`, `parent()`, dependency tracking, `invalidate`/`refreshAll` | Accessed 2026-12-08 |
| [Form actions](https://svelte.dev/docs/kit/form-actions) | Actions, `fail`, redirects, `use:enhance`, progressive enhancement | Accessed 2026-12-08 |
| [Link options](https://svelte.dev/docs/kit/link-options) | `data-sveltekit-*` attributes and preloading | Accessed 2026-12-08 |
| [Errors](https://svelte.dev/docs/kit/errors) | `error()`, `+error.svelte`, `handleError`, expected vs unexpected | Accessed 2026-12-08 |
| [Page options](https://svelte.dev/docs/kit/page-options) | `ssr`, `csr`, `prerender`, `trailingSlash` | Accessed 2026-12-08 |
| [Migrating to SvelteKit v3](https://svelte.dev/docs/kit/migrating-to-sveltekit-3) | `$app/state`, `$app/env`, `refreshAll`, form and navigation changes | Accessed 2026-12-08 |
| [Svelte documentation](https://svelte.dev/docs/svelte/overview) | Props, snippets, lifecycle, `onMount`, effects | Accessed 2026-12-08 |

## Version statements used in this skill

- `+page.server.js` load always runs on the server; `+page.js` load runs on both server and browser unless `ssr = false`.
- Layout and page loads run concurrently unless the child calls `await parent()`.
- `fail(status, data)` returns field errors with a 400–599 status; an action returning data yields 200 and returning nothing yields 204.
- In Kit 3, `page` comes from `$app/state` (`$app/stores` removed), `$app/environment` is `$app/env`, and `refreshAll` replaces deprecated `invalidateAll`.
- `use:enhance` behavior for cross-page form actions changed in Kit 3 to match native navigation.
- Svelte 5 uses `$props()` and `{@render children()}`; Svelte 4 uses `export let` and `<slot />`. Confirm each component's syntax generation.

## How to use sources

1. Prefer installed behavior over the latest docs.
2. Record the minimum version for any feature you recommend.
3. Do not claim an interaction or browser test ran unless it did.
4. When docs and behavior disagree, report both.

## Maintenance note

Re-check on a SvelteKit or Svelte major upgrade. Record the date and the installed version; never update a claim from memory.
