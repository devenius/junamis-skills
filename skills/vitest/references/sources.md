# Sources

All pages were opened on **2026-12-08**. Versions are anchors for the documentation, not assumptions about a project.

| Source | URL | Version or date | Used for |
|---|---|---|---|
| Vitest documentation | https://vitest.dev/guide/ | v5.1.2 | Core concepts, getting started |
| Vitest — Test Projects | https://vitest.dev/guide/projects | v5.1.2 | `projects`, `workspace` deprecation, `defineProject`, project inheritance |
| Vitest — Test Environment | https://vitest.dev/guide/environment | v5.1.2 | `node` default, jsdom, happy-dom, edge-runtime, per-file control comments |
| Vitest — Parallelism | https://vitest.dev/guide/parallelism | v5.1.2 | File vs test parallelism, pool list, `maxWorkers`, `maxConcurrency`, `test.concurrent` |
| Vitest — Coverage | https://vitest.dev/guide/coverage | v5.1.2 | v8 default, Istanbul option, include/exclude, remapping |
| Vitest — Mocking | https://vitest.dev/guide/mocking | v5.1.2 | `vi` helpers, mocking guide index |
| Vitest — Mocking Modules | https://vitest.dev/guide/mocking/modules | v5.1.2 | Hoisting, factories, `importOriginal`, automocking, same-module limit |
| Vitest — Timers | https://vitest.dev/guide/mocking/timers | v5.1.2 | Fake timers, async advancement, automatic advancement |
| Vitest — Snapshot | https://vitest.dev/guide/snapshot | v5.1.2 | Snapshot types, CI behaviour, `--update` |
| Vitest — CLI | https://vitest.dev/guide/cli | v5.1.2 | Commands, `--run`, `--project`, `--isolate`, `--pool`, `--changed`, coverage flags |
| Vitest — Browser Mode rationale | https://vitest.dev/guide/browser/why | v5.1.2 | Browser mode is not a drop-in end-to-end replacement |
| Vitest — `pool` config | https://vitest.dev/config/pool | v5.1.2 | Pool types and their limitations; default `forks` |
| Vitest — `setupFiles` config | https://vitest.dev/config/setupfiles | v5.1.2 | Per-file execution vs `globalSetup` |
| Vitest package metadata | https://registry.npmjs.org/vitest/latest | 5.1.2, published 2026-11-25 | Engines and Vite peer range |
| Vitest releases | https://github.com/vitest-dev/vitest/releases | checked 2026-12-08 | Latest stable and pre-release confirmation |
| Vite package metadata | https://registry.npmjs.org/vite/latest | 8.4.2 | Node engines |
| Vite documentation | https://vite.dev/config/ | Vite 8.x | Shared resolution and plugin model |
| Node.js release index | https://nodejs.org/dist/index.json | checked 2026-12-08 | Node.js 26.14.0 LTS (Lithium), Node 24 LTS (Krypton) |

## Verified version anchors

- **Vitest 5.1.2** is the latest stable at the time of checking; 5.2.0-beta.1 exists but is a pre-release and must not be treated as stable.
- **Vite 8.4.2** is the registry `latest` at the time of checking; the 8.x line is the current major.
- **Node.js 26.14.0** is the LTS line used in the authoring environment; Node.js 24 is also an active LTS line.
- **Vitest 5 engines:** `^22.12.0 || ^24.0.0 || >=26.0.0`.
- **Vitest 5 Vite peer range:** `^6.4.0 || ^7.0.0 || ^8.0.0`.
- **Vite 8 engines:** `^20.19.0 || >=22.12.0`.

## Version caveats

- Pool defaults have changed across majors. The v5 documentation states `forks`; an older project may still default to another pool.
- `workspace` was deprecated in favour of `projects` in Vitest 3.2. Older projects may still use `vitest.workspace.*`.
- Coverage defaults, browser-mode configuration and mock APIs evolve. Confirm each key against the installed major at <https://vitest.dev/config/>.
- Do not copy a number or option from this file into a project without checking the installed version.
