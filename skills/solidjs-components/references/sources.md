# Sources

Checked 2026-12-08. `docs.solidjs.com` serves the Solid 2.0 documentation; `v1.solidjs.com` serves the 1.x line. This skill covers both because both are in use, and component APIs differ between them.

## Version anchors

| Package | Latest at check | Note |
|---|---|---|
| `solid-js` | 2.0.5 | npm `latest`; 1.x is still maintained on its own branch |
| `@solidjs/web` | 2.0.5 | DOM renderer and JSX types for 2.x |
| `@solidjs/start` | 2.2.4 | Peers on `solid-js` ^1.9.15 and Vite ^8 \|\| ^9 |
| `vite` | 8.4.2 | — |
| `vitest` | 5.1.2 | Peers on Vite ^6.4 \|\| ^7 \|\| ^8 |

The lockfile is authoritative for a project.

## Source table

| Source | URL | What it supports |
|---|---|---|
| Solid docs, Components and JSX | https://docs.solidjs.com/concepts/components-and-jsx | Run-once components, props as getters, destructuring pitfall, children, context, For/Show/Switch, dynamic components, refs and event delegation |
| Solid docs, Boundaries | https://docs.solidjs.com/concepts/boundaries | `Loading`, `Errored`, `Reveal`, placement, recovery |
| Solid docs, Async reactivity | https://docs.solidjs.com/concepts/async-reactivity | Async memos, held updates, `isPending`, `latest`, `Loading on`, reading before `await` |
| Solid docs, Stores | https://docs.solidjs.com/concepts/stores | Store reads in JSX, draft setters, row identity |
| Solid docs, From Solid 1.x | https://docs.solidjs.com/migration/from-solid-1 | `Suspense`→`Loading`, `ErrorBoundary`→`Errored`, `SuspenseList`→`Reveal`, `Index`→`For keyed={false}`, context component form, `mergeProps`→`merge`, `splitProps`→`omit`, `Dynamic`→`dynamic()` |
| Solid 1.x docs | https://v1.solidjs.com/ | 1.x `Suspense`, `ErrorBoundary`, `Index`, `Dynamic`, `Portal`, `mergeProps`, `splitProps`, `onMount`, `onCleanup` |
| `solidjs/solid` releases | https://github.com/solidjs/solid/releases | 2.0.5 release date (2026-12-06) and package set |
| npm registry, solid-js | https://registry.npmjs.org/solid-js/latest | Exact version |
| npm registry, @solidjs/start | https://registry.npmjs.org/@solidjs%2Fstart/latest | Exact version and peer ranges |
| npm registry, vite | https://registry.npmjs.org/vite/latest | Exact version |
| npm registry, vitest | https://registry.npmjs.org/vitest/latest | Exact version |

## Caveats

- 2.x renamed or replaced several 1.x component APIs. Confirm the line before using `Suspense`, `ErrorBoundary`, `Index`, `Portal`, `Dynamic`, `mergeProps` or `splitProps` as current.
- `Portal` and some renderer-level helpers moved under `@solidjs/web` in 2.x; check the renderer reference for the installed version rather than assuming the 1.x import.
- Documentation pages are dated (November 2026 for the pages checked); re-verify after an upgrade.
- No external SolidJS skill recommendation exists in `catalog/external-skills.yaml` at this date.
