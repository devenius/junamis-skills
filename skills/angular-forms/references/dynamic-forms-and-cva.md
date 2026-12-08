# Dynamic forms and ControlValueAccessor

Load this for `FormArray` work, conditional fields and custom controls.

## FormArray identity

- Give each row a stable id, not the array index.
- Track the row by id in the template (`@for (row of rows.controls; track rowId(row))`).
- When reordering, move the control, not only the view data.
- When removing a row, dispose of subscriptions attached to it and restore focus to a sensible element.
- Rebuild validators when a row's shape changes.

## Conditional fields

Decide the policy explicitly:

| Policy | Behavior | Use when |
|---|---|---|
| Keep value, remove validator | value survives hide/show | draft data should persist |
| Remove control | value is discarded | the field is not applicable |
| Disable control | excluded from value in some configurations | the field is shown but not editable |

Document the choice, because `getRawValue()` and `value` differ for disabled controls.

## Server error mapping

```ts
applyServerErrors(form: FormGroup, errors: Record<string, string[]>): void {
  for (const [path, messages] of Object.entries(errors)) {
    const control = form.get(path);
    control?.setErrors({ server: messages.join(', ') });
  }
}
```

Rules:

- Map by field path from the API contract.
- Keep a form-level error for errors that belong to no field.
- Clear server errors before the next submit.
- Do not discard the user's input.

## ControlValueAccessor checklist

```ts
@Component({
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => DatePickerComponent),
    multi: true,
  }],
})
export class DatePickerComponent implements ControlValueAccessor {
  writeValue(value: string | null): void { /* view <- model */ }
  registerOnChange(fn: (v: string | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean): void { /* reflect in view */ }
}
```

Checklist:

- `writeValue` handles null and the external update path without emitting a change.
- `onChange` is called on user change with the correct type.
- `onTouched` is called on blur.
- Disabled state is reflected, not only stored.
- Validation state propagates (`validate` if implementing `Validator`).
- The provider uses `forwardRef` and `multi: true`.
- The control is keyboard operable and labeled.
- Tests cover write, change, blur, disable and invalid states.

## Signal forms note

Signal forms are version-gated and may be preview. Do not present them as the default. If the installed major documents them as available, follow that documentation; otherwise use typed reactive forms.

## SSR notes

- Initialize controls without browser globals.
- Stable ids across server and client.
- Do not read `localStorage` for defaults during server render.
- Hydration-safe initial values.

## Testing dynamic forms

- Add, remove and reorder rows; assert values and validators follow the row.
- Toggle conditional fields; assert the chosen policy.
- Out-of-order async responses.
- CVA: write, change, touch, disable, invalid.
- Keyboard-only completion.
