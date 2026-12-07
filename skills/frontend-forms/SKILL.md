---
name: frontend-forms
description: "Build and review accessible, resilient web forms: semantic labels and grouping, native and server validation, inline and summary errors, pending and submission states, network failure recovery, and safe handling of sensitive fields. Use when creating a form, fixing validation or error announcements, preventing duplicate submissions, or reviewing form accessibility and security. Framework-independent; load a framework skill only for adapter details."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend forms

## Purpose and activation

Produce a form that is understandable before interaction, forgiving during entry, explicit about what is wrong, safe while submitting and recoverable after failure. The deliverable is semantic markup, a validation policy split correctly between client and server, accessible error wiring, and a tested submission lifecycle.

Activate this skill when:

- Building or changing a form, including search, filters, checkout, settings, uploads and multi-step flows.
- Field errors are missing, appear at the wrong time, are announced poorly, or are not associated with their fields.
- Submission can be triggered twice, loses data on failure, or shows a pending state with no recovery.
- Validation rules exist only on the client, or server field errors are not mapped back to inputs.
- Reviewing labels, autocomplete, keyboard behavior, target size or authentication forms.

## When not to use

- **Caching, retries and invalidation of the submitted request.** Use `frontend-data-fetching`; this skill owns the form's pending and failure states.
- **General loading, empty and offline presentation outside a form.** Use `frontend-feedback`.
- **Where form state lives across routes or stores.** Use `frontend-state`.
- **Authorization policy, session design or credential storage.** Use `authentication` and `authentication-authorization` (planned), plus `security`.
- **Server-side validation, schema and error contract.** Use `backend-validation` and `backend-http-api`; the server remains authoritative.
- **Visual layout, spacing and design-system variants.** Use `frontend-layout`, `frontend-components` or `ui-ux-design`.
- **Full accessibility audit.** Use `frontend-accessibility`; this skill owns form semantics and error behavior.
- **Framework-specific form libraries or server actions.** Use the detected `react`, `vue`, `angular`, `svelte` or `solidjs` skill for adapter details.

## Project discovery

1. **Purpose and users.** What decision does the form support, who completes it, on which devices, and with what assistive technology?
2. **Fields and obligations.** Required versus optional, sensitivity, expected format, allowed values, and which data already exists elsewhere.
3. **Validation contract.** Which rules are client-only convenience, which are server-authoritative, and what shape field errors take in the response.
4. **Submission semantics.** Create, update or delete; idempotent or not; reversible or not; what happens on timeout, duplicate submit and partial success.
5. **Existing patterns.** Component library, error summary, toast policy, focus behavior, i18n and RTL conventions, and whether a form library is already in use.
6. **Security context.** Authentication state, CSRF protection, rate limiting, upload constraints, and where values appear in logs, URLs or analytics.
7. **Constraints.** No-JavaScript baseline, legacy browser support, offline requirement, performance budget, and legal or consent requirements.
8. **Test harness.** Unit, integration and end-to-end tools; ability to force server field errors, delays and timeouts.
9. **Acceptance criteria.** The successful submission, the visible error behavior and the recovery path that prove completion.

## Workflow

1. **Start with semantic HTML.** Use a real `<form>`, one `<label for>` per control, correct `type`, `name`, `autocomplete`, `inputmode`, `required` and grouping with `<fieldset>`/`<legend>`. Prefer native controls and native constraint validation before adding a library.
2. **Write labels as instructions, not placeholders.** The label states what is needed; the description states format and constraints; the placeholder is only a short example. Never use the placeholder as the only label.
3. **Group related controls.** Use fieldsets for radio groups, address blocks and repeated sections. Give each group an accessible name. Keep the reading and tab order aligned with the visual order.
4. **Choose validation timing deliberately.** Validate format on blur after the first interaction; validate required fields on submit; revalidate on change once a field is already marked invalid. Do not show errors while the user is still typing the first attempt.
5. **Use the platform, then extend.** Let the browser block clearly invalid submissions and expose `validationMessage`; add custom messages only where the native text is insufficient. Keep server validation authoritative and mirror its rules for fast feedback, never as a security control.
6. **Wire errors to fields.** Set `aria-invalid="true"`, reference the message with `aria-describedby`, and render the message next to the field. Use text and an icon as well as color. For long forms, add an error summary at the top with links to each invalid field and move focus to it on submit.
7. **Preserve input.** Never clear values on validation failure, network failure or timeout. Keep the user's draft across steps and re-renders. On a failed upload, keep the rest of the form intact.
8. **Make submission single-flight.** Disable or mark the submit control busy, guard the handler, and send an idempotency key for creates. Do not rely on a disabled button alone; keyboard submit and retries must also be guarded.
9. **Define pending behavior.** Announce "Submitting" through a status node, keep the form values visible, and avoid blocking the whole page. If the operation is long, say what is happening and offer a safe cancel only when cancellation is real.
10. **Map failures to action.** Server field errors go back to their fields and the summary; authentication expiry returns to the same form after sign-in; rate limiting explains when to retry; server failure preserves the draft and offers retry. Never discard the form because the response was unparseable.
11. **Protect sensitive values.** Use approved autocomplete tokens, allow password managers and paste, never log field values, never put secrets in URLs, and clear sensitive values only after confirmed success. Client validation is usability, not authorization.
12. **Verify with keyboard, failure and no-JavaScript paths.** Record evidence for each, then report what was not exercised.

### Validation decision points

| Situation | Safe default | Alternative | Decide by |
|---|---|---|---|
| Simple format rule | Native constraint plus server rule | Custom validator | Whether native messages meet the content and i18n needs |
| Async uniqueness check | Check on blur, show checking state, recheck on submit | Check on every keystroke with debounce | Cost of the request and risk of revealing account existence |
| Field error | Inline message plus `aria-invalid` | Error summary only | Form length and whether the field is off-screen |
| Long multi-step form | Per-step validation plus a final server check | Validate all on final submit | Whether users can safely proceed with incomplete data |
| Duplicate-sensitive create | Pending guard plus idempotency key | Client-only disable | Whether the server can deduplicate |
| Destructive action | Explicit confirmation and pessimistic submit | Optimistic with undo | Reversibility and impact |
| Password field | Allow paste and password managers | Reveal toggle with an accessible label | Security policy; blocking paste is rarely justified |

## Correctness, security and operations

- **Correctness.** One validation result per field per attempt. Server field errors must map to the exact control; unmapped errors need a form-level message. Trim and normalize only where the server does the same.
- **Security.** Treat every value as untrusted at the server. Do not rely on `required`, `pattern`, disabled fields or hidden inputs for authorization. Protect state-changing submissions against CSRF using the framework's mechanism. Apply upload type, size and content checks server-side. Avoid reflecting unsanitized values into HTML, error text or logs.
- **Privacy.** Do not send field values to analytics, error trackers or URLs. Redact sensitive fields in logs and support tooling. Explain why sensitive data is collected and how long it is retained where the product requires it.
- **Accessibility.** Labels, instructions, errors and grouping must be programmatically associated. Error text must not rely on color. Target size should meet the project's WCAG obligations. Do not block paste in password fields; WCAG 2.2 SC 3.3.8 addresses accessible authentication. Keep focus visible and do not trap it.
- **Performance.** Validation on every keystroke can hurt INP on low-end devices; debounce expensive work and keep the common path synchronous. Avoid loading a large schema or date library before the form is needed.
- **Internationalization.** Do not hardcode date, number, currency or address formats. Keep error copy externalized and allow it to grow; test RTL and long translations. Use `autocomplete` tokens rather than guessing user data.
- **Version-dependent advice.** Native constraint validation, `requestSubmit()` and autocomplete token support vary by browser. Confirm the supported matrix before relying on a specific behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Placeholder as label | Field has no accessible name; label disappears on typing | Add a persistent visible label |
| Error not associated | Screen reader reads the field but not the message | Set `aria-invalid` and `aria-describedby`; keep the message in the DOM |
| Premature validation | User is told "invalid" before finishing the first attempt | Validate on blur and submit; revalidate on change after first error |
| Error summary without links | User must hunt for the invalid field | Link each summary item to its control and focus the summary |
| Cleared form on failure | User loses all input after a server error | Preserve values; reset only after confirmed success |
| Double submission | Two records or two charges | Single-flight guard plus server idempotency |
| Disabled submit forever | Validation state never recalculates | Derive validity from current values; keep a visible explanation |
| Mismatched client/server rules | Client accepts what the server rejects, or vice versa | Share the rule source or mirror and test both |
| Unmapped server error | Form shows a generic failure with no field guidance | Define and test the error contract; add a form-level fallback |
| Password paste blocked | Users cannot use password managers | Remove the block; keep strength guidance |
| Autofill breaks state | Framework value and DOM value diverge | Read from the form on submit; support native input events |
| Sensitive value leaked | Password or token in logs, URL or analytics | Stop, redact, rotate if exposed, remove the sink |

If the server error contract or the submission idempotency behavior is unknown, mark that path unverified and report the missing decision. Do not guess that a retry is safe.

## Verification and completion criteria

- **Keyboard:** complete the form with the keyboard only; every control is reachable, focus is visible, groups are understandable, and the error summary moves focus correctly.
- **Screen reader:** confirm each label, description and error is announced with its field; confirm the error summary and pending status are announced once.
- **Validation paths:** submit empty, submit malformed values, trigger a server field error, trigger a form-level error, and confirm values and focus are preserved.
- **Submission paths:** double click or press Enter twice; confirm one request. Force a timeout, a 401, a 429 and a 500; confirm each has a distinct, safe recovery.
- **No-JavaScript baseline:** if the project supports it, confirm the form still submits and the server renders errors. If not, record the decision.
- **Security:** confirm the request carries the expected CSRF protection, that sensitive values do not appear in URLs or logs, and that server-side validation rejects bypassed client rules.
- **Accessibility check:** run the project's automated check if present, then inspect manually; automation does not prove label quality or error comprehension.
- **Evidence:** record commands, browsers, assistive technologies, forced responses, and anything not run.

Complete when every field has an accessible name and error path, validation timing matches the policy, submission is single-flight and recoverable, sensitive data is not exposed, and the listed checks have evidence.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend-feedback` | The form needs general loading, empty or offline presentation beyond submission | This skill owns form-specific pending and error states |
| `frontend-data-fetching` | Retry, cancellation or cache invalidation of the submitted request matters | This skill owns the form lifecycle |
| `frontend-state` | Drafts must survive navigation, reload or multiple tabs | This skill owns field-level state |
| `frontend-accessibility` | A broader audit or assistive-technology programme is needed | This skill supplies form semantics |
| `frontend-security` (planned) | CSRF, uploads, authentication or sensitive-data handling dominates | Add a security review |
| `frontend-performance` (planned) | Validation cost or INP is measured as a problem | This skill supplies the form technique |
| `react` (ready); `vue`, `angular`, `svelte`, `solidjs` (planned) | The project uses a framework form library or server action | Adapter details only |
| `testing` (planned) | A test strategy or new test level is missing | This skill names the scenarios |
| `security` | Trust boundaries, credentials or upload handling are central | Security owns the control decision |
| `ui-ux-design`, `html-css` | Copy, visual hierarchy or semantic markup is the main question | Support only |

## External recommendations

None. No external skill is required, and none is bundled. Form libraries and validation schemas are project dependencies, not skill recommendations; choose them only after discovery, and keep the server authoritative. First-party fallback: this skill, its references, and the framework skill only for adapter behavior.

## Sources

- MDN, Client-side form validation, last modified 2026-10-09; `autocomplete`, last modified 2026-08-27 — accessed 2026-12-07.
- MDN, `aria-invalid` and `aria-describedby`, last modified 2026-11-16; `HTMLFormElement.requestSubmit()`, last modified 2025-06-23 — accessed 2026-12-07.
- WHATWG HTML Living Standard, form control infrastructure and constraint validation, accessed 2026-12-07.
- W3C WAI, Forms Tutorial, accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024: SC 1.3.1, 3.3.1, 3.3.2, 3.3.3, 3.3.7, 3.3.8, 4.1.3 — accessed 2026-12-07.
- web.dev, Learn Forms, accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Field anatomy](references/field-anatomy.md) | Writing labels, descriptions, grouping, error wiring, autocomplete tokens and error summaries |
| [Submission lifecycle](references/submission-lifecycle.md) | Designing pending, double-submit, server-error, timeout, multi-step and upload behavior |
| [Failure modes](references/failure-modes.md) | Diagnosing inaccessible errors, lost input, duplicate submissions, autofill conflicts and sensitive-data exposure |
