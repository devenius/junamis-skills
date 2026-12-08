# Test levels and TestBed

## When to load this reference

Load when choosing a test level, setting up TestBed, controlling change detection or async, or testing signals and inputs. For HTTP, router and harness recipes see [HTTP, router and harnesses](http-router-harness.md).

## Choose the level

| Level | Proves | Cost | Use when |
|---|---|---|---|
| Pure unit (function, validator, pipe, reducer) | One behavior in isolation | Lowest | No Angular rendering needed |
| Service unit with HTTP testing | The service's mapping, errors, cancellation | Low | The network is the boundary |
| Component test | Template, inputs/outputs, rendering, events | Medium | The component's own contract |
| Integration (router + HTTP + providers) | A navigation or feature slice end to end in the test bed | Higher | Guards, resolvers, interceptors, param changes |
| Harness UI test | User-visible interaction with a component library | Medium-high | Brittle selectors or Material/CDK components |
| SSR smoke | Server render does not crash and produces expected markup | High | The route is server-rendered |
| End-to-end | Real browser, real server | Highest | Critical flows; use the E2E skill |

Prefer the smallest level that would fail if the behavior broke.

## TestBed setup

```ts
beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [InvoiceList],                 // standalone component and its deps
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: InvoiceService, useValue: fakeInvoiceService }, // boundary only
    ],
  }).compileComponents();
});

it('renders invoices', () => {
  const fixture = TestBed.createComponent(InvoiceList);
  fixture.componentRef.setInput('invoices', [{ id: '1', total: 10 }]);
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelectorAll('li').length).toBe(1);
});
```

- `TestBed.inject(Service)` gets a dependency; `TestBed.get` is the removed legacy name.
- `imports` for standalone; `declarations` for NgModule components.
- `overrideProvider`, `overrideComponent` and `useValue`/`useClass` replace dependencies. Override only external boundaries.
- Teardown between specs is automatic in modern versions; do not share mutable singletons.

## Change detection

| Situation | Action |
|---|---|
| Set an input, emit an event, flush HTTP | `fixture.detectChanges()` after the change |
| Async work (promise, navigation, HTTP) | `await fixture.whenStable()` then assert |
| OnPush component | The same triggers apply; a signal input update marks it dirty |
| Signal updated in the test | `fixture.detectChanges()` (or `tick`) to reflect it |
| Want automatic detection | `fixture.autoDetectChanges()` with a reason; it can hide timing bugs |
| DOM query after update | Always after the detection call |

Avoid sprinkling `detectChanges()`; each call should follow a known trigger.

## Async control

```ts
it('shows an error after a failed request', fakeAsync(() => {
  const fixture = TestBed.createComponent(InvoiceList);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/invoices').flush('nope', { status: 500, statusText: 'Server Error' });
  tick();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('could not load');
  http.verify();
}));
```

- `fakeAsync` + `tick(ms)` for timers, debounce and resolved promises; `flush()` drains microtasks and timers.
- `waitForAsync` wraps the callback in the async zone; await real promises.
- `fixture.whenStable()` resolves when the zone is stable.
- Zoneless projects need explicit signal/timer flushing rather than zone stability; confirm helpers in the installed version.
- Never use `setTimeout` in a spec to wait for the app.

## Signals and effects

```ts
const total = computed(() => items().reduce((sum, i) => sum + i.total, 0));
expect(total()).toBe(30);           // computed reads are synchronous

TestBed.runInInjectionContext(() => {
  const store = new InvoiceStore();  // inject() inside a context
  store.load();
});
```

- Effects are scheduled, not synchronous. Flush them with the version's helper (`TestBed.tick()`; `flushEffects` is deprecated) before asserting their side effects.
- `toSignal` in a component is asserted through the rendered DOM, not by reaching into the component.
- Test a computed by its inputs and outputs; do not test that Angular's dependency graph works.

## Inputs, outputs and models

```ts
fixture.componentRef.setInput('page', 2);         // signal or decorator input
fixture.detectChanges();

const emitted: number[] = [];
fixture.componentInstance.pageChange.subscribe(v => emitted.push(v));
// interact, then expect(emitted).toEqual([3]);
```

For two-way `model()` inputs, assert both the emitted value and the rendered update.

## Dependency substitution

| Boundary | Fake it | Do not fake |
|---|---|---|
| HTTP | `HttpTestingController` | The service under test |
| Router | `provideRouter([...test routes])` | The component's navigation target logic |
| Auth/session | A small stub token/service | The guard's decision branch you are testing |
| Time | `fakeAsync`/`tick` | Real delays |
| Browser APIs | A platform stub | `document` manipulation you actually need to verify |

## Accessibility assertions in specs

```ts
const button = fixture.nativeElement.querySelector('button');
expect(button.getAttribute('aria-label')).toBe('Delete invoice');
button.focus();
button.click();
expect(document.activeElement).toBe(expectedNextElement);
```

Assert roles, accessible names, focus movement and live-region text. axe can supplement; state what still needs manual review.

## Organizing specs

- One behavior per `it`, named as a user outcome.
- Fixture factories for repeated setup; keep each spec independent.
- Shared testing providers in a helper module, not copy-pasted.
- Delete a test that only asserts framework behavior.
- Mark pending specs explicitly and report them.
