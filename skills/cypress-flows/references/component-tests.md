# Cypress component tests

Component testing mounts one component in a real browser through a dev server. It is not jsdom and not the full app.

## Setup requirements

- `component` block in `cypress.config.*` with a `devServer` (`{ framework, bundler }` or a custom function).
- A component support file (default `cypress/support/component.{js,jsx,ts,tsx}`).
- An `indexHtmlFile` (default `cypress/support/component-index.html`) for global styles, fonts and scripts.
- A mount package for the framework, for example `cypress/react` (React), `cypress/vue`, `cypress/angular` or `cypress/svelte`. `cy.mount` is provided by that package, not by core Cypress.

## Writing a component test

```
import { mount } from 'cypress/react'
import { Button } from './Button'

it('shows a pending state while saving', () => {
  const onClick = cy.stub().as('save')
  cy.mount(<Button pending onClick={onClick} />)
  cy.get('[data-cy="button"]').should('be.disabled').and('contain', 'Saving…')
  cy.get('@save').should('not.have.been.called')
})
```

- `cy.mount` renders; subsequent commands query and act in the browser.
- Assert visible state and emitted events. For stubs, alias and assert with retry-ability.
- Use `cy.getByRole` or accessible queries where available.
- Style: load global CSS through `indexHtmlFile`; otherwise the component may look wrong for reasons unrelated to its logic.

## Isolation

Component testing does not support the `testIsolation` option. Cypress always unmounts the component and clears cookies, `localStorage` and `sessionStorage` before each test. Reset module-level or store state yourself if the component depends on it.

## When to use it

Good for:

- prop/state matrices (loading, empty, error, disabled);
- event and callback contracts;
- rendering logic that needs a real DOM (focus, visibility, keyboard).

Not for:

- routing, redirects, cross-page flows (use E2E);
- real backend integration (use E2E or an integration runner);
- pure functions (use a unit runner);
- visual regression without a baseline strategy (see `testing-visual`).

## Component versus unit versus E2E

- **Unit (Jest/Vitest + Testing Library):** fast, jsdom, no real layout. Good for most component logic.
- **Component (Cypress):** real browser, real CSS/layout, dev server. Use when jsdom lies about visibility, focus or styling.
- **E2E (Cypress):** full app, routing, backend.

Do not default to component testing just because it is available; state why the browser matters for this component.
