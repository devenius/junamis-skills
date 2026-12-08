# Network stubbing, intercepts and fixtures

## `cy.intercept`

```
cy.intercept('GET', '/api/users', { fixture: 'users.json' }).as('getUsers')
cy.intercept('POST', '/api/orders', (req) => {
  req.reply((res) => {
    res.body.status = 'pending'   // modify the real response
  })
}).as('createOrder')
```

- The first argument is a method (optional), URL glob/regex, or a route matcher object; the second is a static response or a handler receiving `req`.
- Register intercepts **before** the action that triggers the request.
- `req.reply(...)` stubs; `req.continue(...)` lets the request go to the server (optionally modifying it); `req.alias = 'name'` can alias dynamically.
- Routes and stubs reset between tests. Do not rely on a previous test's intercept.

## Waiting and asserting

```
cy.wait('@getUsers').its('response.statusCode').should('eq', 200)
cy.get('@getUsers').its('request.body').should('deep.include', { page: 2 })
```

`cy.wait('@alias')` yields the interception object with `request` and `response`. It both waits and gives a precise failure: a missing request is distinguished from a bad DOM assertion. Wait before asserting on the UI the response drives.

## Stub or hit the server?

- **Stub** for the vast majority of tests: fast, controllable, no seeding. Good for JSON APIs and edge cases (errors, empty, slow).
- **Real** for a few critical journeys: proves the client/server contract and catches serialization/wiring bugs. Requires seeded data and is slower.
- Mix: one real happy path per critical feature, stubbed edge cases.

Over-stubbing gives green tests over a broken integration. Keep at least one real path and state which is which.

## Fixtures

```
cy.fixture('users.json').then((users) => { ... })
cy.intercept('GET', '/api/users', { fixture: 'users.json' })
```

Fixtures live in `cypress/fixtures` (configurable, `false` to disable). Keep them minimal and shaped like the real response; capture from a real call rather than inventing fields. Do not put secrets or personal data in fixtures.

## GraphQL

Match on the operation in the POST body inside a handler, set `req.alias` per operation, then `cy.wait('@gqlGetUser')`. A single endpoint serves many operations, so a URL-only alias is ambiguous.

## Sessions

```
Cypress.Commands.add('login', (user) => {
  cy.session(user, () => {
    cy.request('POST', '/api/login', user).its('body.token').as('token')
    cy.visit('/login')
    cy.get('input[name=email]').type(user.email)
    cy.get('input[name=password]').type(user.password, { log: false })
    cy.get('button[type=submit]').click()
  }, {
    validate: () => { cy.getCookie('session').should('exist') },
  })
})
```

`cy.session(id, setup, options)` caches cookies, `localStorage` and `sessionStorage` and restores them before each test, skipping repeated UI login. It does not cache IndexedDB. Always provide a `validate` that proves the session is usable, and use an isolated environment.

## Other network notes

- `cy.request` calls an endpoint from the test (not the app); useful for seeding and API assertions.
- `cy.server`/`cy.route` are legacy; use `cy.intercept`.
- WebSocket frames are not stubbable through `cy.intercept`; stub the app callback or control messages server-side.
