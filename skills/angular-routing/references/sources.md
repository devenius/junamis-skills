# Routing sources

## When to load this reference

Load when you need the exact page, version or date behind a routing claim, when recording review evidence, or when deciding whether a statement is documented, observed or assumed. The project's installed version outranks every entry.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [Angular routing guide](https://angular.dev/guide/routing) | Route configuration, navigation, lazy loading, route order | Living, per release | 2026-12-08 |
| [Common router tasks](https://angular.dev/guide/routing/common-router-tasks) | Links, params, query params, redirects, titles | Living | 2026-12-08 |
| [Router reference](https://angular.dev/guide/routing/router-reference) | Router events, lifecycle, configuration options | Living | 2026-12-08 |
| [Angular guards](https://angular.dev/guide/routing/route-guards) | Functional and class guards, return types, ordering | Living | 2026-12-08 |
| [Angular lazy loading](https://angular.dev/guide/routing/lazy-loading) | `loadChildren`, `loadComponent`, `CanMatch`, preloading | Living | 2026-12-08 |
| [Angular SSR](https://angular.dev/guide/ssr) | Server rendering setup, hydration, transfer state | Living | 2026-12-08 |
| [Angular prerendering](https://angular.dev/guide/prerendering) | Prerender and per-route render modes | Living | 2026-12-08 |
| [Angular releases](https://github.com/angular/angular/releases) | Current version line | 22.3.2 (2026-12-01) | 2026-12-08 |
| [RxJS on npm](https://www.npmjs.com/package/rxjs) | Observable version behind params/resolvers | 7.8.2 latest | 2026-12-08 |

## Version statements used in this skill

- **Angular 22.3.2 is the current stable line (published 2026-12-01).** Angular 21.x is in long-term support; Angular 20 reached end of life on 2026-11-28. Older majors still exist in projects and have different router APIs.
- **Standalone routing with `provideRouter` is the modern API.** NgModule projects use `RouterModule.forRoot`/`forChild`; do not assume the standalone API exists in a project that has not migrated.
- **Functional guards (`CanActivateFn`, `CanMatchFn`, `CanDeactivateFn`) are version-gated.** Class guards remain in older code. `CanLoad` is the legacy lazy-load guard; `CanMatch` is its replacement in the standalone router.
- **`withComponentInputBinding` is version-gated.** When absent, read `ActivatedRoute` observables instead.
- **Per-route render modes depend on the installed `@angular/ssr` setup.** The exact config file and enum names vary; confirm against the installed package.
- **RxJS 7.8.2 is npm's `latest`.** RxJS 9 is a beta line built on the platform Observable; do not migrate an Angular project to it without checking Angular's peer range.

## How to use sources

1. Prefer the project: lockfile, installed package, router config and observed navigation outrank documentation.
2. Cite the page and version/date; an undated living page is not durable evidence.
3. Separate documented fact, project observation and assumption.
4. Do not cite an unopened page; keep the claim unverified instead.
5. Record the access date (2026-12-08).

## What this skill does not source

- DI and HTTP mechanics: use `angular-services`.
- Signal/RxJS transformations: use `angular-reactivity`.
- TestBed and router harness setup: use `angular-testing`.
- Authorization policy: use `authentication-authorization`.
- Deployment and CDN configuration: use `devops-deployment`.

## Maintenance note

Re-check when an Angular major ships, the router guide changes, or the project upgrades. Do not update from memory or a search snippet.
