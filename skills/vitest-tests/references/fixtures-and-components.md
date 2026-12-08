# Fixtures, lifecycle and components

## Lifecycle

```ts
beforeAll / afterAll      // once per suite
beforeEach / afterEach    // per test
onTestFinished            // after the test, even on failure (cleanup)
```

Keep setup small and symmetric. A `beforeEach` that mutates a module-level object leaks into the next test unless it recreates it. Prefer per-test values over shared mutable state.

Mock cleanup belongs in the file unless the config is known:

```ts
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  cleanup()
})
```

## Fixtures with `test.extend`

```ts
import { test as base } from 'vitest'

type Fixtures = { db: Database; user: User }

const test = base.extend<Fixtures>({
  db: async ({}, use) => {
    const db = await createTestDb()
    await use(db)
    await db.close()        // teardown after use()
  },
  user: async ({ db }, use) => {
    const user = await db.users.create({ name: 'Ada' })
    await use(user)
  },
})
```

- Fixtures are lazy: they run only when a test requests them.
- Code before `use()` is setup; code after it is teardown.
- Fixtures can depend on other fixtures.
- Use a fixture instead of a `beforeEach` variable when the resource has a real teardown or is shared by only some tests.
- Fixture options (for example file scope) and typing details vary by major; check the installed `test.extend` API.

## Snapshots

```ts
expect(tree).toMatchSnapshot()
expect(value).toMatchInlineSnapshot()
await expect(html).toMatchFileSnapshot('./out/page.html')
```

- Use property matchers for volatile fields (`expect.any(String)`, `expect.any(Date)`) instead of deleting them from output.
- Update with `-u` only after reading the diff. In CI, Vitest does not write snapshots; mismatches, missing and obsolete snapshots fail the run.
- Do not snapshot a whole component tree when three fields are the contract. Large baselines get rubber-stamped.
- `toMatchFileSnapshot` needs a path you manage, not a `__snapshots__` path.

## Component tests

```ts
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

it('submits the form', async () => {
  const user = userEvent.setup()
  render(<Form onSubmit={onSubmit} />)
  await user.type(screen.getByLabelText(/email/i), 'a@example.com')
  await user.click(screen.getByRole('button', { name: /send/i }))
  expect(await screen.findByText(/sent/i)).toBeInTheDocument()
})
```

- Query by role, label or text the user can perceive; avoid CSS selectors and test IDs unless nothing else is stable.
- Prefer `user-event` over `fireEvent`: it models focus, typing and pointer sequences.
- Await interactions. Use async `findBy*` for post-interaction state.
- `act` warnings mean a state update happened outside the expected scope or an interaction was not awaited. Fix the cause; do not silence the warning.
- Confirm DOM cleanup runs. Auto-cleanup depends on the library and on whether `afterEach` is globally available; with `globals: false` you may need explicit `cleanup()`.

## Simulated DOM limits

jsdom and happy-dom do not lay out pages. `getBoundingClientRect` returns zeros, CSS media queries are limited, and visibility/focus behaviour is partial. Test roles, labels, text and event handlers there. Move layout, visual and real-navigation claims to browser mode or Playwright, and say so.

## Table-driven tests

```ts
test.each([
  { input: '1', expected: 1 },
  { input: '', expected: 0 },
])('parses $input', ({ input, expected }) => {
  expect(parse(input)).toBe(expected)
})
```

Name rows so a failure identifies the input. Use `expect.soft` when several independent assertions should all report.
