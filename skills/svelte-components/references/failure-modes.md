# Svelte component failure modes

## When to load this reference

Load when a component behaves incorrectly at its boundary: binding, snippet/slot content, events, context, identity, transitions, SSR or accessibility.

## Paradigm mixing

**Symptom:** An event fires twice, or a callback prop and a dispatched event disagree.
**Cause:** The component exposes both `createEventDispatcher` and callback props, or mixes `on:click` with `onclick`.
**Recovery:** Choose one paradigm for the whole component. Convert consumers and add a test that asserts the handler runs exactly once.

## Bindable misuse

**Symptom:** The child updates internally but the parent does not see it, or a wrapper breaks `bind:`.
**Cause:** The prop is not bindable (`$bindable()` missing in runes mode), the binding is not forwarded through an intermediate component, or the child mutates a non-bindable prop.
**Recovery:** Declare the prop bindable or switch to a callback prop. Forward `bind:x` at each level. Add a parent-child regression test.

## Snippet/slot drift

**Symptom:** Consumers break after a refactor, or content renders in the wrong place.
**Cause:** A snippet parameter was renamed, fallback content was removed, or a slot became a snippet without a migration path.
**Recovery:** Keep the old name as a deprecated alias for one release, preserve fallback content, document the change and test both surfaces during migration.

## Context reactivity loss

**Symptom:** A value from context never updates, or two features collide.
**Cause:** The context object was destructured once, or a string key collides.
**Recovery:** Read the property at use time or expose a getter/store. Use a symbol key. Confirm the provider is above every consumer, including across SSR.

## Each-block identity

**Symptom:** After reordering, a row keeps the wrong state or loses focus.
**Cause:** An unkeyed `{#each}` over stateful rows.
**Recovery:** Add a stable key: `{#each rows as row (row.id)}`. Test reordering with focus and local state.

## Transition hazards

**Symptom:** Focus is trapped in hidden content, or motion ignores user preference.
**Cause:** An element is hidden before focus moves, or transitions ignore `prefers-reduced-motion`.
**Recovery:** Move focus before hiding, honor reduced motion, and test with animations disabled.

## SSR hazards

**Symptom:** Prerender crashes on `window`, or hydration warns about mismatched markup.
**Cause:** Browser globals at module/instance init, random ids, or client-only markup on the server.
**Recovery:** Guard browser code, make first-render markup deterministic, and add an SSR smoke test.

## Suppressed accessibility warning

**Symptom:** A clickable `div`, a missing label or no keyboard handler, hidden behind a suppression.
**Cause:** The warning was silenced instead of fixing semantics.
**Recovery:** Use a native element, add a label and keyboard handler, and verify with a keyboard pass plus an automated check.

## Over-abstraction

**Symptom:** A component with many boolean flags and inconsistent behavior.
**Cause:** One component serving unrelated consumers.
**Recovery:** Split into composed primitives or use snippets to let consumers shape content.

## Reporting blocked work

Report `blocked` when the Svelte major or syntax generation is unknown, the public API compatibility policy is undefined, or the accessibility requirement needs specialist review. State the missing evidence and the smallest decision needed.
