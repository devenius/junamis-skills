---
name: nextjs-backend
description: "Use when designing or reviewing a Next.js server endpoint: choosing a Route Handler or a Server Action, defining request and error contracts, validating FormData or JSON, returning correct status codes, adding idempotency, receiving webhooks, handling uploads and streaming, or doing work after the response. Covers the App Router and Pages Router API routes, with version gates for Next.js 14 through 16 and the rule that every Server Action is a public POST endpoint."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js backend

## Purpose and activation

Own the server-side request surface: choose the right primitive, define its contract before writing code, validate and authorize at the boundary, map failures to stable responses, and keep slow or retryable work out of the acknowledgement path. The deliverable is a thin handler or action with an explicit request shape, success shape, error envelope, authorization rule, idempotency decision and negative-path tests.

Activate when:

- A feature needs both an in-app mutation and an endpoint for an external caller.
- A Server Action returns a raw exception, a stack trace or a full database record.
- A Route Handler must return `201`, `204`, a `Location` header, `ETag` or conditional-request behaviour.
- A webhook times out because it performs slow work before acknowledging.
- A file upload has no size limit, type check or storage destination.
- Retries or redeliveries create duplicate records or charges.
- An action is assumed private because the UI only renders it for some users.
- A Pages Router app needs an API route and the team is mixing App Router advice into it.

The task belongs here when the question is **which server primitive handles this request, what contract it exposes, and what must be checked before and after the response**. It does not belong here when the question is the query, the transaction policy or the cache lifetime.

## When not to use

- **The repository, DTO or connection lifecycle.** Use `nextjs-data-access`; this skill calls that layer.
- **Session design, cookie rotation, CSRF policy or authorization rules.** Use `nextjs-authentication`; this skill requires the check at each endpoint.
- **Cache lifetime, tags and revalidation policy.** Use `nextjs-caching`; this skill sets headers only when the endpoint contract requires them.
- **Resource modelling, versioning and general REST design.** Use `api-design-rest` and `backend-http-api` (planned).
- **Transaction isolation, deadlocks and retry policy.** Use `database-transactions` (planned); this skill ensures the action or handler uses one unit of work.
- **Validation technique and schema design outside Next.js.** Use `backend-validation` (planned); this skill applies it to `FormData`, JSON, query strings and route params.
- **Webhook product design and provider event models.** Use `api-design-webhooks` (planned); this skill owns the Next.js handler mechanics.
- **Proxy or middleware routing, host checks and matchers.** Use `nextjs-middleware`; a proxy check is not a substitute for endpoint authorization.
- **A live incident or provider outage.** Stabilize first; use `reliability` or the provider's status process.

## Project discovery

Record evidence before choosing a primitive.

| Area | Evidence to collect |
|---|---|
| Router and version | Installed `next` version; App Router, Pages Router or both; existing `route.ts`, `actions.ts` and `pages/api` conventions. |
| Callers | Browser form, client component, another server, partner integration, webhook provider, cron job. Name every caller. |
| Existing contracts | Request and response shapes, status codes, error envelope, versioning, content types, `Location`/`ETag` usage. |
| Auth model | Session helper, principal shape, ownership checks, role policy, how unauthenticated and forbidden are represented. |
| Validation | Schema library and version, where schemas live, whether the client shares them, how unknown fields are handled. |
| Runtime and host | Node.js, edge, serverless or container; request timeout; body size limits; streaming support; filesystem availability. |
| Side effects | Database writes, emails, payments, queues, object storage; which must be atomic and which may be asynchronous. |
| Observability | Correlation IDs, structured logs, error reporting, rate-limit signals, audit requirements. |
| Compatibility | External clients that cannot change, old app versions during a rolling deploy, Pages Router endpoints still in use. |
| Acceptance | The status/body matrix, duplicate-submission behaviour, webhook replay behaviour and upload limits that prove completion. |

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Next.js 16 | `params` in `RouteContext` are async: `const { id } = await ctx.params`. `RouteContext<'/path/[id]'>` is generated by `next typegen`. | On 15, await params but verify the helper type exists (15.5+). On 14 and earlier, use the synchronous signature the version documents. |
| Next.js 16 | `proxy` replaces `middleware`, runs on the Node.js runtime only, and cannot be configured for edge. | On 15 and earlier, use `middleware` as documented. Do not assume a proxy check authorizes an endpoint. |
| Next.js 15 | Route Handler `GET` is not cached by default; `fetch` is not cached by default. | On 14, `GET` may be cached by default. Check the installed major before copying a caching example; cache policy belongs to `nextjs-caching`. |
| Next.js 15.1 | `after()` is stable. | On 15.0 it was `unstable_after`; on 14 it is unavailable. Use a queue for durability. |
| Next.js 14+ | Server Actions are stable and enabled by default; the `experimental.serverActions` configuration remains experimental. | On 13, verify support and flags before using actions. |
| Next.js 14+ | Action requests are POST-only, capped at 1 MB by default, and action IDs are cached for at most 14 days and can change on a new build. | Set `bodySizeLimit` deliberately and `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` for multi-instance self-hosting. |
| Pages Router | `pages/api/*` uses `req`/`res`, `bodyParser` config and no Server Actions or Route Handlers. | Keep the API-route patterns; do not present App Router primitives as available. |

## Workflow

1. **Discover the caller and the contract.** Complete the table. If an external system calls the endpoint, its constraints win over internal convenience.
2. **Choose the surface.** Use the decision table below. Prefer a Server Action for an in-app mutation tied to a form or transition; prefer a Route Handler for external callers, webhooks, non-HTML responses, streaming, file transfer or explicit HTTP semantics.
3. **Write the contract first.** Request shape, success status and body, error codes, authorization rule, idempotency rule, cache headers and content type. Include the negative cases.
4. **Validate at the boundary.** Parse `FormData`, JSON, query strings and route params into a narrow typed value. Reject unknown or mass-assignment fields. Never pass raw `unknown` or `FormData` deeper than necessary.
5. **Authorize inside the endpoint.** Resolve the session on the server, check resource ownership, and return the correct status. Do not rely on hidden UI, a proxy redirect or a page-level check.
6. **Keep orchestration thin.** Validate, authorize, call one domain or data-layer function, map the result, return a response. Do not compose queries or open transactions in the handler.
7. **Handle side effects.** Use one unit of work for atomic writes, an idempotency key or unique constraint for retries, and a queue for work that must survive the response. Verify webhooks before parsing or processing.
8. **Verify every path.** Test success, validation failure, unauthenticated, forbidden, not found, conflict, rate limit and dependency failure. For webhooks, test a bad signature and a replayed event. For uploads, test oversize and wrong type.

### Surface decision table

| Situation | Default | Why |
|---|---|---|
| In-app form mutation with progressive enhancement | Server Action | Form integration, pending state, single-roundtrip UI refresh |
| In-app mutation from an event handler | Server Action inside a transition | Sequential dispatch and revalidation semantics |
| External partner or public API | Route Handler | Explicit HTTP contract, status, headers and idempotency |
| Webhook or callback URL | Route Handler | Raw body access, signature verification, fast acknowledgement |
| File upload to object storage | Route Handler for a signed URL, then direct upload | Avoid buffering files in the app |
| Small file in a form | Server Action with `FormData` | Simple, but bounded by the action body limit |
| Streaming, SSE or NDJSON | Route Handler | `ReadableStream` and explicit headers |
| Cacheable public `GET` | Route Handler with an explicit cache policy | Control over `Cache-Control`, validators and `Vary` |
| Read for a Server Component | Call the data layer directly | No internal HTTP hop; avoids build and latency problems |
| Parallel independent reads | Server Component or one function with `Promise.all` | Server Actions are dispatched sequentially from the client |

## Correctness, security and operations

### Correctness

- A Server Action is a public POST endpoint. The compiler replaces it with an action reference; anyone who can send the request can reach it. The UI is not the boundary.
- A Route Handler and a `page.tsx` cannot share the same route segment. Methods not exported return `405`; `OPTIONS` is added automatically when absent.
- Read the request body once. Clone it only when a verification step and the handler both need the raw bytes.
- `redirect()` throws a control-flow exception. Code after it does not run; revalidate before redirecting if the destination needs fresh data.
- Server Actions from the client are dispatched one at a time. Do not use `Promise.all` over actions; parallelize inside one action, a Route Handler or a Server Component.
- Use `useActionState` for form state and pending UI. Action return values are serialized; return only what the UI needs.

### Security

- Authenticate and authorize every action and handler, including ones the UI hides. Check ownership, not only login.
- Validate `FormData`, JSON, query strings, headers and route params. A well-formed object can still refer to a row the caller does not own.
- Do not accept fields the server should derive: owner ID, role, price, status transitions, audit timestamps.
- Keep secrets server-side. A module imported by a Client Component must not contain a service token.
- Server Action framework protections (origin check, encrypted action IDs, body limit, closure encryption) reduce risk but do not replace application checks.
- For cookie-writing endpoints, follow `nextjs-authentication` for CSRF, `SameSite`, rotation and session fixation.
- Route Handler responses are public unless authorized. `Cache-Control: public` can let a CDN serve a response without running the handler; never cache authenticated data publicly.

### Performance and operations

- Keep handlers short. Serverless hosts terminate long requests and may close WebSockets; move durable work to a queue.
- Stream large responses or files instead of buffering them in memory. Use `Content-Disposition: attachment` when serving user-uploaded content.
- `after()` runs after the response but is best-effort: same process, not retried, stops at `maxDuration`. It suits logging and analytics, not payments or email that must arrive.
- Rate-limit expensive actions in a shared store; in-memory counters are per instance and reset on restart.
- Log a correlation ID, route, status, duration and safe identifiers. Do not log bodies, tokens, cookies or full personal records.
- Version-dependent advice: async params, `proxy`, caching defaults, `after()` stability and Server Action limits differ across 14, 15 and 16. Name the minimum version and verify it.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Action treated as private | A non-admin can invoke it by direct POST | Move authorization into the action; add a negative request test |
| Missing ownership check | Any authenticated user can edit another user's row | Filter by owner or tenant in the data call; return not found |
| Validation gap | `FormData.get()` returns a `File` or `null` where a string was assumed | Parse into a typed schema and reject unknown fields |
| Mass assignment | Client sets `role`, `ownerId` or `status` | Whitelist writable fields; derive the rest server-side |
| Wrong status | `200` for creation, `500` for validation, `200 { error }` for auth failure | Map each domain error to one status and code |
| Error leakage | Stack trace, SQL or constraint name in the response | Log detail server-side; return a stable code and safe message |
| Non-idempotent retry | Duplicate charge or record after a timeout | Idempotency key plus a unique constraint; replay the stored result |
| Webhook trust | Unsigned payload processed, or signature compared with `===` | Verify the raw body with a constant-time comparison before parsing |
| Slow acknowledgement | Provider retries while email or PDF work runs inline | Acknowledge after validation and dedupe; enqueue the slow work |
| Unbounded upload | Memory spike, disk fill or executable file served inline | Size/type limits, object storage, attachment disposition |
| Runtime mismatch | Node-only API fails on edge, or a body is truncated by proxy | Check the route runtime and proxy body limit; move or stream |
| Double body read | Verification consumes the body, handler sees empty JSON | Clone the request or verify from the same buffer |

If the authorization model, transaction strategy or external contract is undefined, stop and report the gap. Do not invent a policy or claim a check passed.

## Verification and completion criteria

- **Contract matrix:** for each endpoint, assert success, `400`/validation, `401` unauthenticated, `403` forbidden, `404`, `409` conflict, `429` where applicable and `5xx` dependency failure. Assert the body code, not only the status.
- **Direct reachability:** invoke each Server Action with a direct POST or the framework's test harness as an unauthorized and a wrong-owner caller; both must fail.
- **Idempotency:** send the same create request twice with one key; assert one row and the same response. Send a different payload with the same key; assert a conflict.
- **Webhook:** send a valid signature, an invalid signature, an expired timestamp and a duplicate event ID; assert rejection, acknowledgement and one side effect.
- **Upload:** send an oversize body and a disallowed type; assert rejection before storage. Serve a file and assert `Content-Disposition` and authorization.
- **HTTP inspection:** use `curl -i` or a test client to confirm status, `Location`, `Content-Type`, `Cache-Control`, `ETag`, `Vary` and `Allow`.
- **Build and types:** run the project's build and type check; async params, route conflicts and server-only imports should fail there if wrong.
- **Evidence:** record the command, environment, status matrix and anything not exercised. Never claim an unrun check passed.

Complete when the primitive is justified, the contract covers success and failure, validation and authorization run on the server, retries and webhooks are idempotent, uploads are bounded and stored safely, slow work is outside the acknowledgement path, and negative-path tests pass.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `nextjs` | Version, router or project conventions are unclear | Family context |
| `nextjs-data-access` | The endpoint needs a repository, DTO or transaction | Data layer and serialization |
| `nextjs-authentication` | Sessions, cookies, CSRF or ownership policy are unresolved | This skill enforces the check at each endpoint |
| `nextjs-caching` | Cache headers, revalidation or tags are the question | This skill sets contract-driven headers only |
| `nextjs-middleware` | Proxy routing, host checks or matchers are involved | Proxy is not endpoint authorization |
| `nextjs-testing` | Endpoint and action tests need a harness | Test implementation |
| `nextjs-deployment` | Runtime, timeout or body-size limits constrain the design | Host facts |
| `backend` (planned), `backend-http-api` (planned) | General service and HTTP design is missing | Canonical backend method |
| `backend-validation` (planned) | Schema technique and coercion rules dominate | Validation method |
| `api-design-rest` (planned) | Resource modelling, versioning or pagination is open | API design |
| `api-design-webhooks` (planned) | Provider event model and delivery policy are open | Webhook design |
| `database-transactions` (planned) | Atomicity or retry policy for a multi-write mutation is unresolved | Transaction policy |
| `security` | The endpoint crosses a trust boundary broadly | Security review |
| `security-web-security`, `security-secrets` (planned) | Input handling, CSRF or secret storage dominates | Specific controls |
| `observability-logging` (planned) | Structured logs, correlation IDs or error reporting are missing | Telemetry |

## External recommendations

None. Endpoint correctness follows the framework and first-party backend guidance; no external skill is required or bundled. First-party fallback: this skill, its references, and `nextjs-data-access` or `nextjs-authentication` for the delegated concern.

## Sources

- Next.js, *Route Handlers* (2026-12-03), *Mutating Data* (2026-10-14) and *Server Actions and Mutations* (2026-11-11) — accessed 2026-12-07.
- Next.js, *Data Security* (2026-11-11) and *Backend for Frontend* (2026-12-04) — accessed 2026-12-07.
- Next.js, *after* (2026-12-01), *connection* (2026-12-01) and *Upgrading: Version 16* (2026-12-04) — accessed 2026-12-07.
- Next.js, *API Routes* for the Pages Router (2026-12-03) — accessed 2026-12-07.
- React, *Server Functions* and *useActionState* references — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022; RFC 9111, *HTTP Caching*, June 2022 — accessed 2026-12-07.
- Node.js, *crypto.timingSafeEqual* — accessed 2026-12-07.
- Stripe, *Verify webhook signatures* and GitHub, *Validating webhook deliveries* — accessed 2026-12-07, as provider examples.

## Reference map

| File | Load when |
|---|---|
| [Handler versus action](references/handler-vs-action.md) | Choosing a Route Handler, Server Action or direct data call; handling methods, route conflicts, redirects and Pages Router parity |
| [HTTP contracts](references/http-contracts.md) | Defining status codes, error envelopes, headers, validation, conditional requests and idempotency |
| [Webhooks and uploads](references/webhooks-and-uploads.md) | Verifying signatures, preventing replay and duplicates, acknowledging fast, and handling files safely |
| [Failure modes](references/failure-modes.md) | Diagnosing leakage, authorization gaps, wrong statuses, retry duplication and runtime limits |
| [Sources and version notes](references/sources.md) | Confirming which Next.js, React and HTTP behaviour applies to the installed version |
