---
name: angular-services
description: "Use when work is about Angular dependency injection and the service layer: choosing provider scope and lifetime (providedIn root, route, component or request), InjectionToken configuration, inject() versus constructor injection, typed HTTP data-access services, functional or class interceptors, error normalization, retry and cancellation, service-owned state, guard/resolver logic, SSR request isolation, or testing seams with HttpTestingController. Discovers the installed Angular major first because provideHttpClient, functional interceptors and inject() are version-gated."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular services and dependency injection

## Purpose and activation

Own the seam between Angular components and routes on one side and HTTP, storage and configuration on the other. The outcome is a service layer whose scope and lifetime are explicit, whose HTTP contract is typed, whose errors are normalized, and whose state cannot leak between users, routes or server requests.

Activate when:

- adding or reviewing a data-access service, repository or feature store backed by `HttpClient`;
- a service is instantiated more than once, or shared when it should be route-scoped;
- configuring interceptors for auth, correlation IDs, retries or error handling;
- moving redirect or authorization-adjacent logic into a functional guard;
- a subscription outlives its component, or a stale response overwrites newer data;
- SSR shows data bleeding between requests;
- the task is how to test a service with `HttpTestingController`.

The family entry `angular` is for broad work; this capability owns the DI/HTTP mechanics.

## When not to use

- A signal or observable does not update the template: use `angular-reactivity`.
- The route tree, lazy boundary or redirect wiring is the task: use `angular-routing` (this skill owns guard logic and the security boundary).
- A component's inputs, template or change detection is wrong: use `angular-components`.
- Typed form values or validation: use `angular-forms`.
- TestBed structure or harnesses are the whole task: use `angular-testing`.
- Designing the backend endpoint, idempotency or pagination: use `api-design-rest` and backend skills.
- Deciding the authorization policy: use `authentication-authorization`.
- A global store architecture is required: use `state-management`; this skill covers service-owned state only.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `ng version`, lockfile for `@angular/core`, `@angular/common/http`, `rxjs`. Note Angular 22 (current), 21 (LTS) or 20 (end of life). |
| DI style | `providedIn` factories, module providers, standalone `providers`, route or component providers, `inject()` versus constructor params. |
| HTTP setup | `provideHttpClient` with `withFetch`, `withInterceptors`, `withInterceptorsFromDi`, or legacy `HttpClientModule` and `HTTP_INTERCEPTORS`. |
| Interceptors | Which exist, their order, what they retry, whether they swallow errors. |
| Guards/resolvers | Class or functional, what services they inject, what they return. |
| State | Services holding signals or `BehaviorSubject`s, root singletons with mutable state, cache maps and their keys. |
| SSR | Whether the app renders on the server, how request context is provided, whether per-user state sits in root services. |
| Conventions | Error model, DTO naming, base URL configuration, logging and redaction rules. |
| Quality gates | Exact `ng test`, type-check, lint and build commands; any SSR smoke test. |

If the Angular major, HTTP style or SSR mode is unknown where the advice depends on it, report the gap and give conditional guidance.

## Workflow

1. **Name the consumer and lifetime.** Who injects the service, when it is created, when it should be destroyed or reset.
2. **Discover** the stack with the table above.
3. **Classify**: new service, scope bug, HTTP/interceptor change, guard logic, error-handling issue or review.
4. **Choose the narrowest scope** that satisfies sharing: root, route, component or request. Record reset and cleanup rules.
5. **Design the contract.** Typed request/response DTOs, an error model, loading and cancellation behavior, cache policy and authorization expectations. Do not leak `HttpResponse` or transport errors to components.
6. **Implement** success, empty, validation error, auth error, network error and cancellation. Add an interceptor only for true cross-cutting concerns.
7. **Check security and SSR.** Server-side authorization, no secrets in logs or bundles, per-request isolation, browser guards.
8. **Verify** with `HttpTestingController`, interceptor-order tests, guard redirect tests and an SSR smoke check where relevant.
9. **Report** scope/lifetime, contract, security boundary, evidence and unverified cases.

## Correctness, security and operations

- **Version before API.** `provideHttpClient` with functional `HttpInterceptorFn`, `inject()`, `takeUntilDestroyed` and `DestroyRef` are version-gated. In older code, `HttpClientModule`, class interceptors registered through `HTTP_INTERCEPTORS` and constructor injection are correct for that version. State the minimum version and the fallback.
- **Scope is lifetime.** `providedIn: 'root'` is a singleton for the app (or the server request context under SSR). A route provider is one instance per activated route. A component provider is one per component. Duplicate providers silently create divergent state.
- **`inject()` must run in an injection context.** Use it in a field initializer, constructor or factory, or explicitly via `runInInjectionContext`. It is not a replacement for passing values as function arguments.
- **Tokens, not strings.** Use `InjectionToken<T>` with a factory for configuration; support `optional` and multi-providers deliberately. A factory that reads `window` breaks SSR.
- **The API is the authorization boundary.** Guards and interceptors are UX. Never attach a privileged key in browser code; a key shipped to the client is public.
- **Interceptor order matters.** They run in registration order for the request and reverse for the response. Auth headers must be added before the request leaves; an error interceptor registered too early can swallow what a later one needs.
- **Retry only idempotent requests.** Retrying POST/PATCH on timeout without idempotency duplicates writes. Retry with backoff, a bounded count and a status filter (for example 502/503/504, not 4xx).
- **Cancel stale work.** `switchMap` for latest-only, `takeUntilDestroyed` for teardown, `AbortSignal`/unsubscribe for route changes. A response applied after navigation is a bug.
- **Cache with identity and invalidation.** Key by user/tenant and resource; invalidate after mutation; never cache authorized data in a root singleton across SSR requests.
- **Normalize errors.** Map `HttpErrorResponse` status to a domain error: offline/network, timeout, 401, 403, 404, 409, 422 validation, 5xx. Show user-safe messages; log without tokens or PII.
- **SSR isolation.** Use absolute URLs on the server, forward cookies, and keep per-request data in a request-scoped provider or `TransferState`, never a mutable root field.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Same service has two instances | Inventory providers from component to root; keep one scope; add a test proving a single instance. |
| Root service leaks user A's data to user B under SSR | Move state to request scope or key by request; never cache authorized data in a root field. |
| Token collision or undefined config | Replace string tokens with typed `InjectionToken`s and a factory; check `optional` handling. |
| Auth header missing or duplicated | Fix interceptor order and registration; test the outgoing request headers. |
| Retry duplicates a mutation | Restrict retry to idempotent methods and safe statuses; add idempotency keys on the server. |
| Raw server error shown | Normalize at the service boundary; map to a safe message; log the correlation id only. |
| Subscription leak / stale data | `takeUntilDestroyed`, `switchMap`, `distinctUntilChanged`; test navigation during a pending request. |
| Guard redirect loop | Return one `UrlTree`; exempt login; log navigation events. |
| Over-mocking hides integration failure | Use `HttpTestingController` for the real HTTP stack and override only external boundaries. |
| SSR relative URL fails | Configure an absolute base URL on the server or use the platform-aware helper. |

When blocked, report `blocked`, name the missing evidence (major, DI style, API authorization model) and the smallest decision needed.

## Verification and completion criteria

Run project-native commands and mark each **passed**, **failed** or **not run**:

```bash
ng test --watch=false
ng build
# type-check and lint per project config
```

Task-specific evidence:

- `HttpTestingController` test for success, error and cancellation, ending with `verify()` (no outstanding requests);
- interceptor-order test asserting headers and that a failed request is not retried twice;
- provider-scope test proving one instance (or a deliberate two);
- guard redirect test, plus a direct unauthorized API request;
- SSR smoke check when the service holds request data.

Complete when scope and lifetime are explicit, the typed contract and error model exist, cancellation and cache rules are stated, the security boundary is named, and checks ran with reported results or an explicit unverified list.

## Migration notes

Keep the old form when the installed major predates the new API; migrate in slices with tests green.

- `HttpClientModule` → `provideHttpClient`; `HTTP_INTERCEPTORS` class interceptors → `withInterceptors([...])` functional interceptors.
- Constructor injection → `inject()` where the codebase already uses it; do not mix styles arbitrarily in one class.
- Module providers → standalone `providers` in `app.config.ts` or route/component providers, chosen by lifetime.
- `ngOnDestroy` subscription cleanup → `takeUntilDestroyed`/`DestroyRef` where available.
- Untyped `HttpClient` responses → typed DTOs mapped to domain models at the service boundary.
- Verify interceptor order after each move; a silent order change can drop auth headers.

## Related first-party skills

Load on demand; none is mandatory.

- `angular` — family entry for broad work.
- `angular-reactivity` — signals/RxJS and subscription lifecycle.
- `angular-components` — provider boundaries and consumption.
- `angular-routing` — route-scoped providers, guards and resolvers.
- `angular-forms` — submission services.
- `angular-testing` — HTTP testing, provider overrides and harnesses.
- `api-design-rest`, `backend-validation`, `authentication-authorization` — API contract, validation and the real authorization boundary.
- `state-management` — when service state should become a store.
- `security-secrets` — configuration and secret handling.

## External recommendations

- `angular-official` (selector `angular-developer`, repository `github.com/angular/skills`) — optional and conditional. Use only when the team has opted into external recommendations, the per-skill license is checked, and the installed Angular version is supported. Never bundled or required. First-party fallback: this skill plus `angular.dev`.

No other external skill is recommended for Angular services.

## Sources

- Angular documentation, Dependency Injection, HTTP and interceptors, guards and SSR guides at `angular.dev`. Living, versioned per release. Accessed 2026-12-08.
- Angular releases, `github.com/angular/angular/releases`; Angular 22.3.2 current (2026-12-01), 21.x LTS, 20 end of life 2026-11-28. Checked 2026-12-08.
- RxJS, `npmjs.com/package/rxjs`; 7.8.2 latest, RxJS 9 beta. Checked 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Provider scopes](references/provider-scopes.md) | Choosing root/route/component/request scope, designing tokens or debugging duplicate instances |
| [HTTP and interceptors](references/http-and-interceptors.md) | Designing a typed data-access service, interceptor order, retries, error mapping, caching and cancellation |
| [Failure modes](references/failure-modes.md) | Diagnosing leaks, duplicate instances, retry errors, SSR leakage or guard misuse |
| [Sources](references/sources.md) | Checking the exact source, version or date behind a service-layer claim |
