# Form failure modes

## When to load this reference

Use when a form is inaccessible, loses data, submits twice, rejects valid input, fails to show server errors, or mishandles sensitive fields.

## Triage sequence

1. Reproduce with the keyboard only.
2. Inspect the accessibility tree for name, description and invalid state.
3. Inspect the network request: payload, headers, status, response body and whether it was sent once.
4. Force a server field error and a form-level error separately.
5. Check the browser console for validation exceptions and unhandled rejections.
6. Check whether the form library's state matches the DOM after autofill and after programmatic resets.

## Symptom table

| Symptom | Likely cause | Fix | Test |
|---|---|---|---|
| Field has no accessible name | Placeholder-only or visually hidden label not associated | Add a visible `<label for>` | Query by label role/name |
| Error not read | Message not referenced or inserted after focus moved | `aria-invalid` + `aria-describedby`; keep node present | Inspect accessible description |
| Error shown while typing | Validation runs on every keystroke before first blur | Validate on blur, then on change after error | Type a partial value and assert no error |
| Valid value rejected | Pattern anchored differently; client rule stricter than server | Align rules and test the boundary values | Table tests for accepted and rejected values |
| Invalid value accepted | Only client validation; server trusts it | Enforce on the server | Bypass the client and submit directly |
| All values lost | Reset on any response or remount of the form | Preserve state until confirmed success | Force 500 and assert values remain |
| Duplicate create | No handler guard or idempotency | Add both; test Enter key and double click | Count requests server-side |
| Button disabled with no reason | Invalid state with no message | Explain what is missing; keep submit available when possible | Keyboard and screen-reader review |
| Server error not visible | Response shape differs from the parser | Define the contract; add a form-level fallback | Return each documented error shape |
| Focus lost after error | Summary or alert replaces the form | Focus the summary; keep the form mounted | Assert active element |
| Autofill not captured | State initialized once from an empty DOM value | Read from the form on submit or listen to input events | Fill via browser autofill |
| Password manager cannot fill | Paste blocked or `autocomplete` wrong | Remove the block; use `current-password`/`new-password` | Password manager and paste |
| Sensitive data in URL | Form method GET for secrets, or analytics captures values | Use POST; redact analytics and logs | Inspect URL, logs, network |
| Upload bypasses limits | Client-only checks | Validate content and size on the server | Upload a renamed oversized file |

## Validation-specific traps

- **Anchoring:** HTML `pattern` is matched against the entire value; a JavaScript `RegExp` used elsewhere may not be. Test with surrounding characters.
- **Whitespace:** trimming on the client but not the server creates mismatched validity. Normalize in one place and test.
- **Number inputs:** `type="number"` rejects some formatted values and exposes spinner behavior; use `inputmode="numeric"` with a text input when formatting matters.
- **Disabled fields:** disabled controls are omitted from submission and are not a security boundary. Use readonly or server-side checks instead.
- **Hidden fields:** users can change them. Never trust a hidden price, role or tenant identifier.
- **Date and time:** timezone and locale conversion can shift the value by a day. Send an unambiguous format and confirm the server interpretation.
- **Conditional required fields:** validate the condition and the field together; hiding a field does not remove its value from state.
- **Async checks:** a slow uniqueness response can arrive after the user changed the value. Bind the result to the value that was checked.

## Error-copy traps

- "Invalid input" does not say what to change.
- "This field is required" is acceptable only when the field is visibly marked and the summary links to it.
- Concatenating a value into an error can reflect untrusted input; escape it or avoid it.
- Translating by concatenating sentence fragments produces broken grammar. Use full messages with placeholders.
- Error text that disappears on scroll leaves the user without guidance. Keep it near the field and repeat it in the summary for long forms.

## Sensitive-data review

- Password fields: allow paste, use the correct `autocomplete`, never log the value, clear only after success, and do not disable the field while showing it.
- Payment fields: use the payment provider's hosted fields where possible; never let card data reach application logs.
- Identity documents: constrain type and size, store outside the public web root, and limit access.
- Error trackers: scrub request bodies, headers and query strings; a form validation exception can carry the whole payload.
- Support tooling: redact values by default; reveal only through an audited path.

If a secret was exposed, stop, redact the artifact, rotate the credential and report the exposure. Do not continue by deleting the log line alone.

## Blocked-work reporting

Report the form as unverified when:

- the server error contract is unknown,
- the test environment cannot force a timeout or a 429,
- the assistive technology needed for confirmation is unavailable,
- the idempotency behavior of the create endpoint is undocumented.

State the missing input and the smallest decision or access that would unblock it. Do not substitute a happy-path screenshot for failure-path evidence.

## Sources

- MDN, Client-side form validation (2026-10-09), `autocomplete` (2026-08-27), `aria-invalid` and `aria-describedby` (2026-11-16) — accessed 2026-12-07.
- WHATWG HTML Living Standard, constraint validation, accessed 2026-12-07.
- W3C WAI, Forms Tutorial, accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 3.3.1, 3.3.3, 3.3.7, 3.3.8 — accessed 2026-12-07.
