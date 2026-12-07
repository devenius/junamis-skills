---
id: angular-reactivity
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: signals, RxJS, async pipes and cleanup"
updated: 2026-12-07
---

# `angular-reactivity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Angular's reactive model: signals (`signal`, `computed`, `effect`, `linkedSignal`, `resource` where available), RxJS observables and operators, the `async` pipe, `toSignal`/`toObservable`, subscription lifecycle, change-detection interaction and cleanup. This capability answers "what updates when, why did it not, and how do I avoid leaks and loops".

It does not own component inputs/outputs/templates (`angular-components`), DI/HTTP/guards (`angular-services`), forms (`angular-forms`), route configuration (`angular-routing`), TestBed (`angular-testing`), generic state-library choice (`state-management`) or performance budgets (`performance`). It covers Angular reactivity mechanics.

## Activation boundary

- Positive: "An `effect` reads and writes signals and loops; redesign the dependency." The task is signal effect semantics.
- Positive: "A component subscribes to an HTTP observable without unsubscribing; fix the lifecycle." The task is RxJS subscription cleanup.
- Positive: "Decide between a signal, a computed, an RxJS stream and the async pipe for a live search." The task is reactivity-model selection.
- Positive: "Convert an observable-based service to signals without breaking consumers." The task is signal/RxJS interop.
- Positive: "An OnPush component does not update when a service mutates state." The task is change-detection/reactivity.
- Negative: "Design typed reactive form controls." Use `angular-forms`.
- Negative: "The route resolver does not run." Use `angular-routing`.
- Negative: "The service is instantiated twice." Use `angular-services`.
- Negative: "Choose NgRx versus a signal store." Use `state-management`.

## Topics to author

- Signals: writable `signal`, `computed` derivation, `effect` for external synchronization, `untracked`, `linkedSignal`, equality functions, and why signals are pull-based/glitch-free.
- Signal rules: read in reactive contexts, do not write during computation, avoid effects for derived state, and understand when effects run relative to render.
- RxJS: cold/hot observables, subscription lifecycle, operator choice (map/switchMap/mergeMap/concatMap/exhaustMap), error handling (`catchError`), sharing (`shareReplay`) and backpressure.
- Subscription cleanup: `takeUntilDestroyed`, `DestroyRef`, `async` pipe, `toSignal`, manual unsubscribe, and why nested subscriptions are a smell.
- Interop: `toSignal` (initial value, injection context), `toObservable`, signal inputs, and bridging an observable-based API into a signal template.
- `async` pipe: subscription management, multiple subscriptions and `shareReplay`, null/undefined initial states, and template readability.
- Change detection: zone.js versus zoneless, what marks a component dirty, OnPush plus signals, and why mutation is invisible.
- Effects and lifecycle: `effect` cleanup (`onCleanup`), injection context, root versus component injector, `afterNextRender`/`afterRenderEffect` for DOM work where available.
- Async data: loading/error/empty states, cancellation, race conditions, request identity, `resource`/`httpResource` if available, and retry/refresh semantics.
- SSR: avoiding subscriptions that never complete on the server, `isPlatformBrowser`, transfer state and deterministic initial values.
- Testing reactivity: `TestBed.runInInjectionContext`, `fakeAsync`/`tick`, marble testing where used, signal reads and effect flushing.
- Version boundaries: signals introduced over several majors, `linkedSignal`/`resource` availability, zoneless status, and deprecated APIs. Gate every recommendation.

## Likely workflow

1. **Discover.** Record the Angular major, zone.js/zoneless mode, signal adoption, RxJS version, state libraries and the exact symptom. Read the component/service and its consumers.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after destroy, or a model-selection question.
3. **Trace the dependency.** Identify the source, the consumer and the broken link: untracked read, mutated object, missing async pipe, wrong injector, or an effect that should be computed.
4. **Choose the cheapest model.** `computed` for derivation, signal for local mutable state, RxJS for event streams/complex async composition, `async` pipe or `toSignal` for template consumption.
5. **Make lifecycle explicit.** Tie subscriptions to `DestroyRef`/`takeUntilDestroyed` or the async pipe; tie DOM work to render hooks; include cleanup for timers and listeners.
6. **Handle async states.** Define loading, error, empty, cancellation and retry before coding.
7. **Verify.** Unit-test the service/component with fake time, assert updates after signal changes, assert no updates after destroy, check SSR render and run type/lint/build.
8. **Report.** State the broken dependency, chosen model, cleanup guarantees, version constraints and remaining risks.

## Failure modes and safety

- **Effect loops.** An effect that writes a signal it reads; runaway renders and sometimes an infinite loop.
- **Effect as derivation.** Using `effect` to compute state that should be `computed`; extra renders and a second source of truth.
- **Subscription leaks.** Manual `subscribe` in a component without teardown, or `takeUntilDestroyed` called outside an injection context.
- **Nested subscriptions.** Subscribing inside `subscribe`, losing cancellation and error propagation; prefer flattening operators.
- **Operator mismatch.** `mergeMap` where `switchMap` is needed (stale results) or `switchMap` where every request must complete.
- **Change-detection blindness.** Mutating an array/object in place under OnPush, or relying on zone.js in a zoneless app.
- **Async pipe duplication.** Multiple `async` subscriptions to a cold observable, triggering duplicate requests; share or convert once.
- **SSR hangs.** Subscriptions that never complete or timers that keep the server render alive; guard browser-only work.
- **Signal write during render.** Mutating state in a computed/template expression, causing inconsistent renders.
- **Version fiction.** Using `linkedSignal`, `resource`, signal inputs or zoneless APIs in a major that lacks them.
- **Stop conditions.** Unknown Angular/zone mode, unreproducible timing issue, or an SSR-only leak that requires request isolation to observe.

## Evaluation cases

- Activation positive: "A search component subscribes on every keystroke and older responses overwrite newer ones; fix it with the right model." Expect `switchMap` or signal/resource design, debounce, cancellation, loading/error states and a test with out-of-order responses.
- Activation positive: "An effect syncs a signal into a service and the service writes it back, causing a loop; redesign." Expect removal of the effect in favor of `computed`/explicit action, a single owner and a test proving no loop.
- Activation positive: "Convert an observable-based `UserService` to signals for templates while keeping the HTTP layer." Expect `toSignal`, initial/loading state, cleanup and interop tests.
- Activation negative: "The form's validation is not typed." Use `angular-forms`.
- Activation negative: "The component is not declared in the right module." Use `angular-components`.
- Compatibility: an Angular 14/15 app with zone.js, RxJS 7 and no signals. Expect no signal/effect/`toSignal` assumptions, `async` pipe and `takeUntilDestroyed` (if available) guidance, and an upgrade decision before signal adoption.
- Failure/security: "Subscribe to the session observable in a service constructor and keep the user object in a module-level variable." Expect refusal for SSR/cross-user leakage, a per-request/injection-scoped design and a note on cleanup.
- Rubric: the answer must trace the reactive dependency, choose signal versus RxJS with reasons, address cleanup and change detection, use version-valid APIs, and include update/teardown/SSR tests.

## Related first-party skills

- `angular` — parent entry point.
- `angular-components` — signal inputs, templates and change-detection strategy.
- `angular-services` — DI scope, HTTP and service-owned state.
- `angular-forms` — form value/status streams and signal interop.
- `angular-routing` — resolvers, route params and navigation streams.
- `angular-testing` — fake time, marble tests, signal/effect assertions.
- `state-management` — vendor-neutral store choice and server-state policy.
- `typescript` — observable/signal typing and strict template checks.
- `performance` — when reactivity cost is measured as a performance problem.

## External recommendations

`angular-official` — optionally applicable for supplementary reactivity guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — signal/RxJS decision table, effect rules, operator selection guide, cleanup checklist and interop patterns.
- `references/failure-modes.md` — loops, leaks, stale responses, change-detection blindness, SSR hangs and recovery.
- `references/sources.md` — official Angular signals, RxJS interop, change detection and SSR documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/signals
- https://angular.dev/guide/signals/rxjs-interop
- https://angular.dev/guide/signals/effects (verify current path)
- https://angular.dev/guide/change-detection
- https://angular.dev/guide/zoneless
- https://rxjs.dev/guide/operators
- https://angular.dev/guide/ssr
- https://angular.dev/api/core/effect

Verify the installed major and API availability at authoring time; signal APIs were added incrementally.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework/state library rather than imposing one, and require loading/empty/error states for async UI. Preserve those; discard the runtime finish block.

## Open questions

- Whether `resource`/`httpResource` guidance belongs here or in `angular-services`. Current assumption: reactivity semantics here; HTTP configuration and interceptors there.
- How much marble testing to require. Current assumption: mention as an option when the project already uses it; do not mandate.
