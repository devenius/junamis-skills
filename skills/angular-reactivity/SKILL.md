---
name: angular-reactivity
description: "Use when Angular's reactive model is the subject: signals (signal, computed, effect, linkedSignal, resource), RxJS streams and operator choice, toSignal/toObservable interop, the async pipe, subscription lifecycle and leaks, change-detection behavior, or zoneless migration. Answers what updates when, why it did not update, and how to avoid loops and leaks, without taking over component API design, forms, services, routing or TestBed setup."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular reactivity

## Purpose and activation

Own Angular's reactive model: signals, observables, the boundary between them, subscription lifetime, change detection and cleanup. This capability answers "what updates when, why did it not, and how do I avoid loops and leaks".

Activate when:

- an `effect` reads and writes signals and loops;
- a component subscribes without unsubscribing, or a subscription survives destroy;
- you must choose between a signal, `computed`, an RxJS stream and the `async` pipe;
- an observable-based service is being converted to signals, or the reverse;
- an OnPush component does not update when state changes;
- a zoneless migration or a change-detection question is in scope;
- an async view has loading/error/empty/cancellation problems.

## When not to use

- Typed reactive form controls are the subject: use `angular-forms`.
- A route resolver or navigation stream is the subject: use `angular-routing`.
- A service is instantiated twice or DI scope is wrong: use `angular-services`.
- Component inputs, outputs, projection or template structure are the subject: use `angular-components`.
- You are choosing NgRx versus a signal store: use `state-management`.
- TestBed setup, marbles or fake-time harness details are the subject: use `angular-testing`.
- A measured performance problem exists: use `performance`.
- Generic async UX method belongs to `frontend-feedback` and `frontend-data-fetching`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Angular major | `ng version` and the lockfile. Signal APIs, `linkedSignal`, `resource`, `toSignal` options and zoneless support are version-gated. |
| Change-detection mode | `zone.js` in polyfills versus `provideZonelessChangeDetection`/`provideExperimentalZonelessChangeDetection` in providers. |
| Reactivity usage | `signal(`, `computed(`, `effect(`, `toSignal(`, `async` pipe, `BehaviorSubject`, stores. |
| RxJS version | The lockfile. Angular 22 accepts `^6.5.3 || ^7.4.0`; do not assume RxJS 9. |
| State libraries | NgRx, component store, signal store, TanStack Query or plain services. |
| Symptom | Not updating, updating too often, updating at the wrong time, leaking after destroy, or model selection. |
| Lifecycle context | Where the code runs: component, directive, route, service or SSR request. |
| SSR | Whether the stream completes on the server, any `isPlatformBrowser` use, and transfer state. |
| Testing | Existing fake-time, marble or signal tests and the CI command. |
| Conventions | Whether the codebase standardizes on signals, RxJS or a boundary pattern. |

If the Angular major or the zone mode cannot be established and the advice depends on it, stop and report the missing evidence.

## Workflow

1. **Discover.** Complete the table above and read the component/service plus its consumers.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after destroy, or a model-selection question.
3. **Trace the dependency.** Identify the source, the consumer and the broken link: untracked read, mutated object, missing async pipe, wrong injector, or an effect that should be `computed`.
4. **Choose the cheapest model.** `computed` for derivation, `signal` for local mutable state, RxJS for event streams and complex async composition, `async` pipe or `toSignal` for template consumption.
5. **Make lifecycle explicit.** Tie subscriptions to `DestroyRef`/`takeUntilDestroyed` or the async pipe; tie DOM work to render hooks; clean up timers and listeners.
6. **Handle async states.** Define loading, error, empty, cancellation and retry before coding.
7. **Verify.** Unit-test with fake time, assert updates after signal changes, assert no updates after destroy, check SSR, and run type/lint/build.
8. **Report.** State the broken dependency, the chosen model, cleanup guarantees, version constraints and remaining risks.

## Model selection

| Need | Prefer | Why |
|---|---|---|
| Derived value from other state | `computed` | Lazy, glitch-free, no write-back loop. |
| Local mutable state | `signal` | Explicit reads and writes, integrates with templates. |
| External synchronization or imperative side effect | `effect` with `onCleanup` | Effects are for leaving the reactive graph, not for computing state. |
| Event stream, debounce, cancellation, retry | RxJS operators | Composable async with explicit cancellation semantics. |
| Template consumption of a stream | `async` pipe or `toSignal` | Automatic subscription and teardown. |
| State derived from a source that can be reset | `linkedSignal` where available | Writable derivation with a source link; version-gated. |
| Async data with loading/error | `resource` where available, or an explicit stream | Declarative states; version-gated. |

Rule: do not use `effect` to compute state that `computed` can derive. Do not copy a stream into a signal and write it back.

## Signal rules

- Read signals in reactive contexts (template, `computed`, `effect`, `toSignal`). A read in an event handler is not tracked.
- Do not write signals inside `computed`.
- Effects run asynchronously as part of change detection in the current model; use `afterRenderEffect`/`afterNextRender` for work that must follow DOM render.
- Use `untracked` when a read inside an effect must not become a dependency.
- Provide an equality function when a signal holds a new object with the same meaning.
- `effect` cleanup via `onCleanup` for timers, listeners and subscriptions.
- Effects need an injection context or an explicit injector.

## RxJS rules

- Cold versus hot observables: subscribe once and share (`shareReplay`) when several consumers need the same request.
- Choose the flattening operator by intent:
  - `switchMap` - cancel the previous request (search, navigation, latest-wins).
  - `mergeMap` - run all concurrently (independent writes).
  - `concatMap` - preserve order (queued writes).
  - `exhaustMap` - ignore new work while one is running (submit buttons).
- Handle errors where the stream can continue (`catchError` inside), not only at the end.
- Avoid nested `subscribe`; it loses cancellation and error propagation.
- Tie teardown to `DestroyRef`/`takeUntilDestroyed` (injection context) or the async pipe.
- Multiple `async` pipes on a cold observable trigger duplicate requests; share or convert once.

## Interop

- `toSignal(obs$, { initialValue })` needs an injection context by default and subscribes immediately. Choose the initial value deliberately for loading states.
- `toObservable(sig$)` bridges a signal into a stream; it requires an injection context and is for leaving the signal graph, not for ping-ponging.
- Keep one owner per piece of state. If the service owns a stream, the component consumes it; it does not write it back.
- Signal inputs are read reactively; do not destructure them into plain values.

## Change detection and zoneless

- Zone.js patches async APIs and triggers change detection broadly. Zoneless relies on signals, template events and explicit notifications.
- OnPush marks a view for check when an input reference changes, an event fires in the view, an observable tied to the async pipe emits, or a signal read by the template changes.
- In-place mutation of an object or array is invisible to OnPush in both modes. Replace the reference or use a signal.
- Do not call `markForCheck` everywhere; it hides the real update-path bug.
- During a zoneless migration, inventory zone-dependent code (third-party callbacks, manual DOM work), keep tests running, and migrate incrementally. Verify the provider name for the installed major.

## Async data and SSR

- Define loading, error, empty, success, cancellation and retry states.
- Guard against out-of-order responses with `switchMap` or request identity.
- On the server, avoid subscriptions that never complete and timers that keep rendering alive. Use `isPlatformBrowser` for browser-only work and transfer state for deterministic data.
- Provide a deterministic initial value so server and client markup match.

## Version gates

| API | Availability | Check |
|---|---|---|
| `signal`, `computed`, `effect` | Introduced across recent majors; stable in newer ones | installed major |
| `toSignal`/`toObservable` | Newer majors | installed major |
| `linkedSignal`, `resource` | Even newer; may be preview | docs for installed major |
| Zoneless providers | Newer majors; stable/default status varies | providers and docs |
| `takeUntilDestroyed` | Newer majors | installed major |
| `afterNextRender`/`afterRenderEffect` | Newer majors | installed major |

Never present one major's availability as universal. If an API is unavailable, give the RxJS/async-pipe fallback.

## Correctness, security and operations

- Do not store per-user state in a module-level variable or a root singleton during SSR; it leaks across requests.
- Do not log session or PII data from streams.
- Unsubscribe from anything that outlives the component; long-lived timers are an operational risk.
- Treat authorization as a server concern; a reactive guard is UX.
- Avoid unbounded streams and retries without backoff or limits.

## Failure modes and recovery

- **Effect loops.** An effect writes a signal it reads. Redesign as `computed` or an explicit action; prove no loop with a test.
- **Effect as derivation.** Extra renders and a second source of truth. Replace with `computed`.
- **Subscription leaks.** Manual `subscribe` without teardown, or `takeUntilDestroyed` outside an injection context.
- **Nested subscriptions.** Lost cancellation and error propagation. Flatten with the right operator.
- **Operator mismatch.** `mergeMap` where `switchMap` is needed (stale results), or the reverse (dropped writes).
- **Change-detection blindness.** In-place mutation under OnPush, or zone.js assumptions in a zoneless app.
- **Async pipe duplication.** Multiple subscriptions to a cold observable cause duplicate requests.
- **SSR hangs.** Never-completing streams or timers keep the server render alive.
- **Signal write during render.** Mutating state in a computed or template expression.
- **Version fiction.** Using `linkedSignal`, `resource`, signal inputs or zoneless APIs in a major that lacks them.
- **Recovery.** Reduce to a minimal reproduction, log the dependency chain, and report honestly when a timing or SSR-only leak cannot be reproduced.

## Verification and completion criteria

```bash
ng version
npx tsc --noEmit
npm test -- --watch=false
npm run lint
npm run build
```

Test scenarios: the value updates after a signal change; the view does not update after destroy; async validator/request races resolve to the latest; `switchMap` cancels the previous request; an SSR render completes without a hanging subscription; zoneless tests flush effects deliberately.

Completion means: the broken dependency is named, the chosen model is justified, teardown is explicit, version constraints are recorded, and the executed commands and results are reported. Do not claim an unrun check passed.

## Related first-party skills

- `angular` - parent entry point.
- `angular-components` - signal inputs, templates and change-detection strategy.
- `angular-services` - DI scope, HTTP and service-owned state.
- `angular-forms` - form value/status streams and signal interop.
- `angular-routing` - resolvers, route params and navigation streams.
- `angular-testing` - fake time, marble tests and signal/effect assertions.
- `state-management` - vendor-neutral store choice and server-state policy.
- `typescript` - observable/signal typing and strict template checks.
- `performance` - when reactivity cost is measured as a performance problem.

## External recommendations

`angular-official` is available conditionally (repository `angular/skills`, selector `angular-developer`). It is disabled by default, has no repository license metadata, and must be license-checked before use. Never install, copy or bundle it. First-party fallback: this skill and `angular.dev`.

## Sources

Checked 2026-12-08; all URLs returned HTTP 200 on that date.

- Angular signals - https://angular.dev/guide/signals
- RxJS interop - https://angular.dev/guide/signals/rxjs-interop
- Change detection - https://angular.dev/guide/change-detection
- Zoneless - https://angular.dev/guide/zoneless
- Server-side rendering - https://angular.dev/guide/ssr
- RxJS operators - https://rxjs.dev/guide/operators
- Angular version compatibility - https://angular.dev/reference/versions

Version caveats: documentation is Angular v22 (site build v22.3.2); the installed project may be older. Angular 22 requires TypeScript `>=6.0.0 <6.1.0` and RxJS `^6.5.3 || ^7.4.0`. Registry versions checked 2026-12-08: `@angular/core` 22.3.2, RxJS 7.8.2 (latest) with 9.0.0-beta.1 on `next`, TypeScript 7.0.2 (latest; not accepted by Angular 22). Signal APIs were added incrementally across majors.

## Reference map

- `references/signals-and-rxjs.md` - signal rules, effect rules, operator selection, interop patterns and cleanup checklist. Load when choosing a model or fixing a stream.
- `references/change-detection-and-zoneless.md` - zone.js versus zoneless, OnPush mechanics, migration inventory and SSR considerations. Load for update-timing or migration work.
- `references/failure-modes.md` - loops, leaks, stale responses, change-detection blindness, SSR hangs and recovery.
- `references/sources.md` - source table with versions, dates and caveats.
