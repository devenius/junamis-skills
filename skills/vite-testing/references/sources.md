# Sources

Dated register for `vite-testing`. All pages were opened on **2026-12-08**.

## Version snapshot (checked 2026-12-08)

| Package | Version observed | Evidence |
|---|---|---|
| `vitest` | 5.1.x (vitest.dev shows **5.1.2**; 5.1.0 announced 2026-11-02) | https://vitest.dev/config/ ; https://vitest.dev/blog/vitest-5-1 |
| `vite` (runtime) | 8.4.x (vite.dev shows 8.4.2) | https://vite.dev/config/ |
| Vitest requirement | Vite ≥6.4.0, Node ≥22.12.0 | https://vitest.dev/blog/vitest-5 |
| Coverage packages | `@vitest/coverage-v8` or `@vitest/coverage-istanbul`, versioned with Vitest | https://vitest.dev/guide/coverage |

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Vitest, *Configuring Vitest* | 5.1, opened 2026-12-08 | https://vitest.dev/config/ | config precedence, `defineConfig`, `mergeConfig`, `configDefaults` |
| Vitest, *Test Environment* | 5.1, opened 2026-12-08 | https://vitest.dev/guide/environment | `node`/`jsdom`/`happy-dom`/`edge-runtime`, per-file comments, Browser Mode is not an environment |
| Vitest, *Coverage* | 5.1, opened 2026-12-08 | https://vitest.dev/guide/coverage | `v8` default, `istanbul`, provider packages, include/exclude, ignore hints |
| Vitest, *Vitest 5.0 is out* | 2026-09-03, opened 2026-12-08 | https://vitest.dev/blog/vitest-5 | Vite/Node requirements, projects inherit root config, breaking changes |
| Vitest, *Vitest 5.1 is out* | 2026-11-02, opened 2026-12-08 | https://vitest.dev/blog/vitest-5-1 | 5.1 features such as `--last-failed` |

## Version caveats

- **Vitest majors.** 5.x is current; 4.x and 3.x are still documented at their own subdomains. Config options and defaults change between majors, so verify an option against the installed version.
- **Vite coupling.** Vitest 5 requires Vite ≥6.4.0 and Node ≥22.12.0. A project on an older Vite cannot use Vitest 5 unchanged.
- **Browser Mode is evolving.** Provider names and `browser.instances` shape change across majors; the sketch in `environments-and-browser.md` is illustrative, not a guaranteed API.
- **Coverage defaults.** `v8` is the documented default provider; the exact threshold option names should be read from the installed config reference.
- **Mocking API.** `vi` helpers are stable in spirit but some names change across majors; confirm before copying a snippet.
