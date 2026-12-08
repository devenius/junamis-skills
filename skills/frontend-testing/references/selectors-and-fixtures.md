# Selectors, fixtures and test state

## When to load this reference

Load when writing locators, stubbing the network, creating users and records, handling auth through storage state, or making time, locale and randomness deterministic.

## Locator hierarchy

| Priority | Locator | Example shape | Use when |
|---|---|---|---|
| 1 | Role and accessible name | `getByRole("button", { name: "Save changes" })` | Any interactive element with a valid role |
| 2 | Label or text | `getByLabel("Work email")` | Form fields without a strong role name |
| 3 | Placeholder or visible text | `getByPlaceholder("Search")` | A stable, user-facing hint |
| 4 | Semantic attribute | `getByTestId("order-total")` | No stable accessible handle exists |
| Never | CSS chain, tag index, generated class | `.card > div:nth-child(2)` | Refactors and reorder break it |

Role queries exercise the accessibility tree. If a control cannot be found by role and name, fix the semantics before adding a test id. A test id is a contract that a handle exists for reasons the user cannot see; use it sparingly and name it by domain meaning, not appearance.

## Accessible-name pitfalls

| Pitfall | Symptom | Fix |
|---|---|---|
| Icon-only button | No accessible name | Add visible text or an `aria-label` that matches the action |
| Duplicate "Edit" buttons | Strict-mode violation or ambiguous locator | Scope to a row or region by its accessible name |
| Label not associated | `getByLabel` fails | Use `for`/`id` or wrap the control |
| Link styled as a button | Wrong role | Use a link for navigation, button for action |
| Hidden text included | Name differs from the visible label | Check the computed name, not the DOM text |
| Dynamic count in the name | Locator changes with data | Match a stable prefix or scope by region |
| Translated copy | Test breaks per locale | Run with a fixed locale and assert the translated name or use a test id |

Scope before matching:

```text
page.getByRole("dialog", { name: "Delete account" })
    .getByRole("button", { name: "Delete" });
```

Scoping reduces duplicates and documents the region. Do not chain CSS to compensate for a missing name.

## When a test id is justified

- A canvas, chart or virtualized list with no semantic handle.
- A control whose accessible name is generated from data and cannot be stable.
- A layout region that must be found without asserting content.
- A third-party widget boundary that cannot be changed.

Give the id a domain name (`order-summary`, `payment-status`), not a visual name (`left-box`, `blue-button`). Document the reason in the test or a comment.

## Network fixtures

Stub at the HTTP boundary so the app's own data client, cache and error handling still run.

| Concern | Practice |
|---|---|
| Tool | A request-level mock such as MSW; version and handlers in the repo |
| Scope | Handlers per test file or worker, reset between tests |
| Unhandled requests | Fail the test rather than hitting the network |
| Contract | Keep handler payloads close to the real schema; share types where possible |
| Errors | Explicit 4xx, 5xx, timeout and malformed-body handlers |
| Latency | Simulate only when testing loading states; do not slow every test |
| Auth | Return the same session shape as the real backend |
| Streaming | Model chunks only if the app depends on them |
| Cleanup | Restore handlers after each test |

Do not mock the app's own data-fetching hook. That hides cache, retry and invalidation behavior. If the network cannot be stubbed, use a dedicated test API.

## Test data

- Create through the narrowest seam: factory, test API, seed script or fixture.
- Include a run or worker identifier in emails, tenant slugs and business keys.
- Prefer per-run tenants or disposable environments over shared mutable records.
- Delete only what the run created, in dependency order.
- Do not depend on seeded ordering or auto-increment ids.
- Avoid real personal data, even in fixtures; generate synthetic values.
- Keep fixtures small and named for the scenario.

## Authentication state

| Approach | Use | Caveat |
|---|---|---|
| Programmatic login through the UI | Proving the login flow itself | Slow and duplicates auth coverage |
| API login plus storage state | Reusing a session for other tests | Storage format and expiry vary by runner |
| Seeded session or test-only login | Fast, deterministic setup | Must be disabled or protected outside test environments |
| One session per role | Role and tenant coverage | Do not reuse an admin session for a member path |

Store auth state outside version control, set an expiry, and refresh it when the session model changes. Never commit real tokens or cookies.

## Determinism

| Source | Control |
|---|---|
| Current time | Inject a clock or freeze time at the test boundary |
| Time zone | Set it in the runner config, not the host |
| Locale | Set it explicitly; assert translated text only in locale tests |
| Random ids | Seed the generator or assert by pattern |
| Animations | Disable or wait for a stable state; respect reduced motion |
| Fonts | Load the same fonts in CI as locally |
| Network | Stub or wait on a response condition, never a fixed sleep |
| Viewport | Set width, height and device scale per project |
| Storage | Clear between tests; avoid cross-test leakage |
| Feature flags | Set per run and record the value |

## Assertion style

- Assert the user-visible result and persisted effect.
- Use web-first assertions that retry until the condition or timeout.
- Avoid asserting implementation calls unless the call is the contract.
- Assert one outcome per test; split multi-flow tests by user outcome.
- For denial, assert the action is unavailable or rejected, not only that a message appeared.
- Keep error messages diagnostic: include the expected state and the observed state.

## Sources

- Playwright, *Locators* (checked 2026-12-08): https://playwright.dev/docs/locators
- Playwright, *Best practices* (checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Authentication* (checked 2026-12-08): https://playwright.dev/docs/auth
- Testing Library, *About queries* (living document, checked 2026-12-08): https://testing-library.com/docs/queries/about/
- W3C WAI, *Accessible Name and Description Computation* (checked 2026-12-08): https://www.w3.org/TR/accname-1.2/
