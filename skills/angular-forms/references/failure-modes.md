# Forms failure modes

Load this when a form misbehaves or is under review.

## Untyped forms

Symptom: runtime errors, typo'd keys, template type errors hidden.

Fix: define `FormControl<T>`/`FormGroup<T>`/`FormArray<T>`, map the DTO explicitly, and enable strict template checking.

## Two sources of truth

Symptom: the UI and form disagree after an edit.

Cause: copying form values into component state or a signal and writing back.

Fix: the form owns the value while editing; derive read-only views with `computed`; write back only on an explicit action.

## Validation timing

Symptom: every field is red on first render, or nothing is ever red.

Fix: choose a rule (touched, dirty, submitted), implement it in one helper, and test it.

## Async validator races

Symptom: an older availability response overwrites a newer one; the control spins forever.

Fix: debounce, use switch semantics, catch errors, and always settle out of `PENDING`. Test with out-of-order responses and fake time.

## Server-error mapping

Symptom: a generic banner, no field association, or lost input.

Fix: map by field path, keep a form-level error, clear stale errors, preserve input.

## Dynamic-array identity

Symptom: deleting a row removes the wrong one, validators follow the wrong row, focus is lost.

Fix: stable row ids, move controls on reorder, reattach validators, restore focus.

## CVA mistakes

Symptom: the form never becomes dirty, disabled styling is wrong, or the value type is wrong.

Fix: implement all four methods, propagate disabled state, call `onTouched`, keep the type consistent, and register with `multi: true`.

## Reset semantics

Symptom: `reset()` discards user data unexpectedly, or server errors survive.

Fix: pass explicit reset values, clear server errors and submission state, and document the behavior.

## Accessibility gaps

Symptom: placeholder as label, unassociated errors, color-only indication, no focus on submit.

Fix: labels, `aria-invalid`, `aria-describedby`, error summary with focus, fieldset/legend.

## Security

- Client validation is UX; the server is authoritative.
- Do not log PII, card numbers or tokens from form payloads.
- Send sensitive data only over the approved secure channel.
- Do not put secrets in hidden fields; the client sees them.

If asked to log a full payload containing card data, refuse and offer redaction plus a safe error-reporting path.

## Stop conditions

- Unknown backend validation contract.
- Unknown major where typed-form APIs differ.
- An accessibility requirement that needs specialist review.

Report what is known, what is blocked and the evidence needed.
