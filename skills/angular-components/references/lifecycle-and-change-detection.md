# Lifecycle and change detection

Load this when a component initializes at the wrong time or does not update.

## Lifecycle order

1. Constructor - dependency injection only. No input values, no DOM.
2. `ngOnChanges` - decorator inputs changed (before `ngOnInit` and on every change). Signal inputs do not behave the same way.
3. `ngOnInit` - inputs are available; start input-dependent setup.
4. `ngDoCheck` - every check; avoid heavy work.
5. `ngAfterContentInit` / `ngAfterContentChecked` - projected content is available.
6. `ngAfterViewInit` / `ngAfterViewChecked` - the component's view and dynamic queries are available.
7. `ngOnDestroy` - teardown; prefer `DestroyRef` callbacks where available.

Rules:

- Read view queries after the view initializes, not in `ngOnInit`.
- DOM measurement belongs in a render hook (`afterNextRender`/`afterRenderEffect` where available), not in the constructor.
- Teardown subscriptions, timers, listeners and observers.

## OnPush semantics

With `ChangeDetectionStrategy.OnPush`, a component is checked when:

- an input reference changes;
- an event handler in its view runs;
- an observable bound with the async pipe emits;
- a signal read by its template changes;
- something explicitly calls `markForCheck` (or `markForCheck` through a shared service).

It is not checked for arbitrary mutations elsewhere.

Common mistakes:

| Mistake | Symptom | Fix |
|---|---|---|
| `array.push(x)` | list does not update | `array = [...array, x]` or a signal |
| Mutating an input object | child shows stale data | clone/derive, do not mutate |
| Subscribing in the component and assigning a field | view does not update | use async pipe, `toSignal` or `markForCheck` with a reason |
| Relying on zone.js patching | nothing happens in a zoneless app | signal or explicit notification |
| Calling `markForCheck` everywhere | hides the real bug, extra checks | fix the update path |

## zone.js versus zoneless

| Aspect | zone.js | Zoneless |
|---|---|---|
| Trigger | patched async APIs notify the zone | signals, template events, explicit notifications |
| Third-party callbacks | usually trigger a check | may not; wrap deliberately |
| Manual DOM work | usually triggers a check | must notify explicitly |
| Testing | `fakeAsync`/`tick` common | flush signals/effects deliberately |
| Debugging | "why did it re-render" | "why did it not re-render" |

Migration inventory for zoneless:

1. Record the installed major and whether zoneless is available and stable there.
2. Find code that relies on zone.js: third-party callbacks, raw DOM listeners, `setTimeout` side effects that update the view.
3. Replace with signals, async pipe or explicit `markForCheck`/`ChangeDetectorRef` where justified.
4. Run tests in the target mode, not only the old one.
5. Keep the zone.js provider until the inventory is clean; migrate incrementally.

Do not claim zoneless is the default in a major without checking the docs for that major.

## SSR-safe initialization

- Constructors and field initializers run on the server: no browser globals.
- Guard with `isPlatformBrowser` in the injection context when needed.
- Generate ids deterministically or only on the client after hydration.
- Avoid `Date.now()`, `Math.random()` and locale-dependent formatting in initial markup.
- Verify with an SSR render, not only a browser dev server.

## Debugging checklist

1. Which component instance is stale? Add a temporary render counter.
2. Is it OnPush? In which mode (zone/zoneless)?
3. What changed: input reference, signal, observable, mutation, event?
4. Does the template read the value reactively, or through a method that returns a cached value?
5. Is the value actually changed at the source, or only in a copy?
6. Did the change happen after destroy?
