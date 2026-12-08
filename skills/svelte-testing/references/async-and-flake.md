# Async timing and flake control

## When to load this reference

Load when a Svelte test passes sometimes, fails in CI, or needs timers, network mocks or await handling.

## Why Svelte tests flake

- **Two flush models.** Runes schedules effects after the DOM update; legacy `$:` runs in its own order. A test that awaits a microtask may observe neither.
- **Store updates are async.** Auto-subscribed stores notify subscribers, then the DOM updates on the next flush.
- **Fake and real timers mixed.** Debounce uses fake timers while fetch or promises need the real clock.
- **Shared module state.** Module-level stores or singletons keep state between tests.
- **Transitions.** Animations keep elements in the DOM longer than the assertion expects.
- **Unawaited interactions.** `userEvent` calls not awaited, or `fireEvent` followed immediately by an assertion.
- **Leaked subscriptions.** A component not destroyed keeps listening and updates after the test ends.

## Rules

1. Await every interaction (`await user.click(...)`).
2. After a state change, await the framework flush (`tick`) or use `findBy*`/`waitFor` on the real condition.
3. Never use `setTimeout`/sleep to wait.
4. Use fake timers only for time-based logic, advance them with the async variant, and restore them in `afterEach`.
5. Reset stores, providers and mocks in `beforeEach`.
6. Destroy rendered components or rely on configured cleanup.
7. Disable transitions in the test environment.
8. Mock at the network boundary and control latency explicitly.
9. Seed randomness and freeze time when the component depends on them.
10. One behavior per test; no order dependence.

## Debugging a flake

1. Reproduce with `--repeat` or by running the file alone and in the full suite.
2. Check for shared state first: run the test in isolation.
3. Log the DOM at the assertion point to see what is actually rendered.
4. Replace brittle waits with `findBy`/`waitFor`.
5. Check whether an unawaited promise or timer is still pending.
6. If it depends on the browser or real network, move it to E2E or mark it blocked.

## Anti-patterns

- Retrying until green instead of diagnosing.
- Asserting immediately after `fireEvent` without a flush.
- Mixing `vi.useFakeTimers()` with real `fetch`/`await`.
- Snapshotting a whole page with timing-dependent content.
- Relying on test order to set up state.
