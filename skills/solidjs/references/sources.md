# Sources

Checked 2026-12-08. Solid's documentation currently serves the 2.0 line at `docs.solidjs.com`; the 1.x documentation lives at `v1.solidjs.com`. Both lines are in active use, so this skill cites each explicitly rather than assuming one.

## Version anchors

| Package | Latest at check | Evidence |
|---|---|---|
| `solid-js` | 2.0.5 | npm registry `latest` tag; `solidjs/solid` release solid-js@2.0.5, 2026-12-06 |
| `@solidjs/start` | 2.2.4 | npm registry `latest` tag; requires Node >= 24, peers on `solid-js` ^1.9.15 and Vite ^8 \|\| ^9 |
| `vite` | 8.4.2 | npm registry `latest` tag |
| `vitest` | 5.1.2 | npm registry `latest` tag; peers on Vite ^6.4 \|\| ^7 \|\| ^8 |

These are anchors, not project facts. The installed versions in `package.json` and the lockfile are authoritative, and a project may deliberately stay on the `solid-js` 1.x line because SolidStart 2.x peers on it.

## Source table

| Source | URL | What it supports |
|---|---|---|
| Solid documentation, Overview (Solid 2.0) | https://docs.solidjs.com/ | Current line, run-once component model, no virtual DOM, docs split from 1.x |
| Solid documentation, Reactivity | https://docs.solidjs.com/concepts/reactivity | Tracking scopes, signals, memos, effects, ownership, staged writes |
| Solid documentation, Components and JSX | https://docs.solidjs.com/concepts/components-and-jsx | Props as getters, destructuring pitfall, children, context, lists, conditionals |
| Solid documentation, Stores | https://docs.solidjs.com/concepts/stores | Store proxies, draft setters, projections, standard errors |
| Solid documentation, Async reactivity | https://docs.solidjs.com/concepts/async-reactivity | Async memos, held updates, `isPending`, `latest`, `Loading on`, `Errored` |
| Solid documentation, Boundaries | https://docs.solidjs.com/concepts/boundaries | `Loading`, `Errored`, `Reveal`, placement and recovery |
| Solid documentation, From Solid 1.x | https://docs.solidjs.com/migration/from-solid-1 | Package moves, effect split, staged writes, store draft setters, resource and boundary replacements |
| Solid 1.x documentation | https://v1.solidjs.com/ | 1.x primitives, `Suspense`/`ErrorBoundary`, `Index`, `createResource`, `on`, `batch`, `produce` |
| `solidjs/solid` releases | https://github.com/solidjs/solid/releases | Release dates and package set (solid-js, @solidjs/web, @solidjs/signals) |
| npm registry, solid-js | https://registry.npmjs.org/solid-js/latest | Exact latest version and Node engine |
| npm registry, @solidjs/start | https://registry.npmjs.org/@solidjs%2Fstart/latest | Exact latest version and peer dependencies |
| npm registry, vite | https://registry.npmjs.org/vite/latest | Exact latest version |
| npm registry, vitest | https://registry.npmjs.org/vitest/latest | Exact latest version and Vite peer range |

## Caveats

- Solid 2 changed the execution model as well as names. Do not translate a 1.x recipe mechanically; check the migration guide.
- SolidStart and the core line version independently. Record both.
- `docs.solidjs.com` content is dated on each page (November 2026 for the pages checked). Re-check after an upgrade.
- No external skill recommendation applies to SolidJS in `catalog/external-skills.yaml` at this date.
