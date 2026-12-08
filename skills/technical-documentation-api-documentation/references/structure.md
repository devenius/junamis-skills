# Structure for API documentation

## When to load this reference

Load when deciding which pages an API docs set needs, how a reference entry is shaped, or where the auth, error and lifecycle material belongs.

## Page set

A usable API documentation set usually has these pages. Not every API needs every page, but a missing page should be a decision, not an omission.

| Page | Reader's question | Primary content |
|---|---|---|
| Quickstart / how-to | "How do I make my first call?" | Get a credential, send one request, read the response |
| Authentication | "How do I prove who I am?" | Credential source, header format, scopes, refresh, rotation, common failures |
| API reference | "What exactly does this operation do?" | One entry per operation, generated from the contract |
| Concepts / explanation | "Why is it designed this way?" | Resources, lifecycle, consistency, idempotency, pagination model |
| Errors | "The call failed; what now?" | Error catalog with codes, causes, retryability and actions |
| Rate limits and quotas | "Why am I being throttled?" | Limits, headers, backoff, burst behavior, increase process |
| Versioning and deprecation | "Is it safe to upgrade?" | Version scheme, compatibility promise, deprecation and sunset policy |
| Changelog / migration | "What changed and what must I do?" | Dated entries, breaking changes, migration guides |
| Tutorial | "Teach me by doing." | One end-to-end task on sandbox data |

Use Diátaxis to separate them: reference is lookup-shaped, how-to is task-shaped, explanation is understanding-shaped, tutorial is learning-shaped. A page with one primary purpose is easier to maintain and easier to test.

## Anatomy of a reference entry

For each operation, keep a stable order so readers can scan:

1. **Summary and intent.** One sentence on what the operation does and when to use it.
2. **Signature.** HTTP method, path, operation ID.
3. **Auth and scopes.** Which security scheme and scopes are required.
4. **Path and query parameters.** Name, type, required or optional, default, constraints, example.
5. **Request body.** Media type, schema link, required fields, field constraints, a complete example.
6. **Responses.** One block per status code: meaning, media type, schema, example.
7. **Errors.** Problem type or error code, cause, retryable, client action.
8. **Side effects and idempotency.** What changes, whether retries are safe, which key makes it idempotent.
9. **Related links.** Concepts that explain the model, and neighboring operations in the task.

Do not repeat the whole schema in prose. Show the shape in an example and link to the schema component. Do describe constraints a schema cannot express: ordering, eventual consistency, permissions, business rules.

## Authentication page

Document the flow, not only the header:

- Where a credential comes from (dashboard, OAuth authorization server, CLI).
- Exactly how it is sent, with a redacted example.
- Scopes or permissions and what each unlocks.
- Lifetime, refresh, rotation and revocation.
- The difference between 401 (not authenticated) and 403 (authenticated, not allowed).
- What must never be logged or pasted into a support ticket.

## Error catalog

Use a table with one row per error, not per status code alone:

| Status | Type / code | Cause | Retry? | Client action |
|---|---|---|---|---|
| 400 | `validation_error` | Body fails schema | No | Fix fields named in `detail` |
| 401 | `invalid_token` | Missing or expired token | After refresh | Refresh and retry once |
| 403 | `insufficient_scope` | Token lacks scope | No | Request the scope |
| 409 | `conflict` | Version mismatch | No | Re-read and retry with new version |
| 429 | `rate_limited` | Quota exceeded | Yes | Back off using `Retry-After` |
| 503 | `unavailable` | Temporary dependency failure | Yes | Exponential backoff and jitter |

If the API uses RFC 9457 problem details, document the `type` URI for each problem and state that clients must ignore unknown extension members. Include a sample error body.

## Examples

- Every example is complete: base URL, method, path, headers, auth placeholder, body, expected status and response.
- Show the error beside the success when the contrast teaches something.
- Use one consistent fictional dataset across the page so the reader can follow state.
- Prefer a language the project supports; include curl as the universal baseline.
- Keep examples short enough to read and real enough to run.

## Page furniture

Each page states audience, API version, owner, status and last-reviewed date where the repository tracks them. Add navigation entries and inbound links when creating a page, and redirect when moving one.

## Sources

- Diátaxis, https://diataxis.fr/ , checked 2026-12-08.
- OpenAPI Specification, https://spec.openapis.org/oas/ , checked 2026-12-08.
- RFC 9457, Problem Details for HTTP APIs, https://www.rfc-editor.org/rfc/rfc9457.html , July 2023, checked 2026-12-08.
- Write the Docs documentation guide, https://www.writethedocs.org/guide/ , checked 2026-12-08.
