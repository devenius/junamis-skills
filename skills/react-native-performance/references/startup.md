# Startup and time to interactive

## When to load this reference

Load when the splash screen lingers, the first screen is slow, or time-to-interactive (TTI) is the metric.

## Startup phase map

Break cold start into phases and time each one before changing code.

| Phase | What happens | Typical cost |
|---|---|---|
| Process + native init | App process, native runtime, so files, Hermes runtime init | Fixed platform cost; reduce native library init |
| Bundle load | Read and parse the JS bundle; with Hermes, load precompiled `.hbc` bytecode | Smaller bundle and bytecode help |
| React mount | First render of the root tree and navigation container | Heavy module top-level work, big provider trees |
| Data hydration | Cache/query restore, persisted state, migrations | Synchronous storage or migration before paint |
| Assets | Fonts, splash image, critical images | Font loading and image decode |
| First frame | Splash handoff to the first interactive screen | TTI boundary |
| Deferred work | Analytics, remote config, non-critical prefetch | Should not block TTI |

Record marks around each phase (a system trace spanning process start to first frame, plus app-level marks) so the breakdown is evidence, not intuition.

## Common blockers

- **Synchronous storage or migrations at import time.** Move migrations off the first-paint path, or show a deliberate readiness state.
- **Heavy top-level module work.** Large polyfills, registries or eager imports run before any component renders. Lazy-load routes and defer non-critical modules.
- **Analytics and network prefetch before render.** Fire them after first frame or in parallel with a clear readiness gate.
- **Big provider/context tree.** Many providers re-render the whole app on first mount. Keep the initial tree minimal; add providers below the first screen.
- **Fonts and images.** Load only the fonts the first screen uses; preload the hero image, defer the rest.
- **Unminified or duplicated bundle.** Check for duplicate dependencies, unminified release bundles, large icon/font sets and missing Hermes bytecode. Bundle size matters here because it delays parse and download.

## Measurement

- Use a release build on a physical device, cold start (kill the process, clear the cache deliberately), battery at a known level, device at a known temperature.
- Separate cold from warm start; report each.
- Define TTI as a user-meaningful event (first screen interactive, not merely first frame painted).
- Capture several runs and report median and spread; single runs are noise.

## Deferral patterns

| Pattern | Use when |
|---|---|
| `InteractionManager` / idle callbacks | Work can wait until after the first interaction |
| Lazy route/module import | A screen is not needed for the first frame |
| After-first-frame effect | Analytics, prefetch and non-critical setup |
| Parallel, awaited init with a readiness screen | Data is required before interaction but can load concurrently |
| Cache-first render | Show cached data, revalidate after paint |

Verify that deferred work actually stops blocking TTI; a `setTimeout` that still runs before paint is not deferral.

## Acceptance

Startup work is complete when the phase breakdown is recorded, the targeted phase improved in a re-measured cold start, the first screen is interactive with correct data, and deferred work is proven not to block it. Report devices and cold/warm runs you did not test.
