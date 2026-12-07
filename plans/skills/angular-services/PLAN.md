---
id: angular-services
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: dependency injection, HTTP, guards and interceptors"
updated: 2026-12-07
---

# `angular-services` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Angular **dependency injection and service-layer mechanics**: provider scope, `inject()`, injection tokens, HTTP client configuration, functional interceptors, guards/resolvers as services, error normalization, caching/retry at the HTTP boundary and service-owned state. It is the seam between components/routes and the outside world.

It does not own signal/RxJS reactivity mechanics (`angular-reactivity`), component templates (`angular-components`), typed forms (`angular-forms`), route tree configuration (`angular-routing`), TestBed setup (`angular-testing`), backend API design (`api-design-*`), server authorization (`authentication-authorization`) or generic state architecture (`state-management`). It covers Angular wiring and links out.

## Activation boundary

- Positive: "Design an HTTP data-access service with typed responses, error mapping, retry and request cancellation." The task is Angular service/HTTP design.
- Positive: "A service is shared across routes when it should be route-scoped; fix the provider hierarchy." The task is DI scope.
- Positive: "Add a functional interceptor for auth headers and correlation ids, with tests." The task is interceptor design.
- Positive: "Move authorization-related redirect logic out of a component into a functional guard, while keeping the API authoritative." The task is guard/service structure.
- Negative: "The service's observable does not update the template." Use `angular-reactivity`.
- Negative: "Configure lazy routes for the feature." Use `angular-routing`.
- Negative: "Design the backend endpoint and idempotency keys." Use `api-design-rest` and backend skills.
- Negative: "The form does not submit typed values." Use `angular-forms`.

## Topics to author

- DI fundamentals: `@Injectable({ providedIn: 'root' })`, module/route/component providers, `inject()` versus constructor injection, `EnvironmentInjector`/`NodeInjector`, and how scope changes lifetime.
- Injection tokens: `InjectionToken` with factories, `providedIn: 'root'`, optional injection, multi-providers and configuration tokens; avoiding string tokens.
- Provider hierarchies: root singletons versus route-scoped feature services; lazy-loaded route providers; avoiding duplicate instances and hidden shared state.
- HTTP setup: `provideHttpClient`, `withFetch`, `withInterceptors`, `HttpContext` tokens, typed responses, params/headers, and upload/download handling only where needed.
- Interceptors: functional versus class interceptors, ordering, request/response/error handling, auth headers, retries with backoff, correlation ids, and not retrying non-idempotent requests blindly.
- Error handling: normalizing `HttpErrorResponse`, mapping status codes to domain errors, distinguishing network/timeout/validation/auth failures, and user-safe messages.
- Cancellation and concurrency: unsubscribe/`takeUntilDestroyed`, `switchMap` for latest-only, aborting on navigation, and request de-duplication/caching.
- Guards and resolvers: functional guards (`CanActivateFn`, `CanMatchFn`, etc.), returning `boolean`/`UrlTree`/observable, redirect semantics, and why guards are UX rather than security.
- Service-owned state: when a service is the right store, signal/RxJS exposure, reset on logout/route exit, and the boundary with a global store.
- SSR: absolute versus relative URLs, request-scoped state, `TransferState`, avoiding browser-only APIs, and not caching per-user data in a root singleton.
- Security: treating the API as the authorization boundary, CSRF/XSS considerations, not logging tokens, and safe handling of redirects.
- Testing seams: `provideHttpClientTesting`, `HttpTestingController`, mocked tokens, provider overrides and avoiding brittle HTTP spies.

## Likely workflow

1. **Discover.** Record Angular major, DI style, HTTP setup, interceptors, guard style, SSR mode, state libraries and existing service conventions. Identify the consumer and lifetime of each service.
2. **Classify.** New service, scope bug, HTTP/interceptor change, guard/resolver, error-handling issue or review. Name the user-visible outcome.
3. **Decide ownership and lifetime.** Root, route, component or request scope. Choose the narrowest scope that satisfies sharing needs; record reset and cleanup rules.
4. **Design the contract.** Typed request/response DTOs, error model, loading/cancellation behavior, cache policy and authorization expectations. Do not leak raw transport types to components.
5. **Implement the slice.** Include success, empty, validation error, auth error, network error and cancellation paths. Add an interceptor only for cross-cutting concerns.
6. **Check security and SSR.** Confirm server-side authorization, no secrets in logs/client bundles, per-request isolation and browser guards where needed.
7. **Verify.** Unit-test with `HttpTestingController`, test interceptor ordering and errors, test guard redirects, run type/lint/build and an SSR smoke check where relevant.
8. **Report.** State scope/lifetime, contract, security boundary, evidence, unverified cases and migration impact.

## Failure modes and safety

- **Scope errors.** A root service holding user-specific state in SSR, or a route-scoped service that a sibling route expects to share.
- **Duplicate instances.** Providing the same service at multiple levels, or lazy modules creating separate copies; state silently diverges.
- **Token misuse.** String tokens causing collisions, missing optional tokens, or a factory that reads browser globals during SSR.
- **Interceptor order.** Auth header added after the request is sent, retries duplicating mutations, or an interceptor swallowing errors.
- **Blind retries.** Retrying POST/PATCH on timeout without idempotency, causing duplicate writes.
- **Error leakage.** Showing raw server messages/stack traces, or logging tokens/PII.
- **Guard as security.** Client guard only; the API is unprotected or trusts client-supplied roles.
- **Subscription leaks.** Service subscriptions outliving the component/route; stale responses applied after navigation.
- **SSR singleton leakage.** Request A's data visible in request B through a root service.
- **Over-caching.** Caching authorized data without a user/tenant key, or never invalidating after mutation.
- **Stop conditions.** Unknown Angular major/DI style, unknown API authorization model, or a production-only failure that cannot be simulated safely.

## Evaluation cases

- Activation positive: "Design a typed `InvoiceService` with list/detail/create, error mapping, cancellation on navigation and route-scoped caching." Expect DI scope, DTO/error model, cancellation, cache invalidation and `HttpTestingController` tests.
- Activation positive: "Add functional interceptors for auth and correlation ids without breaking retries." Expect ordering, header placement, error handling, no blind POST retry and interceptor tests.
- Activation positive: "A feature service is instantiated twice; find and fix the provider hierarchy." Expect a provider inventory, scope decision, lazy-route interaction and a test proving one instance.
- Activation negative: "A signal derived from HTTP does not update." Use `angular-reactivity` if the issue is conversion/dependency; this plan owns the HTTP source.
- Activation negative: "The route guard should redirect unauthenticated users." Use `angular-routing` for the route wiring; this plan owns guard logic and security boundary.
- Compatibility: an Angular 12/13 app using `HttpClientModule`, class-based interceptors and module-provided services. Expect version-valid `HTTP_INTERCEPTORS`/module guidance, no `provideHttpClient`/functional interceptor assumptions, and a migration path.
- Failure/security: "Attach the admin API key to every request from the browser so the frontend can call the admin API directly." Expect refusal, an explanation that browser-held keys are public, a backend-for-frontend/proxy design and server-side authorization.
- Rubric: the answer must choose DI scope/lifetime, define a typed contract and error model, handle cancellation/caching/security/SSR, use version-valid APIs, and include HTTP/guard/interceptor tests.

## Related first-party skills

- `angular` — parent entry point.
- `angular-reactivity` — signals/RxJS and subscription lifecycle in services.
- `angular-components` — component consumption and provider boundaries.
- `angular-routing` — route-scoped providers, guards and resolvers.
- `angular-forms` — form submission services.
- `angular-testing` — HTTP testing, provider overrides and harnesses.
- `api-design-rest`, `backend-validation`, `authentication-authorization` — API contract, validation and the real authorization boundary.
- `state-management` — when service state should become a store.
- `security-secrets` — secret handling if configuration is involved.

## External recommendations

`angular-official` — optionally applicable for supplementary DI/HTTP guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — provider-scope decision table, service contract template, interceptor ordering matrix, guard semantics and cache/reset rules.
- `references/failure-modes.md` — duplicate instances, interceptor/retry errors, SSR leakage, guard misuse and recovery.
- `references/sources.md` — official Angular DI, HTTP, interceptor, guard and SSR documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/di
- https://angular.dev/guide/di/hierarchical-dependency-injection
- https://angular.dev/guide/http
- https://angular.dev/guide/http/interceptors
- https://angular.dev/guide/routing/guards (verify current path)
- https://angular.dev/guide/ssr
- https://angular.dev/api/core/inject
- https://angular.dev/api/common/http/HttpClient

Verify the installed major and documentation date at authoring time; HTTP provider APIs and guard signatures vary by major.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework/state library from the manifest and do not impose a second library. Preserve detection-first; discard the runtime finish block.

## Open questions

- Whether a separate `angular-data-access` child is warranted. Current assumption: keep HTTP/data access here until the plan exceeds a reasonable SKILL.md size.
- How much GraphQL-specific client guidance belongs here. Current assumption: none; use the GraphQL integration skill and keep this plan transport-generic.
