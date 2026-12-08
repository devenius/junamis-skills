# Service-layer sources

## When to load this reference

Load when you need the exact page, version or date behind a DI/HTTP claim, when recording review evidence, or when separating documented fact from assumption. The installed project outranks every entry.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [Angular dependency injection](https://angular.dev/guide/di) | `providedIn`, providers, `inject()`, tokens | Living, per release | 2026-12-08 |
| [Hierarchical injectors](https://angular.dev/guide/di/hierarchical-dependency-injection) | Injector tree, scope and lifetime | Living | 2026-12-08 |
| [Angular HTTP](https://angular.dev/guide/http) | `provideHttpClient`, typed requests, interceptors | Living | 2026-12-08 |
| [HTTP interceptors](https://angular.dev/guide/http/interceptors) | Functional interceptors, ordering, retry | Living | 2026-12-08 |
| [Angular guards](https://angular.dev/guide/routing/route-guards) | Functional guard signatures and return types | Living | 2026-12-08 |
| [Angular SSR](https://angular.dev/guide/ssr) | Request context, transfer state, browser-only code | Living | 2026-12-08 |
| [`inject` API](https://angular.dev/api/core/inject) | Injection context and options | Living | 2026-12-08 |
| [`HttpClient` API](https://angular.dev/api/common/http/HttpClient) | Method signatures | Living | 2026-12-08 |
| [Angular releases](https://github.com/angular/angular/releases) | Current version line | 22.3.2 (2026-12-01) | 2026-12-08 |
| [RxJS on npm](https://www.npmjs.com/package/rxjs) | Operator and version facts | 7.8.2 latest | 2026-12-08 |

## Version statements used in this skill

- **Angular 22.3.2 is the current stable line (2026-12-01).** Angular 21.x is LTS; Angular 20 reached end of life on 2026-11-28. Older majors remain in real projects.
- **`provideHttpClient` with functional `HttpInterceptorFn` is the modern HTTP API.** Older code uses `HttpClientModule` and `HTTP_INTERCEPTORS` with class interceptors; that is correct for its version.
- **`inject()` and `takeUntilDestroyed` are version-gated.** Constructor injection remains valid everywhere.
- **Route-level and component-level providers exist across majors, but standalone bootstrap differs.** `providedIn: 'root'` has been available for a long time; `app.config.ts` is newer.
- **RxJS 7.8.2 is npm `latest`; RxJS 9 is beta.** Check Angular's peer range before changing majors.
- **Under SSR, root services are request-scoped by the framework, but module-level mutable state is not safe.** Treat shared mutable fields as a leak.

## How to use sources

1. Prefer the project: lockfile, installed package, provider tree and observed behavior.
2. Cite the page and version/date for each claim.
3. Separate documented fact, observation and assumption.
4. Do not cite an unopened page; leave the claim unverified.
5. Record the access date (2026-12-08).

## What this skill does not source

- Signal/RxJS transformations: `angular-reactivity`.
- Route-tree configuration: `angular-routing`.
- TestBed and harness setup: `angular-testing`.
- API contract and authorization policy: `api-design-rest`, `authentication-authorization`.
- Secret storage: `security-secrets`.

## Maintenance note

Re-check when an Angular major ships, the HTTP/DI guides change, or the project upgrades. Do not update from memory or a search snippet.
