# Waiting and assertions

## What auto-waiting covers

Before an action, Playwright waits for the target to be:

| Check | Meaning |
|---|---|
| Attached | Present in the DOM |
| Visible | Non-empty box and not `visibility:hidden` |
| Stable | Not animating position/size for two frames |
| Receives events | Not covered by another element |
| Enabled | Not disabled |
| Editable | For text input actions |
| Not inert | Added in 1.65: the `inert` attribute blocks action |

It does **not** wait for:

- data to arrive from the network;
- a business rule to complete;
- a toast or overlay to disappear unless it blocks the target;
- a specific response;
- animation of other elements.

## Web-first assertions

These retry until timeout:

```ts
await expect(locator).toBeVisible();
await expect(locator).toBeHidden();
await expect(locator).toHaveText('Paid');
await expect(locator).toContainText('Paid');
await expect(locator).toHaveValue('42');
await expect(locator).toHaveCount(3);
await expect(locator).toBeEnabled();
await expect(locator).toBeDisabled();
await expect(locator).toBeChecked();
await expect(locator).toHaveAttribute('aria-busy', 'false');
await expect(locator).toHaveClass(/active/);
await expect(locator).toHaveCSS('display', 'grid');
await expect(page).toHaveURL(/\/orders\/42$/);
await expect(page).toHaveTitle(/Order 42/);
await expect(locator).toHaveAccessibleName('Checkout');
```

Screenshot and aria-snapshot assertions also retry (`toHaveScreenshot`, `toMatchAriaSnapshot`).

## Non-retrying assertions

`expect(value)` on a plain value checks once:

```ts
// Reads once: can pass on stale state and fail on a later render.
expect(await locator.textContent()).toBe('Paid');
```

Use it for values already awaited deliberately (a response body, a computed id), not for UI state.

## Polling

For eventual consistency that is not a locator:

```ts
await expect.poll(async () => {
  const res = await request.get(`/api/orders/${id}`);
  return (await res.json()).status;
}, { timeout: 10_000 }).toBe('paid');
```

For a multi-step condition:

```ts
await expect(async () => {
  const row = page.getByRole('row', { name: /Order 42/ });
  await row.getByRole('button', { name: 'Refresh' }).click();
  await expect(row.getByText('Paid')).toBeVisible({ timeout: 500 });
}).toPass({ timeout: 10_000 });
```

Always bound polling. Never write an unbounded loop or a sleep.

## Soft assertions

`expect.soft` records a failure but continues, useful for collecting several field errors in one run. Do not use it to make a failing test look green.

## Navigation and network waits

Prefer asserting the outcome:

```ts
await page.getByRole('link', { name: 'Order 42' }).click();
await expect(page).toHaveURL(/\/orders\/42$/);
await expect(page.getByRole('heading', { name: 'Order 42' })).toBeVisible();
```

If a response is the real signal, create the promise before the action:

```ts
const responsePromise = page.waitForResponse(
  r => r.url().includes('/api/orders/42') && r.request().method() === 'GET'
);
await page.getByRole('button', { name: 'Reload' }).click();
await responsePromise;
```

Avoid:

- `waitForLoadState('networkidle')` on apps with polling or WebSockets;
- `waitForResponse` with a URL shared by several requests;
- `waitForTimeout` as a "stabilizer";
- `waitForSelector` when a locator assertion says it better.

## Race pattern

```ts
// Wrong: the response may arrive before the wait starts.
await page.getByRole('button', { name: 'Save' }).click();
await page.waitForResponse('**/api/save');

// Right.
const saved = page.waitForResponse('**/api/save');
await page.getByRole('button', { name: 'Save' }).click();
await saved;
```

## Assertion design

- Assert the user-visible outcome and the persisted effect.
- One state transition per assertion group.
- Use `test.step('Pay with saved card', async () => { … })` for readable failures.
- Assert the error text for negative paths, not merely that something failed.
- Do not assert implementation details (class names, internal state) unless they are the contract.
