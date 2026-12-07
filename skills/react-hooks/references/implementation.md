# React hooks implementation guide

## When to load this reference

Load when diagnosing an effect, choosing between event/derived/effect/store, writing cleanup or cancellation, designing a custom hook, reproducing StrictMode behavior, or checking a hook API against the installed React major.

## Effect decision tree

Ask in order:

1. **Is this a response to a user action?** Put it in the event handler. An effect cannot identify which interaction caused a change.
2. **Can it be computed from props or state?** Compute during render. Do not add state or an effect for a derived value.
3. **Is it a reset caused by a new identity?** Use a `key` to remount, or update state in the event that changes the identity. Do not sync props into state in an effect.
4. **Is it synchronizing with something outside React?** Use `useEffect` with symmetric cleanup. Examples: DOM APIs, network connections, timers, observers, logging sinks, non-React widgets.
5. **Is it reading a changing value from an external store or browser API?** Use `useSyncExternalStore` with a cached snapshot and, for SSR, a server snapshot.
6. **Does the effect need the latest prop/state but must not restart?** Use `useEffectEvent` (React 19.2+) only for genuinely non-reactive event logic.
7. **Does it need to measure layout before paint?** Use `useLayoutEffect`; it still does not run on the server.

If the answer is "none of these", the logic probably belongs in render or an event.

## Dependency diagnostic table

| Symptom | Likely cause | Fix |
|---|---|---|
| Effect runs after every render | No dependency array, or an object/function created during render | Add the real dependencies; move object/function creation inside the effect |
| Effect runs twice in development only | StrictMode setup → cleanup → setup stress test | Make setup idempotent and cleanup symmetric; do not disable StrictMode |
| Effect never re-runs when a value changes | Missing dependency | Add the value or move the effect boundary |
| Effect re-runs when an unrelated value changes | Unstable dependency or the value is read inside the effect | Narrow the dependency, move the value inside, or split the effect |
| Effect sees an old value | Stale closure in a timer, listener or async callback | Functional updater for previous state; `useEffectEvent` for latest-value event logic |
| Effect loops forever | Effect updates a dependency or state it reads | Remove the state sync, use a functional update, or move the update to an event |
| Lint suppression is "needed" | Ownership is wrong or a value is unstable | Fix the dependency or move the value; document only a proven invariant |

Do not include a `useEffectEvent` function in dependencies. Do not pass it to a child or another hook. It is intentionally unstable and is only callable from effects or other Effect Events in the same component.

## Cleanup checklist

- [ ] Every subscription has the exact removal call, with the same listener and options.
- [ ] Every timer is cleared with the handle returned by the timer API.
- [ ] Every observer is disconnected or unobserved.
- [ ] Every fetch receives an `AbortController` signal, and abort errors are not shown as failures.
- [ ] Every async continuation checks whether the run is still current before setting state.
- [ ] State that represents "loading" or "error" is reset at the start of the next run.
- [ ] Setup and cleanup are idempotent under StrictMode and Activity hidden mode.
- [ ] Unmount while work is active has a test.
- [ ] No `mounted` flag is used to hide a warning without cancelling or guarding the work.

A cleanup that does not mirror setup is a leak or a race waiting to happen. When the external system has no cancellation, use a per-run token or ignore flag in addition to cleanup.

## StrictMode recipe

1. Keep `<StrictMode>` enabled in development and in tests.
2. Reproduce the effect. Expect setup → cleanup → setup before the first real setup in React 18+ development.
3. If the second setup produces a duplicate subscription, request, timer or log, fix cleanup rather than suppressing the cycle.
4. Check that cleanup restores the state the setup found: listener removed, connection closed, timer cleared, observer disconnected.
5. Test mount, dependency change and unmount explicitly. For React 19.3 hydration, expect StrictMode to double-invoke effects during hydration as it does for client-rendered roots.
6. Do not remove StrictMode from the app or test wrapper to make a test pass.

React 16 and 17 do not have the React 18+ development effect double-invocation behavior. Do not assume it in legacy code; verify the major.

## Custom hook template

```tsx
function useThing(input: Input, options?: Options) {
  const [state, setState] = useState<State>(initialState);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;

    async function run() {
      try {
        const result = await loadThing(input, { signal: controller.signal });
        if (current) setState({ status: 'success', value: result });
      } catch (error) {
        if (current && !controller.signal.aborted) {
          setState({ status: 'error', error });
        }
      }
    }

    run();
    return () => {
      current = false;
      controller.abort();
    };
  }, [input, options?.mode]);

  return state;
}
```

Design rules:

- Name it `use*` and call it only at the top level.
- Return a tuple for one or two positional values, an object for several named values.
- Accept an options object for more than two inputs; document defaults and required behavior.
- Do not hide an uncontrolled fetch or subscription. Let the caller control enablement and cleanup where it matters.
- Keep the hook SSR-safe: no `window`, `document` or `localStorage` during render. Effects only run on the client.
- Test through a consumer or `renderHook`, including mount, input change, unmount, error and out-of-order results.

## External-store recipe

```tsx
const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
```

- `subscribe` adds a listener and returns an unsubscribe function. Keep it stable or wrap it in `useCallback` when it depends on arguments.
- `getSnapshot` must return the same value until the store changes. Cache derived objects; a new object on every call causes an infinite loop.
- `getServerSnapshot` runs on the server and during hydration. It must return the same initial data on both sides; serialize and pass the data when needed.
- Do not suspend from a store value; external-store mutations cannot be marked as transitions.
- Prefer `useState`/`useReducer` for state that is fully inside React. Use `useSyncExternalStore` for third-party stores and browser APIs such as `navigator.onLine`.

## Memoization and the compiler

- With React Compiler enabled, new code can rely on automatic memoization. `useMemo` and `useCallback` remain valid escape hatches for precise control, especially when a value is an effect dependency.
- Do not remove existing memoization without checking compilation output and behavior; removal can change effect firing.
- Memoizing everything can hide unstable ownership and add complexity. Measure or identify a correctness need first.
- The compiler does not fix impure render, missing cleanup or wrong state placement.

## Version gates

| API | Minimum | Notes |
|---|---|---|
| `useEffect`, `useRef`, `useMemo`, `useCallback` | React 16.8 | Hooks-era baseline |
| `useLayoutEffect` | React 16.8 | Pre-paint; not run on the server |
| `useSyncExternalStore` | React 18 | React 17 needs a shim package or an explicit upgrade decision |
| `useId` | React 18 | Useful for accessible ids; not available in 17 |
| `useEffectEvent` | React 19.2 | Stable; effect-only; not a dependency |
| Automatic batching | React 18 | React 17 batches only in React event handlers |
| StrictMode effect double-invocation | React 18+ development | Do not assume in 16/17 |
| `<Activity>` | React 19.2 | Hidden mode cleans up effects and preserves state |

## Test scenarios

- The original symptom fails before and passes after.
- StrictMode mount produces no duplicate subscription or request.
- Unmount aborts or removes all work.
- Rapid input changes resolve out of order without stale UI.
- A dependency change re-runs; an unrelated change does not.
- A custom hook behaves through a real consumer.
- SSR render does not touch browser globals; hydration does not warn.

## Sources

- React documentation, "Synchronizing with Effects", "You Might Not Need an Effect", "Lifecycle of Reactive Effects", "Separating Events from Effects" and "Removing Effect Dependencies", accessed 2026-12-07.
- React reference, `useEffect`, `useLayoutEffect`, `useSyncExternalStore` and `useEffectEvent`, accessed 2026-12-07.
- React 19.2 release (2025-10-01), React Compiler v1.0 (2025-10-07) and React 19.3 release (2026-09-09), accessed 2026-12-07.
