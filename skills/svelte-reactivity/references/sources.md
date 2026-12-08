# Svelte reactivity sources

## When to load this reference

Load when you need to confirm which official page supports a rune, legacy statement, store or lifecycle claim, or when recording dated evidence.

## Version register

Checked 2026-12-08. Prefer the installed version from the project's lockfile.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `svelte` | 5.60.2 (released 2026-12-04) | 2026-12-08 | https://github.com/sveltejs/svelte/releases/tag/svelte%405.60.2 |
| `svelte` (4.x line) | 4.2.20 (final, 2025-05-20; end of life) | 2026-12-08 | https://endoflife.date/svelte |
| `svelte` (3.x line) | 3.59.2 (final) | 2026-12-08 | https://endoflife.date/svelte |

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [What are runes?](https://svelte.dev/docs/svelte/what-are-runes) | Runes mode, where runes are valid, `$state`/`$derived`/`$effect`/`$props` | Accessed 2026-12-08 |
| [Svelte documentation](https://svelte.dev/docs/svelte/overview) | Concepts and navigation to `$state.raw`, `$derived.by`, `$effect.pre`, `untrack`, `$effect.root` | Accessed 2026-12-08 |
| [Svelte stores](https://svelte.dev/docs/svelte/stores) | `writable`, `readable`, `derived`, `get`, auto-subscription, custom stores | Accessed 2026-12-08 |
| [Svelte releases](https://github.com/sveltejs/svelte/releases) | Exact versions, dates and changelog | Accessed 2026-12-08 |
| [Svelte end-of-life data](https://endoflife.date/svelte) | Support status of the 3.x and 4.x lines | Accessed 2026-12-08 |

Context and lifecycle-hook pages are reorganized between releases. When a deep link fails, start at the documentation root and search.

## Version statements used in this skill

- Svelte 5 (current major, 5.60.2 on 2026-12-04) introduced runes. Legacy `$:` and stores still work.
- `$state.raw`, `$state.snapshot`, `$derived.by`, `$effect.pre`, `$effect.root`, `untrack`, `$inspect`, `$props` and `$bindable` are Svelte 5 features.
- `$:`, `beforeUpdate`, `afterUpdate` and component `$store` auto-subscription exist in legacy Svelte and remain in Svelte 5.
- Svelte 4 (final 4.2.20, 2025-05-20) is end of life; treat it as maintenance or migration.
- SvelteKit's SSR and data APIs are owned by the `sveltekit` family and change independently.

## How to use sources

1. Prefer the installed version and observed behavior.
2. Record the minimum version for any rune or API you recommend.
3. Do not turn a docs example into a claim about the project.
4. Report disagreements between docs and behavior rather than choosing silently.

## What this skill does not source

- Component props/snippets/events: `svelte-components`.
- Test harness setup: `svelte-testing`.
- SvelteKit route data and SSR: the `sveltekit` family.
- Vendor-neutral state policy: `state-management`.

## Maintenance note

Re-check this register when Svelte ships a new major or the project upgrades. Never update a claim from memory.
