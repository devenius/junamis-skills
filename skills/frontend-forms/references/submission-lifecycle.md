# Form submission lifecycle

## When to load this reference

Use when designing or debugging pending states, duplicate-submit prevention, server field errors, timeout and network recovery, multi-step forms, uploads and offline submission.

## State model

```ts
type FormState =
  | { status: "editing"; values: Values; errors: FieldErrors }
  | { status: "submitting"; values: Values; operationId: string }
  | { status: "invalid"; values: Values; errors: FieldErrors; summary: boolean }
  | { status: "failed"; values: Values; kind: "network" | "timeout" | "rate-limit" | "auth" | "server"; message: string; correlationId?: string }
  | { status: "succeeded"; result: Result };
```

Values survive every state except confirmed success. A failed submission returns to `editing` with a form-level message and any field errors. Do not model submission with a single `isSubmitting` boolean that can be false while a request is still in flight.

## Single-flight submission

Use three layers:

1. **UI guard:** mark the control busy and prevent a second activation. Keep it focusable and announce the pending state.
2. **Handler guard:** a synchronous flag or in-flight promise check, because a disabled button does not stop Enter-key submission or a second event before the render commits.
3. **Server idempotency:** an idempotency key or unique constraint for creates and other non-idempotent actions. The server must be the final defense.

```html
<button type="submit" aria-disabled="true" aria-describedby="submit-status">
  Saving…
</button>
<p id="submit-status" role="status">Saving your changes.</p>
```

Prefer `aria-disabled` plus a guard over the native `disabled` attribute when disabling would remove focus or make the pending state unreadable. If you use native `disabled`, move focus to a stable element and provide an accessible status.

## Pending behavior

- Announce the start once: "Saving", "Sending invitation", "Uploading 2 of 3 files".
- Keep the form values visible. Do not replace the form with a full-page spinner.
- Do not claim success before the response. A pending state is not a receipt.
- If the operation can take longer than the product's threshold, explain what is happening and whether leaving the page is safe.
- Offer cancel only if the request is actually aborted and the server will not complete it. A cancel button that hides the UI while the write continues is misleading.
- On success, announce the result and navigate or reset deliberately. Do not reset before the server confirms.

## Mapping server failures

| Response | Field behavior | Form behavior | User action |
|---|---|---|---|
| 400/422 with field errors | Attach each message to its control; mark invalid | Summary plus focus | Correct and resubmit |
| 400/422 without field mapping | No field changes | Form-level message; log the contract gap | Correct or contact support |
| 401 | Preserve values | Re-authenticate, then return to the same form | Sign in again |
| 403 | Preserve values | Explain the permission boundary | Request access |
| 409 conflict | Show the conflicting field or record | Explain the conflict and the resolution | Merge or reload |
| 429 | Preserve values | Show when to retry; honor `Retry-After` | Wait, then retry |
| 500/502/503 | Preserve values | Correlation ID and retry affordance | Retry or use a fallback |
| Network failure/timeout | Preserve values | Explain that the result is unknown | Retry safely; do not duplicate |

The most dangerous case is a timeout after a create: the client does not know whether the record exists. Use an idempotency key so a retry is safe, or provide a "check status" path. Do not tell the user it failed when it may have succeeded.

## Multi-step forms

- Validate the current step before advancing, but keep a final server validation before commit.
- Preserve all steps in memory or approved storage; do not lose earlier answers on Back.
- Make Back non-destructive. If the user changes an earlier answer, revalidate dependent steps.
- Show progress as "Step 2 of 4" with the step name, not a bare percentage.
- On the final failure, return to the step containing the error and focus its summary.
- Do not submit partial records unless the product explicitly supports drafts; if it does, label them as drafts.

## File uploads

- Accept and validate on the server by content, not only by extension or MIME type supplied by the client.
- Show per-file progress and per-file failure; one failed file must not erase the others.
- Enforce size and count limits in the UI and on the server.
- Provide a remove action with an accessible name that includes the file name.
- Do not place signed upload URLs with long-lived credentials in the page. Use short-lived, scoped URLs from the server.
- On retry, avoid uploading completed files again.

## Offline and unreliable networks

Only queue a submission when the product defines replay and conflict behavior. When queued:

- Show "Queued — will send when connected" and the number of queued items.
- Store the minimum data needed; scope it to the user; expire it.
- Replay in order when connectivity returns, with idempotency keys.
- Surface conflicts and failures; never silently drop a queued item.
- Clear the queue on sign-out or identity change.

For forms that must not be queued (payments, destructive actions, permission changes), block with an explanation and preserve the draft.

## Security checklist

- CSRF protection on state-changing submissions, using the framework's supported mechanism.
- Server-side validation and authorization for every field that affects access or money.
- No sensitive values in URLs, referrers, analytics, error trackers or logs.
- File uploads constrained by size, type and content, stored outside the web root or in object storage with scoped access.
- Rate limiting and abuse controls on public forms.
- Autocomplete tokens correct so password managers and browsers fill the right fields.
- Success and failure pages do not expose another user's data through a guessable URL.

## Test matrix

| Scenario | Expected |
|---|---|
| Submit twice quickly | One request; pending state remains coherent |
| Server returns field errors | Values preserved; fields marked; summary focused |
| Server returns an unmapped error | Form-level message; no false field highlight |
| Request times out after create | Values preserved; retry uses the same idempotency key |
| Session expires | Values preserved; return to form after sign-in |
| Back during a multi-step flow | Earlier answers preserved and editable |
| One upload fails | Other files remain; retry only the failed file |
| Offline submit | Queued or blocked according to policy; no false success |
| Success | Values reset only after confirmation; result announced |

## Sources

- MDN, Client-side form validation (2026-10-09) and `HTMLFormElement.requestSubmit()` (2025-06-23) — accessed 2026-12-07.
- MDN, HTTP 429 (2026-06-22) and `Retry-After` (2025-11-21) — accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 3.3.1, 3.3.3, 3.3.7, 4.1.3 — accessed 2026-12-07.
- web.dev, Learn Forms, accessed 2026-12-07.
