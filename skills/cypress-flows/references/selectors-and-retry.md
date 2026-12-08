# Selectors, retry-ability and stable queries

## Selector strategy

Prefer, roughly in order:

1. A dedicated test attribute: `data-cy`, `data-test`, `data-testid`. Stable across styling and refactors, explicit intent. Confirm the app uses one before writing it.
2. Accessible queries by role/text where the app exposes them (`cy.getByRole` in newer Cypress, or `cy.contains` with a scoped container). Closest to the user.
3. Semantic selectors (`form[name="checkout"]`).
4. Avoid: styling classes, tag chains (`div > ul > li:nth-child(2)`), and auto-generated IDs.

If the app has no test attribute, propose adding one to the component rather than encoding fragile structure in the spec.

## Why retry-ability exists

Modern UIs render asynchronously. `cy.get(sel).should(assert)` re-runs the query and assertion until they pass or the timeout (default 4000 ms, `defaultCommandTimeout`) expires. This replaces sleeps.

- Only queries and assertions retry; actions do not.
- Multiple assertions retry from the top until each in turn passes.
- A mid-chain `.should()` is a retry boundary: later queries retry from the locked subject, not from the start. If the page re-renders, that subject can detach. Split the chain or use `.should(cb)`.
- Override the timeout per command (`{ timeout: 10000 }`) rather than globally; do not raise it to hide a race.

## Common anti-patterns

```
cy.wait(2000)                         // fixed sleep
cy.get('.btn').click().should(...)     // assert after action on same chain
cy.get('.x').then(($x) => expect($x.text()).to.eq('y')) // one-shot
```

Replace with:

```
cy.get('[data-cy="btn"]').click()
cy.get('[data-cy="result"]').should('have.text', 'y')
```

## Waiting for values

If the value is computed after a delay, retry the whole computation with `.should(cb)`:

```
cy.get('[data-cy="total"]').should(($el) => {
  expect(Number($el.text())).to.be.greaterThan(0)
})
```

`invoke('text').then(parseFloat).should(...)` does not work: `then` breaks the retry chain.

## Disabling retry

`cy.get(sel, { timeout: 0 }).should('not.exist')` checks synchronously. Use it only when the absence must hold immediately, for example right after server-side render, and say why.

## Aliases and stability

- Alias an element once and reference `@alias` for later steps when the element is stable.
- Alias intercepts and stubs; assert on them with `cy.get('@alias').should(...)` so the assertion retries.

## Actionability

Cypress waits for an element to be visible, stable (not animating), enabled, and not covered before acting. `waitForAnimations`, `animationDistanceThreshold` and `scrollBehavior` are configurable. If a click misses because the element moved, fix the animation or assert the stable state rather than forcing the click.
