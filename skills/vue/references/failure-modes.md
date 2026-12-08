# Vue family failure modes

## When to load this reference

Load when a Vue feature behaves inconsistently, a review finds a cross-cutting defect, or a proposed change could break reactivity, navigation, SSR or security. Each entry names the symptom, the likely cause, the safe recovery and the evidence that proves the fix.

## Vue 2 and Vue 3 conflation

**Symptom:** a Vue 3 example fails in a Vue 2 project, or the migration build behaves differently from production.

**Cause:** APIs such as multiple root nodes, `defineModel`, `defineExpose`, `emits` option, Teleport, Suspense, `v-model` arguments and reactive props destructure are Vue 3 features. Vue 2 also has different reactivity caveats (`$set`, array index limits, no Proxy).

**Recovery:** re-read the lockfile and the Vue major, list the APIs already used, and choose a Vue 2-valid implementation or make the upgrade an explicit, tested decision. For `@vue/compat`, record the configured compatibility flags and treat warnings as work, not noise.

**Evidence:** the version command output, a test that runs on the installed version, and a note of any accepted compatibility warning.

## Reactivity loss

**Symptom:** the UI does not update after a change, or a composable consumer never sees new values.

**Cause:** destructuring a `reactive` object, replacing it wholesale, returning primitives from a composable, storing a non-reactive copy, or reading a value outside the active effect.

**Recovery:** trace the source, the effect that should track it, and the broken link. Return refs or getters, use `toRefs`/`toRef`, keep the proxy identity, or derive with `computed`. Add a test that changes the source and observes the consumer.

**Evidence:** a failing-then-passing test that proves both update and no-update cases.

## Watcher abuse

**Symptom:** duplicated state, a request per keystroke, a callback that runs before or after the expected render, or work after unmount.

**Cause:** deriving state in a watcher instead of `computed`, missing cleanup, `deep` on a large graph, `sync` flush cascades, or a watcher that writes the value it watches.

**Recovery:** derive with `computed`, keep watchers for external effects, narrow the source, debounce or queue at the effect boundary, and register cleanup for timers, subscriptions and requests. Check flush timing (`pre`, `post`, `sync`) against what the callback reads.

**Evidence:** a test with fake timers and an unmount assertion that no work continues.

## Store overreach

**Symptom:** a store owns form drafts, UI toggles and server data; it is hard to reset or hydrate; two copies of a filter disagree.

**Cause:** treating the store as the default home for every value.

**Recovery:** assign one owner per value (component, composable, URL, store, server payload). Delete copies, derive where possible, reset on logout, and keep server cache policy in the appropriate layer.

**Evidence:** an ownership table and a test that changes the owner and observes the UI.

## SSR leakage

**Symptom:** one user's data appears for another, or a value differs between requests.

**Cause:** module-level reactive state, a singleton router/store, browser globals read in `setup`, or per-request data captured in a closure.

**Recovery:** create app, router and store per request; pass request context explicitly; move browser work to `onMounted` or a client-only component; serialize only what the client needs.

**Evidence:** a test that renders two requests with different users and asserts no cross-contamination.

## Route guard mistakes

**Symptom:** a redirect loop, navigation that never resolves, or a protected page flashing before redirect.

**Cause:** a guard redirecting to a route that runs the same guard, an async guard that never resolves or swallows errors, or authorization only in the client guard.

**Recovery:** add a terminating condition, handle errors and cancellation, resolve protected data before rendering or show a deliberate pending state, and enforce authorization on the server. A client guard is UX, never security.

**Evidence:** tests for allowed, unauthenticated, forbidden and direct-URL entry.

## Hydration mismatch

**Symptom:** a hydration warning, content flicker, or event handlers attached to the wrong nodes.

**Cause:** time, randomness, locale, `window`-dependent markup or a client-only branch rendered on the server; store state not serialized consistently.

**Recovery:** make the first client render match the server output, or isolate the client-only part behind a deliberate boundary. Do not silence the warning without understanding it.

**Evidence:** an SSR smoke render with console warnings captured, and a comparison of server HTML with the first client render.

## Component-library mixing

**Symptom:** inconsistent focus rings, duplicated primitives, conflicting CSS resets, larger bundles.

**Cause:** introducing a second UI library without a decision.

**Recovery:** return to the existing design system, or record an explicit migration with scope, cost and rollback. Do not mix in one feature.

## Accessibility regression

**Symptom:** a wrapped input loses its label, a dialog does not trap focus, a menu is not keyboard operable.

**Cause:** replacing a native element with a `div`, failing to forward attributes, or managing focus only visually.

**Recovery:** preserve native semantics, forward `aria-*` and ids, implement the keyboard model, and test with keyboard and an accessibility checker plus manual review.

## Over-composition

**Symptom:** the answer cites every child and several catalogs, contradicts itself, and buries the decision.

**Cause:** loading by association instead of by concern.

**Recovery:** return to the child selection table, justify each skill by a concrete concern, and drop the rest.

## Reporting a block

Report `blocked` when the Vue major or SSR mode is unknown, no reproduction environment exists, authorization context is missing, or the behavior depends on production-only data. State the missing evidence and the smallest decision needed. Do not present a conditional guess as verified.
