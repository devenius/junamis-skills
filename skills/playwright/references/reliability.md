# Reliability: why Playwright suites flake and how to think about it

A flaky test is a test that does not produce the same result for the same code. Playwright removes many causes by design, but it cannot remove product races, shared data or a wrong assertion. Diagnose with evidence, not by adding retries.

## The waiting model in one page

Playwright **auto-waits** before actions until the element is actionable: visible, stable (not animating), enabled, editable where relevant, receives events, and (in 1.65+) not `inert`. It also retries **web-first assertions** such as `expect(locator).toBeVisible()` or `toHaveText()` until they pass or time out.

It does **not** wait for:

- your application to finish loading data;
- a business rule to take effect;
- an animation to end (only stability of the target);
- a network request unless you assert on it.

So the reliable pattern is: perform the action, then assert the user-visible outcome with a retrying assertion. Fixed sleeps and `waitForTimeout` hide races instead of resolving them.

## Isolation

- Fresh context per test is the default; leaking state usually means a shared context, a worker-scoped mutable account or shared database rows.
- Parallelism exposes collisions that serial runs hide. Run with the CI worker count before trusting a suite.
- Auth state is state: expiry and shared accounts are common flake sources.

## Network determinism

- Stub only the dependency that is **not** under test.
- Set up `page.route` before the action that triggers the request.
- Prefer a precise URL predicate over a broad glob; a `waitForResponse` on a shared URL can resolve on the wrong response.
- Clean up routes per test; context isolation normally does this, but worker-scoped contexts do not.
- HAR replay is useful for third parties but goes stale and can capture secrets.

## Evidence before action

Capture a trace on failure (or first retry), then read:

1. the last successful step and the failing step;
2. the DOM at the failing step;
3. the network log around it;
4. console and page errors;
5. whether the app was still working or the test was already wrong.

A trace's final screenshot alone rarely explains the failure.

## Flake taxonomy

| Category | Typical signature | Fix layer |
|---|---|---|
| Product race | Failure after a state change; DOM shows stale UI | Report product bug with trace |
| Test race | Wrong wait, wrong assertion | `playwright-flows` |
| Shared state/data collision | Passes alone, fails in parallel | `playwright-setup` / `testing-test-data` |
| Auth expiry | Redirect to login mid-test | `playwright-setup` |
| Environment/network | CI only, dependency slow or unreachable | Ops / `observability` |
| Third party | External redirect or sandbox intermittently down | Isolate or accept with policy |
| Animation | Click intercepted by moving element | Flow fix, not longer timeout |
| Time/timezone | Fails near midnight or in another locale | Freeze clock, pin zone |
| Resource exhaustion | Browser crash, OOM, "target closed" | Worker count, memory, sharding |
| Infrastructure | Runner or browser binary mismatch | CI image and versions |

## Rules

- A flaky pass is a defect, not a success.
- More workers can reduce reliability when the app or database is the bottleneck.
- Do not quarantine without an owner, issue and expiry.
- Do not claim stability from one green rerun; use repeat runs and history.

Details live in `playwright-operations` (evidence and policy), `playwright-flows` (waits and locators) and `playwright-setup` (isolation and auth).
