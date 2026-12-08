# Sources

All pages were opened on **2026-12-08**. Versions are documentation anchors, not assumptions about a project.

| Source | URL | Version or date | Used for |
|---|---|---|---|
| Vitest documentation | https://vitest.dev/guide/ | v5.1.2 | Core concepts, test authoring |
| Vitest — Mocking | https://vitest.dev/guide/mocking | v5.1.2 | `vi` helpers, cheat sheet, cleanup warning |
| Vitest — Mocking Modules | https://vitest.dev/guide/mocking/modules | v5.1.2 | Hoisting, factories, `importOriginal`, automocking, ESM and browser limits |
| Vitest — Timers | https://vitest.dev/guide/mocking/timers | v5.1.2 | Fake timers, async advancement, automatic advancement |
| Vitest — Snapshot | https://vitest.dev/guide/snapshot | v5.1.2 | Snapshot types, CI behaviour, update policy |
| Vitest — Parallelism | https://vitest.dev/guide/parallelism | v5.1.2 | `test.concurrent`, workers, hooks |
| Vitest — Test Environment | https://vitest.dev/guide/environment | v5.1.2 | DOM limits and environment choice |
| Vitest package metadata | https://registry.npmjs.org/vitest/latest | 5.1.2, 2026-11-25 | Node engines, Vite peer range |
| Vitest releases | https://github.com/vitest-dev/vitest/releases | checked 2026-12-08 | Stable vs pre-release |
| Vite documentation | https://vite.dev/config/ | Vite 8.x | Resolution behaviour behind module mocks |
| Vite package metadata | https://registry.npmjs.org/vite/latest | 8.4.2 | Node engines |
| Node.js release index | https://nodejs.org/dist/index.json | checked 2026-12-08 | Node 26.14.0 LTS, Node 24 LTS |

## Verified anchors

- Vitest **5.1.2** (latest stable, published 2026-11-25); 5.2.0-beta.1 is a pre-release.
- Vite **8.4.2** (registry latest on the check date).
- Node.js **26.14.0** LTS (Lithium) in the authoring environment; Node 24 LTS (Krypton) is also maintained.
- Vitest 5 engines: `^22.12.0 || ^24.0.0 || >=26.0.0`.
- Vitest 5 Vite peer: `^6.4.0 || ^7.0.0 || ^8.0.0`.

## Caveats

- Mock hoisting, automock depth, `spy: true`, fixture options and timer APIs have changed across Vitest majors and differ from Jest.
- Snapshot formatting differs from Jest (`printBasicPrototype` defaults to false in Vitest).
- Testing Library and user-event are not bundled; their versions come from the project.
- Confirm every `vi` method against the installed version at https://vitest.dev/api/vi.
