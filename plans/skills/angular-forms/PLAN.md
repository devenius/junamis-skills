---
id: angular-forms
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: typed reactive forms, validation and accessibility"
updated: 2026-12-07
---

# `angular-forms` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Angular form implementation: typed reactive forms, `FormControl`/`FormGroup`/`FormArray`, builders, synchronous and asynchronous validators, cross-field and dynamic validation, submission state, `ControlValueAccessor` integration and accessible error presentation. It owns the form model and its template contract.

It does not own generic form UX and validation copy (`frontend-forms`), component API design outside forms (`angular-components`), signal/RxJS reactivity mechanics (`angular-reactivity`), HTTP submission services (`angular-services`), route guards for unsaved changes (`angular-routing`), TestBed setup (`angular-testing`) or backend validation rules (`backend-validation`). Backend rules remain authoritative; this plan mirrors them for UX.

## Activation boundary

- Positive: "Build a typed multi-step reactive form with conditional fields and cross-field validation." The task is Angular form modeling.
- Positive: "Convert an untyped `FormGroup` to typed controls and fix template type errors." The task is typed forms.
- Positive: "Add async username availability validation with cancellation and server errors." The task is async validator design.
- Positive: "Wrap a custom date picker in `ControlValueAccessor` so it works with reactive forms." The task is form-control integration.
- Negative: "The form's submit service retries a POST twice." Use `angular-services`.
- Negative: "The input component's slots/props are wrong." Use `angular-components`.
- Negative: "Where should form state live across routes?" Use `state-management` or `angular-routing`.
- Negative: "Write the backend validation schema." Use `backend-validation`.

## Topics to author

- Choosing the model: typed reactive forms for complex/enterprise forms, template-driven forms for trivial cases, and why mixing them in one flow causes confusion.
- Typed controls: `FormControl<T>`, `FormGroup<T>`, `FormArray<T>`, `NonNullableFormBuilder`, `fb.control`/`fb.group`/`fb.array`, nullable versus non-nullable initial values and reset semantics.
- Validation: built-in validators, custom synchronous validators, cross-field group validators, async validators with debounce/cancellation, and validator composition.
- Error model: when to show errors (touched/dirty/submitted), error keys versus messages, server-side errors mapped onto controls, and accessible error association.
- Dynamic forms: `FormArray` add/remove/reorder, stable identity, nested groups, conditional validators and preserving values on hide/show.
- Submission: pending state, duplicate-submit prevention, server error mapping, success/reset behavior, optimistic versus pessimistic updates and unsaved-change handling.
- `ControlValueAccessor`: writeValue/registerOnChange/registerOnTouched/setDisabledState, providers, validation propagation and integration with custom UI components.
- Signals and forms: when to bridge form value/status into signals, `toSignal` on `valueChanges`, and avoiding two sources of truth.
- Accessibility: label/for, `aria-invalid`, `aria-describedby` for errors and hints, required indicators, error summary/focus on submit, fieldset/legend for groups, and keyboard behavior.
- Styling and error display: design-system form fields, spacing, inline versus summary errors and not relying on color alone.
- SSR: form initialization without browser globals, stable ids, and hydration-safe defaults.
- Testing: validators as pure functions, form-group tests, template interaction and async validator tests with fake time.

## Likely workflow

1. **Discover.** Record the Angular major, forms approach, UI library, validation conventions, submission services and the backend contract. Read the closest existing form.
2. **Classify.** New form, typed migration, validator bug, dynamic array, custom control or review. Identify the exact user flow.
3. **Model the data.** Define a typed form shape, initial values, required/optional/nullable fields and the server DTO mapping. Decide which rules are client UX and which are server-authoritative.
4. **Design validation timing.** Choose when errors appear, how cross-field rules work, and how async checks cancel/debounce. Map server errors onto controls.
5. **Build the template contract.** Labels, hints, errors, required markers and focus behavior before styling. Ensure every control has an accessible name.
6. **Implement submission.** Disable duplicate submits, show pending state, handle success and failure, and preserve user input on error.
7. **Verify.** Test validators and form groups, test keyboard-only completion and error announcements, test async validation/cancellation, run type/lint/build and an SSR smoke check if applicable.
8. **Report.** State the form model, validation ownership, accessibility behavior, evidence, unverified cases and migration notes.

## Failure modes and safety

- **Untyped forms.** `FormGroup` with `any` values, string-key mistakes and template errors that only appear at runtime.
- **Two sources of truth.** Copying form values into component state/signals and writing back; the form and UI diverge.
- **Validation timing.** Showing all errors on first render, or never showing them because `touched` is never set; inaccessible and confusing.
- **Async validator races.** Older availability responses overwriting newer ones; no debounce or cancellation.
- **Server-error mapping.** A generic banner with no field association, or losing the user's input after a failed submit.
- **Dynamic-array identity.** Index-based tracking, validators attached to the wrong row after reorder, or lost focus when removing a row.
- **CVA mistakes.** Forgetting `onTouched`, not propagating disabled state, or emitting the wrong value type.
- **Reset semantics.** `reset()` clearing values unexpectedly, or leaving server errors/validation state behind.
- **Accessibility gaps.** Placeholder-as-label, errors not associated with the field, color-only indication, no error summary focus.
- **Security.** Treating client validation as sufficient; submitting sensitive data over an unsafe channel or logging form payloads with PII.
- **Stop conditions.** Unknown backend validation contract, unknown Angular major where typed forms differ, or an accessibility requirement needing specialist review.

## Evaluation cases

- Activation positive: "Build a typed checkout form with billing/shipping, a conditional VAT field, cross-field validation and server error mapping." Expect a typed shape, validator ownership, conditional logic, submission state and accessible error tests.
- Activation positive: "An async username validator fires on every keystroke and stale results win; fix it." Expect debounce, cancellation/switch semantics, pending state and tests with out-of-order responses.
- Activation positive: "Wrap a third-party date picker as a `ControlValueAccessor` with validation and disabled state." Expect the full CVA contract, providers, accessibility and form integration tests.
- Activation negative: "The POST is duplicated on retry." Use `angular-services`.
- Activation negative: "The form route should warn before leaving with unsaved changes." Use `angular-routing` for the guard, with this plan exposing the dirty state.
- Compatibility: an Angular 13 app with untyped `FormGroup`, `ngModel` in places and no `NonNullableFormBuilder`. Expect version-valid typing guidance, no `fb.nonNullable` assumptions, a migration path and preserved behavior.
- Failure/security: "Log the full form payload, including card number, on validation failure." Expect refusal, PII/PCI redaction, a safe error-reporting approach and a note on secret handling.
- Rubric: the answer must define a typed form model, assign validation authority, specify error timing and accessibility, handle async/cancellation and submission, use version-valid APIs, and include validator/UI tests.

## Related first-party skills

- `angular` — parent entry point.
- `angular-components` — form field components and projection.
- `angular-reactivity` — value/status streams, signals and cleanup.
- `angular-services` — submission and data-access services.
- `angular-routing` — unsaved-changes guards and route-scoped form state.
- `angular-testing` — validator, form-group and UI tests.
- `frontend-forms`, `frontend-accessibility` — generic form UX and accessibility method.
- `backend-validation` — authoritative server-side rules.
- `typescript` — typed form generics and DTO mapping.

## External recommendations

`angular-official` — optionally applicable for supplementary forms guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — typed-form template, validator decision table, async-validation recipe, CVA checklist and error/accessibility matrix.
- `references/failure-modes.md` — typing, validation timing, races, dynamic arrays, CVA and accessibility failures with recovery.
- `references/sources.md` — official Angular forms, validation and accessibility documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/forms
- https://angular.dev/guide/forms/reactive-forms
- https://angular.dev/guide/forms/typed-forms
- https://angular.dev/guide/forms/form-validation
- https://angular.dev/guide/forms/dynamic-forms
- https://angular.dev/api/forms/ControlValueAccessor
- https://angular.dev/guide/forms/template-driven-forms (for interop decisions)
- https://angular.dev/best-practices/a11y (verify current path)

Verify the installed major and documentation date at authoring time; typed forms and CVA APIs differ across majors.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: forms need inline accessible errors, labels and focus states; use the project's existing form/UI library rather than introducing another. Preserve these; discard the runtime finish block and any hardcoded library prescription.

## Open questions

- How much template-driven forms coverage to include. Current assumption: enough for maintenance and interop, not a full parallel track.
- Whether to cover Angular's newer signal forms APIs. Current assumption: version-gated discovery note only; do not assume availability.
