# SolidJS reactivity failure modes

Load this when a value does not update, updates too often, updates late, leaks after disposal, or behaves differently on the server.

## React-style thinking

**Symptom:** the component body is expected to re-run; dependency arrays are added; state is recreated.

**Cause:** React's re-render model does not apply. A Solid component runs once and JSX expressions track independently.

**Recovery:** remove the re-run assumption. Put reactive reads in JSX or computations, keep props whole, and use signals for local state.

## Untracked read

**Symptom:** a value renders once and never changes, or a derived value uses a stale input after `await`.

**Cause:** read in the component body, in an event handler, after the first `await`, or inside `untrack`.

**Recovery:** move the read into the owning computation; read all inputs before the first `await`; delete the `untrack` unless the snapshot is intentional and async-free. Development diagnostics such as `STRICT_READ_UNTRACKED` name the component.

## Effect for derivation

**Symptom:** duplicated state, an extra update, a loop.

**Cause:** `createEffect` writing a value that could be computed.

**Recovery:** replace with a function or memo, delete the second signal and the effect. Effects are only for external synchronization.

## Ownership leak

**Symptom:** subscriptions, sockets or timers accumulate after navigation; work continues after unmount.

**Cause:** primitive created in an event handler or module scope (no owner), or missing cleanup.

**Recovery:** create in setup under the component/root, return cleanup (2.x) or register `onCleanup`, abort async work, and add a disposal test.

## Direct store mutation

**Symptom:** a store write appears to do nothing.

**Cause:** writing the proxy instead of the setter (`store.x = 1`), or using the wrong line's setter form.

**Recovery:** 1.x path setter or `produce`; 2.x draft setter. Verify by reading the value after `flush()` in a test.

## Row rebuild / wrong identity

**Symptom:** every row re-creates on one change; inputs lose focus.

**Cause:** rebuilding item objects (`map` + spread) instead of changing a property, or a new array from the server without reconciliation.

**Recovery:** mutate the one property on the draft; reconcile server collections by key; keep `For` identity stable.

## Memo misuse

**Symptom:** hard-to-trace updates, side effects during derivation, or complexity with no benefit.

**Cause:** writing in a memo, or memoizing a cheap value.

**Recovery:** keep memos pure; use a plain function when there is one cheap reader; profile before adding more.

## Resource race

**Symptom:** the older search result wins; error state never shows; a refetch loop.

**Cause:** no latest-only guard, no abort, unstable source, or ignoring error/loading.

**Recovery:** abort or token-check superseded requests, define loading/error/empty/latest, keep the source stable, and test with out-of-order responses.

## Batch timing

**Symptom:** a read right after a write returns the old value; a test asserts before the flush.

**Cause:** 2.x stages writes to the next microtask; 1.x writes are synchronous unless grouped with `batch`.

**Recovery:** use the updater form for dependent writes, move dependent code into a tracking scope, and call `flush()` at imperative boundaries in tests (not inside an action).

## Stale closure

**Symptom:** an event handler or timer uses an old value.

**Cause:** the value was captured at setup instead of read at call time.

**Recovery:** read the accessor when the handler runs, or use the updater form.

## Over-subscription

**Symptom:** one change updates the whole page; hard to reason about impact.

**Cause:** one giant store or effect read by everything, or broad effects.

**Recovery:** split sources by reader; narrow each effect's compute reads; use memos as boundaries.

## SSR leakage

**Symptom:** one user's data appears in another's response; hydration mismatch.

**Cause:** module-level signal/store, browser-only effect, per-process mutable state.

**Recovery:** per-request/context state, guard browser code, deterministic markup, and a two-render isolation test.

## Reporting blocked work

Report `blocked` for an unknown Solid line or rendering mode, an unreproducible timing issue, or an SSR-only leak that needs request isolation to observe. State the evidence required and the smallest next check.
