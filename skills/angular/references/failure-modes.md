# Angular family failure modes

Load this when debugging, reviewing or reporting risk.

## Version fiction

Symptom: code uses signal inputs, built-in control flow, `@defer`, functional guards, `provideHttpClient` or zoneless providers in a major that does not have them.

Recovery:
1. Record `ng version`.
2. Check the API page for the installed major.
3. Rewrite to the supported equivalent: decorator inputs, `*ngIf`/`*ngFor`, `RouterModule`, `HttpClientModule`, zone.js.
4. Note the migration path and its minimum version.

Never "fix" a compile error by upgrading the framework inside an unrelated task.

## Reactivity confusion

Symptoms: a view updates sometimes, effects loop, a computed has side effects, a stream is subscribed twice.

Recovery: name the source, the consumer and the broken link. Replace an effect used for derivation with `computed`. Choose one owner for each state. Share a cold stream or convert once. See `angular-reactivity`.

## Subscription leaks

Symptoms: duplicate work after navigation, memory growth, handlers firing after destroy, SSR never finishing.

Recovery: use the async pipe or `toSignal`; otherwise `takeUntilDestroyed` inside an injection context or a `DestroyRef` callback. Remove nested subscriptions. Complete server-side streams.

## DI scope errors

Symptoms: a route-scoped service is shared globally; two components see different instances unexpectedly; per-user state leaks between SSR requests.

Recovery: map where each service is provided (`providedIn`, route providers, component providers) and its lifetime. Move request-scoped state to a request-scoped provider. See `angular-services`.

## Change-detection surprises

Symptoms: OnPush component does not update; updates only after a click; zoneless app behaves differently.

Recovery: check whether the state was mutated in place, whether the template reads a signal, whether zone.js is present, and whether `markForCheck` is masking a real bug. Replace mutations; read signals in the template; test in the real mode.

## SSR leakage

Symptoms: hydration mismatch, cross-user data, `window is not defined`, duplicated requests.

Recovery: remove browser globals from initialization, use `isPlatformBrowser`, move mutable state out of module scope, use transfer state, and render the server path in a test.

## Route guard as security

Symptom: "the guard checks the role, so the API is safe".

Recovery: refuse the premise. Guards are UX. Authorization must be enforced by the server. Keep the guard for navigation, and add a note that client state is forgeable.

## Form inconsistency

Symptoms: reactive and template-driven forms in one flow, untyped controls, validation only in the template.

Recovery: pick one model per flow, type the controls, move rules into validators, mirror server rules. See `angular-forms`.

## Component-library mixing

Symptom: a second UI library appears for one widget.

Recovery: use the existing library and tokens, or document the decision and its cost. Do not override internals without a reason.

## Over-composition

Symptom: the answer loads all six children plus the whole frontend, state and testing catalogs.

Recovery: re-read the request, keep the one child that owns the symptom, add at most one adjacent skill, and state the non-selection.

## Stop conditions

Stop and report instead of guessing when:

- the Angular major is unknown and the answer depends on it;
- the SSR or change-detection mode is unknown and the advice depends on it;
- authorization context is missing;
- the data shape exists only in production;
- the backend validation contract is unknown;
- a timing or SSR-only leak cannot be reproduced.

Report: what is known, what is missing, why it matters, and the smallest evidence that would unblock.
