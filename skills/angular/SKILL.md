---
name: angular
description: "Use for broad or mixed Angular work that spans more than one concern: planning a feature across components, reactivity, forms, services, routing and tests; migrating an NgModule or zone.js app toward standalone and signals; reviewing an Angular feature end to end; or deciding which Angular capability applies. Acts as the Angular family entry point, discovers the installed major and architecture first, then selects the smallest useful set of children instead of loading all six."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: framework
---

# Angular

## Purpose and activation

Plan and review Angular work at the level where architecture, component contracts, reactivity, dependency injection, routing, forms and verification meet. The family exists to prevent the common failure where each concern is fixed locally and the result has mixed reactivity models, duplicated state, leaking subscriptions, an inconsistent DI scope and no test that proves the user-visible outcome.

The outcome is a scoped Angular design or change with a discovered major version, an ownership map, the minimum set of Angular capabilities, one vertical slice including loading/empty/error/unauthorized paths, and verification that matches the project's real toolchain.

Activate when:

- a request names Angular but not a specific concern ("build the admin area", "our Angular app is hard to change");
- several concerns interact (component API, signals versus RxJS, services, forms, routing, tests);
- you must choose an architecture or migrate between NgModule and standalone, zone.js and zoneless, or decorator and signal APIs;
- you are reviewing an existing Angular feature before release;
- the same symptom could belong to change detection, DI scope, forms, routing or subscription lifecycle.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- Component inputs, outputs, templates, projection or lifecycle are the subject: use `angular-components`.
- Signals, effects, RxJS operators, async pipes or subscription cleanup are the subject: use `angular-reactivity`.
- Typed reactive forms, validators, dynamic arrays or `ControlValueAccessor` are the subject: use `angular-forms`.
- Route configuration, lazy loading, guards, resolvers or route-level SSR modes are the subject: use `angular-routing`.
- DI scope, HTTP, interceptors, guards as services or service-owned state are the subject: use `angular-services`.
- TestBed, harnesses or signal/effect tests are the subject: use `angular-testing`.
- Generic layout, navigation, forms UX, feedback or design-system method belongs to `frontend` and `frontend-*`.
- TypeScript mechanics, generics or decorator typing belongs to `typescript`.
- Vendor-neutral store choice or server-state policy belongs to `state-management` and `state-management-*`.
- Test strategy, CI or fixtures belong to `testing` and `testing-*`.
- Deployment of an SSR server belongs to `devops-deployment`; this family owns application architecture.

## Project discovery

Establish these before giving version-specific advice. Record evidence, not a memory of "current Angular".

| Area | Evidence to collect |
|---|---|
| Angular versions | `ng version`; `node -p "require('@angular/core/package.json').version"`; the lockfile. Record core, CLI, Material/CDK and any duplicated copies. |
| TypeScript and RxJS | `ng version` and the lockfile. Compare against the compatibility table at `angular.dev/reference/versions`; do not upgrade TypeScript independently of Angular. |
| Architecture | Standalone bootstrap (`bootstrapApplication` in `main.ts`), `NgModule` (`app.module.ts`), or hybrid. Note whether components default to standalone in this major. |
| Reactivity and change detection | `zone.js` in polyfills versus `provideZonelessChangeDetection`; how much signal usage exists; whether OnPush is the norm. |
| Router | `provideRouter` versus `RouterModule.forRoot`; route files, lazy `loadChildren`/`loadComponent`, functional versus class guards. |
| Forms | `ReactiveFormsModule`, `FormsModule` or both; typed or untyped controls; form library in use. |
| HTTP and DI | `provideHttpClient` versus `HttpClientModule`; functional versus class interceptors; `providedIn` usage and route-level providers. |
| SSR | `@angular/ssr`, `server.ts`, `main.server.ts`, prerender settings, hydration, and transfer-state use. |
| UI system | Angular Material/CDK or another library, styling approach, tokens, icon and form primitives. Do not introduce a second library. |
| Testing | Karma/Jasmine, Jest, Vitest, Playwright, component harnesses and the exact commands CI enforces. |
| Conventions | Feature layout, naming, import boundaries, barrel policy, and two or three comparable features. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded interaction, a passing test, a build artifact, an SSR smoke check. |

If the Angular major or the change-detection mode cannot be established, stop before recommending APIs. Report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack.** Complete the table above and capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing feature, review, migration, SSR issue, performance investigation or incident. Name the single outcome that defines done.
4. **Map boundaries.** Identify feature and route boundaries, DI scope, state ownership, form ownership and server/client responsibilities. Mark which boundaries the task changes.
5. **Select minimally.** Use the child table below. For each child, record why it is needed; for each adjacent child, record why it is not. A narrow task loads one child and at most one cross-domain skill.
6. **Plan one vertical slice.** Include loading, empty, error and unauthorized states, plus the SSR/hydration path when applicable.
7. **Decide under version constraints.** Prefer the existing architecture. When recommending a newer API, state the minimum version, migration cost, interop with NgModules or zone.js, and the fallback.
8. **Implement or review.** Keep scope tight; do not convert the whole app to signals or standalone as a side effect.
9. **Verify and report.** Run type check, lint, unit/integration tests, production build and an SSR smoke check where relevant. Report evidence, unverified assumptions, risk and blocker status.

## Child selection

Select by the question being asked, not by the size of the app. The family never requires all six.

| Child | Load when | Do not load / load instead |
|---|---|---|
| `angular-components` | The shape of a component or its template API is changing: standalone/NgModule structure, inputs/outputs, projection, queries, control flow, `@defer`, host bindings, OnPush. | If the question is why a signal did not propagate, use `angular-reactivity`. |
| `angular-reactivity` | The question is "what updates when, why did it not, and how do I avoid loops and leaks": signals, computed, effect, RxJS, interop, async pipe, cleanup, zoneless. | If the question is a form value stream, use `angular-forms`; if it is a store choice, use `state-management`. |
| `angular-services` | DI scope, HTTP, interceptors, service-owned state, or guards/resolvers as services are the subject. | If the question is route shape, use `angular-routing`; if it is vendor store selection, use `state-management`. |
| `angular-forms` | Typed reactive forms, validation, dynamic arrays, custom controls, submission state or form accessibility are the subject. | If the question is generic form UX, add `frontend-forms`; if it is backend rules, use `backend-validation`. |
| `angular-routing` | Route configuration, lazy loading, guards, resolvers, navigation state or route-level rendering modes are the subject. | If the question is a component not updating after navigation, check `angular-reactivity` too. |
| `angular-testing` | TestBed setup, component harnesses, HTTP/router integration or signal/effect tests are the subject. | If the question is test strategy or CI, use `testing` and `testing-*`. |

## Cross-domain composition

Add an adjacent skill only when the task requires it. Record what was deliberately not loaded.

| Adjacent skill | Add when | Keep out when |
|---|---|---|
| `frontend`, `frontend-*` | Layout, navigation, form UX, feedback, accessibility or i18n method is part of the outcome. | The Angular adaptation is the whole task. |
| `typescript` | Generics, decorators, typed forms, strict template checking or DTO mapping are non-trivial. | The issue is Angular runtime behavior, not types. |
| `state-management`, `state-management-*` | The question is vendor-neutral store or server-state policy, or comparing NgRx, a signal store and a service. | Angular DI/signal mechanics alone answer it. |
| `testing`, `testing-*` | Test strategy, fixtures, CI or coverage policy is in scope. | Only TestBed mechanics are needed. |
| `frontend-accessibility` | The accessibility standard or an audit is the subject. | A single label or keyboard fix inside a component. |
| `performance` | A budget, measurement or profiling result is involved. | The concern is correctness of reactivity. |
| `devops-deployment` | SSR runtime, server deployment or runtime configuration is the subject. | Application architecture is the subject. |

RxJS pattern depth stays in `angular-reactivity`; do not invent an RxJS sibling skill. If the project has one, it is an external or project-local skill, not part of this family.

## Version register

Angular's API surface changes quickly. Treat every row as version-gated and confirm it for the installed major before using it.

| Concern | Newer-major shape | Older-major fallback | Discovery |
|---|---|---|---|
| Bootstrap | Standalone `bootstrapApplication` with `ApplicationConfig` providers | `platformBrowserDynamic().bootstrapModule(AppModule)` | `main.ts`, `app.module.ts` |
| Declarations | Components standalone by default in recent majors | Explicit `standalone: true` or `NgModule.declarations` | component decorators, nearest module |
| Templates | Built-in `@if`/`@for`/`@switch` blocks | `*ngIf`/`*ngFor`/`*ngSwitch` with `CommonModule` | template files |
| Reactivity | Signals as the default local state, RxJS for streams | RxJS and the `async` pipe only | imports, `signal(` usage |
| Inputs/outputs | `input()`, `output()`, `model()` | `@Input`/`@Output` decorators and `ngOnChanges` | component decorators |
| Change detection | Zoneless is available and is the default for new projects in the newest major | zone.js in polyfills | `polyfills`, providers |
| Router | `provideRouter` and functional guards | `RouterModule.forRoot`, class guards | `app.config.ts`, routing module |
| HTTP/DI | `provideHttpClient`, functional interceptors | `HttpClientModule`, class interceptors | providers, imports |
| Forms | Typed reactive forms; signal forms are version-gated | Untyped `FormGroup`, template-driven `ngModel` | form classes, imports |
| Async data | `resource`/`httpResource` only where the major provides them | service observable plus `async` pipe or `toSignal` | package version, docs |
| SSR | `@angular/ssr` with hydration and route rendering modes | Angular Universal style setup | `server.ts`, `main.server.ts` |
| Test runner | Whatever the workspace configures (Karma, Jest, Vitest) | Same rule: read the config | `angular.json`, test setup |

Never present one major's API as universal. If a recommendation depends on a row that cannot be confirmed, say so and give the fallback.

## Correctness, security and operations

- **Version correctness.** Use only APIs available in the installed major; mark every newer-major recommendation with its minimum version and fallback.
- **Change detection.** Understand what marks a view dirty in the installed mode: zone.js patching versus signal notification in zoneless. Mutation under OnPush is invisible in both.
- **DI scope.** A `providedIn: 'root'` service is a singleton for the app. On the server that can leak per-request data across users. Scope request state per request.
- **SSR safety.** No `window`, `document`, `localStorage` or random ids in constructors or field initializers. Guard browser-only work and transfer data deterministically.
- **Authorization.** Route guards are UX, not security. The API must enforce authorization; client state is forgeable.
- **Forms.** Client validation is UX. The server remains authoritative, and sensitive payloads must not be logged.
- **Sanitization.** Angular sanitizes bound HTML by default. Bypassing it requires a trusted source and a deliberate threat decision.
- **UI library discipline.** Use the project's existing library and tokens; do not introduce a second one.
- **Operations.** Record the build, test and SSR commands you actually used, and keep the diff reversible.

## Failure modes and recovery

- **Version fiction.** Signal inputs, `@defer`, functional guards or zoneless APIs used in a major that lacks them. Recover by checking the compatibility table and rewriting to the installed API.
- **Reactivity confusion.** Signals and RxJS mixed without a boundary; an `effect` used as derived state. Move to `computed` or an explicit stream boundary.
- **Subscription leaks.** Manual `subscribe` without teardown, nested subscriptions, or `takeUntilDestroyed` outside an injection context. Use the async pipe, `toSignal` or a destroy-scoped teardown.
- **DI scope errors.** A route-scoped service shared globally, or a global singleton holding per-user state during SSR.
- **Change-detection surprises.** In-place mutation, missing `track`, or relying on zone.js in a zoneless app.
- **SSR leakage.** Module-level mutable state, browser globals, or per-request data in a singleton.
- **Form inconsistency.** Reactive and template-driven forms mixed in one flow, untyped controls, or validation that exists only in the template.
- **Route guard as security.** Client checks for UX while the API is unprotected.
- **Component-library mixing.** Adding a second library or overriding internals without a decision.
- **Over-composition.** Loading all six children plus the whole frontend, state and testing catalogs.
- **Stop conditions.** Unknown Angular major, unknown SSR/change-detection mode where advice depends on it, missing authorization context, or a production-only data shape. Report the uncertainty and the evidence needed; do not fabricate certainty.

## Verification and completion criteria

Run the project's own commands, for example:

```bash
ng version
npx tsc --noEmit
npm test -- --watch=false
npm run lint
npm run build
npm run serve:ssr   # only when SSR exists
```

Completion means: the Angular major and architecture are recorded; the selected children are justified and non-selected ones are named; the vertical slice covers loading, empty, error and unauthorized states; OnPush and SSR behavior were checked; the public component/form contract is preserved or its change is documented; and the executed checks and their results are reported. Do not claim a check passed unless it was run.

## Related first-party skills

- `angular-components`, `angular-reactivity`, `angular-forms`, `angular-routing`, `angular-services`, `angular-testing` - the children; select by task, never all by default.
- `frontend` and `frontend-*` - layout, navigation, forms, feedback, accessibility and i18n method. The Angular children own Angular adaptations.
- `typescript` - decorators, generics, typed forms and strict template checking. Do not repeat language guidance.
- `state-management` and `state-management-*` - vendor-neutral client/server state policy. Angular children own DI, signal and RxJS integration.
- `testing` and `testing-*` - test pyramid, fixtures and CI. `angular-testing` owns TestBed and Angular harnesses.
- `frontend-accessibility`, `performance` - canonical homes for accessibility and performance method.
- `devops-deployment` - SSR/server deployment and runtime configuration.

## External recommendations

`angular-official` is available conditionally (repository `angular/skills`, selector `angular-developer`). It is disabled by default, has no repository license metadata, and must be license-checked before any use. It is never installed, copied or bundled. Use it only when the user opts in and its supported Angular version matches the project. First-party fallback: this family, its children and `angular.dev`.

## Sources

Checked 2026-12-08 against the Angular documentation and the npm registry:

- Angular documentation, v22.3.2 site build; v22 active support, v21 LTS - https://angular.dev/reference/releases
- Angular version compatibility (Angular 22 requires TypeScript `>=6.0.0 <6.1.0` and RxJS `^6.5.3 || ^7.4.0`) - https://angular.dev/reference/versions
- Angular architecture, components, signals, DI, routing, forms, SSR and testing guides - https://angular.dev/guide/architecture
- `@angular/core` 22.3.2 (npm registry, checked 2026-12-08)

Version caveats: the newest Angular major is not necessarily the one installed. TypeScript `7.0.2` and RxJS `7.8.2` are the latest registry releases, but Angular 22 does not accept TypeScript 7.x; use the range from the compatibility table. RxJS 9 exists only as a beta line.

## Reference map

- `references/architecture-and-versions.md` - discovery checklist, standalone/NgModule matrix, reactivity and SSR decision tables, migration slice template. Load when planning architecture or a migration.
- `references/child-selection.md` - the full child and cross-domain selection matrix with worked examples of narrow versus broad tasks. Load when deciding which skills a request needs.
- `references/failure-modes.md` - version fiction, reactivity confusion, DI scope, SSR leakage, guard misuse and recovery. Load when debugging or reviewing.
- `references/sources.md` - source table with versions, dates and caveats. Load when you need to justify or re-verify a version claim.
