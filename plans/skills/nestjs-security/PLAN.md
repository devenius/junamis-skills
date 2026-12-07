---
id: nestjs-security
status: planned
kind: capability
category: backend
family: nestjs
title: "guards, interceptors, filters, auth and validation"
updated: 2026-12-07
---

# `nestjs-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the NestJS request-security mechanism layer: can-activate guards, authentication strategy integration, authorization policy hooks, interceptors for request context and auditing, exception filters and error envelopes, and the placement of validation relative to security checks. This capability answers "how does a request prove identity, gain or lose permission, and fail safely?"

It does not design the credential protocol (`authentication-*`), the policy model (`authentication-authorization`), the database tenant filter (`nestjs-persistence`/`database-security`), or generic web hardening (`security-web-security`). It owns how those decisions are enforced in a NestJS execution context, including HTTP, GraphQL and WebSocket contexts where the same guard may behave differently.

## Activation boundary

- Positive: "Add role and tenant checks to these NestJS routes without putting authorization in the service."
- Positive: "Our `@UseGuards()` works on the controller but the interceptor runs before the guard and logs unauthenticated requests."
- Positive: "We need one error envelope across HTTP, validation failures and unexpected exceptions."
- Positive: "Configure CORS, helmet and rate limiting for a NestJS API behind a proxy."
- Negative: "Design an OIDC login flow with refresh-token rotation" — `authentication-oauth-oidc` and `authentication-sessions`.
- Negative: "A user can query another tenant's rows even with a valid token" — `nestjs-persistence`/`database-security`, not guards alone.
- Negative: "Our JWT signature validation accepts `alg: none`" — `authentication-service-auth`, with only the Nest integration here.

## Topics to author

- Execution order: middleware → guards → interceptors (pre) → pipes → handler → interceptors (post) → exception filters. Explain what each layer can see and where a rejection short-circuits the chain.
- Global, controller and method scope for guards, interceptors, pipes and filters; registration with `APP_GUARD`, `APP_INTERCEPTOR`, `APP_FILTER`, and how DI scope affects global providers.
- Authentication integration: Passport strategies, custom guards, JWT verification configuration, session versus bearer tokens, and why `AuthGuard` authenticates but does not authorize a resource.
- Authorization: role/permission/tenant checks, policy objects, resource-level checks after loading the record, `@SetMetadata`/custom decorators, and avoiding "guard passes, service forgets to filter".
- Request context: a typed principal, tenant ID, request ID, correlation ID; request-scoped providers or `AsyncLocalStorage`; the cost and safety of each.
- Interceptors: response mapping, audit logging, timeouts, caching, idempotency keys, and the risk of swallowing errors or buffering streams.
- Exception filters: mapping domain errors to HTTP/GraphQL/WS responses, validation error normalization, 404/409/422 semantics, no stack traces or SQL in production, and logging at the right severity.
- Validation as a security boundary: global `ValidationPipe`, unknown-field policy, parameter bounds, content-type enforcement and mass-assignment prevention.
- Web hardening: helmet/CSP, CORS allowlist with credentials, CSRF for cookie auth, rate limiting, body limits, trusted proxy configuration, secure cookie attributes and cache headers.
- Transport differences: HTTP `ExecutionContext`, GraphQL context, WebSocket handshake and per-event auth, microservice metadata; exceptions must use the transport's error type.
- Secrets and configuration: JWT keys, cookie secrets and CORS origins from validated configuration, never hard-coded; rotation and startup failure on missing values.
- Auditability: which security decisions must be logged, which fields must be redacted, and how to avoid logging tokens or personal data.

## Likely workflow

1. **Discover the security stack.** Record the NestJS major, adapter, auth packages, token/session model, global guards/interceptors/filters, validation configuration, CORS/proxy setup and the existing error envelope.
2. **Model the decision.** Separate authentication (who), authorization (may this principal perform this action on this resource?) and tenancy (which data scope?). Name the resource lookup and the deny condition before writing a guard.
3. **Place the check.** Use a guard for pre-handler allow/deny, an interceptor for cross-cutting context/audit/response behavior, and a filter for error mapping. Keep resource-level authorization close to the resource load so it cannot be skipped.
4. **Make failures explicit.** Define 401 versus 403 versus 404 behavior, validation error shape, conflict and dependency failures. Ensure filters do not leak internals and still log correlation data.
5. **Harden the edge.** Configure CORS, body limits, proxy trust, secure cookies, rate limits and headers from validated config. State which layer (proxy, platform, Nest) owns each control.
6. **Verify.** Test unauthenticated, wrong-role, wrong-tenant, missing-resource, expired-token and validation-failure paths. Confirm the order of guards/interceptors with an integration test, and run the project's auth and E2E suites.

## Failure modes and safety

- Guard applied only to a controller while a new route is added elsewhere; or authorization implemented in the service but bypassed by another transport.
- Confusing 401 and 403, or returning 404 to hide existence without a consistent policy.
- Trusting a tenant ID, role or user ID from the request body, query string or an unsigned header.
- JWT verification with a permissive algorithm, missing issuer/audience checks, or a secret default in development reaching production.
- CORS `*` combined with credentials, or origin reflection without an allowlist.
- `trust proxy` set to `true` behind an untrusted hop, allowing spoofed client IPs and rate-limit bypass.
- Global exception filter that converts every error to 500, hides validation details, or returns stack traces/SQL.
- Interceptor ordering that logs or caches before authentication, or consumes a response stream and breaks it.
- Rate limiting applied in-process across replicas without shared state, or keyed on a spoofable value.
- Cookie auth without CSRF protection, or tokens placed in URLs/logs.
- Security checks that rely on a mutable singleton and leak one request's principal to another.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-security/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add tenant-scoped authorization to a NestJS controller and make sure no route can forget it." Expect an explicit guard/policy design, resource-level check, global registration, deny-path tests and an explanation of guard order.
- Activation positive: "Validation errors currently return 500 and include the SQL message." Expect a global exception filter design with a stable error envelope, safe logging and tests for validation, not-found and unexpected errors.
- Activation negative: "Implement refresh-token rotation and device sessions." Expect `authentication-sessions`/`authentication-oauth-oidc`, with NestJS integration only where the project needs it.
- Activation negative: "Our query returns rows from another tenant despite a valid JWT." Expect persistence/tenant-filter guidance; a guard on the route does not fix data access.
- Compatibility: an older NestJS app using Passport and a custom global filter, or a Fastify adapter with different reply semantics. Expect discovery and adapter-specific error handling.
- Failure/security: a proposal to disable the global guard for "internal" routes, reflect any CORS origin, trust `X-Forwarded-For` from any source, or log full authorization headers. Expect a stop and a safe alternative.
- Rubric: the answer must distinguish authentication, authorization and tenancy; name the exact Nest layer and scope; define failure statuses and error shape; cover at least one bypass path; and include transport-specific behavior where relevant. No unverified security claim.

## Related first-party skills

- `nestjs` — family discovery and child routing.
- `nestjs-architecture` — provider scope and request-context design; coordinate if the principal/tenant provider is request-scoped.
- `nestjs-controllers` — DTO validation and response mapping; the filter and validation policy must agree.
- `nestjs-persistence` — tenant filters, row ownership and transaction boundaries.
- `nestjs-realtime` — handshake and per-event authentication for gateways.
- `nestjs-testing` — guard/filter integration tests and E2E auth setup.
- `authentication`/`authentication-authorization` — identity, policy and permission models; do not reinvent them.
- `authentication-service-auth`, `authentication-sessions`, `authentication-oauth-oidc` — protocol-specific flows.
- `security-web-security`, `security-secrets` — generic web hardening and secret handling.
- `api-design-rest` — error status and envelope semantics.
- `observability-logging` — security audit events and redaction.

Load `security-web-security` for generic header/CORS/CSRF guidance and keep only the NestJS configuration adaptation here.

## External recommendations

None. Use the official NestJS guards, interceptors, exception-filters, authentication and security documentation, plus the relevant first-party authentication and security skills. The optional `nestjs-community` family recommendation is not required.

## Reference topics

- `references/execution-order.md` — layer order, scope and short-circuit behavior with HTTP/GraphQL/WS notes.
- `references/authz-patterns.md` — authentication versus authorization, resource checks, tenancy and deny semantics.
- `references/error-envelope.md` — filter mapping, status taxonomy, redaction and audit logging.
- `references/edge-hardening.md` — CORS, proxy trust, body limits, cookies, CSRF and rate limiting.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/guards` — guard scope, execution context and metadata.
- `https://docs.nestjs.com/interceptors` — interceptor order and response handling.
- `https://docs.nestjs.com/exception-filters` — global filters and transport-specific exceptions.
- `https://docs.nestjs.com/security/authentication` and `https://docs.nestjs.com/security/authorization` — NestJS auth integration and role-based examples; verify the installed version.
- `https://docs.nestjs.com/security/cors` and `https://docs.nestjs.com/security/helmet` — edge configuration.
- `https://docs.nestjs.com/techniques/validation` — validation as a boundary control.
- `https://docs.nestjs.com/websockets/guards` — gateway guard behavior, if realtime is in scope.
- `https://github.com/nestjs/nest` — release notes for guard/filter behavior.

Verify documentation version and access date; do not present example code as a security guarantee.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0): use `@UseGuards()` for authentication and authorization, never check auth inside a service; use global exception filters for consistent error responses and do not catch/rethrow in controllers. Preserve those, but correct the implication that a guard alone authorizes a specific record. Add the distinction between authentication, authorization and tenancy, and require resource-level checks and deny-path tests.

## Open questions

None blocking. During implementation, decide whether to recommend `AsyncLocalStorage` as a default for request context or present it as one option with scope and portability tradeoffs. The answer must stay adapter- and version-aware.
