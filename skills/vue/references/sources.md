# Vue family sources

## When to load this reference

Load when you need to justify a version-dependent claim, record dated evidence, or check which official page supports a statement. The installed package and lockfile always win over a documentation example.

## Verified package versions

Checked against the public npm registry on **2026-12-08**. These are point-in-time values; re-check the project lockfile before advising.

| Package | Latest | Previous majors still seen | Registry URL |
|---|---|---|---|
| `vue` | 3.5.47 | 2.7.16 (last 2.x, end-of-support) | https://registry.npmjs.org/vue/latest |
| `vue-router` | 5.6.1 | 4.6.5 (last 4.x), 3.6.5 (last 3.x, Vue 2) | https://registry.npmjs.org/vue-router/latest |
| `pinia` | 4.1.0 | 3.0.4, 2.3.1 | https://registry.npmjs.org/pinia/latest |
| `vuex` | 4.1.0 | 3.6.2 (Vue 2 line) | https://registry.npmjs.org/vuex/latest |
| `vitest` | 5.1.2 | 4.1.12, 3.2.7, 2.1.9 | https://registry.npmjs.org/vitest/latest |
| `@vue/test-utils` | 2.6.0 | 1.3.6 (VTU v1, Vue 2) | https://registry.npmjs.org/@vue/test-utils/latest |

## Official documentation

| Source | What it establishes | Version or date | URL |
|---|---|---|---|
| Vue, Introduction | Progressive framework model, SFCs, API styles, what Vue does and does not include | Checked 2026-12-08 | https://vuejs.org/guide/introduction.html |
| Vue, Quick Start | Tooling choices, SFC build setup, `createApp` | Checked 2026-12-08 | https://vuejs.org/guide/quick-start.html |
| Vue, Reactivity Fundamentals | `ref`, `reactive`, destructuring, `toRefs`, shallow variants | Checked 2026-12-08 | https://vuejs.org/guide/essentials/reactivity-fundamentals.html |
| Vue, Computed Properties | Caching, purity, writable computed | Checked 2026-12-08 | https://vuejs.org/guide/essentials/computed.html |
| Vue, Watchers | `watch` versus `watchEffect`, source shapes, flush timing, cleanup | Checked 2026-12-08 | https://vuejs.org/guide/essentials/watchers.html |
| Vue, State Management | Local state, shared state, stores, SSR concerns | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/state-management.html |
| Vue, Server-Side Rendering | SSR entry points, hydration, state serialization, client-only code | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/ssr.html |
| Vue, Suspense | Experimental async dependency handling; behavior is version-sensitive | Checked 2026-12-08 | https://vuejs.org/guide/built-ins/suspense.html |
| Vue API, Reactivity Core | `ref`, `computed`, `watch`, `effectScope`, `onScopeDispose` | Checked 2026-12-08 | https://vuejs.org/api/reactivity-core.html |
| Vue API, Reactivity Advanced | Shallow/raw variants, `markRaw`, custom refs, effect internals exposed for advanced use | Checked 2026-12-08 | https://vuejs.org/api/reactivity-advanced.html |
| Vue API, Reactivity Utilities | `toRef`, `toRefs`, `unref`, `isRef`, `readonly`, `triggerRef`, `nextTick` | Checked 2026-12-08 | https://vuejs.org/api/reactivity-utilities.html |
| Vue Test Utils guide | Mounting, plugins, emitted events, slots, async helpers | Checked 2026-12-08 | https://test-utils.vuejs.org/guide/ |
| Vue Router guide | Route records, guards, lazy loading, scroll behavior, typed routes | Latest registry 5.6.1, checked 2026-12-08 | https://router.vuejs.org/ |
| Pinia core concepts | Stores, state, getters, actions, plugins, SSR | Latest registry 4.1.0, checked 2026-12-08 | https://pinia.vuejs.org/core-concepts/ |
| Vue 2 documentation | Legacy Options API, filters, `$listeners`, `$scopedSlots`, reactivity caveats; end-of-support status | Checked 2026-12-08 | https://v2.vuejs.org/ |
| Vue 2 Reactivity in Depth | `$set`/`$delete`, array index caveats, no Proxy on old browsers | Checked 2026-12-08 | https://v2.vuejs.org/v2/guide/reactivity.html |

## Caveats

- The registry "latest" tag can point at a release newer than the project. Always read the lockfile.
- Vue 2 is end-of-support; keep legacy guidance separate from Vue 3 guidance and verify any support claim at v2.vuejs.org.
- Vue Router 5 and Pinia 4 are current majors at this check. Do not assume a guard signature, store option or plugin API from an older major; read the installed major's guide.
- Suspense and some async-component behavior have been experimental or version-sensitive. Confirm in the installed version and the project.
- Documentation describes the current release. A project on an older minor may not have the API even when the page shows it.

## How to record new evidence

When you verify a claim, add a row with the exact URL, the package version or documentation date, and the check date. Never cite a source you did not open.
