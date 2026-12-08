# E2E versus component testing in Cypress

Cypress runs two testing types in the same app. They answer different questions and are configured separately.

## End-to-end testing

The test visits the running application (`cy.visit`) and drives it through the browser, exercising routing, the app shell, cookies, redirects, cross-origin flows and whatever backend `baseUrl` points at.

Use E2E when the risk lives in the wiring:

- a critical user journey (sign-up, checkout, login, permissions);
- cross-page navigation and URL/redirect behaviour;
- real cookies, sessions and third-party redirects (`cy.origin` for cross-origin);
- server/client contract on the critical path.

Costs: slower, more environment-dependent, and prone to flake from real network and shared data. Keep E2E few and high-value; stub edge cases and leave one real happy path.

Configuration: `e2e` block, `baseUrl`, `supportFile` `e2e`, `specPattern` under `cypress/e2e`.

## Component testing

The test mounts one component (`cy.mount`) in a real browser through a dev server, without the full app or backend.

Use component testing when the risk is inside a component:

- rendering across props/state variants;
- event handlers and emitted events;
- loading, empty, error and disabled UI;
- styling/layout assumptions that need a real DOM.

Costs: needs a `devServer` (Vite, webpack, or a framework preset), a `component` support file and `indexHtmlFile`. It is isolated from routing and backend, so it cannot prove a journey. It is still a browser test, not jsdom.

Configuration: `component` block, `devServer`, `supportFile` `component`, `specPattern` (default `**/*.cy.{js,jsx,ts,tsx}`).

## Choosing

| Question | E2E | Component |
|---|---|---|
| Does it span pages or require real auth/cookies? | yes | no |
| Is the failure inside one component's states? | no | yes |
| Is the backend part of the contract under test? | yes | no |
| Do you need a fast inner loop with hot reload? | no | yes |
| Is the risk a visual/state matrix? | poor | good |

Both can exist. A common split: component tests for UI state and error branches, a handful of E2E tests for the critical journeys, and unit tests for rules.

## Isolation differences

- E2E honours `testIsolation` (default `true`): Cypress resets the browser context before each test by visiting `about:blank` and clearing cookies, `localStorage` and `sessionStorage` for all domains. IndexedDB is *not* cleared; delete it yourself if the app uses it.
- Component testing does not support changing `testIsolation`; Cypress always unmounts the component and clears cookies and web storage before each test.

Do not disable isolation to make tests faster unless each test still passes with `.only()`. State that verification when you do.
