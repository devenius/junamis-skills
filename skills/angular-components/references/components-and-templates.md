# Components and templates

Load this while designing or reviewing a component contract.

## Contract checklist

Before writing code, fill this in:

- Name and purpose:
- Inputs: name, type, required, default, transform.
- Outputs: name, payload type, when emitted.
- Content slots: selector, fallback, expected content.
- Exposed queries: what the parent may read, if anything.
- State ownership: the component owns it or receives it.
- Change-detection strategy: default or OnPush, and why.
- Accessibility: role, name, keyboard, focus.
- SSR: does it render on the server, and what is skipped?

## Inputs and outputs decision table

| Need | Decorator style (all majors) | Signal style (newer majors) |
|---|---|---|
| Plain input | `@Input() value: T` | `value = input<T>()` |
| Required input | `@Input({ required: true })` | `value = input.required<T>()` |
| Default | field initializer | `input(defaultValue)` |
| Coercion | `@Input({ transform })` | `input(0, { transform: numberAttribute })` |
| Output | `@Output() changed = new EventEmitter<T>()` | `changed = output<T>()` |
| Two-way | `@Input() value` + `@Output() valueChange` | `value = model<T>()` |

Rules:

- Pick one style per component; do not declare the same input twice.
- A `model()` is a writable input. It is not a signal plus separate output.
- Do not mutate an input. Clone at the boundary or derive with `computed`.
- `ngOnChanges` is populated by decorator inputs; signal inputs do not fire it the same way. Use `computed`/`effect` for signal inputs.
- Emit a typed payload, not the internal mutable object.

## Template and control flow

Newer majors support the built-in blocks:

```html
@if (user(); as u) {
  <p>{{ u.name }}</p>
} @else {
  <p>No user</p>
}

@for (item of items(); track item.id) {
  <app-row [item]="item" />
} @empty {
  <p>Nothing yet</p>
}

@switch (status()) {
  @case ('loading') { <app-spinner /> }
  @case ('error') { <app-error /> }
  @default { <app-content /> }
}
```

Older majors use `*ngIf`, `*ngFor` and `*ngSwitch` from `CommonModule`.

Rules:

- `track` must be a stable identity. Never track the index for reorderable rows.
- Keep expressions cheap and side-effect free. Do not call a method that writes state.
- Prefer `@let` (where available) over repeating a complex expression.
- Use `ng-container` for structural grouping without an extra element.

## Projection and queries

```html
<ng-content select="[header]" />
<ng-content />
<ng-content select="[footer]">Fallback footer</ng-content>
```

- `ng-content` slots are matched by selector; unmatched content goes to the default slot.
- Use `ngProjectAs` when a wrapper element must match a slot.
- Content queries (`@ContentChild`) see projected content; view queries (`@ViewChild`) see the component's own view.
- Static queries are resolved before `ngOnInit`; dynamic queries after the view initializes. Do not read a dynamic view query in `ngOnInit`.
- Signal queries (where available) integrate with the reactive graph; still respect the timing.

## Host bindings

```ts
@Component({
  host: {
    '[class.active]': 'active()',
    '[attr.aria-expanded]': 'open()',
    '(keydown.escape)': 'close()',
  },
})
```

- Prefer the `host` object over scattered decorators for new code.
- Keep host logic small; move state and logic into the class.
- Accessibility attributes belong on the host when the host is the interactive element.
- Avoid `::ng-deep`; pass CSS custom properties to projected content instead.

## Defer checklist

Before using `@defer` (newer majors):

- Is the content genuinely optional and below the fold or interaction-driven?
- Is there a placeholder with reserved dimensions to avoid layout shift?
- Is there a loading and error block?
- Is the deferred content still accessible (keyboard, screen reader) once loaded?
- Is the trigger correct (`on idle`, `on viewport`, `on interaction`, `on timer`, `when`)?
- Is prefetch desirable or wasteful?
- Does the deferred chunk avoid critical providers or above-the-fold content?

## Accessibility

- Native element first; add ARIA only when no native element expresses the behavior.
- Every control has a programmatic name; icon-only buttons need `aria-label`.
- Overlays trap focus and restore it on close.
- Live regions announce async errors and status changes.
- Respect `prefers-reduced-motion`.

## SSR notes

- No `window`, `document`, `localStorage` or random ids in constructors or field initializers.
- Use `afterNextRender` for DOM measurement.
- Keep server and client markup deterministic to avoid hydration mismatch.
