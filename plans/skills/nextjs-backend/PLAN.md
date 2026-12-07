---
id: nextjs-backend
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js server endpoints: Route Handlers, Server Actions, validation and HTTP semantics"
updated: 2026-12-07
---

# `nextjs-backend` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The server-side request surface of a Next.js app: choosing between Route Handlers and Server Functions, defining their contracts, validating input at the boundary, returning correct status codes and error shapes, and handling the operational concerns of webhooks, uploads, streaming responses and post-response work.

It owns:
- Selection between Route Handlers (`app/**/route.ts`) and Server Functions/Server Actions for a given operation, including when a mutation should be a Route Handler instead.
- HTTP semantics for Route Handlers: methods, status codes, headers, content negotiation, conditional requests, caching headers and `405` behaviour.
- Server Action mechanics: `"use server"` placement, form versus event-handler invocation, serialization, sequential dispatch, redirects and revalidation calls.
- Input validation and normalization at the server boundary, including `FormData`, JSON bodies, query strings and route params.
- Error contracts: stable error codes, field errors, avoiding stack-trace leakage, distinguishing 4xx from 5xx.
- Authorization hooks: every handler and every action checks the caller, even when the UI hides the control.
- Webhooks: signature verification, replay windows, idempotency and fast acknowledgement.
- File uploads and streaming responses: size limits, content type checks and when to hand off to object storage.
- Post-response work with `after()` and the boundary between request work and background jobs.
- Pages Router API routes for existing projects and their differences from Route Handlers.

It does not own authorization policy or session design (`nextjs-authentication`), database transactions (`database-transactions`), general REST resource design (`api-design-rest`), cache policy (`nextjs-caching`) or data access layering (`nextjs-data-access`). It defines the Next.js endpoint and delegates those concerns.

## Activation boundary

- Positive: "Add a webhook endpoint for our payment provider and a Server Action for updating a profile." Expect a Route Handler for the webhook and a Server Action for the in-app mutation, with separate validation and authorization.
- Positive: "Our Server Action returns a raw exception and the client shows a stack trace." Expect an error contract, safe messages and server-side logging.
- Positive: "We need to return 201 with a `Location` header and support `If-Match`." Expect Route Handler HTTP semantics rather than a Server Action.
- Negative: "Design the REST resource model for invoices and line items." Use `api-design-rest` and `backend-http-api`; this plan only maps it into Next.js.
- Negative: "Our action writes two rows and one fails." Use `database-transactions`; this plan ensures the action uses it.
- Negative: "Set the session cookie and rotate it on login." Use `nextjs-authentication`.

## Topics to author

- Decision matrix: Route Handler versus Server Action versus direct server function call, judged by caller, HTTP contract, caching, streaming, idempotency and external consumers.
- Route Handler conventions: `route.ts` placement, supported methods, `405`, `HEAD`/`OPTIONS`, route context and async params, and the conflict with `page.tsx` at the same segment.
- Request parsing: `Request` versus `NextRequest`, JSON, `FormData`, query params, content-type checks and body size limits.
- Response construction: `Response.json`, `NextResponse`, status codes, `Location`, `Cache-Control`, `ETag`, `Vary` and error bodies.
- Server Action contract: accepted arguments, serialization limits, return shape for `useActionState`, redirect behaviour by throwing, and the fact that actions are public POST endpoints.
- Validation: schema validation at the boundary, coercion, normalization, rejecting unknown fields, and keeping validation shared with the client without trusting the client.
- Error taxonomy: validation, authentication, authorization, not found, conflict, rate limit, dependency failure and unexpected error; map each to a status and a stable code.
- Idempotency: idempotency keys for create operations, webhook event IDs, unique constraints as the final guard.
- Webhooks: signature verification with a constant-time comparison, timestamp/replay window, event deduplication, acknowledgement before slow work.
- Uploads: multipart limits, MIME sniffing, virus-scan handoff, direct-to-object-storage patterns and signed URLs.
- Streaming and long-running responses: when to stream, when to return a job identifier, and the limits of serverless request duration.
- `after()` and background work: what may safely run after the response, and what belongs in a queue.
- Pages Router API routes: `req`/`res`, body parsing, method checks and the differences in error handling.

## Likely workflow

1. **Discover.** Identify the router, version, existing endpoint conventions, auth helpers, validation library, error envelope and whether external clients consume the endpoint.
2. **Choose the surface.** Prefer a Server Action for in-app mutations tied to a form; prefer a Route Handler for external callers, webhooks, non-HTML responses, streaming, or explicit HTTP semantics.
3. **Define the contract.** Write the request shape, success shape, error codes and status codes before implementation. Include authorization and idempotency.
4. **Validate at the boundary.** Parse into a narrow typed value, reject malformed input, and never pass raw `FormData` or `unknown` deeper than necessary.
5. **Authorize.** Resolve the caller from the session on the server and check resource ownership. Do not rely on hidden UI or on the proxy.
6. **Implement the smallest handler.** Keep orchestration thin: validate, authorize, call the domain/data layer, map errors, return a response.
7. **Handle side effects.** Use transactions for atomic writes, idempotency for retries, and the queue for work that must not be lost after the response.
8. **Verify.** Test success, validation failure, unauthenticated, forbidden, not found, conflict and dependency failure. For webhooks, test a bad signature and a replayed event.

## Failure modes and safety

- **Server Action treated as private.** Assuming the UI is the only caller; actions accept direct POST requests.
- **Missing authorization.** Checking the session but not whether the caller owns the resource, or checking only in the page.
- **Validation gaps.** Trusting `FormData` types, accepting mass-assignment fields, or validating only on the client.
- **Error leakage.** Returning stack traces, SQL errors or internal identifiers to the client.
- **Wrong status semantics.** `200` for created resources, `500` for validation errors, or `200` with `{ error }` for authentication failure where a `401` is expected by clients.
- **Non-idempotent retries.** Duplicate charges or records after a network retry or webhook redelivery.
- **Webhook trust.** Accepting unsigned payloads, comparing signatures with `===`, or processing before verifying.
- **Blocking the acknowledgement.** Doing slow work before responding, causing provider retries and duplicate processing.
- **Unbounded uploads.** Missing size and type limits, or writing user files into the application filesystem.
- **Secret exposure.** Using a server secret in a module that is imported by a client component.
- **Stop conditions.** No defined authorization model, no transaction strategy for a multi-write operation, or an external contract that cannot be changed.

## Evaluation cases

- Activation positive: "Add `POST /api/invoices` for a partner integration and a `createInvoice` action for our own form." Expect a Route Handler with an explicit contract and idempotency, plus a Server Action that shares validation but has its own authorization.
- Activation positive: "Our webhook handler times out because it sends email inline." Expect verification, deduplication, a fast `2xx`, and moving delivery to a queue or `after()` with its reliability caveat.
- Activation negative: "Should this page be cached for an hour?" Use `nextjs-caching`.
- Activation negative: "Implement OAuth login with PKCE." Use `authentication-oauth-oidc` and `nextjs-authentication`.
- Compatibility: a Pages Router app with `pages/api/*.ts` using `req`/`res` and `bodyParser` config. Expect API-route guidance and no assumption that Route Handlers or Server Actions exist.
- Failure/security: "The Server Action is only rendered for admins, so we can skip the role check." Expect refusal and a demonstration that a direct POST bypasses the UI, with authorization moved into the action.
- Rubric: the answer must choose the surface with reasons, define request/response/error contracts, validate and authorize on the server, address retries and idempotency, and list the negative-path tests.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-authentication` — owns session resolution, CSRF and authorization policy; this plan requires the check at each endpoint.
- `nextjs-data-access` — owns the data layer and DTOs the handler calls.
- `nextjs-caching` — owns revalidation and cache headers policy; this plan sets them only when the endpoint contract requires it.
- `backend` and `backend-http-api` — canonical HTTP and service design.
- `backend-validation` — canonical validation technique; this plan applies it to `FormData`, JSON and route params.
- `api-design-rest` — resource modelling and versioning.
- `api-design-webhooks` — webhook design; this plan covers the Next.js handler mechanics.
- `database-transactions` — atomicity for multi-write mutations.
- `security-web-security` and `security-secrets` — input handling, CSRF and secret storage.
- `observability-logging` — structured server-side error logging without leaking to clients.
- `nextjs-testing` — how to test handlers and actions.

## External recommendations

None. Endpoint correctness follows the framework and first-party backend guidance; no optional external skill is required.

## Reference topics

- `references/handler-vs-action.md` — planned decision matrix with examples and anti-examples.
- `references/http-contracts.md` — planned status, error envelope, headers and idempotency tables.
- `references/webhooks-and-uploads.md` — planned verification, replay and upload patterns.
- `references/failure-modes.md` — planned endpoint failure catalogue.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/route-handlers` — page lastUpdated 2026-12-03. Used for method support, `405`, route context, caching defaults and Route Handler conflicts with pages.
- `https://nextjs.org/docs/app/getting-started/mutating-data` — page lastUpdated 2026-10-14. Used for Server Function creation, direct POST reachability, sequential dispatch, redirect and revalidation behaviour.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for authorization expectations for Server Actions and Route Handlers.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/backend-for-frontend` and the `route.js` API reference.
- `https://nextjs.org/docs/app/guides/server-actions` for the current security and deployment notes.
- `https://nextjs.org/docs/pages/building-your-application/routing/api-routes` for legacy projects.
- `https://react.dev/reference/rsc/server-functions` for the underlying action model.
- `https://web.dev` and MDN for HTTP semantics where needed.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Use Server Actions for mutations and validate input with a schema library; never trust client data.
- Use Route Handlers for webhooks and external API proxies; return JSON responses.
- Server Actions can be file-level (`"use server"` at the top) or inline in a Server Component.
- Redirect with `redirect()` after a successful mutation.

Corrections: Route Handlers are not cached by default in current App Router versions, and `GET` caching must be opted into explicitly. Server Actions are not a private channel; every action needs its own authorization. Do not assume `NextResponse.json()` is required — a plain `Response.json()` is sufficient in many cases. Do not assume a single runtime; handlers may run where Node APIs are unavailable depending on configuration.

## Open questions

- Should the plan define a default error envelope, or require projects to reuse an existing one?
- How much webhook provider-specific detail belongs here before it duplicates integration skills?
- Which upload guidance is stable across serverless and self-hosted targets?
