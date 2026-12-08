# Vue component failure modes

## When to load this reference

Load when a component misbehaves at its boundary: wrong value, wrong event, missing attributes, broken injection, unsafe HTML, an async gap or an accessibility regression. Each entry gives the symptom, cause, safe recovery and evidence.

## Prop mutation

**Symptom:** the parent and child disagree; a reset does not reset; warnings about mutating props.

**Cause:** assigning to a prop, or copying it into local state once and ignoring later updates.

**Recovery:** keep one-way flow. Either stay controlled (emit the change) or make the copy explicit, watch the prop and document when the copy resets. Add a test that changes the prop from the parent.

## Model and emit drift

**Symptom:** `v-model` does not update; modifiers are ignored; a listener for `update:modelValue` never fires.

**Cause:** declaring `modelValue` but emitting another event, supporting both `value` and `modelValue` by accident, losing the modifier payload, or emitting intermediate state when the contract promises a committed value.

**Recovery:** align prop name, event name and payload; declare every event; pass modifiers through; document input versus commit. Test each model and each modifier.

## Slot contract drift

**Symptom:** a consumer's slot content disappears, renders twice, or receives undefined slot props.

**Cause:** renaming a slot or slot prop, removing fallback content, or changing the number of slot invocations (for example rendering per item versus once).

**Recovery:** treat slots as public API. Deprecate with a compatibility period, update all consumers and stories, and test the fallback.

## Attribute surprises

**Symptom:** `class` or `aria-label` from the consumer is missing; a click listener fires twice; a multi-root component has no attributes.

**Cause:** multiple roots stop automatic fallthrough, `inheritAttrs: false` without explicit forwarding, or binding `$attrs` to a wrapper instead of the owning element.

**Recovery:** bind `$attrs` to the element that owns behavior, merge classes deliberately, and assert the rendered DOM in a test. For security-relevant controls, forward selectively rather than blindly.

## provide/inject misuse

**Symptom:** injected state never updates; a provider from another tree is used; the app breaks when the provider is absent.

**Cause:** string keys that collide, destructuring the injected reactive object, using injection as a global store, or no default/error path.

**Recovery:** use a typed `Symbol`, inject the object or ref without destructuring, keep application state in the store, and define missing-provider behavior.

## Ref exposure leak

**Symptom:** internal state becomes a de facto public API and refactors break consumers.

**Cause:** exposing a broad object or the whole instance through `defineExpose` or an Options API instance.

**Recovery:** expose only intentional methods such as `focus`, `open` or `validate`, document them, and prefer props/events.

## Async component gaps

**Symptom:** blank area, unhandled rejection, infinite spinner, or a broken page after deploy.

**Cause:** only a loading component, no timeout or error component, no retry, or a chunk that no longer exists after a release.

**Recovery:** configure loading, error and timeout; offer retry or reload; verify the chunk path in a production build. Do not split a critical first-paint component without measurement.

## SSR hazards

**Symptom:** hydration mismatch, missing markup, crash on the server, or leaked user data.

**Cause:** `window`/`document` in setup, random or time-based ids and text, browser-only libraries imported at module scope, or module-level mutable state.

**Recovery:** move browser work into `onMounted` or a client-only component, pass stable ids, avoid non-deterministic first render, and keep per-request state out of module scope. Capture hydration warnings in a smoke test.

## Accessibility loss

**Symptom:** a wrapped input has no accessible name; a dialog does not trap or restore focus; a custom listbox is not keyboard operable; an error is not announced.

**Cause:** replacing a native element with a `div`, dropping ids or `aria-*` during wrapping, implementing visuals without the keyboard model, or not using `aria-live` for async errors.

**Recovery:** preserve native semantics where possible, forward ids and aria attributes, implement the full keyboard interaction, and test with keyboard plus a checker and manual review. An automated scan alone is not proof.

## Unsafe HTML

**Symptom:** `v-html` renders untrusted markup and a script or event handler executes.

**Cause:** passing user, CMS or third-party content into `v-html` without sanitization.

**Recovery:** stop. Treat the content as untrusted. Sanitize at the trust boundary with a maintained sanitizer and an allowlist, or render structured content (text plus explicit components). Do not approve raw user HTML because it is "only a signature" or "only an internal field". Test with known XSS payloads and confirm what reaches the DOM.

## Over-abstraction

**Symptom:** a "generic" component has many boolean flags, no second consumer, and every change risks another combination.

**Cause:** generalizing from one example.

**Recovery:** return to the concrete use case, split by variant or slot, or keep the component local until a second real consumer exists.

## Reporting a block

Report `blocked` when the Vue major is unknown, the public compatibility policy is undefined, the accessibility requirement needs specialist review, or SSR-only behavior cannot be reproduced. State the missing evidence and the smallest decision needed.
