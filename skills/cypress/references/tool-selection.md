# Choosing Cypress, Playwright or a unit runner

No tool is universally better. Choose from the project's constraints and the evidence required.

## Cypress versus Playwright

Both drive real browsers. Differences that usually decide it:

| Concern | Cypress | Playwright |
|---|---|---|
| Primary language | JavaScript/TypeScript | TS/JS, Python, Java, .NET |
| Browser engines | Chrome, Chromium, Edge, Firefox, WebKit | Chromium, Firefox, WebKit |
| Architecture | Runs inside the browser event loop | Drives the browser over a protocol from outside |
| Multi-tab / multi-origin | `cy.origin`, limited multi-tab | First-class multiple pages, contexts, origins |
| Parallelization | Cypress Cloud orchestrates `--parallel` (needs `--record`) | Built-in `--shard` / workers without a paid service |
| Component testing | Dev-server based, framework presets | Experimental-style component testing per framework |
| Debugging | Interactive runner, time travel, Command Log | Trace viewer, UI mode, codegen |
| Network control | `cy.intercept` with aliases and `cy.wait('@alias')` | `page.route`, `waitForResponse` |
| Community/ecosystem | Strong JS/TS frontend community | Broad, polyglot, fast-growing |

Choose Cypress when the team is JS/TS, wants the interactive runner and Command Log, values ergonomic `cy.intercept`, or wants component and E2E tests in one app. Choose Playwright when you need genuine multi-engine coverage including WebKit, multiple tabs/origins/contexts, non-JS test languages, or free sharded CI.

Do not run both for the same suite without a reason. If migrating, keep the old suite until the new one proves the same journeys.

## Cypress versus Jest/Vitest

- Rules, reducers, parsers, pure logic → Jest/Vitest (`jest`, `vitest`). Fast, no browser.
- One component's states → Cypress component testing *or* a DOM-environment unit test, depending on whether you need a real browser layout and events. jsdom does not do layout.
- A full journey → Cypress E2E.

Do not use Cypress to unit-test a pure function; the browser and app boot cost buys nothing.

## Cypress versus generic testing strategy

`testing` and `testing-end-to-end` decide *what* evidence is needed and at which level. Cypress is one instrument for that decision. If the request is "how much E2E should we have", answer at the strategy level first and only then name Cypress.

## Recording the choice

State the constraint that decided it (engine coverage, language, CI budget, component needs), the alternative rejected, and what would change the decision. A tool choice without a stated constraint is a preference, not an engineering decision.
