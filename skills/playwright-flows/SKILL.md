---
name: playwright-flows
description: "Write reliable Playwright test bodies: choose user-facing locators, resolve strict-mode ambiguity by scoping, rely on auto-waiting and web-first assertions, poll only when needed, control network dependencies deliberately, and handle storage state, multiple contexts or tabs, uploads and visual comparisons. Use when a locator is unstable, a click times out on a visible element, a fixed sleep must be replaced, or an endpoint needs stubbing. Does not own harness configuration, auth design or CI/trace operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: playwright
  category: testing-quality
  kind: capability
---

# Playwright flows: locators, waiting and network control

A browser test is a sequence of user actions and assertions. Its reliability comes from three choices: locate the way a user would, assert the outcome with a retrying assertion instead of sleeping, and control only the nondeterminism that is not the subject of the test. Most flaky specs violate one of these.

## Purpose and activation

Activate when the task is to:

- write or repair the body of a Playwright test;
- choose among role, label, text, placeholder and test-id locators;
- fix a strict-mode violation or a click that times out on a "visible" element;
- replace `waitForTimeout` or a manual retry loop with a reliable wait;
- assert a state transition, an error, or a disabled/denied path;
- intercept, fulfill, abort or replay network requests;
- set up data or auth through an API request context;
- work with storage state across contexts, popups, tabs or frames;
- upload files, handle downloads, dialogs or a time-dependent UI;
- add a screenshot comparison to an existing flow.

Outcome: a flow whose locators express user semantics, whose assertions retry on the real outcome, whose stubs are honest and scoped, and whose failure message identifies the step.

## When not to use

- Projects, browser matrix, fixtures, auth-state design, `baseURL`, workers: use `playwright-setup`.
- Trace capture, sharding, retries, reporters, flake classification: use `playwright-operations`.
- Which journey is worth automating, or how to design its state: use `testing-end-to-end`.
- Screenshot baseline policy, responsive matrix or WCAG criteria: use `testing-visual` / `frontend-accessibility`.
- The backend contract must be real: use `testing-integration` instead of stubbing it.
- Scraping text with no assertion, or real database/broker provisioning: not this capability; use `testing-integration` for the latter.

## Project discovery

Record before writing steps:

1. **Runner and version.** `@playwright/test` versus library; `npx playwright --version`; binding. Locator and assertion APIs differ by major.
2. **Page under test.** Framework, routing, hydration behavior, loading states, accessible roles and labels, existing `data-testid` conventions.
3. **Existing helpers and history.** Page objects, fixtures, login helpers, existing waits, known flaky steps and open bugs.
4. **Data and APIs.** Endpoints for setup, test-only factories, seeded users, feature flags.
5. **Network dependencies.** Third parties, slow endpoints, polling, WebSockets, what must stay real.
6. **Acceptance.** The user-visible outcome and the data change that prove success.

Do not assume a UI framework or a test-id convention.

## Workflow

1. **Define the outcome.** State the visible result and the persisted change that prove success. Choose assertions before writing actions.
2. **Choose locators.** Start from role plus accessible name; scope to the smallest container; add a test id only when semantics are genuinely ambiguous or unstable.
3. **Write the happy path.** User actions with auto-waiting, a web-first assertion at each state transition. No sleeps.
4. **Control the nondeterminism that is not under test.** Stub third parties and slow, unrelated endpoints; create data through the API; freeze the clock when the UI depends on time.
5. **Prove the failure path.** Force validation, network failure or permission denial and confirm the assertion fails for the expected reason.
6. **Check flake sensitivity.** Run repeatedly and with parallel workers; inspect whether the wait or locator is wrong before adding retries.
7. **Report.** Locators chosen, waits and stubs, outcome asserted, command, and any dependency left real.

## Locator strategy

| Priority | Locator | Use for | Avoid when |
|---|---|---|---|
| 1 | `getByRole(role, { name })` | Buttons, links, headings, fields, dialogs, rows | Duplicate accessible names without a scope |
| 2 | `getByLabel` | Form controls with a real label | Label text changes with i18n |
| 3 | `getByPlaceholder` | Unlabeled inputs | Placeholder is decorative |
| 4 | `getByText` | Non-interactive content | Copy is dynamic or shared |
| 5 | `getByTestId` | Domain control with no stable semantics | Used as the default for everything |
| Never | CSS path, tag chain, `nth-child`, generated class | — | Any user-visible element |

If `getByRole` cannot find a control, the accessibility tree may be wrong. Fix the UI or report it before falling back to a test id.

### Strictness and scoping

A locator in an action or assertion must resolve to exactly one element. Disambiguate with:

- a more specific accessible name, or `locator.filter({ hasText, has, hasNot, hasNotText })`;
- chaining from a container: `page.getByRole('row', { name: /Order 42/ }).getByRole('button', { name: 'Refund' })`;
- `locator.nth(i)` only when order is a real contract; `locator.within(parent)` (newer versions) or `parent.locator(child)` to combine existing locators.

`first()` is not a fix. It hides the ambiguity that will return when the page changes.

## Auto-waiting and assertions

Before acting, Playwright waits for the element to be attached, visible, stable, enabled, editable where relevant, receiving events, and (1.65+) not `inert`. It does **not** wait for application data, business rules, animation completion or a specific network response.

Use **web-first assertions** that retry:

```ts
await expect(page.getByRole('status')).toHaveText('Saved');
await expect(page.getByRole('row')).toHaveCount(3);
await expect(page.getByRole('button', { name: 'Pay' })).toBeEnabled();
```

Generic assertions on a value read once do not retry: `expect(await locator.textContent()).toBe('Saved')` can pass on stale state, while `expect(locator).toHaveText('Saved')` retries.

Escalate only when needed: `expect.poll(async () => …)` for a non-locator value, and `await expect(async () => { … }).toPass()` for a multi-step condition. Always bound them; never poll forever.

For navigation, prefer asserting the destination (`await expect(page).toHaveURL(...)`) or the resulting UI over `waitForLoadState`. If you must wait for a response, set the promise up before the triggering action:

```ts
const response = page.waitForResponse(r => r.url().endsWith('/api/cart') && r.ok());
await page.getByRole('button', { name: 'Apply' }).click();
await response;
await expect(page.getByTestId('total')).toHaveText('$18.00');
```

A broad `waitForResponse` predicate can resolve on the wrong request.

## Network control

```ts
await page.route('**/api/shipping-rate', async route => {
  await route.fulfill({ status: 200, json: { cents: 500 } });
});

await page.route('**/analytics/**', route => route.abort());
```

- Set routes before the action that triggers the request; match on method and a precise URL, not a broad glob.
- `fulfill`, `abort`, `continue`, `fallback` and response mutation each have a purpose; know which you need.
- Clean up routes per test; context isolation does this, worker-scoped contexts do not.
- Stub a dependency only when it is not the subject. Mocking the payment authorization to make a test pass removes the risk under test.
- HAR replay (`routeFromHAR`) suits third parties; note staleness, captured secrets and version drift.
- For API-assisted setup, the `request` fixture (or `APIRequestContext`) can create data and authenticate; in the test runner it shares cookie storage with the browser context. The tradeoff: faster, more stable setup that bypasses UI behavior you may need to test.

## Storage state, contexts and tabs

- Consume state by setting `storageState` on a context or project (design belongs to `playwright-setup`).
- Multi-context: `const ctx = await browser.newContext({ storageState })`, then `ctx.newPage()`; useful for two users or an admin plus a member. Close it explicitly.
- Multi-tab/popup: set up `page.waitForEvent('popup')` or `context.waitForEvent('page')` before the action, then assert on the new page.
- Iframes: `page.frameLocator('iframe[name="checkout"]').getByRole('button', { name: 'Pay' })`.

## Special interactions

| Task | API |
|---|---|
| Dialog | `page.on('dialog', d => d.accept())`; without a listener dialogs are auto-dismissed |
| Upload / download | `setInputFiles(path)` or `waitForEvent('filechooser')`; `waitForEvent('download')` then `saveAs(path)` |
| Popup / frame | `waitForEvent('popup')` or `context.waitForEvent('page')`; `frameLocator(...)` |
| Select / drag / hover / keyboard | `selectOption`, `dragTo`, `hover`, `press` |
| Time / visual | `page.clock` (install, set, fastForward; confirm API); `expect(page).toHaveScreenshot()` or `expect(locator).toHaveScreenshot()` |

Visual comparisons need stable data, fonts and animations; disable animations, mask volatile regions, and keep baselines per project. Criteria belong to `testing-visual`.

## Correctness, security and operability

**Correctness.** Assert the business outcome: the order total, the created record, the denial message. Use `test.step` to make failures readable. Verify the test fails when the flow breaks, not only that it passes.

**Security.** Do not log cookies, tokens or request headers. Do not bypass authorization to make a flow green; exercise the real gate and add a denial case. Use synthetic identities and sandbox payments. Never run destructive flows against shared or production environments.

**Accessibility and operability.** Preferring role and accessible name doubles as a light accessibility check; full keyboard and WCAG review belongs to `frontend-accessibility`. Keep one flow to one outcome, share setup, and attach evidence on failure.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| CSS/generated-class locator | Breaks on refactor | Role/name, scope |
| Broad locator matched several | Strict-mode error | Scope or distinct name, not `first()` |
| Fixed sleep | `waitForTimeout` in code | Web-first assertion |
| Wrong wait signal | `networkidle` on polling app; ambiguous response URL | Assert UI outcome; precise predicate |
| Non-retrying assertion | `expect(await locator.textContent())` | `expect(locator).toHaveText()` |
| Click before hydration | Assertion true from previous page | Assert a new state; wait for readiness |
| Route leak / over-stubbing | Later test sees stub, or test passes while backend is broken | Per-test routes; stub only unrelated dependencies |
| Spinner-only assertion | Passes while data missing | Assert the data |
| Secrets in logs | Tokens in output/artifacts | Redact; never print |
| Auth bypass | Gate never exercised | Real login plus denial case |

Stop and report a blocker when determinism requires an application change; propose the product fix instead of adding sleeps.

## Verification and completion criteria

- The spec passes in one project: `npx playwright test <spec> --project=<name>`.
- It fails when the asserted outcome is deliberately broken.
- It passes repeatedly and with several workers: `--repeat-each=5 --workers=4`.
- The failure message names the step and the element.
- Routes are scoped and cleaned up; no `waitForTimeout` remains.
- No secrets appear in logs, traces or screenshots.

Complete when locators express user semantics, assertions retry on the real outcome, stubs are honest and minimal, the error path is covered, and the command and result are recorded.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `playwright` | Broad request or unclear child | Family routing |
| `playwright-setup` | Harness, projects, auth state, isolation | Configuration |
| `playwright-operations` | Trace, CI, retries, flake classification | Evidence and operations |
| `testing-end-to-end` | Journey selection and state design | Strategy |
| `testing-visual` | Screenshot baselines, responsive, accessibility criteria | Visual standard |
| `frontend-accessibility` | Roles, labels, focus and keyboard behavior | Accessibility standard |
| `frontend` / `frontend-testing` | Application behavior or selector semantics | Application ownership |
| `testing-integration` | Backend behavior must be real | Service provisioning |
| `security` / `authentication-authorization` | Negative and authorization flows | Security model |

## External recommendations

None. Use the official Playwright locator, actionability, assertion and network documentation for the installed major. No selector helper library is assumed.

## Sources

- Playwright, *Locators* (checked 2026-12-08): https://playwright.dev/docs/locators
- Playwright, *Auto-waiting / actionability* (checked 2026-12-08): https://playwright.dev/docs/actionability
- Playwright, *Assertions* (checked 2026-12-08): https://playwright.dev/docs/test-assertions
- Playwright, *Network* (checked 2026-12-08): https://playwright.dev/docs/network
- Playwright, *Page API* (events, waits; checked 2026-12-08): https://playwright.dev/docs/api/class-page
- Playwright, *Clock* (checked 2026-12-08): https://playwright.dev/docs/clock
- Playwright, *Best practices* (checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Release notes* (1.65 behavior; checked 2026-12-08): https://playwright.dev/docs/release-notes
- `@playwright/test` 1.65.2, npm registry (checked 2026-12-08): https://registry.npmjs.org/@playwright/test/latest
- Node.js 26.14.0 LTS "Lithium", release index (checked 2026-12-08): https://nodejs.org/dist/index.json

Version caveat: locator, assertion and network APIs are added and changed across majors. Confirm availability in the installed version.

## Reference map

| File | Load when |
|---|---|
| [Locators](references/locators.md) | Hierarchy, strictness, scoping, i18n and duplicate-name pitfalls |
| [Waiting and assertions](references/waiting-assertions.md) | Actionability, web-first assertions, polling and navigation races |
| [Network and interactions](references/network-interactions.md) | Routing, HAR, API setup, contexts, tabs, frames, uploads, dialogs, clock |
| [Failure modes](references/failure-modes.md) | Race, ambiguity, stale state and over-stubbing diagnostics |
| [Sources](references/sources.md) | Checking a version, date or official claim before citing it |
