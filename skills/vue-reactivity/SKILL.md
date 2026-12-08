---
name: vue-reactivity
description: "Use for Vue reactivity diagnosis and design: choosing ref versus reactive, fixing lost updates after destructuring or reassignment, deriving with computed instead of watchers, setting watch versus watchEffect timing and cleanup, scoping effects with effectScope, using shallow or raw variants for large data, and keeping SSR state isolated. Covers Vue 2 caveats such as Vue.observable and $set when the project is on the legacy line."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vue
  category: web-frontend
  kind: capability
---

# Vue reactivity

## Purpose and activation

Own Vue's reactivity system: `ref`, `reactive`, shallow and raw variants, `computed`, `watch`/`watchEffect`, flush timing, cleanup, `effectScope`, reactivity utilities and the rules that preserve or break dependency tracking. This skill answers "why did this update, why did it not, and what is the cheapest correct dependency model".

Activate when:

- a computed or consumer stops updating after destructuring, copying or reassigning a reactive value;
- a watcher fires too often, too late, or after unmount;
- an async composable produces stale results or leaks requests;
- a shared reactive clock, interval or subscription must clean up across components and SSR;
- you must choose between `ref`, `reactive`, `shallowRef`, `markRaw` or a plain value for a large dataset;
- a computed has side effects or async work;
- effects created at module scope leak between requests or users.

## When not to use

- Props, emits, slots or composable API shape: use `vue-components`.
- Router, Pinia/Vuex structure, URL state or SSR payload: use `vue-routing-state`.
- Mounting, fake timers or assertions in tests: use `vue-testing`.
- Vendor-neutral state ownership or store selection: use `state-management`.
- A general JavaScript explanation of proxies or promises: out of scope.
- A whole-feature plan spanning several concerns: start with `vue`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Vue major/minor | Installed `vue` version. Vue 2 uses `Object.defineProperty` (with `$set` caveats) unless 2.7 with the composition API; Vue 3 uses proxies. |
| API style | `<script setup>`, `setup()`, Options API `data`/`computed`/`watch`, or mixins. |
| Store | Pinia/Vuex version and whether state is a ref, reactive object or store. |
| SSR | Whether the code renders per request, and where module-level state lives. |
| Symptom | "Not updating", "updating too often", "wrong time", "leaks after unmount", or "which model should I choose". |
| Reproduction | A test, a minimal component, or exact steps. Timing bugs need deterministic reproduction. |
| Toolchain | Test runner, fake timers, `vue-tsc`, lint rules and the CI commands. |

If the Vue major is unknown, or the timing issue cannot be reproduced, stop and report the missing evidence.

## Workflow

1. **Discover.** Record the Vue major, API style, store, SSR mode and the exact symptom. Read the composable/store and the component that consumes it.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after unmount, or a model-choice question. Each has a different root cause.
3. **Trace the dependency.** Identify the reactive source, the effect that should track it, and the broken link: destructure, copy, reassignment, raw object, wrong scope, or access outside the effect.
4. **Choose the cheapest model.** Plain value for immutable data; `shallowRef` for large replacements; `ref` for primitives and single values; `reactive` only when property-level tracking is needed; `markRaw` for third-party instances.
5. **Replace watchers with derivation where possible.** If a value is computable from existing state, use `computed`. Keep watchers for external effects (requests, storage, DOM, analytics).
6. **Scope and clean every effect.** Tie watchers, timers and requests to a component or explicit `effectScope`, register cleanup, and abort in-flight work.
7. **Verify.** Test the composable directly or through a host, test source changes and teardown, smoke-render on the server for module-level leakage, and run type/lint/build.
8. **Report.** State the broken dependency, the chosen model, cleanup guarantees, performance implications and any version-specific behavior.

## Reactivity model

### ref versus reactive

| Use | Prefer | Reason |
|---|---|---|
| Primitive, or a value that will be reassigned | `ref` | `reactive` cannot hold a primitive; reassignment of a reactive binding loses the proxy |
| A stable object with property-level updates shared by many consumers | `reactive` | Direct property access without `.value` |
| Large immutable data replaced wholesale | `shallowRef` | Avoids deep proxy cost |
| Third-party instance, class, chart, map | `markRaw` or `shallowRef` | Proxying foreign objects can break identity or internals |
| A subset of a reactive object passed to a function | `toRef`/`toRefs` | Preserves the link instead of copying a value |
| Read-only exposure | `readonly` | Prevents writes while keeping tracking |

`ref` in templates is unwrapped automatically; in script it needs `.value`. `reactive` is not a drop-in replacement for an object because reassigning the variable does not update consumers holding the old proxy.

### Destructuring and reassignment

```js
const state = reactive({ count: 0, user: null });
const { count } = state;        // count is a snapshot
state = reactive({ count: 1 }); // consumers still hold the old proxy
```

Fix with `toRefs(state)`, a getter, or return refs from the composable. Preserve the proxy identity; mutate properties rather than replacing the object when others hold it.

### computed

- `computed` is lazy and cached; it re-evaluates when a tracked dependency changes.
- It must be pure. No requests, mutations, logging or DOM work.
- Writable computed is for a deliberate two-way derivation, not for hiding a mutation.
- Do not use computed for async work. Model async resources as explicit state.

### watch versus watchEffect

| Need | Use | Notes |
|---|---|---|
| React to a specific source with old and new values | `watch` | Source can be a ref, getter, reactive object or array |
| Run an effect that discovers its dependencies | `watchEffect` | Dependencies are implicit; harder to reason about |
| Immediate run | `immediate: true` (watch) or watchEffect | |
| Deep traversal | `deep: true` | Expensive on large graphs; consider narrowing |
| DOM after update | `flush: 'post'` | Default is `pre` |
| Synchronous cascade | `flush: 'sync'` | Rarely correct; can cause loops |
| One-time reaction | `once: true` where supported | Confirm the version |

Cleanup:

```js
watch(source, async (value, old, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  await fetchData(value, { signal: controller.signal });
});
```

`onWatcherCleanup` is available in newer Vue 3 versions; the callback argument is the portable form. `onCleanup` also works with `watchEffect`.

### effectScope

`effectScope` groups effects so they can be stopped together. A component's effects run in its scope and stop on unmount. Module-level effects have no owner and run forever, which is also an SSR leak. Use `onScopeDispose` for custom cleanup and detached scopes for intentionally global effects that you own and stop explicitly.

### Utilities

`unref`, `isRef`, `toValue` (3.3+), `toRef`, `toRefs`, `readonly`, `markRaw`, `triggerRef`, `nextTick` are small but misused. `triggerRef` forces a shallow ref's dependents to run after an in-place mutation; it is not a substitute for correct modeling. `nextTick` waits for the DOM update queue.

### Conditional dependencies

Only values read while an effect is tracking become dependencies. A branch that is not taken in this run is not tracked. This explains "it updated once, then stopped": a condition changed which values were read. Model the full source or use an explicit getter.

## Correctness, security and operations

- **Version-valid APIs.** `watchEffect`, `effectScope`, `toRefs`, `onWatcherCleanup`, `shallowRef` and `triggerRef` are Vue 3 (or composition-plugin dependent). Vue 2.6 uses `Vue.observable`, `$set`/`$delete`, and array index caveats. Vue 2.7 adds a composition API subset. Confirm before advising.
- **SSR isolation.** Never create shared reactive state at module scope for per-request data. It leaks one user's data to another. Create state per request or inside the setup of each request's app.
- **Cleanup is security-relevant.** In-flight requests that continue after unmount can write into a disposed component or a different user's view. Abort them.
- **Do not store secrets in reactive state** longer than needed; reactive objects are inspectable in devtools and serialized by mistake.
- **Performance.** Deep reactive graphs and deep watchers cost memory and CPU. Prefer shallow models for large immutable data and measure before adding optimizations.

Version-dependent advice: proxy-based reactivity, `watch` flush options, `onCleanup` versus `onWatcherCleanup`, `effectScope`, `shallowRef`, `triggerRef` and `readonly` all depend on the Vue major and, for Vue 2, on the composition plugin. Check the installed version.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Destructuring loss | Use `toRefs`/`toRef`, a getter or return refs; test the consumer updates |
| Reassignment loss | Mutate the existing proxy or replace ownership deliberately; do not rebind a reactive variable consumers hold |
| Computed side effects | Move the effect out; keep computed pure and derive without I/O |
| Watcher storm (deep watch, sync cascade, writes what it watches) | Narrow the source, debounce at the effect boundary, use `computed`, remove the feedback loop |
| Missing cleanup (timers, listeners, observers, requests) | Register cleanup in the watcher or `onUnmounted`/`onScopeDispose`, abort requests |
| Module-level singleton | Move into per-request or per-component scope; stop it explicitly if genuinely global |
| Wrong flush timing | Use `post` for DOM reads after update; do not use `sync` without a reason |
| Over-reactive graph (deep proxy of a huge dataset) | `shallowRef`/`markRaw` with immutable replacement |
| Vue 2/3 mix-up (`$set` in Vue 3, proxy expectations in Vue 2) | Re-check the major; use the matching API and note migration cost |
| Unreproducible timing bug | Ask for a failing test, exact versions, SSR mode and steps; report blocked rather than guessing |

## Verification and completion criteria

```bash
node -p "require('vue/package.json').version"
pnpm test -- <composable or component test>
pnpm test
pnpm exec vue-tsc --noEmit   # when configured
pnpm build
```

Test both directions: the value updates when the source changes, and it does not update when it should not. For teardown, unmount and assert that timers, listeners and requests stopped. For SSR, render the same module twice with different request data and assert no cross-contamination.

Complete when:

- the broken dependency or wrong model is identified with evidence;
- the chosen model is the least reactive one that works;
- cleanup and scope ownership are explicit;
- SSR isolation is addressed where relevant;
- version-valid APIs are used;
- tests prove update, non-update and teardown;
- unverified timing or production-only behavior is listed.

## Related first-party skills

- `vue` — family entry for cross-cutting work.
- `vue-components` — props/emits/slots and composable boundaries.
- `vue-routing-state` — reactivity inside router and Pinia.
- `vue-testing` — composable and component tests, fake timers, SSR checks.
- `state-management` (ready) — vendor-neutral state ownership and store choice.
- `typescript` (ready) — ref/computed generics and typed composables.
- `performance` (ready) — when reactivity cost becomes a measured performance problem.

## External recommendations

None. Use the official Vue reactivity documentation and the project's existing conventions.

## Sources

- Vue documentation, "Reactivity Fundamentals", "Computed Properties", "Watchers": https://vuejs.org/guide/essentials/reactivity-fundamentals.html, https://vuejs.org/guide/essentials/computed.html, https://vuejs.org/guide/essentials/watchers.html. Checked 2026-12-08.
- Vue API, "Reactivity: Core", "Advanced", "Utilities": https://vuejs.org/api/reactivity-core.html, https://vuejs.org/api/reactivity-advanced.html, https://vuejs.org/api/reactivity-utilities.html. Checked 2026-12-08.
- Vue documentation, "Server-Side Rendering": https://vuejs.org/guide/scaling-up/ssr.html. Checked 2026-12-08.
- npm registry, `vue` latest `3.5.47`, last 2.x `2.7.16`. https://registry.npmjs.org/vue/latest. Checked 2026-12-08.
- Vue 2 documentation, "Reactivity in Depth": https://v2.vuejs.org/v2/guide/reactivity.html. Checked 2026-12-08.
- The project's installed `vue` and lockfile are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Choosing a reactivity model, diagnosing a watcher, designing cleanup or checking SSR isolation |
| [Failure modes](references/failure-modes.md) | A lost update, watcher storm, leak, stale async result or cross-request leak needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which Vue page or version supports a reactivity API |
