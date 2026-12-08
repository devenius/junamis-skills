# Svelte family sources

## When to load this reference

Load when you need to confirm which official page supports a version, syntax, component or security claim, or when recording the evidence behind a review.

## Version register

Checked 2026-12-08. These are documentation facts about the published packages, not claims about any project. Always prefer the installed version from the lockfile.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `svelte` | 5.60.2 (released 2026-12-04) | 2026-12-08 | https://github.com/sveltejs/svelte/releases/tag/svelte%405.60.2 |
| `svelte` (4.x line) | 4.2.20 (final, 2025-05-20; 4.x is end of life) | 2026-12-08 | https://endoflife.date/svelte |
| `svelte` (3.x line) | 3.59.2 (final, 2023-06-20) | 2026-12-08 | https://endoflife.date/svelte |
| `@sveltejs/kit` | 3.5.1 (released 2026-12-07) | 2026-12-08 | https://github.com/sveltejs/kit/releases |
| `vite` | 8.4.2 | 2026-12-08 | https://www.npmjs.com/package/vite |
| `vitest` | 5.1.2 (released 2026-11-25) | 2026-12-08 | https://www.npmjs.com/package/vitest |
| `@testing-library/svelte` | 5.4.2 (released 2026-06-23; peer-supports Svelte 3, 4 and 5) | 2026-12-08 | https://www.npmjs.com/package/@testing-library/svelte |
| `svelte-check` | 4.7.9 (released 2026-11-30) | 2026-12-08 | https://www.npmjs.com/package/svelte-check |

SvelteKit is recorded for context only; routing, SSR, adapters and deployment are owned by the `sveltekit` family.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Svelte documentation](https://svelte.dev/docs/svelte/overview) | Concepts, compiler model, project structure and tutorial | Accessed 2026-12-08 |
| [What are runes?](https://svelte.dev/docs/svelte/what-are-runes) | Runes mode, `$state`, `$derived`, `$effect`, `$props` and where runes are valid | Accessed 2026-12-08 |
| [Svelte stores](https://svelte.dev/docs/svelte/stores) | `writable`, `readable`, `derived`, auto-subscription and custom stores | Accessed 2026-12-08 |
| [Component fundamentals](https://svelte.dev/docs/svelte/component-fundamentals) | Component anatomy, props and composition | Accessed 2026-12-08 |
| [Svelte testing](https://svelte.dev/docs/svelte/testing) | Official testing setup and tooling guidance | Accessed 2026-12-08 |
| [Svelte releases](https://github.com/sveltejs/svelte/releases) | Exact versions, dates and changelog entries | Accessed 2026-12-08 |
| [SvelteKit introduction](https://svelte.dev/docs/kit/introduction) | The routing/SSR boundary that this family defers | Accessed 2026-12-08 |
| [Svelte end-of-life data](https://endoflife.date/svelte) | Support status of the 3.x and 4.x lines | Accessed 2026-12-08 |

Legacy-syntax pages (`legacy-*` under the Svelte docs) are reorganized between releases. When a deep link does not resolve, start at the documentation root and use its search rather than guessing a path.

## Version statements used in this skill

- Svelte 5 is the current major as of 2026-12-08; the 5.x line began 2024-10-19.
- Svelte 5 supports runes mode and still compiles legacy components. The two styles are not interchangeable inside one component.
- Svelte 4 reached end of life on 2024-10-19; its final release was 4.2.20 on 2025-05-20. Advise it only as maintenance or migration work.
- Runes, snippets, `$bindable`, event attributes, callback props and the `mount`/`hydrate` client API are Svelte 5 features. Do not present them as universal.
- `$:`, `export let`, `<slot>`, `on:` and `createEventDispatcher` are legacy syntax. They still work in Svelte 5 but are not the current idiom.
- SvelteKit 3.x is current at 3.5.1, but its APIs are owned by the `sveltekit` family and may change independently of Svelte.

## How to use sources

1. Prefer the installed version and the project's own behavior over the latest documentation.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project implements it.
4. Do not cite a benchmark, adoption result or performance number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behavior disagree, report both and treat the project's tested behavior as the working constraint.

## What this skill does not source

- SvelteKit routing, data loading, adapters and deployment: use the `sveltekit` family when available.
- Generic accessibility conformance: use `frontend-accessibility` and W3C/WAI guidance.
- Vendor-neutral state or test strategy: use `state-management` and `testing`.
- Security policy beyond Svelte boundaries: use `security` and the project's authorization design.

## Maintenance note

Re-check this register when Svelte ships a new major or when the project upgrades. Record the date of the check and the installed version; never update a claim from memory.
