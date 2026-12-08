---
name: cypress-flows
description: "Author and debug Cypress tests: chain commands correctly, write custom commands and queries, choose stable selectors, rely on retry-ability instead of sleeps, stub and assert network traffic with cy.intercept and fixtures, reuse login state with cy.session, and mount components. Use when writing Cypress specs, fixing flaky command chains, or adding intercepts, fixtures or sessions. Does not cover CI, artifacts or Jest."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cypress
  category: testing-quality
  kind: capability
---

# Cypress flows

A Cypress test is a queue of commands, not a sequence of synchronous statements. Most flake comes from forgetting that: only *queries* retry, actions run once, and anything captured in a `.then()` goes stale when the DOM re-renders. Write chains that assert the outcome, and let retry-ability do the waiting.

## Purpose and activation

Activate when the task is to:

- write or review a Cypress spec's command chain;
- add or refactor a custom command, custom query or overwrite;
- choose and stabilise selectors for an app under test;
- stub, spy on or assert network requests with `cy.intercept`, aliases and fixtures;
- cache authentication with `cy.session`;
- write component tests with `cy.mount`;
- explain why a Cypress test passes alone but fails together, or waits forever.

Outcome: a spec with honest assertions, stable selectors, controlled network and independent tests, plus a focused run command.

## When not to use

- The task is CI, parallelization, videos/screenshots, retries or quarantine: use `cypress-operations`.
- The task is initial setup, testing-type choice or Cypress-versus-Playwright: use `cypress`.
- The behaviour under test is a pure function: use a unit runner such as `jest` or `vitest`.
- The journey strategy is undecided: use `testing-end-to-end` first.
- The problem is app-specific markup, accessibility or layout: use the `frontend*` skills.
- The request is to test a non-browser API: `cy.request` may help, but API-level design belongs to `testing-integration` or the backend skills.

## Project discovery

1. **Version and config.** Cypress major (16.x current, 16.5.0 checked 2026-12-08), `cypress.config.*`, module system, and the `e2e`/`component` blocks actually in use.
2. **Support layer.** `cypress/support/e2e.ts` / `component.ts`, registered custom commands, global hooks, and TypeScript declarations for them.
3. **Selector convention.** Does the app expose `data-cy`/`data-testid`, roles, or only classes? Read components before inventing a selector.
4. **Network model.** Real backend, MSW, service worker, or already-stubbed? What does `baseUrl` point at?
5. **Auth.** How login works and whether `cy.session` is already used.
6. **Test layout.** Existing specs, helpers and fixtures to reuse.
7. **Commands that work.** The focused and full run commands, and the browser.

Do not assume a `data-cy` attribute exists because it is the documented convention; check the app.

## Workflow

1. **State the behaviour.** One sentence: given …, when …, then the user sees …. If it needs two subjects, split it.
2. **Pick the subject and the oracle.** Assert the visible result (text, URL, row, status) and, where it is the contract, the request.
3. **Choose a stable selector.** Prefer user-facing queries or a dedicated `data-*` test attribute; avoid classes, tag chains and nth-child. See `references/selectors-and-retry.md`.
4. **Control the network.** Intercept the endpoints the test depends on, alias them, and `cy.wait('@alias')` before asserting on their effects. Use fixtures for large payloads. See `references/network-and-fixtures.md`.
5. **Write the chain.** Queries and assertions together; actions at the end of a chain; no `cy.wait(ms)`.
6. **Handle state.** Log in once per test with `cy.session`; seed data through `cy.request` or a task, not repeated UI.
7. **Isolate.** Each test owns its data and does not depend on the previous test's side effects.
8. **Prove it can fail.** Break the app or the stub and confirm the test fails for the intended reason, then restore.
9. **Run.** Focused spec, then the folder, then the CI-shaped command. Record browser and what was skipped.

### Command queue essentials

- `cy.get`, `.find`, `.contains`, `.eq`, `.should` are queries/assertions and retry together.
- `.click`, `.type`, `.select`, `.trigger` are actions: they wait for actionability, execute once, and are not retried.
- A `.should()` in the middle of a chain is a retry boundary: later queries retry from the locked-in subject, which may be detached after a re-render.
- Split the chain after an action or a mid-chain assertion instead of chaining more actions onto it.
- `.then()` does not retry. Use `.should(callback)` when the whole chain must re-run.

### A worked chain

Unstable, because the assertion is one-shot and the subject can go stale:

```
cy.get('.row').first().click()
cy.get('.modal').then(($m) => expect($m).to.be.visible)
```

Stable, because the query and assertion retry together and the action ends its chain:

```
cy.get('[data-cy="row"]').first().click()
cy.get('[data-cy="modal"]').should('be.visible')
```

When a request drives the change, alias the intercept and wait for it before asserting on the result:

```
cy.intercept('GET', '/api/orders').as('orders')
cy.visit('/orders')
cy.wait('@orders').its('response.statusCode').should('eq', 200)
cy.get('[data-cy="order"]').should('have.length.at.least', 1)
```

### Custom commands versus functions

Use a custom command only for behaviour shared across specs (login, seeding, app-wide helpers). For logic used in one spec, write a plain function. Keep commands composable, with few assertions; let the caller assert. Register commands in the support file, and add TypeScript declarations so editors know the signature.

### Component tests

`cy.mount` comes from the framework's mount package, not core Cypress. Component testing has its own support file and `indexHtmlFile`, and it always resets the browser context before each test. Use it for props/state/event matrices; use E2E for routing and backend integration.

## Correctness, security and operations

**Correctness.** Assert outcomes, not private calls. Alias stubs and assert on them with retry-able `cy.get('@alias').should(...)`, not inside a one-shot `.then()`. Keep one subject per chain. Beware `cy.contains` matching multiple elements: scope it.

**Security.** Never type real credentials into committed specs; use environment variables or `cypress.env.json` kept out of version control. Mask sensitive `type` calls. Login helpers hit an isolated environment. Do not disable TLS verification or auth to force green.

**Operations.** Intercepts are cleared between tests; do not rely on a route from a previous test. Fixtures are static data, not a database. Record the runtime impact of extra intercepts and UI logins, and prefer programmatic setup.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Fixed wait | `cy.wait(1000)` in the spec | Replace with an aliased intercept or a retrying assertion |
| Stale subject | "subject is no longer attached to the DOM" | Split the chain; re-query after the action |
| Intercept too late | `cy.wait('@x')` times out | Register `cy.intercept` before the action that triggers the request |
| Unmatched route | Request goes to the real server | Check method + URL glob; log `req.url` |
| Fixture mismatch | Stub shape differs from the server | Capture a real response and keep it minimal |
| Leaked login | Repeated UI login per test | Use `cy.session` with a validation check |
| Shared data | Passes together, fails alone | Per-test seed and cleanup; `.only()` to prove |
| Shadow DOM miss | Element exists but not found | Configure `includeShadowDom` or `cy.shadow`/`.find` appropriately |
| Over-broad `contains` | Intermittent wrong element | Scope with `within` or a specific selector |

When the app, backend or browser is unavailable, report what you could not run rather than describing an expected result.

## Verification and completion criteria

- `npx cypress run --spec "cypress/e2e/<file>.cy.ts" --browser <b>` for the focused spec.
- The affected folder, then the CI command with the same config and browser.
- Component command for `cy.mount` specs.
- A deliberate break observed to fail the intended assertion, then restored.
- Independence check: the spec passes with `.only()` and in the full suite.

Complete when:

- each test asserts an observable outcome with an oracle that can fail;
- selectors are stable and justified;
- network dependencies are intercepted or deliberately real, and waits are alias-based;
- auth and data setup are isolated and reusable;
- the chain has no one-shot `.then()` assertions that should retry;
- the run command, browser and unrun checks are reported.

## Related first-party skills

- `cypress` (family) — setup, testing-type choice and tool selection.
- `cypress-operations` (sibling) — CI, parallelization, artifacts and flake handling.
- `testing-end-to-end` / `testing` — journey selection and level design.
- `frontend` and component skills — selectors, accessibility and component behaviour.
- `playwright-flows` (peer) — analogous authoring concepts in Playwright when comparing tools.
- `jest-tests` / `vitest-tests` — unit-level mechanics for logic that does not need a browser.

## External recommendations

None. No verified Cypress entry exists in `catalog/external-skills.yaml`. Use the official Cypress docs for the installed major and the framework's component-testing guide. First-party fallback: this skill plus `cypress`.

## Sources

- Cypress, *Retry-ability* (opened 2026-12-08; Cypress 16.5.0): https://docs.cypress.io/app/core-concepts/retry-ability
- Cypress, *Intercepting network requests* (opened 2026-12-08): https://docs.cypress.io/app/guides/network-requests
- Cypress, *Custom Commands* (opened 2026-12-08): https://docs.cypress.io/api/cypress-api/custom-commands
- Cypress, *Test Isolation* (opened 2026-12-08): https://docs.cypress.io/app/core-concepts/test-isolation
- Cypress, *Configuration* (opened 2026-12-08): https://docs.cypress.io/app/references/configuration
- Cypress, *Changelog* (16.5.0, 2026-12-01): https://docs.cypress.io/app/references/changelog

Version note: Cypress majors change defaults and interception behaviour. Confirm against the installed major.

## Reference map

- `references/commands.md` — command queue, custom commands and queries, overwrites, TypeScript declarations. Load when writing chains or shared commands.
- `references/selectors-and-retry.md` — selector strategy, retry boundaries, aliases and `then` pitfalls. Load when a test is flaky or an element is unstable.
- `references/network-and-fixtures.md` — `cy.intercept`, aliases, fixtures, stubbing versus real responses. Load when controlling or asserting requests.
- `references/component-tests.md` — `cy.mount`, framework mount packages, component support files and when not to mount. Load for component testing.
- `references/sources.md` — verified versions, opened pages and claim map. Load when a claim depends on version or date.
