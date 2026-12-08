# Vue reactivity sources

## When to load this reference

Load when you need to justify a reactivity claim with an official page or a version, or when recording dated evidence.

## Verified package versions

Checked against the public npm registry on **2026-12-08**. Re-check the project lockfile before advising.

| Package | Latest | Older line | Registry URL |
|---|---|---|---|
| `vue` | 3.5.47 | 2.7.16 (last 2.x, end-of-support) | https://registry.npmjs.org/vue/latest |
| `pinia` | 4.1.0 | 3.0.4, 2.3.1 | https://registry.npmjs.org/pinia/latest |
| `vitest` | 5.1.2 | 4.1.12, 3.2.7 | https://registry.npmjs.org/vitest/latest |

## Official documentation

| Source | What it establishes | Version or date | URL |
|---|---|---|---|
| Vue, Reactivity Fundamentals | `ref`, `reactive`, destructuring, `toRefs`, shallow variants, template unwrapping | Checked 2026-12-08 | https://vuejs.org/guide/essentials/reactivity-fundamentals.html |
| Vue, Computed Properties | Lazy caching, purity, writable computed, chaining | Checked 2026-12-08 | https://vuejs.org/guide/essentials/computed.html |
| Vue, Watchers | `watch`, `watchEffect`, source shapes, `deep`, `immediate`, flush timing, cleanup | Checked 2026-12-08 | https://vuejs.org/guide/essentials/watchers.html |
| Vue API, Reactivity Core | `ref`, `computed`, `watch`, `watchEffect`, `effectScope`, `onScopeDispose` | Checked 2026-12-08 | https://vuejs.org/api/reactivity-core.html |
| Vue API, Reactivity Advanced | `shallowRef`, `shallowReactive`, `markRaw`, `customRef`, `triggerRef`, effect internals | Checked 2026-12-08 | https://vuejs.org/api/reactivity-advanced.html |
| Vue API, Reactivity Utilities | `toRef`, `toRefs`, `unref`, `isRef`, `toValue`, `readonly`, `nextTick` | Checked 2026-12-08 | https://vuejs.org/api/reactivity-utilities.html |
| Vue, Server-Side Rendering | Per-request state, hydration, serialization, client-only code | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/ssr.html |
| Vue, Performance | Reactivity cost, shallow models, measuring before optimizing | Checked 2026-12-08 | https://vuejs.org/guide/best-practices/performance.html |
| Vue 2, Reactivity in Depth | `Object.defineProperty`, `$set`/`$delete`, array index caveats | Checked 2026-12-08 | https://v2.vuejs.org/v2/guide/reactivity.html |

## Caveats

- Vue 2 and Vue 3 reactivity differ materially: proxy-based in Vue 3, `Object.defineProperty` in Vue 2. Never mix their advice.
- Vue 2 is end-of-support; verify support statements at v2.vuejs.org.
- Vue 2.7's composition API subset differs from both Vue 3 and `@vue/composition-api`.
- `onWatcherCleanup` is gated by the installed Vue minor; the `onCleanup` callback argument is the portable form.
- Documentation reflects the current release; a project on an older minor may lack the API.
- The registry `latest` tag may be newer than the project. The lockfile wins.

## How to record new evidence

Add a row with the exact URL, the version or documentation date, and the check date. Never cite a page you did not open.
