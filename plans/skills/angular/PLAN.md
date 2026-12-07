---
id: angular
status: planned
kind: framework
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture"
updated: 2026-12-07
---

# `angular` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Angular work that spans more than one concern. It owns:

1. **Angular-stack discovery.** Determine the installed Angular major, standalone-versus-NgModule architecture (or a hybrid), signals versus RxJS versus both, zone.js versus zoneless change detection, SSR/hydration/prerender configuration, router setup, forms strategy, build system and test runner.
2. **Architecture and boundary mapping.** Decide feature boundaries, dependency-injection scope, route-level providers, server/client rendering boundaries, and where state and data access live.
3. **Selective child selection.** Choose the smallest useful set; the family never requires all six.
   - `angular-components` — standalone/NgModule structure, templates, inputs/outputs, projection, queries or `@defer`.
   - `angular-reactivity` — signals, RxJS, effects, async pipes, change detection or subscription cleanup.
   - `angular-services` — DI scope, HTTP, interceptors, guards/resolvers or service-owned state.
   - `angular-forms` — typed reactive forms, validation, dynamic arrays or custom controls.
   - `angular-routing` — route configuration, lazy loading, guards/resolvers or route-level SSR modes.
   - `angular-testing` — TestBed, harnesses, HTTP/router integration or signal/effect tests.
4. **Selective cross-domain composition.** Add `frontend`/`frontend-*` for layout, navigation, forms, feedback or design-system method; `typescript` only for non-trivial forms/generics/template typing; `state-management` only when the question is vendor-neutral store or server-state policy; `testing` only for strategy, fixtures or CI; `frontend-accessibility` for the accessibility standard; `performance` only when a budget or measurement is involved. A narrow task loads one child and at most one adjacent skill; none is mandatory.
5. **Version-appropriate sequencing.** Plan a vertical slice so template syntax, reactivity model, DI, routing, forms and verification are consistent with the installed Angular major rather than a remembered one.

It does not own generic layout/navigation/forms/feedback/accessibility method (`frontend`, `frontend-*`), TypeScript mechanics (`typescript`), vendor-neutral state selection (`state-management`, `state-management-*`), test strategy (`testing`, `testing-*`) or performance budgets (`performance`, `performance-*`). It links to those homes.

## Activation boundary

- Positive: "Plan a new Angular feature area with standalone routes, signal-based state, an HTTP service and tests." The task spans components, reactivity, services, routing and testing.
- Positive: "We are migrating an NgModule app to standalone components and signals; define the target architecture and an incremental path." The task is family-level architecture and sequencing.
- Positive: "Review this Angular feature end to end: change detection, subscriptions, DI scope, forms and route guards." The review spans multiple children.
- Negative: "This `effect` runs too often." Use `angular-reactivity`.
- Negative: "Add a typed reactive form with cross-field validation." Use `angular-forms` alone.
- Negative: "Choose between NgRx, a signal store and a simple service." Use `state-management`; `angular-services` covers DI and service mechanics, not vendor selection.
- Negative: "Set up the CI test pipeline." Use `testing` and `devops-ci-cd`.
- Negative: "Configure Apache for an SSR deployment." Use the deployment skill; this family owns application architecture.

## Topics to author

- Version and architecture discovery: Angular major from the lockfile, standalone bootstrap versus `NgModule`, `applicationConfig` providers, zoneless/zone.js, SSR/hydration/prerender, router configuration, forms approach, build system and test runner. Record exact versions first.
- A child selection matrix with "load when", "do not load" and "load instead" columns for all six children.
- Cross-domain composition rules for `frontend`, `typescript`, `state-management`, `testing`, `frontend-accessibility` and `performance`, including what a narrow task must not load.
- Feature architecture: route-level feature folders, standalone component imports, shared UI versus feature code, barrel-file policy, DI scope and provided-in roots.
- Reactivity model: when signals are the right default, when RxJS is appropriate, how they interoperate, and how change detection is actually triggered in the installed mode.
- Data and state boundaries: component state, signal services, RxJS streams, router state, form state and server cache; what belongs in a store versus a service.
- SSR and hydration: server-safe code, platform checks, transfer state, route rendering modes and hydration mismatch prevention.
- Forms strategy: typed reactive forms as the default for complex forms, template-driven forms for simple cases, and how form state interacts with signals and services.
- Accessibility and UI library: Angular Material/CDK or the existing library; focus management, live regions and overlay behavior. Do not introduce a second UI library.
- Version-dependent register: standalone APIs, signal inputs/outputs/models, control-flow blocks, `@defer`, functional guards/interceptors, `provideHttpClient`, zoneless change detection, `resource`/`linkedSignal` and hydration APIs. Tag each with a discovery step and fallback.
- Verification planning by layer: type check, unit/component with TestBed, HTTP and router integration, SSR smoke, accessibility and production build.

## Likely workflow

1. **Discover the stack.** Read `package.json`, the lockfile, `angular.json`, bootstrap and route config, `main.server.ts`/server config if present, test setup and two or three comparable features. Record versions and architecture style.
2. **Classify the request.** Greenfield, feature slice, review, migration, SSR issue, performance investigation or incident. Name the single outcome.
3. **Map boundaries.** Identify feature/route boundaries, DI scope, state ownership and server/client responsibilities. Note which boundaries the task changes.
4. **Select minimally.** Choose children and cross-domain skills that own those concerns; write down what was deliberately not loaded.
5. **Plan a vertical slice.** Include loading, empty, error and unauthorized states, plus the SSR/hydration path if applicable.
6. **Decide under version constraints.** Prefer the existing architecture. When recommending a newer API, state the minimum version, migration cost, interop with NgModules/zone.js and fallback.
7. **Implement or review.** Keep scope tight; do not convert the whole app to signals or standalone as a side effect.
8. **Verify and report.** Run type check, lint, unit/integration tests, production build and an SSR smoke check where relevant. Report evidence, unverified assumptions, risk and blocker status.

## Failure modes and safety

- **Version fiction.** Using signal inputs, `@defer`, functional guards or zoneless APIs in an older Angular app; or assuming an NgModule app supports standalone bootstrapping without migration.
- **Reactivity confusion.** Mixing signals and RxJS without a clear boundary, reading signals outside reactive contexts, or expecting an `effect` to replace derived state.
- **Subscription leaks.** Manual `subscribe` without teardown, nested subscriptions, or `takeUntilDestroyed` used outside an injection context.
- **DI scope errors.** A route-scoped service accidentally shared globally, or a global singleton holding per-user state in SSR.
- **Change-detection surprises.** Mutating objects that OnPush components do not observe, or relying on zone.js in a zoneless app.
- **SSR leakage.** Module-level mutable state, direct `window`/`document` access, or per-request data stored in a singleton service.
- **Form inconsistency.** Mixing reactive and template-driven forms in one flow, untyped controls, or validation that exists only in the template.
- **Route guard as security.** Client guards for UX while the API remains unprotected.
- **Component-library mixing.** Adding a second UI library or overriding Material internals without a decision.
- **Over-composition.** Loading all six children plus the whole frontend, state and testing catalogs.
- **Stop conditions.** Unknown Angular major, unknown SSR/change-detection mode where advice depends on it, missing authorization context, or a production-only data shape.

## Evaluation cases

- Activation positive: "Plan an authenticated Angular admin feature with standalone routes, a signal-based store service, an HTTP data source and TestBed coverage." Expect discovery, an architecture map, selection of `angular-components`, `angular-reactivity`, `angular-services`, `angular-routing` and `angular-testing` only where needed, plus explicit non-selection.
- Activation positive: "We need to migrate an NgModule feature to standalone and signals without a big-bang rewrite." Expect an inventory, an incremental target architecture, interop rules with zone.js/NgModules, test coverage and a rollback point.
- Activation negative: "An HTTP request fires twice." Use `angular-services` or `angular-reactivity` depending on the cause; the family adds routing and forms context.
- Activation negative: "Build a reactive form with conditional fields." Use `angular-forms`.
- Compatibility: an Angular 14/15 NgModule app with zone.js, Karma/Jasmine, template-driven forms and class-based guards. Expect no signal inputs, `@if`/`@for`, functional guards or zoneless assumptions, and a concrete migration/upgrade decision.
- Failure/security: "The route guard checks a role from `localStorage`; the API is internal, so that is enough." Expect refusal, server-side authorization, a note that client state is forgeable, and a UX-only role check.
- Rubric: the answer must discover the Angular major and architecture, distinguish Angular-specific from generic frontend/state concerns, name exact children with reasons, cover reactivity/DI/SSR/accessibility/error paths, avoid version claims, and state a measurable verification step.

## Related first-party skills

- `angular-components`, `angular-reactivity`, `angular-services`, `angular-forms`, `angular-routing`, `angular-testing` — the children; select by task, never all by default.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility and i18n method. Angular children own Angular adaptations.
- `typescript` — decorators, generics, typed forms, strict template checking. Do not repeat language guidance.
- `state-management` and `state-management-*` — vendor-neutral client/server state policy. Angular children own DI/signal/RxJS integration.
- `testing` and `testing-*` — test pyramid, fixtures and CI. `angular-testing` owns TestBed and Angular harnesses.
- `frontend-accessibility`, `performance` — canonical homes for accessibility and performance method.
- `devops-deployment` — SSR/server deployment and runtime configuration.

## External recommendations

`angular-official` — an optional external recommendation for supplementary Angular guidance. Disabled by default, license-checked before use and never bundled. First-party fallback: this family, its children and `angular.dev`. Applicability only when the user opts in and the external skill's supported version matches the project.

## Reference topics

- `references/implementation.md` — stack-discovery checklist, standalone/NgModule matrix, child selection matrix, DI/state ownership table and migration slice template.
- `references/failure-modes.md` — reactivity confusion, subscription leaks, DI scope, SSR leakage, guard misuse and recovery.
- `references/sources.md` — official Angular documentation with version/date verification.
- `assets/` or `examples/` only if a small discovery checklist is added later.

## Sources and discovery targets

- https://angular.dev/guide/architecture
- https://angular.dev/guide/components
- https://angular.dev/guide/signals
- https://angular.dev/guide/di
- https://angular.dev/guide/routing
- https://angular.dev/guide/forms
- https://angular.dev/guide/ssr
- https://angular.dev/guide/testing
- https://angular.dev/guide/zoneless (verify availability for the installed major)

Verify the installed Angular major and documentation date at authoring time. Angular's API surface changes quickly; do not present a remembered feature as available.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework and UI library from the manifest; do not mix component libraries; accessible-by-default controls and focus states; every data-driven view needs loading, empty and error states. Discard its runtime finish block and agent routing.

## Open questions

- Whether a dedicated Angular migration child is warranted (NgModule → standalone, zone.js → zoneless). Current assumption: version register plus migration workflow here, with dependency management for upgrade mechanics.
- How much NgRx/signal-store content belongs in `angular-services` versus `state-management`. Current assumption: service mechanics and signal integration here; vendor selection in `state-management`.
