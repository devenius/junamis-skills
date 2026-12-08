# Reactivity failure modes

Load this when a reactive bug is reported or reviewed.

## Effect loops

Symptom: renders never settle, sometimes an infinite loop.

Cause: an effect writes a signal it also reads, directly or through a service.

Fix: derive with `computed`, or make the action explicit. Prove the fix with a test that counts writes.

## Effect as derivation

Symptom: extra renders, a second source of truth, values flicker.

Fix: replace with `computed`. Keep effects for external synchronization only.

## Subscription leaks

Symptom: duplicate work after navigation, memory growth, callbacks after destroy, SSR never finishing.

Fix: async pipe, `toSignal`, or `takeUntilDestroyed` in an injection context. Complete server streams.

## Nested subscriptions

Symptom: cancellation and errors are lost; inner request outlives the outer.

Fix: flatten with `switchMap`/`mergeMap`/`concatMap`/`exhaustMap` depending on intent.

## Operator mismatch

Symptom: stale search results win, or a save is dropped.

Fix: `switchMap` for latest-wins, `concatMap` for ordered writes, `mergeMap` for independent work, `exhaustMap` for busy-ignore.

## Change-detection blindness

Symptom: the value changed but the view did not.

Fix: replace mutation with immutable updates or signals; check the zone mode; do not blanket `markForCheck`.

## Async pipe duplication

Symptom: the HTTP request fires several times.

Fix: one subscription via `@if (vm$ | async; as vm)`, `shareReplay`, or `toSignal` once.

## SSR hangs

Symptom: the server render never completes.

Fix: complete streams, avoid intervals without teardown, guard browser-only work, and use transfer state.

## Signal write during render

Symptom: inconsistent renders or an error about writing during computation.

Fix: move the write to an event handler or effect, never a computed or template expression.

## Version fiction

Symptom: `linkedSignal`, `resource`, signal inputs or zoneless APIs are used in a major that lacks them.

Fix: confirm availability for the installed major and provide the RxJS/async-pipe fallback.

## Recovery process

1. Reproduce with the smallest component or service.
2. Draw the dependency chain: source -> transform -> consumer.
3. Identify the broken link.
4. Choose the cheapest model that fixes it.
5. Add a regression test for updates, teardown and SSR if relevant.

## Stop conditions

- Unknown Angular or zone mode.
- An unreproducible timing issue.
- An SSR-only leak that needs request isolation to observe.

Report what is known, what is blocked and what evidence would unblock it.
