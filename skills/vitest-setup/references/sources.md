# Sources

All pages were opened on **2026-12-08**. Versions are documentation anchors, not assumptions about a project.

| Source | URL | Version or date | Used for |
|---|---|---|---|
| Vitest documentation | https://vitest.dev/guide/ | v5.1.2 | Core concepts |
| Vitest — Test Projects | https://vitest.dev/guide/projects | v5.1.2 | `projects`, `workspace` deprecation, inheritance, `defineProject`, CLI filtering |
| Vitest — Test Environment | https://vitest.dev/guide/environment | v5.1.2 | Built-in environments, per-file comments, custom environments |
| Vitest — Parallelism | https://vitest.dev/guide/parallelism | v5.1.2 | File/test parallelism, pool mechanisms, hooks |
| Vitest — Coverage | https://vitest.dev/guide/coverage | v5.1.2 | v8 default, Istanbul, include/exclude, remapping |
| Vitest — CLI | https://vitest.dev/guide/cli | v5.1.2 | Commands, flags, defaults for pool/isolate/coverage |
| Vitest — `pool` | https://vitest.dev/config/pool | v5.1.2 | Pool types and limitations |
| Vitest — `setupFiles` | https://vitest.dev/config/setupfiles | v5.1.2 | Per-file setup vs global setup |
| Vitest — Browser Mode rationale | https://vitest.dev/guide/browser/why | v5.1.2 | Browser mode limits relative to end-to-end runners |
| Vitest package metadata | https://registry.npmjs.org/vitest/latest | 5.1.2, 2026-11-25 | Node engines, Vite peer range |
| Vitest releases | https://github.com/vitest-dev/vitest/releases | checked 2026-12-08 | Stable vs pre-release |
| Vite documentation | https://vite.dev/config/ | Vite 8.x | Shared resolution and plugin config |
| Vite package metadata | https://registry.npmjs.org/vite/latest | 8.4.2 | Node engines |
| Node.js release index | https://nodejs.org/dist/index.json | checked 2026-12-08 | Node 26.14.0 LTS, Node 24 LTS |

## Verified anchors

- Vitest **5.1.2** (latest stable, published 2026-11-25); 5.2.0-beta.1 is a pre-release.
- Vite **8.4.2** (registry latest on the check date).
- Node.js **26.14.0** LTS (Lithium) in the authoring environment; Node 24 LTS (Krypton) is also maintained.
- Vitest 5 engines: `^22.12.0 || ^24.0.0 || >=26.0.0`.
- Vitest 5 Vite peer: `^6.4.0 || ^7.0.0 || ^8.0.0`.
- Vite 8 engines: `^20.19.0 || >=22.12.0`.

## Caveats

- Pool defaults and project config names changed across majors. The v5 docs state `forks` as the default and `projects` as the current name.
- Coverage defaults and browser-mode options evolve; confirm each key at https://vitest.dev/config/.
- `environmentMatchGlobs` existed in older versions; confirm support before using it.
- Never copy a version number or default into a project without checking the installed major.
