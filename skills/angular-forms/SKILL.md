---
name: angular-forms
description: "Use when Angular form implementation is the subject: choosing reactive versus template-driven forms, typing FormControl/FormGroup/FormArray, writing sync/async/cross-field validators, nesting groups and arrays, tuning updateOn and error display, mapping server errors, managing submission state, or integrating a custom control through ControlValueAccessor. Owns the form model and its template contract; generic form UX stays in frontend-forms and backend rules stay authoritative."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular forms

## Purpose and activation

Own Angular form implementation: the form model, its validation, its template contract and its submission lifecycle. This capability answers "what is the shape of the data, when is it valid, when do errors appear, and what happens on submit".

Activate when:

- building or reviewing a reactive or template-driven form;
- converting an untyped `FormGroup` to typed controls;
- adding synchronous, asynchronous or cross-field validation;
- handling nested groups, dynamic `FormArray` rows or conditional fields;
- mapping server validation errors onto controls;
- wrapping a third-party control in `ControlValueAccessor`;
- fixing duplicate submits, pending state or lost input after an error.

## When not to use

- The duplicated POST is an HTTP/retry problem: use `angular-services`.
- The input component's slots, inputs or template API are the subject: use `angular-components`.
- Where form state lives across routes is the question: use `state-management` or `angular-routing`.
- The unsaved-changes guard is the subject: use `angular-routing`; this skill exposes the dirty state.
- Backend validation rules or schemas are the subject: use `backend-validation`; this skill mirrors them for UX.
- Generic form layout, copy and interaction method belongs to `frontend-forms` and `frontend-accessibility`.
- Form value streams as signal/RxJS mechanics belong to `angular-reactivity` when the form model itself is not the issue.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Angular major | `ng version` and the lockfile. Typed forms are recent-major API; signal forms are version-gated. |
| Forms approach | `ReactiveFormsModule`, `FormsModule` or both; which one the nearest comparable form uses. |
| Form model | `FormControl<T>`, `FormGroup<T>`, `FormArray<T>`, `FormBuilder`/`NonNullableFormBuilder`, or `ngModel`. |
| Validation | Built-in validators, custom sync/async validators, group-level validators, server error keys and display conventions. |
| Update policy | Default change events, `updateOn: 'blur' | 'submit'`, debounce for async checks. |
| Submission | Submission service, pending state, error mapping, success/reset behavior and duplicate-submit prevention. |
| UI library | Form-field primitives, error presentation, tokens and whether a custom control already exists. |
| Accessibility | Label strategy, `aria-invalid`, `aria-describedby`, fieldset/legend, error summary and focus behavior. |
| Backend contract | DTO shape, validation error format and which rules are authoritative on the server. |
| SSR | Form initialization without browser globals, stable ids and hydration-safe defaults. |
| Testing | Existing validator/group tests, fake-time patterns and the exact CI command. |

If the Angular major or the backend validation contract is unknown, stop before choosing typed-form or signal-form APIs.

## Workflow

1. **Discover.** Complete the table above and read the closest existing form plus its DTO.
2. **Classify.** New form, typed migration, validator bug, dynamic array, custom control or review. Identify the exact user flow.
3. **Model the data.** Define a typed form shape, initial values, required/optional/nullable fields and the DTO mapping. Decide which rules are client UX and which are server-authoritative.
4. **Design validation timing.** Choose when errors appear, how cross-field rules work, and how async checks debounce and cancel. Map server errors onto controls.
5. **Build the template contract.** Labels, hints, errors, required markers and focus behavior before styling. Every control needs an accessible name.
6. **Implement submission.** Disable duplicate submits, show pending state, handle success and failure, and preserve user input on error.
7. **Verify.** Test validators and groups, keyboard-only completion, error announcements, async cancellation and an SSR smoke check where applicable.
8. **Report.** State the form model, validation ownership, accessibility behavior, evidence, unverified cases and migration notes.

## Model and validation rules

### Choose the model

- Typed reactive forms for complex, dynamic or enterprise forms: explicit model, synchronous access, testable validators.
- Template-driven forms for trivial cases where `ngModel` is already the project convention.
- Do not mix the two in one flow; it creates two sources of truth.
- Signal forms exist only in some newer majors and may be preview. Treat them as version-gated; confirm availability before recommending them.

### Typed controls

- `FormControl<T>`, `FormGroup<{...}>`, `FormArray<FormControl<T>>`.
- `NonNullableFormBuilder` (`fb.nonNullable`) only where the major provides it. Otherwise type the control explicitly and handle `null`.
- Decide nullable versus non-nullable initial values deliberately; `reset()` returns to those values and can discard user input.
- Keep the DTO type separate from the form value type and map explicitly.

### Validators

- Built-ins first: `required`, `minLength`, `pattern`, `email`, `min`, `max`.
- Custom synchronous validators are pure functions returning `ValidationErrors | null`.
- Cross-field rules belong on the group, not on one child, and must read both controls.
- Async validators must debounce, cancel stale requests, and handle server failure without blocking the form forever. Prefer switch semantics for availability checks.
- Compose validators explicitly; do not hide validation in template expressions.
- Map server error keys onto the matching control so the user sees the error next to the field.

### Error display

- Show errors after the control is touched, dirty or after submit, according to the form's convention. Never on first render and never before the control is touched or the form is submitted.
- Keep error keys separate from translated messages.
- Associate errors with `aria-describedby` and set `aria-invalid`; do not rely on color alone.
- Provide an error summary with focus on submit for long forms.

### Dynamic arrays

- Track rows by a stable id, not array index.
- Recreate validators when a row's shape changes; remove them when a row is removed.
- Preserve focus when adding or removing a row.
- Decide whether hidden fields keep their values or are removed, and document it.

### Submission

- Disable the submit control while pending, and guard against double events even if the button is disabled.
- Keep the user's input on failure.
- Distinguish field errors from a form-level failure.
- Reset or navigate only after success, and clear stale server errors.

### `ControlValueAccessor`

Implement the full contract:

- `writeValue(value)` for model-to-view updates;
- `registerOnChange(fn)` and call it on user changes;
- `registerOnTouched(fn)` and call it on blur;
- `setDisabledState(isDisabled)` and reflect it in the view;
- `providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MyControl), multi: true }]`;
- propagate validation state and keep the emitted value type consistent with the form model.

### Signals and forms

Bridge `valueChanges`/`statusChanges` into signals with `toSignal` only when you need reactive consumers, and do not write the signal back into the form as a second source of truth. The form remains the owner while the user is editing.

## Version gates

| Concern | Newer major | Older major | Check |
|---|---|---|---|
| Typed forms | `FormControl<T>` and typed groups | Untyped `FormGroup` | installed major |
| `NonNullableFormBuilder` | `fb.nonNullable` | Explicit typing | installed major |
| Signal forms | Preview/stable depending on major | Not available | docs and version |
| Control flow in templates | `@if` | `*ngIf` | template imports |

Do not present one major's forms API as universal. If typed forms are unavailable, keep runtime validation and template checks instead of pretending the types exist.

## Correctness, security and accessibility

- Client validation is UX. The server remains authoritative; never rely on `Validators.required` for security.
- Do not log form payloads containing PII, card numbers or tokens. Redact before reporting.
- Submit sensitive data only over HTTPS and through the project's approved service.
- Every control needs a programmatic label; placeholders are not labels.
- Announce errors and pending state; manage focus on submit.
- Use `fieldset`/`legend` for related controls and keep tab order logical.
- Initialize forms without `window`/`document` so SSR produces the same markup.

## Failure modes and recovery

- **Untyped forms.** `any` values, string-key mistakes and template errors that appear only at runtime. Type the model and the DTO.
- **Two sources of truth.** Copying form values into component state or signals and writing back; they diverge. Keep the form as owner while editing.
- **Validation timing.** All errors on first render, or none because `touched` is never set. Define the timing rule.
- **Async validator races.** Older availability responses overwrite newer ones. Debounce, cancel and test out-of-order responses.
- **Server-error mapping.** A generic banner with no field association, or lost input after failure. Map and preserve.
- **Dynamic-array identity.** Index tracking, validators on the wrong row after reorder, lost focus. Use stable ids.
- **CVA mistakes.** Missing `onTouched`, no disabled propagation, wrong value type.
- **Reset semantics.** `reset()` clears values unexpectedly or leaves server errors behind.
- **Accessibility gaps.** Placeholder-as-label, unassociated errors, color-only indication, no summary focus.
- **Security.** Treating client validation as sufficient, unsafe transport, or PII in logs.
- **Stop conditions.** Unknown backend contract, unknown major where typed forms differ, or an accessibility requirement needing specialist review. Report what is blocked.

## Verification and completion criteria

```bash
ng version
npx tsc --noEmit
npm test -- --watch=false     # validator, group and template tests
npm run lint
npm run build
```

Test scenarios: validators as pure functions; group tests for cross-field rules; async validator tests with fake time and out-of-order responses; a keyboard-only completion of the form; error announcement and focus on submit; a failed submit that preserves input; an SSR render where applicable.

Completion means: the typed form model and DTO mapping are documented; validation authority is assigned; error timing and accessibility are specified; async cancellation and submission state are handled; and the executed commands and results are reported. Do not claim an unrun check passed.

## Related first-party skills

- `angular` - parent entry point.
- `angular-components` - form-field components and projection.
- `angular-reactivity` - value/status streams, signals and cleanup.
- `angular-services` - submission and data-access services.
- `angular-routing` - unsaved-changes guards and route-scoped form state.
- `angular-testing` - validator, form-group and UI tests.
- `frontend-forms`, `frontend-accessibility` - generic form UX and accessibility method.
- `backend-validation` - authoritative server-side rules.
- `typescript` - typed form generics and DTO mapping.

## External recommendations

`angular-official` is available conditionally (repository `angular/skills`, selector `angular-developer`). It is disabled by default, has no repository license metadata, and must be license-checked before use. Never install, copy or bundle it. First-party fallback: this skill and `angular.dev`.

## Sources

Checked 2026-12-08; all URLs returned HTTP 200 on that date.

- Angular forms guide - https://angular.dev/guide/forms
- Reactive forms - https://angular.dev/guide/forms/reactive-forms
- Typed forms - https://angular.dev/guide/forms/typed-forms
- Form validation - https://angular.dev/guide/forms/form-validation
- Dynamic forms - https://angular.dev/guide/forms/dynamic-forms
- `ControlValueAccessor` API - https://angular.dev/api/forms/ControlValueAccessor
- Angular version compatibility - https://angular.dev/reference/versions

Version caveats: documentation is Angular v22 (site build v22.3.2); the installed project may be older. Angular 22 requires TypeScript `>=6.0.0 <6.1.0` and RxJS `^6.5.3 || ^7.4.0`. Typed forms and `NonNullableFormBuilder` are not available in every older major, and signal forms are version-gated.

## Reference map

- `references/forms-and-validation.md` - model choice, typed controls, validator decision table and error/accessibility matrix. Load while designing a form.
- `references/dynamic-forms-and-cva.md` - `FormArray` identity, conditional fields, server-error mapping and the full `ControlValueAccessor` checklist. Load for dynamic or custom controls.
- `references/failure-modes.md` - typing, timing, races, array identity, CVA and accessibility failures with recovery.
- `references/sources.md` - source table with versions, dates and caveats.
