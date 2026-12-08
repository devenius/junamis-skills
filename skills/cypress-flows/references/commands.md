# Cypress commands, custom commands and queries

## The command queue

Cypress commands are enqueued and run asynchronously. Each yields a subject to the next link.

- **Queries** retry: `cy.get`, `cy.find`, `cy.contains`, `cy.eq`, `cy.first`, `cy.closest`, `cy.children`, `cy.parent`, and assertion commands (`should`, `and`).
- **Actions** run once after actionability checks: `click`, `type`, `select`, `check`, `trigger`, `submit`, `clear`, `focus`, `blur`.
- **Other commands** execute once and may yield a value: `visit`, `request`, `intercept`, `wait`, `fixture`, `task`, `invoke`, `its`, `then`, `wrap`.

Only queries retry. An action's preceding queries retry until the action is actionable, but the action itself is not repeated, and nothing before it re-runs afterwards.

## Writing chains

- Put actions at the end of a chain. After an action, start a fresh `cy.get`.
- Prefer assertions that express the outcome: `.should('be.visible')`, `.should('have.text', ...)`, `.should('have.length', 2)`.
- Use `.should(callback)` when several assertions must retry against a freshly queried subject.
- Avoid `.then()` for assertions that should retry; `.then()` runs once.
- Use `cy.within` to scope queries to a container.
- Use aliases (`cy.as`) to reference a subject later, and to name intercepts and stubs.

## Aliases

```
cy.get('[data-cy="submit"]').as('submit')
cy.get('@submit').click()
cy.get('@submit').should('be.disabled')
```

Aliases also capture intercepts (`cy.intercept(...).as('req')`) and stubs (`cy.stub().as('onSave')`). Aliased intercepts can be waited on with `cy.wait('@req')` and asserted with retry-ability.

## Custom commands

```
Cypress.Commands.add('login', (user) => { ... })            // parent
Cypress.Commands.add('console', { prevSubject: true }, (subject, method) => { ... }) // child
Cypress.Commands.add('dismiss', { prevSubject: 'optional' }, (subject) => { ... })     // dual
Cypress.Commands.overwrite('visit', (originalFn, url, options) => originalFn(url, options))
```

- `prevSubject`: `false` (default, parent), `true` (child), `'optional'` (dual), or a type such as `'element'`, `'document'`, `'window'` (or an array of types) for validation.
- Register in `cypress/support/commands.ts`, imported by the support file.
- With `sideEffects: false` in `package.json`, a bare import of a command file may be tree-shaken; export a `registerCommands()` function and call it instead.

## Custom queries

If a helper must retry (especially if it returns a DOM element for further chaining), implement it as a custom query with `Cypress.Commands.addQuery`, not a custom command. Queries integrate with retry-ability; commands do not automatically.

## Guidelines

- Do not create `cy.clickButton(sel)`-style wrappers around one command; use the command.
- Keep custom commands app-wide and composable. For one spec, a plain function is clearer.
- Few assertions inside a command; let the caller decide.
- Write TypeScript declarations in a `cypress.d.ts` (or support `.d.ts`) so editors know each command's signature.
