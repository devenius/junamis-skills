# Vue testing sources

## When to load this reference

Load when checking which Vue Test Utils, Vitest, Vue or MSW page supports a testing claim, or when recording dated version evidence.

## Verified package versions

Checked against the public npm registry on **2026-12-08**. Re-check the project lockfile before advising.

| Package | Latest | Older line | Registry URL |
|---|---|---|---|
| `vue` | 3.5.47 | 2.7.16 (last 2.x) | https://registry.npmjs.org/vue/latest |
| `@vue/test-utils` | 2.6.0 | 1.3.6 (VTU v1 for Vue 2) | https://registry.npmjs.org/@vue/test-utils/latest |
| `vitest` | 5.1.2 | 4.1.12, 3.2.7, 2.1.9 | https://registry.npmjs.org/vitest/latest |
| `pinia` | 4.1.0 | 3.0.4, 2.3.1 | https://registry.npmjs.org/pinia/latest |
| `vue-router` | 5.6.1 | 4.6.5, 3.6.5 | https://registry.npmjs.org/vue-router/latest |

## Official documentation

| Source | What it establishes | Version or date | URL |
|---|---|---|---|
| Vue, Testing | Test types, priorities, component versus composable testing | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/testing.html |
| Vue Test Utils guide | Mounting, `global` plugins/providers/stubs, slots, emitted events, async helpers | Checked 2026-12-08 | https://test-utils.vuejs.org/guide/ |
| Vue Test Utils API | `mount`, `shallowMount`, `setValue`, `trigger`, `emitted`, `attributes`, `findComponent` | Checked 2026-12-08 | https://test-utils.vuejs.org/api/ |
| Vitest guide | Configuration, environment, fake timers, `waitFor`, mocking | Latest 5.1.2, checked 2026-12-08 | https://vitest.dev/guide/ |
| Vitest API | `vi.useFakeTimers`, `vi.advanceTimersByTimeAsync`, `vi.waitFor` | Checked 2026-12-08 | https://vitest.dev/api/vi.html |
| MSW documentation | Request handlers, server lifecycle, unhandled request policy | Checked 2026-12-08 | https://mswjs.io/docs/ |
| Vue, Server-Side Rendering | `createSSRApp`, `renderToString`, hydration | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/ssr.html |
| Vue server-renderer API | `renderToString` signature and context | Checked 2026-12-08 | https://vuejs.org/api/ssr.html |
| Pinia, Testing | Fresh Pinia, `createTestingPinia`, stubbing actions | Latest 4.1.0, checked 2026-12-08 | https://pinia.vuejs.org/cookbook/testing.html |
| Vue Router guide | Route records, memory history and guard behavior used by test harnesses | Latest 5.6.1, checked 2026-12-08 | https://router.vuejs.org/guide/ |
| axe-core | Automated accessibility rules and their limits | Checked 2026-12-08 | https://github.com/dequelabs/axe-core |

## Caveats

- VTU v1 (Vue 2) and v2 (Vue 3) are different APIs. Check the installed major before using `flushPromises`, `global.plugins` or `emitted()`.
- Vitest and Jest have similar but not identical APIs. Do not mix globals or timer helpers.
- `flushPromises` availability and behavior depend on the VTU version.
- jsdom/happy-dom cannot prove layout, real focus behavior, or browser hydration. Mark those checks as not run.
- Vue 2 is end-of-support; keep its testing guidance separate.
- Documentation reflects the current release; the project lockfile wins.

## How to record new evidence

Add a row with the exact URL, the version or documentation date, and the check date. Never cite a page you did not open.
