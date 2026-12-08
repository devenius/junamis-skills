# Component failure modes

Load this when a component is broken, under review, or about to ship.

## Input mutation

Symptom: the child shows stale data or the parent and child diverge; OnPush hides the change.

Cause: the child mutates an input object, or uses an input as local state.

Fix: clone at the boundary, derive with `computed`, or emit an event and let the parent own the change. Never mutate an input.

## Missing or unstable `track`

Symptom: rows show the wrong data, focus jumps, component state attaches to the wrong row after reorder or delete.

Cause: `@for` without `track`, or tracking the index.

Fix: track a stable id. If the data has no id, assign one when the collection is created.

## Signal/decorator mixing

Symptom: an input never changes, `ngOnChanges` does not fire, or a value is undefined in `ngOnInit`.

Cause: the same input declared both ways, a signal input read before it is set, or code that expects `ngOnChanges` for signal inputs.

Fix: pick one style; read signal inputs in `computed`/`effect` or after initialization; check the installed major's semantics.

## Projection surprises

Symptom: content appears in the wrong slot, fallback never renders, styles do not reach projected content.

Fix: inspect the `select` selectors, use `ngProjectAs` for wrapped content, provide fallback content, and pass design tokens through CSS custom properties instead of `::ng-deep`.

## Query timing

Symptom: `@ViewChild` is undefined in `ngOnInit`.

Cause: a dynamic query is not resolved until after the view initializes.

Fix: move to `ngAfterViewInit`, use a static query only when the element is truly static, or use a signal query.

## OnPush mistakes

Symptom: the view does not update after a service or array change.

Fix: replace mutation with immutable updates, use signals or the async pipe, and only call `markForCheck` with a stated reason.

## Defer hazards

Symptom: layout shift, content unavailable to assistive technology, critical content delayed.

Fix: defer only optional content, reserve dimensions, provide loading/error blocks, and keep accessibility intact.

## SSR hazards

Symptom: `window is not defined`, hydration mismatch, duplicate ids.

Fix: no browser globals in initialization, deterministic ids, `isPlatformBrowser`, and an SSR smoke test.

## Accessibility loss

Symptom: unlabeled controls, div-based buttons, focus escaping an overlay, icon-only buttons without names.

Fix: native elements, labels, focus management, `aria-*`, keyboard tests.

## Over-abstraction

Symptom: a component with many boolean flags or a shared module that everything imports.

Fix: split by responsibility, prefer composition and projection over flag matrices, and keep shared modules small.

## Stop conditions

Stop and ask when:

- the Angular major is unknown and the API differs;
- the UI-library contract is unknown;
- a public API change has no approved compatibility decision;
- SSR behavior cannot be observed in the environment.

Report what is known, what is blocked, and the evidence needed.
