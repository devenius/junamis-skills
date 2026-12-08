# Sources

Checked 2026-12-08. Solid's current documentation at `docs.solidjs.com` covers the 2.0 line; the 1.x line is documented at `v1.solidjs.com`. Reactivity semantics are shared, but several primitives changed between the lines, so both are cited.

## Version anchors

| Package | Latest at check | Note |
|---|---|---|
| `solid-js` | 2.0.5 | npm `latest`; 1.x remains maintained on its own branch |
| `@solidjs/signals` | 2.0.5 | Reactive core shipped with solid-js 2.x |
| `@solidjs/start` | 2.2.4 | Peers on `solid-js` ^1.9.15 |
| `vite` | 8.4.2 | Build tool |
| `vitest` | 5.1.2 | Test runner; peers on Vite ^6.4 \|\| ^7 \|\| ^8 |

The project's lockfile is authoritative.

## Source table

| Source | URL | What it supports |
|---|---|---|
| Solid docs, Reactivity | https://docs.solidjs.com/concepts/reactivity | Tracking scopes, signals, updater form, memos, effects, staged writes and `flush`, ownership, `createRoot` |
| Solid docs, Stores | https://docs.solidjs.com/concepts/stores | Store proxy, per-property tracking, draft setters, projections, platform-object caveats |
| Solid docs, Async reactivity | https://docs.solidjs.com/concepts/async-reactivity | Async memos, held updates, `isPending`, `latest`, read-before-await, aborting superseded work |
| Solid docs, From Solid 1.x | https://docs.solidjs.com/migration/from-solid-1 | Effect split, `batch` removal, staged writes, draft setters, resource replacements, removed `on`/`onMount`/`produce`/`createComputed` |
| Solid docs, Boundaries | https://docs.solidjs.com/concepts/boundaries | `Loading`/`Errored` used with async sources |
| Solid 1.x docs | https://v1.solidjs.com/ | 1.x `createEffect`, `on`, `batch`, `produce`, `createResource`, `createRoot`, `untrack` |
| `solidjs/solid` releases | https://github.com/solidjs/solid/releases | solid-js@2.0.5 published 2026-12-06 |
| npm registry, solid-js | https://registry.npmjs.org/solid-js/latest | Exact version and engine |
| npm registry, @solidjs/start | https://registry.npmjs.org/@solidjs%2Fstart/latest | Exact version and peers |
| npm registry, vite | https://registry.npmjs.org/vite/latest | Exact version |
| npm registry, vitest | https://registry.npmjs.org/vitest/latest | Exact version |

## Caveats

- 2.x removed or replaced `batch`, `on`, `onMount`, `produce`, `createComputed`, `createResource` and transition APIs. Do not present them as current without naming the 1.x line.
- 2.x changed `createEffect` to a compute/effect pair and store setters to drafts. A 1.x recipe will not type-check unchanged.
- Documentation pages are dated (November 2026 for the pages checked); re-verify after an upgrade.
- No external SolidJS skill recommendation exists in `catalog/external-skills.yaml` at this date.
