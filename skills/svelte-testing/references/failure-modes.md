# Svelte testing failure modes

## When to load this reference

Load when a Svelte test passes for the wrong reason, fails for the wrong reason, or gives false confidence.

## Implementation coupling

**Symptom:** Tests break on every refactor but miss real regressions.
**Cause:** Asserting component internals, compiled markup or private state.
**Recovery:** Query by role/label/text, interact as a user, assert visible output and callback props. Delete tests that only assert internals.

## Runes/legacy timing error

**Symptom:** Assertions run before the DOM updates, or pass locally and fail in CI.
**Cause:** Assuming `$:` and `$effect` flush identically, or asserting without awaiting the flush.
**Recovery:** Await `tick` or use `findBy*`/`waitFor` on the actual condition. Do not mix generation-specific assumptions.

## Async flakiness

**Symptom:** Intermittent failures, timeouts, "element not found".
**Cause:** Sleeps, unawaited interactions, unresolved stores, fake timers mixed with real I/O.
**Recovery:** Follow [async and flake control](async-and-flake.md): await interactions, advance fake timers properly, restore timers, reset state.

## Store leakage

**Symptom:** Tests pass alone and fail together, or state bleeds between files.
**Cause:** Module-level writable stores or singletons retaining state.
**Recovery:** Fresh store per test, reset in `beforeEach`, destroy components, avoid shared module state.

## Context mismatch

**Symptom:** "getContext called outside provider" or behavior that production never shows.
**Cause:** Rendering without the context/stores the component requires, or providing a shape production does not use.
**Recovery:** Render through a harness that mirrors production, or provide the exact context shape with a symbol key.

## SvelteKit mock drift

**Symptom:** The test passes while the real route fails, or a form action test misses validation.
**Cause:** Hand-built inputs that do not match `RequestEvent`/`FormData`, or mocking internal modules.
**Recovery:** Build inputs from the real types, mock at the network boundary, assert error/redirect/unauthorized branches.

## SSR blind spot

**Symptom:** Client tests pass but the route crashes or hydrates incorrectly.
**Cause:** Testing only client rendering for a server-rendered route.
**Recovery:** Add a server render plus hydrate smoke test and cover a browser-only branch.

## Accessibility theater

**Symptom:** Axe passes but keyboard users cannot use the widget.
**Cause:** Automated checks only.
**Recovery:** Add keyboard and focus assertions; do a manual pass; treat axe as a supplement.

## Snapshot noise

**Symptom:** Huge snapshots accepted without review.
**Cause:** Whole-page or compiled-output snapshots.
**Recovery:** Keep snapshots small and intentional, or replace with explicit assertions.

## Unsafe fixtures

**Symptom:** Real tokens, cookies, endpoints or customer data in tests.
**Cause:** Copying production values for convenience.
**Recovery:** Use ephemeral identities and mocked services; never commit secrets. If a real credential was used, treat it as compromised and rotate it.

## Reporting blocked work

Report `blocked` when there is no runnable environment, the behavior depends on non-deterministic network or time, or it is only observable in a real browser/device. State the evidence and what would unblock it.
