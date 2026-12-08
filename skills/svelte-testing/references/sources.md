# Svelte testing sources

## When to load this reference

Load when you need to confirm which official page supports a testing claim, or when recording dated versions.

## Version register

Checked 2026-12-08. Prefer the installed versions from the project's lockfile.

| Package | Current stable | Checked | Source |
|---|---|---|---|
| `svelte` | 5.60.2 (released 2026-12-04) | 2026-12-08 | https://github.com/sveltejs/svelte/releases/tag/svelte%405.60.2 |
| `svelte` (4.x line) | 4.2.20 (final, 2025-05-20; end of life) | 2026-12-08 | https://endoflife.date/svelte |
| `@sveltejs/kit` | 3.5.1 (released 2026-12-07) | 2026-12-08 | https://github.com/sveltejs/kit/releases |
| `vitest` | 5.1.2 (released 2026-11-25) | 2026-12-08 | https://www.npmjs.com/package/vitest |
| `vite` | 8.4.2 | 2026-12-08 | https://www.npmjs.com/package/vite |
| `@testing-library/svelte` | 5.4.2 (released 2026-06-23; peer-supports Svelte 3, 4 and 5) | 2026-12-08 | https://www.npmjs.com/package/@testing-library/svelte |
| `svelte-check` | 4.7.9 (released 2026-11-30) | 2026-12-08 | https://www.npmjs.com/package/svelte-check |

SvelteKit versions are recorded for context; its architecture is owned by the `sveltekit` family.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Svelte testing](https://svelte.dev/docs/svelte/testing) | Official Svelte testing setup and guidance | Accessed 2026-12-08 |
| [Testing Library for Svelte](https://testing-library.com/docs/svelte-testing-library/intro/) | Render, queries, props and cleanup | Accessed 2026-12-08 |
| [Vitest guide](https://vitest.dev/guide/) | Runner configuration, environment and mocking | Accessed 2026-12-08 |
| [MSW documentation](https://mswjs.io/docs/) | Network-boundary mocking | Accessed 2026-12-08 |
| [Svelte releases](https://github.com/sveltejs/svelte/releases) | Exact versions and dates | Accessed 2026-12-08 |
| [axe-core](https://github.com/dequelabs/axe-core) | Automated accessibility checks as a supplement | Accessed 2026-12-08 |

## Version statements used in this skill

- Svelte 5 is the current major (5.60.2 on 2026-12-04); it supports runes and legacy components.
- `@testing-library/svelte` 5.x supports Svelte 3, 4 and 5, but helper behavior differs by syntax generation.
- Vitest 5.x is current (5.1.2 on 2026-11-25); older majors are still supported for important fixes.
- `flushSync` and other helpers depend on the Svelte major; verify the export before using it.
- Svelte 4 is end of life; treat legacy test setups as maintenance or migration.

## How to use sources

1. Prefer the installed versions and observed test behavior.
2. Record the minimum version for any helper you recommend.
3. Do not turn a docs example into a claim about the project.
4. Report disagreements between docs and behavior instead of choosing silently.

## What this skill does not source

- Test strategy, coverage and CI: `testing` and `testing-*`.
- Accessibility conformance: `frontend-accessibility`.
- Reactivity design: `svelte-reactivity`.
- SvelteKit routing and adapters: the `sveltekit` family.

## Maintenance note

Re-check this register when Svelte, Vitest or Testing Library ships a new major. Never update a version claim from memory.
