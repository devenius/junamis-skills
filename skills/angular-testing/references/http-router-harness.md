# HTTP, router and component harnesses

## When to load this reference

Load when a test needs the HTTP testing backend, router navigation assertions, CDK component harnesses or accessibility checks. For TestBed and async basics see [test levels](test-levels.md).

## HTTP testing

```ts
TestBed.configureTestingModule({
  providers: [provideHttpClient(), provideHttpClientTesting()],
});
const http = TestBed.inject(HttpTestingController);

service.list().subscribe(rows => expect(rows.length).toBe(1));

const req = http.expectOne(r => r.url === '/api/invoices' && r.method === 'GET');
expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
req.flush([{ id: '1', total: 10, status: 'open' }]);

http.verify();   // no outstanding requests
```

- `expectOne` fails if zero or more than one matches; use `match` for several.
- `req.flush(body, { status, statusText, headers })` simulates success; `req.error(new ProgressEvent('error'))` simulates a network failure.
- Flush errors with `req.flush({ message: 'x' }, { status: 422, statusText: 'Unprocessable' })`.
- Test interceptors by asserting the actual outgoing request and by flushing an error to see how it unwinds.
- Always end with `verify()`; a leaked request is a real bug in production too.
- Older projects use `HttpClientTestingModule`; confirm the version.

## Router testing

```ts
TestBed.configureTestingModule({
  providers: [
    provideRouter([
      { path: 'login', component: LoginStub },
      { path: 'invoices/:id', component: InvoiceDetail, canActivate: [canActivateInvoice], resolve: { invoice: invoiceResolver } },
    ]),
    provideHttpClient(),
    provideHttpClientTesting(),
  ],
});

const harness = await RouterTestingHarness.create('/invoices/1');
expect(harness.routeNativeElement?.textContent).toContain('Invoice 1');

const location = TestBed.inject(Location);
expect(location.path()).toBe('/login');
```

- `RouterTestingHarness.create(url)` navigates and returns the activated harness.
- Assert the URL with `Location` after a guard redirect.
- A guard test: provide a stub session, navigate, assert the redirect or the rendered component.
- A resolver test: flush the HTTP request the resolver makes, then assert the rendered data; also flush an error and assert the fallback.
- A deactivation test: navigate away and assert the guard's dialog/observable result.
- Test a param change by navigating from `/invoices/1` to `/invoices/2` and asserting the refetch, not only the initial load.

## CDK component harnesses

```ts
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatButtonHarness } from '@angular/material/button/testing';

let loader: HarnessLoader;
beforeEach(() => {
  loader = TestbedHarnessEnvironment.loader(fixture);
});

it('opens the dialog', async () => {
  const button = await loader.getHarness(MatButtonHarness.with({ text: 'Open' }));
  await button.click();
  const dialog = await loader.getHarness(MatDialogHarness);
  expect(await dialog.getTitleText()).toBe('Invoice');
});
```

- Harnesses expose user-facing APIs, so they survive template and CSS refactors.
- `HarnessLoader` for the fixture; `TestbedHarnessEnvironment.documentRootLoader(fixture)` for overlays and dialogs.
- Harness methods are async; always `await`.
- Use `harness.with({ ... })` filters instead of relying on DOM order.
- Write a custom `ComponentHarness` when a shared component lacks one; keep it behavior-level.
- Do not use a harness to assert private state or markup structure.

## Accessibility assertions

```ts
const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
expect(dialog.getAttribute('aria-modal')).toBe('true');
expect(dialog.getAttribute('aria-labelledby')).toBe('dialog-title');

const trigger = fixture.nativeElement.querySelector('button');
trigger.focus();
trigger.click();
fixture.detectChanges();
expect(document.activeElement).toBe(dialog.querySelector('input'));
```

Check: accessible name, role, focus trap and return, keyboard order, `aria-live` announcements, and disabled state. axe (`axe-core`) can scan for machine-detectable issues, but a clean scan is not an accessibility pass.

## SSR and hydration smoke

```ts
const html = await renderApplication(serverBootstrap, { document: '<app-root></app-root>', url: '/invoices/1' }); // API varies by version
expect(html).toContain('Invoice 1');
```

- Confirm the installed SSR testing API; it changes between majors.
- Assert that the server render contains the route content, not only the shell.
- Assert there is no browser-global crash in a guard or resolver.
- Compare with a client navigation only when hydration is enabled.

## Runner notes

| Runner | Environment | Notes |
|---|---|---|
| Vitest (Angular CLI default in 22) | Node + jsdom/happy-dom, or browser mode | Fast; configure in `angular.json`; browser providers for real-browser tests. |
| Karma + Jasmine | Real browser | Supported but deprecated; keep existing suites stable. |
| Jest (community) | Node + jsdom | Via `jest-preset-angular` or Nx; not the CLI default. |

Do not copy configuration from one runner to another; they differ in globals, spies (`jasmine.createSpy` vs `vi.fn` vs `jest.fn`) and fake timers.
