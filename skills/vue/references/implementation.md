# Vue family implementation guide

## When to load this reference

Load when you are planning a Vue feature, reviewing a Vue change end to end, choosing a child capability, mapping state ownership, or checking whether a version-gated API exists in the installed project.

## Discovery commands

Run the package-manager equivalent for the project. These read the installed dependency graph; the lockfile remains the authoritative record of what ships.

```bash
node -p "require('vue/package.json').version"
node -p "require('vue-router/package.json').version"
node -p "require('pinia/package.json').version"   # or vuex
node -p "require('@vue/test-utils/package.json').version"
pnpm why vue vue-router pinia vuex
```

Useful evidence beyond the versions:

- `rg -n "<script setup|defineProps|defineEmits|defineModel|defineExpose|setup\s*\("` to find the API style.
- `rg -n "@vue/compat|@vue/composition-api|createApp|new Vue\("` to find Vue 2, Vue 3 or a migration build.
- `rg -n "createRouter|createWebHistory|createWebHashHistory|mode:\s*'history'|createPinia|createStore"` to find router and store setup.
- `rg -n "createSSRApp|renderToString|hydrate|entry-server|entry-client"` to find the rendering model.
- `rg -n "vitest|jest|@vue/test-utils|jsdom|happy-dom"` to find the test harness.
- The nearest two or three existing features to learn naming, data, styling and test conventions.

Do not infer Nuxt, SSR, Pinia or `<script setup>` from current documentation. Confirm each one in the project.

## Version register

Record the installed version before using any row. Versions are the npm registry values at the 2026-12-08 check; they move, so re-check the lockfile.

| Version or tool | Relevant behavior | Guard |
|---|---|---|
| Vue 3.5.x (latest 3.5.47) | Composition API, `<script setup>`, multiple root nodes, Teleport, Suspense, `defineModel` (stable from 3.4), `useTemplateRef` and reactive props destructure (3.5), `onWatcherCleanup` (3.5) | Confirm the exact installed minor before naming a newer API. |
| Vue 2.7.x (last 2.7.16) | Options API plus a limited Composition API; filters, `$listeners`, `$scopedSlots`, `Vue.observable`; end-of-support | Do not apply Vue 3-only APIs. Decide explicitly whether to stay or migrate. |
| `@vue/compat` migration build | Vue 3 runtime with configurable Vue 2 behavior | Behaves like Vue 3 with compatibility flags, not clean Vue 2. Record the configured flags. |
| `@vue/composition-api` (Vue 2 plugin) | Partial Composition API on Vue 2 | Not identical to Vue 3. Check which functions the installed plugin provides. |
| Vue Router 3.x (last 3.6.5) | Vue 2 router with `mode: 'history'` and `next()` guards | Not interchangeable with Vue Router 4/5. |
| Vue Router 4.x (last 4.6.5) / 5.x (latest 5.6.1) | Vue 3 routers | Confirm the installed major; guard signatures and APIs can differ between majors. |
| Pinia 2/3/4 (latest 4.1.0) | Vue 3 store; setup or options stores | Confirm the major and its Vue peer range. |
| Vuex 3.x / 4.x (latest 4.1.0) | Vue 2 / Vue 3 stores | Do not assume Pinia APIs in a Vuex project. |
| Vue Test Utils 1.x (last 1.3.6) / 2.x (latest 2.6.0) | VTU v1 pairs with Vue 2 and Jest-era harnesses; VTU v2 pairs with Vue 3 | Check the installed version before using `flushPromises`, `global.plugins` or `wrapper.emitted()` shapes. |

## API-style matrix

| Concern | Options API | Composition API / `<script setup>` |
|---|---|---|
| State | `data()` returning an object | `ref`/`reactive`, or `defineModel` for a model |
| Derived | `computed` option | `computed()` |
| Side effects | `watch` option, lifecycle hooks | `watch`/`watchEffect`, `onMounted`, `onUnmounted`, `onWatcherCleanup` |
| Props/emits | `props`/`emits` options | `defineProps`/`defineEmits` (compiler macros) |
| Shared logic | Mixins, renderless components | Composables |
| Template access | `this` | Bindings exposed by setup |

Choose the style already used by the nearest feature. A migration of one screen should not silently convert the whole repository.

## Ownership map

For each value, write one owner and one lifetime. If two owners exist, the change is not ready.

| Value | Natural owner | Test |
|---|---|---|
| Current route, filters, sort, pagination that must be shareable | URL / Vue Router | Reload, deep-link and back/forward preserve the view |
| Server data and its cache | Server cache, route loader or server-state library | Navigating away and back follows the documented cache policy |
| Form draft and validation | Form component or form library | Typing, reset, submit and server error paths are correct |
| Open/closed, hover, selected row | Component | Parent update does not reset it unexpectedly |
| Value shared by siblings | Lifted parent or provide/inject | Moving the provider changes all consumers consistently |
| Value shared across routes or non-Vue code | Pinia/Vuex or another external store | SSR snapshot is per request; reset on logout |
| Value derived from props or other state | Render/computed | No second state copy; deleting the source removes the value |

Duplicated ownership is a design defect. Do not patch it with a watcher that copies one owner into another.

## Child selection examples

| Scenario | Select | Do not select | Reason |
|---|---|---|---|
| New authenticated settings area with a router, Pinia and a design system | `vue-components`, `vue-routing-state`; add `frontend-forms` for form method | `vue-testing` unless evidence must be added | Contract, route and store boundaries are the work |
| Feature audit with a stale computed, a guard and no tests | `vue-reactivity`, `vue-routing-state`, `vue-testing`; add `frontend-accessibility` for the interaction | Whole family again | The review spans dependency tracking, navigation and evidence |
| Combobox with keyboard interaction | `vue-components` plus `frontend-accessibility` | `vue-routing-state`, `vue-reactivity` | Component contract and accessibility method |
| Filters vanish on refresh | `vue-routing-state` | `vue-reactivity` | URL ownership, not dependency tracking |
| Cart badge does not update | `vue-reactivity` or `vue-components` after tracing the source | `vue-routing-state` | Routing is irrelevant until the value's owner is known |
| Hydration mismatch on local time | `vue` (this family) plus `vue-testing` for the smoke check | `vue-components` | The server/client boundary is the cause |

## Vertical slice template

Plan one slice that proves the design:

1. Entry and route: who renders the feature, under which route record and layout.
2. Data: owner, fetch location, cache policy, loading and error representation.
3. State: URL, server, form, component, store or derived; what is derived.
4. Interaction: the primary action, its pending state, failure and retry.
5. Rendering: server/client split, client-only components, hydration concerns.
6. Accessibility: name, role, focus order, keyboard path, announcements.
7. Evidence: the test, recorded check or artifact that proves each path.

## Migration slice template (Vue 2 to Vue 3)

1. Inventory: Vue, router, store, UI library, test runner and Vue 2-only APIs (`filters`, `$listeners`, `$scopedSlots`, event bus, `Vue.observable`, `$set`).
2. Choose the path: stay on Vue 2.7, switch to `@vue/compat` with warnings, or jump to clean Vue 3.
3. Upgrade the shell first (build, router, store) behind tests that pin current behavior.
4. Convert one feature at a time, preserving the public component contract.
5. Keep a rollback point and record every compatibility warning you accept.
6. Remove the compatibility flags only when the warning set is empty or explicitly triaged.

## SSR checklist

- Create router, store and app per request; never share module-level mutable state.
- Serialize only the state the client needs and restore it before the first render.
- Move browser-only work to `onMounted` or a client-only component.
- Avoid time, random and locale output in the first render unless it is serialized.
- Run a smoke render on the server and compare the first client render for warnings.
