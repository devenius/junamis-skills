# Vue testing failure modes

## When to load this reference

Load when a Vue test is flaky, coupled to implementation details, blind to SSR or accessibility, or hides a real contract change.

## Implementation coupling

**Symptom:** tests break on a refactor that users would not notice, yet miss a real UI regression.

**Cause:** asserting `wrapper.vm`, internal refs, private methods or component structure.

**Recovery:** rewrite around rendered DOM, accessible roles and emitted events. Keep `wrapper.vm` only for exposed public methods. Delete tests that only restate the implementation.

**Evidence:** the new test fails when the user-visible behavior breaks and passes after an internal rename.

## Stub overuse

**Symptom:** the suite is green but the feature is broken.

**Cause:** `shallowMount` or a stub replacing the component whose behavior is under test, or a stub that no longer matches the real child contract.

**Recovery:** mount the component under test. Stub only unrelated heavy children, and keep stubs aligned with the real prop/event contract.

## Async flakiness

**Symptom:** intermittent failures, especially on CI.

**Cause:** missing `await nextTick()`/`flushPromises`, arbitrary sleeps, unresolved promises, fake timers mixed with real I/O, or assertions before the request settles.

**Recovery:** await the actual condition (`findBy*`, `vi.waitFor`), advance fake timers by the exact delay and flush promises, restore timers, and fail on unhandled rejections. Remove sleeps.

## Router mocks that lie

**Symptom:** the test passes with a `$route` object the router would never produce; guards are untested.

**Cause:** mocking `$route`/`$router` by hand for behavior that depends on navigation.

**Recovery:** use a real memory router with production route records. Mock the network, not the router, when guards are the subject. Test direct entry and redirects.

## Shared store state

**Symptom:** tests pass alone and fail together, or depend on order.

**Cause:** one Pinia or store instance reused across tests.

**Recovery:** create Pinia per test, reset state in `beforeEach`, and avoid module-level stores. For SSR, create a store per simulated request.

## Provider mismatch

**Symptom:** the component works in the test but not in the app, or the reverse.

**Cause:** a missing injected dependency, a default only tests use, or a plugin mocked with an unrealistic shape.

**Recovery:** provide the real dependency or test the real default. Add a test for the missing-provider path.

## Accessibility theater

**Symptom:** axe passes but the dialog cannot be closed with Escape and focus is lost.

**Cause:** automated checks only, on states users never see.

**Recovery:** assert accessible name, role, focus, keyboard interaction and error announcements. Run axe as a supplement. Mark checks that need a real browser as not run.

## SSR blind spot

**Symptom:** production hydration warnings or mismatched content, while client-only tests pass.

**Cause:** no server render test, no hydration warning capture.

**Recovery:** render with the real per-request factories, capture console warnings during hydration, assert payload state, and add a two-request isolation test.

## Snapshot noise

**Symptom:** large snapshots are updated without review and hide regressions.

**Cause:** snapshotting whole pages, with timestamps and generated ids.

**Recovery:** replace with targeted assertions; if a snapshot remains, keep it small, normalize unstable values and review every diff.

## Unsafe fixtures

**Symptom:** a production token, cookie or customer export appears in a test, snapshot or log.

**Cause:** using real credentials or data for convenience.

**Recovery:** stop. Replace with synthetic data and an ephemeral identity or mocked boundary. Run secret scanning, remove the value, rotate it, and add a check that fixtures contain no secrets.

## Wrong level

**Symptom:** an E2E test is the only coverage of a button state; a unit test tries to prove a guard redirect.

**Cause:** choosing the tool by habit rather than by what it can prove.

**Recovery:** move each assertion to the lowest level that can prove it, and keep E2E for the cross-service flow.

## Version mismatch

**Symptom:** helpers are undefined or behave differently than the docs you remember.

**Cause:** VTU v1 versus v2, Vitest versus Jest globals, Vue 2 versus Vue 3 async behavior.

**Recovery:** read the installed versions and their guides. Report `blocked` rather than guessing an API.

## No runnable environment

**Symptom:** the test command fails on missing dependencies or a browser.

**Recovery:** report `blocked` with the exact missing command or dependency, and what was reviewed statically. Do not claim a test passed without running it.

## Reporting a block

Report `blocked` when there is no runnable environment, time or network is non-deterministic, or the behavior is only observable in a real browser, device or hydration environment. State what was attempted and the smallest next step.
