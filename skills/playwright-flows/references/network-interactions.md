# Network and interactions

## Routing

```ts
// Fulfil with a synthetic response.
await page.route('**/api/shipping-rate', route =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cents: 500 }) })
);

// Abort a third party.
await page.route('**/analytics/**', route => route.abort());

// Observe and continue.
await page.route('**/api/cart', async route => {
  const req = route.request();
  console.log(req.method(), req.url()); // never log headers or cookies
  await route.continue();
});

// Modify a response.
await page.route('**/api/user', async route => {
  const response = await route.fetch();
  const body = await response.json();
  await route.fulfill({ response, json: { ...body, plan: 'pro' } });
});
```

`fallback()` passes to the next matching handler; use it when stacking routes. `page.unroute(...)` removes a handler; context isolation removes them at test end, except in worker-scoped contexts.

Rules:

- Register before the triggering action.
- Match method and URL; avoid broad globs.
- Stub only dependencies that are not the subject of the test.
- Assert the request when it is part of the contract (payload, method).
- Never print authorization headers, cookies or tokens.

## HAR replay

```ts
await page.routeFromHAR('fixtures/third-party.har', { url: '**/maps/**' });
```

Record with the HAR option or `update: true`. HARs go stale, can embed secrets, and can hide backend breakage. Use them for third parties, not for your own API.

## API-assisted setup

```ts
test('member cannot refund', async ({ page, request }) => {
  const res = await request.post('/api/orders', { data: { sku: 'TEST' } });
  const order = await res.json();
  await page.goto(`/orders/${order.id}`);
  // ...
});
```

The `request` fixture uses the project `baseURL` and, in the test runner, shares cookie storage with the browser context. That makes API login and data setup fast and stable. Tradeoff: it bypasses UI behavior, so keep a UI test for the flow you are actually testing.

For a standalone context: `const api = await playwright.request.newContext({ baseURL, storageState })`.

## Storage state and multiple contexts

```ts
test('admin sees the audit log', async ({ browser, adminState }) => {
  const ctx = await browser.newContext({ storageState: adminState });
  const page = await ctx.newPage();
  await page.goto('/admin/audit');
  await expect(page.getByRole('table')).toBeVisible();
  await ctx.close();
});
```

Design of roles and state belongs to `playwright-setup`; here you consume it. Two contexts let you act as two users at once. Close manual contexts.

## Tabs and popups

```ts
const popupPromise = page.waitForEvent('popup');
await page.getByRole('link', { name: 'Open report' }).click();
const popup = await popupPromise;
await expect(popup).toHaveURL(/report/);
```

For a new page in the same context: `context.waitForEvent('page')`.

## Frames

```ts
const checkout = page.frameLocator('iframe[name="checkout"]');
await checkout.getByRole('button', { name: 'Pay' }).click();
```

Set the wait before interacting with content that loads inside the frame; the locator retries, but the frame must exist.

## Uploads and downloads

```ts
await page.getByLabel('Receipt').setInputFiles('fixtures/receipt.pdf');

const downloadPromise = page.waitForEvent('download');
await page.getByRole('button', { name: 'Export' }).click();
const download = await downloadPromise;
await download.saveAs('/tmp/export.csv');
```

For a hidden input opened by a button: `const chooser = await page.waitForEvent('filechooser'); await chooser.setFiles(...)`.

## Dialogs

```ts
page.on('dialog', async dialog => {
  expect(dialog.type()).toBe('confirm');
  await dialog.accept();
});
await page.getByRole('button', { name: 'Delete' }).click();
```

Without a listener, Playwright auto-dismisses dialogs. Do not leave a listener that accepts everything blindly.

## Time

```ts
await page.clock.install();
await page.clock.fastForward('02:00');
```

The clock API controls `Date`, timers and animation in the page. Confirm the exact methods for the installed version. Use it when the UI depends on time, not to paper over a real race.

## Drag, hover, keyboard, select

```ts
await page.getByRole('option', { name: 'Priority' }).dragTo(page.getByTestId('priority-column'));
await page.getByRole('menuitem', { name: 'More' }).hover();
await page.keyboard.press('Escape');
await page.getByLabel('Country').selectOption('DE');
```

Prefer semantic actions over raw mouse coordinates.

## Downloads, uploads and artifacts

Files written by a test should go to a temporary directory and be cleaned up. Never write into the repository or upload customer files. See `playwright-operations` for retention.
