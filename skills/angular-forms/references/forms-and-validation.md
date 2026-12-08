# Forms and validation

Load this while designing or reviewing an Angular form.

## Model choice

| Situation | Prefer | Why |
|---|---|---|
| Complex, dynamic, enterprise form | Typed reactive forms | Explicit model, sync access, testable validators |
| Trivial form in an `ngModel` codebase | Template-driven | Least change, matches convention |
| Signal-first codebase on a newer major | Signal forms only if available | Version-gated; confirm before using |
| Form shared across routes | Reactive form owned by a route-scoped service | Explicit lifecycle |

Never mix reactive and template-driven forms in one flow.

## Typed form skeleton

```ts
type Checkout = {
  email: FormControl<string>;
  address: FormGroup<{ line1: FormControl<string>; country: FormControl<string> }>;
  items: FormArray<FormGroup<{ sku: FormControl<string>; qty: FormControl<number> }>>;
};

readonly form = this.fb.nonNullable.group({
  email: ['', [Validators.required, Validators.email]],
  address: this.fb.nonNullable.group({ line1: [''], country: [''] }),
  items: this.fb.array<FormGroup<{ sku: FormControl<string>; qty: FormControl<number> }>>([]),
});
```

`NonNullableFormBuilder` exists only in newer majors. On older majors, type the controls explicitly and handle `null`.

Rules:

- Keep the DTO type separate and map explicitly.
- Decide nullable versus non-nullable initial values; `reset()` returns to them.
- Do not pass `any` through the form.

## Validator decision table

| Rule | Where | Notes |
|---|---|---|
| Required, min/max length, pattern, email | Control, built-in | Compose in an array |
| Cross-field (password match, date range) | Group validator | Read both controls; return a group error key |
| Async availability | Control, async validator | Debounce, cancel, handle failure |
| Server-only rule | Server | Client mirrors for UX only |
| Conditional rule | Rebuild validators when visibility changes | Remove when hidden if the field is removed |

Custom validator:

```ts
const match = (other: string): ValidatorFn => (group) => {
  const a = group.get('password')?.value;
  const b = group.get(other)?.value;
  return a === b ? null : { mismatch: true };
};
```

Async validator rules:

- Return an observable that completes or emits once.
- Debounce before the request.
- Use switch semantics so stale responses cannot win.
- Catch transport errors and return `null` or a specific error; never leave the control `PENDING` forever.
- Show pending state without blocking unrelated fields.

## Error model

Separate keys from messages:

```ts
errorsFor(control: AbstractControl): string[] {
  if (!control.errors || !(control.touched || control.dirty)) return [];
  return Object.keys(control.errors).map((key) => this.messages[key] ?? 'Invalid value');
}
```

Rules:

- Decide the timing rule: touched, dirty, or submitted.
- Map server error keys onto the matching control.
- Keep a form-level error for failures that belong to no field.
- Do not clear user input on failure.

## Accessibility matrix

| Need | Implementation |
|---|---|
| Label | `<label for>` or `aria-label`; never placeholder-only |
| Invalid state | `aria-invalid="true"` |
| Error and hint association | `aria-describedby` pointing to stable ids |
| Required | `required` attribute plus a visible indicator |
| Grouping | `fieldset`/`legend` |
| Error summary | On submit, list errors and focus the summary or first invalid field |
| Pending | Announce status without stealing focus |
| Color | Do not rely on color alone |

## Submission

- Disable submit while pending, and guard against duplicate events anyway.
- Show pending state, success, field errors and a form-level failure.
- Preserve input on failure.
- Reset or navigate only after success; clear stale server errors first.
- For optimistic updates, define rollback.

## Signals bridge

Use `toSignal(form.valueChanges)` or `toSignal(form.statusChanges)` only when a reactive consumer needs it. Do not write the resulting signal back into the form while the user edits; the form is the owner. Prefer reading `form.value` directly in a `computed` when needed.

## Testing

- Validators as pure functions.
- Group tests for cross-field rules.
- Async validator tests with fake time and out-of-order responses.
- Template interaction tests for error timing and focus.
- A keyboard-only completion test.
