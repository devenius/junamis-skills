# React performance failure modes

## When to load this reference

Load when an optimization did not help, a measurement is contested, virtualization or splitting changed behavior, or profiling needs a safety decision.

## 1. False optimizations

| Symptom | What went wrong | Recovery |
|---|---|---|
| `memo`, `useMemo` and `useCallback` everywhere, no measured change | Optimized by pattern, not evidence | Revert all unmeasured memoization, re-profile the scenario, keep only the hot path |
| Memoized component still re-renders | A prop is a new object, array or inline function each render | Stabilize the prop at the source or remove the memo; add a render-count test only if identity is a contract |
| `useCallback` added but child never memoized | The child re-renders because its parent renders | Remove the callback memo or memo the child at the measured boundary; do not stack fixes |
| Context consumer re-renders on unrelated state | One large provider value or a new object each render | Split the provider, memoize the value, narrow the consumer, or select from a store |
| List slower after `useMemo` on every row | Cache overhead and memory exceed the calculation | Remove per-row memoization; measure the row cost and virtualize only if mounted DOM is the bottleneck |
| Compiler enabled and manual memo kept everywhere | Two memoization systems obscure attribution | Keep the compiler output as the baseline, remove redundant manual memo, and retain only measured exceptions |

## 2. Wrong-layer diagnosis

- **Server or network cost.** The React render is short but the screen waits. Inspect request start times and server duration; hand off to `performance-profiling` or the backend skill.
- **Third-party script.** Long tasks come from analytics, chat or tag manager. React memoization cannot fix it; apply script policy and ownership.
- **Layout or paint.** The React commit is small but style/layout dominates. Reduce DOM writes and layout reads; check large images and CSS effects.
- **Bundle parse/execute.** The first interaction is slow after a deploy and the trace shows script evaluation. Analyze the bundle and split; do not add `memo`.
- **Hydration.** Content appears then jumps or event handlers attach late. Treat as `react-rendering`; performance tools will not fix a mismatch.
- **Database or cache.** The same request is slow at the server. Do not profile the component that displays the result.

## 3. Measurement errors

- **Development build compared with production target.** Rebuild and discard the earlier comparison.
- **Single run.** Re-run at least three times; report median and range; mark a delta inside noise `inconclusive`.
- **Different commit or data.** Recreate the baseline from the same commit, data volume and cache state.
- **Profiler overhead presented as user latency.** Use the profiler for attribution and user marks or a trace for the reported metric.
- **Unrepresentative device or network.** Record the throttle and device; repeat on the class of device users report.
- **Warm versus cold start mixed.** Separate first load from warm interaction; do not average them.
- **Benchmark fiction.** Never cite numbers from another application, article or machine as this project's result. Delete any fabricated before/after.

## 4. Virtualization regressions

| Regression | User impact | Recovery |
|---|---|---|
| Focus lost after scroll or data update | Keyboard users cannot continue | Restore focus by stable row identity; test tab and arrow navigation |
| Rows absent from the accessibility tree | Screen-reader users cannot discover content | Preserve table/grid semantics and row counts; do not hide the list |
| `aria-hidden` on focusable rows | Controls disappear for assistive technology | Remove it; virtualize presentational content only with an accessible alternative |
| Find-in-page misses rows | Users cannot locate content | Document the limitation and provide search, filter or export |
| Selection or unsaved edits lost on unmount | Data loss | Keep state outside the row or use pagination |
| Animation ignores reduced motion | Motion-sensitive users are harmed | Respect `prefers-reduced-motion`; avoid mandatory animation |

If the accessible version is not feasible, choose pagination or a bounded list. Speed is not a reason to remove access.

## 5. Splitting and loading regressions

- **Critical UI split behind a second request.** The first interaction waits for a chunk. Keep above-the-fold and primary-action code in the initial bundle.
- **Hundreds of chunks.** Request overhead and cache churn outweigh download savings. Group by route or meaningful feature.
- **No loading or error state.** A split boundary without fallback and error handling turns a slow chunk into a blank screen.
- **Split boundary inside a layout that shifts.** Reserve space and verify cumulative layout shift.
- **Server-only code shipped to the client.** A barrel file or shared module pulls secrets, database clients or large dependencies into the client bundle. Verify the artifact.
- **Preload competes with critical requests.** Prefetch on intent, not everything on load.

## 6. Waterfall mistakes

- Fetching in a child effect that cannot start until the parent renders.
- Sequencing independent requests with `await` because the code reads top to bottom.
- Adding a cache in front of a waterfall without parallelizing; the first load remains serial.
- Placing a Suspense boundary so high that one slow region blocks the shell.
- Prefetching too aggressively and delaying the request the user actually needs.
- Treating a server-side waterfall as a React render problem.

## 7. Safety and privacy

- Profiles and traces can contain tokens, personal data, full URLs, headers and source. Collect the minimum, restrict access, redact before sharing and delete on a stated schedule.
- Production profiling needs explicit approval, a bounded duration, a stop condition and an abort plan. Do not enable it for an unowned or third-party site.
- Do not publish source maps, heap snapshots or internal bundle reports publicly.
- Do not disable CSP, Trusted Types, authorization, rate limits or input validation to improve a measurement. Report the conflict.
- Do not paste raw customer data into a performance report; aggregate and redact.

## 8. Rollback and blocked work

- Record the baseline and the exact change before deploying. If the result is inconclusive or behavior regresses, revert the change rather than layering another optimization.
- Keep accessibility and correctness tests in the loop; a faster flow that loses focus or data is a regression.
- If the environment cannot reproduce the scenario, report `blocked` with the missing device, data, build or approval. Do not substitute a local guess.
- If a target conflicts with accessibility or correctness, stop and ask the owner. State the tradeoff and the evidence.
- Never claim a measurement you did not run, and never present a budget proposal as an approved target.
