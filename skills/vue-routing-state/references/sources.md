# Vue routing and state sources

## When to load this reference

Load when checking which official router or store page supports a claim, or when recording dated version evidence.

## Verified package versions

Checked against the public npm registry on **2026-12-08**. Re-check the project lockfile before advising.

| Package | Latest | Older lines | Registry URL |
|---|---|---|---|
| `vue` | 3.5.47 | 2.7.16 (last 2.x) | https://registry.npmjs.org/vue/latest |
| `vue-router` | 5.6.1 | 4.6.5 (last 4.x), 3.6.5 (last 3.x, Vue 2) | https://registry.npmjs.org/vue-router/latest |
| `pinia` | 4.1.0 | 3.0.4, 2.3.1 | https://registry.npmjs.org/pinia/latest |
| `vuex` | 4.1.0 | 3.6.2 (Vue 2 line) | https://registry.npmjs.org/vuex/latest |

## Official documentation

| Source | What it establishes | Version or date | URL |
|---|---|---|---|
| Vue Router guide | Installation, route records, nested routes, programmatic navigation | Latest 5.6.1, checked 2026-12-08 | https://router.vuejs.org/guide/ |
| Vue Router, Navigation Guards | Global, per-route and in-component guards; async guards; ordering | Checked 2026-12-08 | https://router.vuejs.org/guide/advanced/navigation-guards.html |
| Vue Router, Lazy Loading | Dynamic imports per route and chunking | Checked 2026-12-08 | https://router.vuejs.org/guide/advanced/lazy-loading.html |
| Vue Router, Scroll Behavior | Saved position and scroll restoration | Checked 2026-12-08 | https://router.vuejs.org/guide/advanced/scroll-behavior.html |
| Vue Router, Dynamic Route Matching | Params, optional and repeatable params, custom regex | Checked 2026-12-08 | https://router.vuejs.org/guide/essentials/dynamic-matching.html |
| Pinia, Core Concepts | Stores, state, getters, actions, plugins | Latest 4.1.0, checked 2026-12-08 | https://pinia.vuejs.org/core-concepts/ |
| Pinia, Server-Side Rendering | Per-request stores, payload serialization, hydration | Checked 2026-12-08 | https://pinia.vuejs.org/ssr/ |
| Pinia, Testing | Fresh Pinia per test, `createTestingPinia` | Checked 2026-12-08 | https://pinia.vuejs.org/cookbook/testing.html |
| Vue, State Management | Local versus shared state, stores, SSR considerations | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/state-management.html |
| Vue, Server-Side Rendering | SSR lifecycle, payload, hydration | Checked 2026-12-08 | https://vuejs.org/guide/scaling-up/ssr.html |
| Vue Router 3 docs | `mode: 'history'`, `next()` guards for Vue 2 | Checked 2026-12-08 | https://v3.router.vuejs.org/ |
| Vuex 3 docs | Vue 2 store, mutations, modules | Checked 2026-12-08 | https://v3.vuex.vuejs.org/ |

## Caveats

- Vue Router 3 pairs with Vue 2; Vue Router 4 and 5 pair with Vue 3. Guard signatures and some router APIs differ across majors. Read the installed major's guide.
- Pinia 2, 3 and 4 exist in the wild. Check the installed major and its Vue peer range; `$reset` and plugin behavior can differ.
- Vuex and Pinia are different APIs. Do not apply Pinia examples to a Vuex project.
- Nuxt owns routing, data fetching, payload and SSR conventions in Nuxt projects; deferred to the Nuxt skill.
- Documentation reflects the current release; the project lockfile wins.
- Registry `latest` may be newer than the project.

## How to record new evidence

Add a row with the exact URL, the version or documentation date, and the check date. Never cite a page you did not open.
