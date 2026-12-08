# Svelte components sources

## When to load this reference

Load when you need to confirm which official page supports a props, snippet, event, binding, context, transition or action claim, or when recording dated evidence.

## Version register

Checked 2026-12-08. Prefer the installed version from the project's lockfile.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `svelte` | 5.60.2 (released 2026-12-04) | 2026-12-08 | https://github.com/sveltejs/svelte/releases/tag/svelte%405.60.2 |
| `svelte` (4.x line) | 4.2.20 (final, 2025-05-20; end of life) | 2026-12-08 | https://endoflife.date/svelte |
| `@testing-library/svelte` | 5.4.2 (2026-06-23; peer-supports Svelte 3, 4 and 5) | 2026-12-08 | https://www.npmjs.com/package/@testing-library/svelte |
| `svelte-check` | 4.7.9 (2026-11-30) | 2026-12-08 | https://www.npmjs.com/package/svelte-check |

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Svelte documentation](https://svelte.dev/docs/svelte/overview) | Concepts and component model | Accessed 2026-12-08 |
| [Component fundamentals](https://svelte.dev/docs/svelte/component-fundamentals) | Component anatomy, props and composition | Accessed 2026-12-08 |
| [What are runes?](https://svelte.dev/docs/svelte/what-are-runes) | `$props`, `$bindable` and runes mode | Accessed 2026-12-08 |
| [Svelte releases](https://github.com/sveltejs/svelte/releases) | Exact versions, dates and changelog | Accessed 2026-12-08 |
| [@testing-library/svelte](https://www.npmjs.com/package/@testing-library/svelte) | Supported Svelte peer versions | Accessed 2026-12-08 |

The Svelte docs reorganize pages between releases, and legacy pages live under `legacy-*` paths that move. When a deep link fails, start at the documentation root and search rather than guessing the path.

## Version statements used in this skill

- Svelte 5 is the current major as of 2026-12-08. It supports runes mode and still compiles legacy components.
- `$props`, `$bindable`, snippets (`{#snippet}`/`{@render}`), callback props, event attributes and `mount`/`hydrate` are Svelte 5 features.
- `export let`, `<slot>`, `createEventDispatcher`, `on:` and `new Component()` are Svelte 3/4 idioms. They still compile in Svelte 5 but are legacy.
- Svelte 4 is end of life (2024-10-19); its last release was 4.2.20 on 2025-05-20.
- `@testing-library/svelte` 5.x supports Svelte 3, 4 and 5, but helper behavior differs by syntax generation.

## How to use sources

1. Prefer the installed version and observed behavior over the latest docs.
2. Record the minimum version for any API you recommend.
3. Do not turn a documentation example into a claim about the project.
4. Report disagreements between docs and observed behavior instead of choosing silently.

## What this skill does not source

- Reactivity semantics and stores: `svelte-reactivity`.
- Test harness setup: `svelte-testing`.
- SvelteKit routes and data: the `sveltekit` family.
- Generic accessibility conformance: `frontend-accessibility`.

## Maintenance note

Re-check this register when Svelte ships a new major or the project upgrades. Never update a version claim from memory.
