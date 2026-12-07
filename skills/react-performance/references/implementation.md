# React performance implementation

## When to load this reference

Load when planning a profiling session, interpreting a React profile, choosing between state placement, memoization, virtualization and splitting, or writing the before/after report.

## 1. Profiling protocol

### Before recording

1. State the scenario in one sentence: route, action, data volume, device and the user-visible outcome that is too slow.
2. Record the commit, package versions, build mode and browser.
3. Build the artifact users receive. For React DevTools or `<Profiler>`, use a production-like build; when production instrumentation is required, alias `react-dom/client` to `react-dom/profiling` at build time.
4. Choose the environment: CPU throttling (state the multiplier), network profile, cache state and data set. Keep them identical for baseline and result.
5. Warm up lazy routes, fonts and caches if the reported scenario starts warm; otherwise record a cold start as a separate scenario. Never mix the two.

### What to capture

| Evidence | Answers | Limits |
|---|---|---|
| React DevTools Profiler | Which components rendered, why, and their render/commit duration | Adds overhead; absolute times differ from production |
| React Performance tracks | Scheduler priority, render and commit phases, Suspense work | Development and profiling builds only |
| Browser Performance trace | Script, style/layout, paint, network, long tasks and third-party time | Needs source maps or component marks for fine attribution |
| `<Profiler>` `onRender` | `actualDuration`, `baseDuration`, phase and commit grouping | Instrumentation overhead; not a user metric by itself |
| User marks (`performance.mark`/`measure`) | Duration of the exact interaction the user reported | Measures what you mark; misses work outside the marks |
| Bundler stats/analyzer | Chunk composition, duplicates, route payload | Size is not the same as parse/execute cost |

### Reading `<Profiler>`

`onRender(id, phase, actualDuration, baseDuration, startTime, commitTime)`:

- `phase` is `mount`, `update` or `nested-update`; separate initial mount from interaction updates.
- `actualDuration` is time spent rendering the profiled subtree for that update.
- `baseDuration` estimates rendering the whole subtree without memoization. A large gap suggests memoization is avoiding work, not that the avoided work was user-visible.
- `commitTime` is shared across profilers in the same commit, so commits can be grouped.
- Multiple or nested `<Profiler>` boundaries localize cost. Add them temporarily; each adds CPU and memory overhead.

Do not present `actualDuration` as input latency. Input latency includes event handling, scheduling, render, commit, layout, paint and sometimes network.

### Run count and reporting

- Three runs minimum for a lab scenario; more when the spread is wide.
- Report median and min–max range, not the best run.
- Define the noise floor before comparing. A delta inside the baseline range is `inconclusive`.
- Keep raw traces/profiles as artifacts and cite their paths.

## 2. Re-render diagnostic table

| Source | How to confirm | Smallest fix |
|---|---|---|
| Parent re-renders and passes unchanged props | Profiler "why did this render"; compare prop identity | Move state down, pass `children`, or add `memo` at an expensive boundary |
| New object/array/function prop each render | Render chart or breakpoint on prop identity | Stabilize at the source; `useMemo`/`useCallback` only when the child is memoized |
| Context value recreated | Profiler shows all consumers rendering on unrelated change | Split provider, memoize value, narrow consumers |
| External store selector returns a new object | Selector runs and `Object.is` fails every time | Select primitives, memoize the selector result, use a stable snapshot |
| State lives too high | Only one subtree uses the value | Colocate state or extract a component |
| Unstable key | Rows remount, local state/focus lost | Use a stable domain ID |
| Effect sets derived state | Extra commit after the first render | Derive during render or update in the event handler |
| Expensive calculation during render | Profiler shows long component body | `useMemo` for a pure expensive calculation, or move work out of render |
| Commit/layout cost | Trace shows style/layout after React commit | Reduce DOM writes, layout reads, or rendered nodes |
| Third-party or network work | Trace shows time outside React | Hand off to the owning layer; do not memoize |

## 3. Memoization decision tree

```text
Is the scenario measured and on the critical path?
  no  -> stop; record the finding
  yes -> Is the cost in render of a specific subtree?
           no  -> investigate commit/layout/network/bundle
           yes -> Can state move closer to the consumer or children be passed through?
                    yes -> do that first, re-measure
                    no  -> Are props stable by identity?
                             no  -> stabilize the props or accept the render
                             yes -> Is the subtree expensive enough to exceed noise?
                                      no  -> stop
                                      yes -> memo the boundary, re-measure
```

Rules of thumb, not thresholds:

- Do not memoize a component whose render is cheap; comparison and retained memory can cost more than the render.
- `useMemo` is for an expensive pure calculation or a value whose identity a memoized consumer or effect depends on.
- `useCallback` is for a function passed to a memoized child or used as an effect dependency.
- A custom `arePropsEqual` must compare every field the render reads. Add a test for stale props before accepting it.
- When React Compiler is enabled and passing, manual memoization is usually redundant. Keep it where the compiler cannot prove purity, where a library contract requires stable identity, or where a measured case remains.
- Never use `useMemo` for correctness. React may discard a cache; use state or a ref when the value must persist.

## 4. Context and external stores

- Split context by update frequency: identity/session, theme, feature flags and high-frequency UI state rarely belong in one provider.
- Memoize the provider value when the provider re-renders for unrelated reasons, but fix the ownership first.
- Pass `children` through a provider component so unchanged subtrees keep the same element identity.
- For external stores, select the smallest slice, keep the snapshot referentially stable, and test that an unrelated store update does not render the consumer.
- A selector that builds a new array or object every call defeats equality. Select primitives or memoize the derived value.

## 5. List and virtualization checklist

Virtualize only after measuring mounted node count, render duration and scroll responsiveness. Then verify:

- stable row identity and preserved selection;
- keyboard navigation to all rows, including rows not yet mounted;
- focus retention after scrolling and after data updates;
- table/grid semantics (`role`, `aria-rowcount`, `aria-rowindex`, headers) or an equivalent accessible structure;
- screen-reader row count and position announcements;
- a documented limitation for find-in-page, with an accessible alternative such as search or export;
- reduced-motion behavior if scrolling animates;
- no `aria-hidden` on focusable content and no removal of the accessibility tree.

If these cannot be preserved, use pagination or a smaller initial window instead.

## 6. Bundle analysis checklist

1. Build the production artifact and record the command.
2. Identify the initial route payload, not the sum of every lazy chunk.
3. Record gzip or brotli size and state which.
4. Find duplicates, multiple versions of a dependency and barrel files that pull in unused modules.
5. Check icon and chart library imports; prefer per-icon or per-module imports when the package supports them.
6. Check that server-only modules, secrets and test fixtures are absent from client bundles.
7. Split optional or below-the-fold UI. Keep critical first-interaction UI in the initial chunk.
8. Add loading, error and empty states for each split boundary; verify a slow network does not create a second waterfall.
9. Count requests and cache behavior. Hundreds of tiny chunks can be worse than one medium chunk.
10. Record the largest contributors and the split decision in the report.

## 7. Waterfall checklist

- List every request, its start time, its trigger and its dependency.
- A request started in a child effect cannot begin until the parent renders; move it to a loader, server boundary or higher owner when it does not depend on child state.
- Independent requests should start together, not in a chain of `await`s.
- Dependent requests should be explicit; do not hide a chain behind four components.
- Use Suspense boundaries to reveal independent regions without blocking the shell; verify fallbacks and layout stability.
- Prefetch on intent (hover, focus, route preload) only when it does not compete with critical requests.
- Distinguish server response time from client scheduling; a fast API behind a late request is still a waterfall.

## 8. Interaction responsiveness

- Identify the long task and what runs inside it. Memoization does not help if the time is spent parsing JSON, sorting in an event handler or laying out a large DOM.
- `startTransition` marks updates as non-urgent; `isPending` lets the UI show pending state.
- `useDeferredValue` renders stale content first and catches up in an interruptible background render; it does not prevent network requests.
- Keep the controlled input update urgent. Defer the expensive derived view, not the character the user typed.
- Transitions do not reduce total work. If the work is still too large, reduce the data, virtualize, paginate or move it to the server.

## 9. Measurement report template

```markdown
# React performance review — <scenario> — <YYYY-MM-DD>

- Commit: <sha>
- React / react-dom: <versions>; framework: <version>; compiler: <on/off/version>
- Build: <command>; artifact: <path>
- Browser / device / CPU throttle / network: <values>
- Data and cache state: <description>
- Runs: <count>; metric: <name and unit>
- Raw evidence: <trace/profile/bundle paths>

| Run | Baseline | After | Notes |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| Median | | | |
| Range | | | |

## Attribution

- Layer: <render / commit / layout / paint / network / bundle / third party>
- Component, request or chunk: <name>
- Mechanism: <parent render / context / selector / key / waterfall / parse>

## Change

- One change: <description>
- Why it is the smallest fix: <reason>
- Behavior and accessibility checks: <commands and manual checks>

## Result

- Delta: <absolute and percent>; spread: <range>; verdict: improved / inconclusive / regressed
- Remaining bottleneck: <name>
- Rollback: <how>
- Unverified: <environments or scenarios>
```

## 10. Regression guard

- Bundle budgets are deterministic and suit CI. Store the threshold in a reviewable file and fail with the measured value and largest contributors.
- Trace-based performance tests are useful only after the scenario is stable; pin the browser, device profile and run count.
- React Profiler assertions in unit tests are usually noisy. Prefer render-count assertions only where the count is a contract, and state the limitation.
- Re-baseline after an intentional architecture change with an owner decision and a dated note.
