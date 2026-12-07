# Endpoint failure catalogue

## When to load this reference

Load when a Next.js action or Route Handler fails in review or production: a caller bypasses the UI, a response leaks internals, a retry duplicates a record, a webhook is replayed, an upload exhausts memory, or a status code misleads the client. Load it to diagnose the failure and choose a regression test.

## 1. Triage first

Establish the **surface** (Route Handler, Server Action, Pages Router API route, proxy or direct data call), the **caller** (browser, direct POST, partner, webhook, cron), the **failed boundary** (authentication, authorization, validation, contract, persistence, idempotency, runtime) and whether the failure is **active**. If credentials, personal data or money are exposed, contain first: rotate the secret, disable the path, preserve logs, then fix. Do not paste secrets or full payloads into a ticket.

## 2. Security failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Action treated as private | A non-admin invokes it by direct POST | Add authentication and ownership checks inside the action | Negative direct-POST test per action |
| Missing ownership check | Any logged-in user edits another user's row | Filter by owner or tenant in the data call; return not found | Authorization matrix per function |
| Proxy mistaken for authorization | The route is reachable by bypassing the matcher | Add the check in the handler; treat proxy as routing | Test the endpoint directly |
| Mass assignment | Client changes `role`, `ownerId`, `status` or price | Whitelist writable fields; derive server-owned values | Strict schema for unknown fields |
| IDOR through route param | Changing an ID returns another tenant's data | Scope the query by the session principal | Cross-tenant test per endpoint |
| Secret in a client module | A token appears in the browser bundle | Rotate the secret; move the module behind `server-only`; rebuild | Bundle inspection and boundary lint |
| Cached private response | A CDN serves one user's data to another | Purge; make the response private or no-store | Review cache headers |

## 3. Contract and status failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| `200` with `{ error }` | Clients cannot distinguish success from failure | Introduce an error envelope and status mapping | Contract table before implementation |
| Validation returns `500` | Bad input looks like a server bug | Catch schema errors and return `400`/`422` with fields | Parse at the boundary |
| Auth failure returns `200` | Client retries or shows stale data | Return `401`; use `403` for authenticated-but-forbidden | One status convention |
| Creation returns `200` | Client cannot find the new resource | Return `201` with `Location` | Explicit success shape |
| Unsupported method returns `200` | A `PUT` accidentally updates through `POST` | Export only supported methods; let Next.js return `405` | Method matrix test |
| Missing `Allow` or `Vary` | Clients cannot discover methods, or a cache mixes representations | Let Next.js add `OPTIONS`, or set `Allow`; add `Vary: Accept` | Header assertion test |
| Wrong content type or missing `Retry-After` | Client parses the body incorrectly or retries too fast | Set `Content-Type`; add `Retry-After` to `429`/`503` | `curl -i` and rate-limit tests |

## 4. Validation and body failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| `FormData.get()` type assumption | A `File` or `null` reaches string logic | Parse with a schema that distinguishes string, file and absent | Typed form parser |
| Body read twice | Second read throws or returns empty | Clone before the first read, or reuse the parsed value | Single-parse structure |
| Unbounded body | Memory spike or a host `413` | Add a size limit and stream large payloads | Limit at proxy, route and provider |
| Unknown JSON fields accepted | Hidden fields reach the database | Reject or strip unknown keys | Strict schema |
| Unvalidated scalar or identifier | A cast error becomes `500`, or a string is compared as a number | Coerce, bound and validate before querying | Parameter and malformed-body tests |

## 5. Idempotency and retry failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Duplicate create after timeout | Two invoices or charges | Reconcile or refund; add a key | `Idempotency-Key` plus unique constraint |
| Same key, different payload | Wrong resource silently returned | Return `409` for a fingerprint mismatch | Store and compare a request hash |
| Webhook redelivery duplicates a side effect | Two emails or two credits | Deduplicate and make the worker idempotent | Unique event ID table |
| Blind retry of a non-idempotent action | Repeated writes | Stop retries; reconcile by status | Retry only safe methods or keyed creates |
| Retry after commit is unknown | Client cannot tell whether the write happened | Add a status lookup or idempotency key | Contract includes a reconciliation path |

## 6. Webhook and upload failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Signature compared with `===` | Timing leak; weak review signal | Use `crypto.timingSafeEqual` on equal-length buffers | Constant-time helper |
| Body parsed before verification | Signature never matches | Read raw bytes first; parse after verification | Raw-body test |
| Replay accepted | An old event is processed again | Add timestamp tolerance and event deduplication | Replay test |
| Slow acknowledgement | Provider retries; duplicates pile up | Acknowledge after persist/enqueue; move work to a worker | Timeout budget |
| `after()` used for critical work | Email or payment is lost when the process stops | Move to a durable queue or outbox | Durability requirement |
| Upload held in memory or trusted filename | OOM, path traversal or overwritten objects | Stream to storage, cap size, generate the key server-side | Oversize and storage-key tests |
| Inline user HTML/SVG | Stored XSS on the app origin | Serve as attachment or from a separate origin | Header and type test |

## 7. Runtime and deployment failures

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Node API on edge | Build passes, runtime throws | Move the route to Node.js or use a compatible API | Runtime check per route |
| Action ID from an old build | "Failed to find Server Action" after deploy | Ask the user to refresh; use a rolling deploy | Stable encryption key and retry UI |
| Different action keys per instance | Actions fail intermittently in self-hosting | Set a shared `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | Deployment configuration test |
| Handler or proxy body limit | Request times out or upload is truncated | Move slow work to a queue; exclude uploads from the matcher | Duration and body-size matrix |
| Route/page conflict | Build fails at the same segment | Move the handler to a distinct path | Route structure review |

## 8. Recovery order

1. **Contain.** Disable the endpoint, revoke the key, block the origin or stop the worker.
2. **Preserve evidence.** Keep structured logs, request IDs and the deployed version; never log secrets or full bodies.
3. **Repair data and fix the boundary.** Reconcile duplicates, reverse unauthorized changes, add the missing check at the narrowest correct layer.
4. **Add a regression test.** Reproduce the exact bypass or duplicate, keep the test, and review sibling endpoints for the same pattern.
5. **Record the gap.** If the runtime or external contract prevented verification, state it rather than claiming closure.

## Sources

- Next.js, *Server Actions and Mutations*, last updated 2026-11-11, accessed 2026-12-07: https://nextjs.org/docs/app/guides/server-actions
- Next.js, *Data Security*, last updated 2026-11-11, accessed 2026-12-07: https://nextjs.org/docs/app/guides/data-security
- Next.js, *Route Handlers*, last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Backend for Frontend*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js, *after*, last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/after
- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- OWASP, *File Upload Cheat Sheet*, accessed 2026-12-07: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- OWASP, *Insecure Direct Object Reference Prevention Cheat Sheet*, accessed 2026-12-07: https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
