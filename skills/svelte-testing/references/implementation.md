# Svelte testing implementation guide

## When to load this reference

Load when choosing a test level, writing a render/provider template, building the async recipe, or unit-testing SvelteKit `load` and form actions.

## Test-level decision table

| Question | Level | Tool |
|---|---|---|
| Is it pure logic or a store transition? | Unit | Runner only |
| Does it need rendered markup, props, snippets or events? | Component | `@testing-library/svelte` |
| Does it involve `load`, a form action or a shared store with a component? | Feature integration | Testing Library + framework mocks |
| Does it only fail when server-rendered? | SSR/hydration smoke | `svelte/server` render + hydrate |
| Does it span pages or need a real browser? | E2E | Playwright (outside this skill) |

Prefer the lowest level that can fail for the right reason.

## Component render template

```js
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { writable } from 'svelte/store';
import Form from './Form.svelte';

function renderForm(overrides = {}) {
  const errors = writable({});
  const result = render(Form, {
    props: { errors, onSubmit: vi.fn(), ...overrides }
  });
  return { ...result, errors };
}

it('shows a validation error', async () => {
  const user = userEvent.setup();
  renderForm();
  await user.click(screen.getByRole('button', { name: /submit/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/required/i);
});
```

- Provide context through a harness component when `setContext` must run inside the component tree.
- Pass snippet props as functions that return markup when the component requires them.
- Reset module-level stores in `beforeEach` and destroy rendered components in `afterEach` if cleanup is not automatic.

## Async recipe

```js
import { tick } from 'svelte';
import { waitFor, screen } from '@testing-library/svelte';

await user.click(button);
await tick();                 // flush Svelte updates
expect(screen.getByText('Saved')).toBeInTheDocument();

await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
```

- `await tick()` flushes pending Svelte updates; it is not a substitute for waiting on async work.
- `findBy*` retries until the element appears or times out; `waitFor` retries an assertion.
- Fake timers for debounce:

```js
vi.useFakeTimers();
// trigger input
await vi.advanceTimersByTimeAsync(300);
expect(search).toHaveBeenCalledTimes(1);
vi.useRealTimers();
```

- Resume timers inside the same flush helper the framework uses; never sleep.

## SvelteKit unit harness (without owning SvelteKit)

```js
// load function
const event = {
  params: { id: '42' },
  url: new URL('http://localhost/products/42'),
  fetch: vi.fn().mockResolvedValue(Response.json({ id: 42 })),
  cookies: { get: vi.fn(), set: vi.fn() },
  locals: { user: null },
  request: new Request('http://localhost/products/42')
};
const result = await load(event);
expect(result).toMatchObject({ data: { id: 42 } });
```

```js
// form action
const form = new FormData();
form.set('email', 'taken@example.com');
const result = await actions.default({ request: new Request('http://localhost', { method: 'POST', body: form }), ... });
// assert fail(400, {...}) or redirect(303, '/')
```

- Build inputs from the framework's real types so the mock does not drift.
- Assert success, validation failure, unauthorized and redirect branches.
- Mock `fetch` at the network boundary (MSW or a project helper), not `$lib/server` modules.

## SSR/hydration smoke

1. Render the component/route with the server API.
2. Assert the HTML contains the expected content and no browser-only crash.
3. Hydrate in the DOM environment.
4. Assert no hydration warnings and that interactivity works after hydration.
5. Cover a browser-only branch with a deliberate guard.

## Accessibility checks

- Names and roles: `getByRole` with an accessible name.
- Focus: assert `document.activeElement` after open/close.
- Keyboard: tab, enter, escape, arrow keys where the widget requires them.
- Axe as a supplement, not proof.

## Verification order

1. The narrow test file.
2. The full suite.
3. `svelte-check`.
4. The production build.
Report each result as passed, failed or not run.
