# SolidJS component failure modes

Load this when a component is stale, a list rebuilds, a boundary behaves unexpectedly, or context, refs, SSR or accessibility break.

## Destructured or eagerly read props

**Symptom:** the child shows the first value after the parent changes; adding an effect appears to "fix" it for one case.

**Cause:** `const { value } = props` or `const value = props.value` in the component body reads once.

**Recovery:** keep `props` whole and read `props.value` in JSX or a computation. If a default is needed, use `mergeProps`/`merge`; if a subset is forwarded, use `splitProps`/`omit`. Add a test that changes the parent signal and asserts the child text.

## Component re-run assumption

**Symptom:** state is recreated, effects multiply, or a console log in the body appears once when expected many times.

**Cause:** React mental model. The body runs once.

**Recovery:** put reactive work in JSX, memos or effects; use `createSignal` for local state; never wrap the body in a re-run.

## Wrong control flow

**Symptom:** inputs lose focus on reorder; rows keep the wrong local state; a list flickers.

**Cause:** `.map()` instead of `For`, keyed versus positional mismatch, or new item objects each read.

**Recovery:** choose by identity. `For` for stable ids, positional form for fixed positions. Keep item objects stable or load through a store/projection. Test reorder and edit.

## `Show` fallback surprise

**Symptom:** the fallback renders although a value exists.

**Cause:** `0`, `""`, `false` and `null` are falsy.

**Recovery:** compare explicitly (`when={value() !== undefined}`) or use `Switch`/`Match`.

## Boundary overload

**Symptom:** the whole page shows a skeleton for one slow query; navigation disappears.

**Cause:** boundary above the shell instead of around the region.

**Recovery:** move the boundary down; keep controls outside. In 2.x use `Loading on={key()}` for subject changes and `isPending` for held updates; in 1.x use nested `Suspense` and resource state.

## Boundary swallow

**Symptom:** an error disappears from the UI and nothing is logged.

**Cause:** an `ErrorBoundary`/`Errored` fallback that renders nothing and has no telemetry.

**Recovery:** log with context, show a retry/reset path and a message, and add a test that forces the error. Remember a fallback's own error escapes to the parent boundary.

## Context default trap

**Symptom:** `useContext` returns `undefined` or a fake default outside the provider and the UI renders half-broken.

**Recovery:** create the context without a default so it throws, or assert the provider in the hook. Keep the provider above every consumer and create its value inside the provider.

## Children misuse

**Symptom:** children do not see context, or a wrapper renders `[object Object]`.

**Cause:** resolving `props.children` outside the owner, reading it eagerly, or iterating without the `children()` helper.

**Recovery:** read `props.children` in the wrapper's JSX; use `children(() => props.children)` for inspection; keep resolution inside the component.

## Ref and DOM timing

**Symptom:** layout measurement is zero, listeners leak, or effects in a ref callback throw.

**Cause:** reading layout before mount, or creating owned primitives in a ref callback (which owns nothing).

**Recovery:** measure in `onMount`/`onSettled`; create effects in a directive factory during setup; clean up listeners symmetrically.

## SSR hazards

**Symptom:** hydration mismatch, `window is not defined`, or client-only content flashing.

**Cause:** browser globals during render, random ids, time-dependent markup, or a client-only branch rendered differently on the server.

**Recovery:** guard browser code in effects or client-only paths; make ids and first markup deterministic; render client-only content after hydration. Test a server render of the component.

## Accessibility loss

**Symptom:** keyboard users cannot reach or leave a control; screen readers announce nothing.

**Cause:** `div` with a click handler, missing label, focus not trapped/restored, icon-only button without a name.

**Recovery:** restore native semantics or a complete ARIA pattern; label controls; manage focus; announce async status; verify with keyboard and an accessibility checker.
