---
id: react-native-performance
status: planned
kind: capability
category: mobile-desktop
family: react-native
title: "JS and UI threads, profiling, images and memory"
updated: 2026-12-07
---

# `react-native-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns React Native performance causes and measurement: JS-thread work, UI-thread rendering, React render/commit cost, bridge traffic on legacy architecture, list virtualization, image decode and caching, animation scheduling, startup, bundle size and memory. It consumes the general measurement discipline from `performance` but names the React Native-specific tools and failure modes.

It is not a generic "optimize React" skill and not a backend-latency investigation. The first question is always which thread or phase the time is spent in, proven by a trace on a representative device.

## Activation boundary

- Positive: "Scrolling our FlatList blocks taps and animations."
- Positive: "App startup spends seconds before the first screen."
- Positive: "Memory climbs after navigating between product pages."
- Positive: "Animations are smooth on iOS but janky on mid-range Android."
- Positive: "Our Android release build is slower than the debug build."
- Negative: "The API returns in 900 ms." That is backend/network performance; this capability starts after the response.
- Negative: "Our bundle has a large unused icon set but startup is fine." Use build/bundle analysis; not a runtime performance investigation unless it affects startup.
- Negative: "Pick a faster state-management library." That is an architecture decision; measure the current render cost first.

## Topics to author

- Thread model: JS thread, UI/main thread, native modules and worklets; which work blocks interaction and which blocks rendering. New Architecture and bridgeless mode change the transport but not the need to keep both threads free.
- Measurement protocol: release/profile build, physical mid-range Android and older iPhone, cold/warm start, cleared cache, fixed data set, thermal/battery state, and baseline before change.
- React render cost: state colocation, context propagation, reconciliation, unnecessary re-renders, stable props and the cost of memoization. Use the React DevTools profiler and commit timings, not guesswork.
- Lists: virtualization settings, `keyExtractor`, `getItemLayout`, row component cost, `renderItem` allocations, `windowSize`/batch sizes, nested lists, `removeClippedSubviews` caveats and FlashList recycling assumptions.
- Images: display-sized requests, CDN transforms, modern formats, decode cost, memory cache limits, placeholder strategy, preloading and clearing on memory warning/logout.
- Animations: UI-thread/worklet animations, native-driver constraints, layout animations that trigger Yoga, gesture tracking and interruption. Keep JS out of per-frame work.
- Startup: native init, bundle load/parse, React mount, hydration, font/image loading, splash handoff, deferred analytics/migrations and route-level code splitting where supported.
- Bundle size: duplicate dependencies, large icon/font assets, unminified release bundles, Hermes bytecode, source-map/symbol handling. Bundle size matters when it delays startup or download.
- Memory: retained navigation screens, subscriptions, timers, image caches, closures and native resources; low-memory warnings and app kills. Use platform memory tools, not JS heap alone.
- Bridge/transport cost on legacy architecture: chatty calls, large payloads, synchronous methods and event floods. Batch and move work native-side where justified.
- Tooling selection: Hermes sampling profiler, React DevTools, Xcode Instruments, Android Studio Profiler/Perfetto, frame timing overlays and startup marks. Name the tool that answers the question.
- Regression control: budgets, repeatable scenario scripts, CI smoke metrics where stable, and rejecting changes without a before/after comparison.

## Likely workflow

1. **Define the user-visible symptom and metric.** Screen/flow, device class, cold or warm, scroll/jank/startup/memory, and the acceptance threshold.
2. **Reproduce in a release/profile build on a real device.** Record versions, build type, data size and thermal state. Debug builds, remote debugging and simulators distort JS/UI timing.
3. **Capture a baseline.** Mark the start and end of the interaction, save the trace and note frame drops, JS stalls or memory peak. Do not change code yet.
4. **Attribute the cost.** Is it JS render, native layout, image decode, animation, network, or startup work? Use the trace to decide; avoid optimizing the easiest suspect.
5. **Apply one targeted change.** Fix list identity/config, reduce row work, resize images, move animation off JS, defer startup work, or split a context. Keep behavior and accessibility intact.
6. **Re-measure under identical conditions.** Report the delta, variance and whether it is meaningful. Revert changes that do not help.
7. **Stress the edges.** Scroll to the end, fast-fling, rotate, background/foreground, low memory, large data and offline. Check for new crashes or layout regressions.
8. **Report.** Include tool, device/OS, build type, data set, before/after numbers with units, and the devices/flows not tested. Never present a simulator result as device performance.

## Failure modes and safety

- **Debug-build measurement.** Dev mode, React Strict Mode, remote debugging or a simulator produces misleading timings. Measure a release/profile build.
- **Unstable list keys.** Index keys or new object identities remount rows and cause jank. Use stable IDs and avoid recreating data on every render.
- **Heavy row render.** Formatting, filtering, inline handlers and large component trees per row. Precompute and keep rows small; memoize only after profiling.
- **Nested virtualization.** A list inside a scroll view renders everything. Restructure the screen.
- **Oversized images.** Full-resolution images decoded into thumbnails; memory spikes and scroll jank. Request display dimensions and cap cache size.
- **JS-driven animation.** Per-frame JS work during gestures/scroll competes with rendering. Use UI-thread-capable animation.
- **Context cascade.** A single global context update re-renders the whole tree. Split contexts or colocate state.
- **Startup blocking.** Analytics, migrations, font loading or prefetch run before first paint. Defer, parallelize or show a deliberate readiness state.
- **Memory leak.** Listeners, timers, subscriptions and native resources survive navigation. Verify with a repeated-navigation memory graph.
- **False attribution.** Blaming React Native for a slow API/CDN or a debug-only warning. Separate phases before optimizing.
- **Over-optimization.** `memo`/`useMemo` everywhere adds complexity and can slow cheap components. Measure the change.
- **Accessibility regression.** Virtualization or animation changes break focus/announcements. Re-test with assistive technology.
- Production signing, store submission and production rollout are user actions; performance evidence supports but does not perform a release.

## Evaluation cases

- Activation positive: "The FlatList janks after 100 rows on a mid-range Android." Expect stable keys, row-cost reduction, virtualization settings and a device trace.
- Activation positive: "Cold start shows splash for 3.5 s." Expect a startup phase breakdown, deferred work and release-build measurement.
- Activation positive: "Memory grows after opening and closing product pages." Expect a repeated-navigation memory profile, retained-listener/resource diagnosis and a fix.
- Activation negative: "Images load slowly from our CDN." If the delay is network/TTFB, expect backend/CDN investigation; only client decode/cache is in scope.
- Activation negative: "Our app's download size is 200 MB due to bundled videos." That is asset/release packaging; use the relevant build/release guidance unless startup is affected.
- Compatibility: an app on legacy architecture with a New Architecture migration planned. Expect measurements before/after and a compatibility caveat, not a promise that migration fixes jank.
- Failure/security: a profiling session captures request headers with a session token. Expect redaction, a test account and escalation to `mobile-security` if a real token was exposed.
- Rubric: the answer must name the phase/thread, use a release build and physical device, show a baseline and measured delta, make a targeted change, preserve accessibility/correctness, and state untested devices and variance.

- Completion criteria: a before/after trace on a stated release build and device shows the target metric, with variance, confounders and untested devices recorded.

## Related first-party skills

- `react-native` — parent framework/version/architecture context.
- `performance` — measurement methodology, budgets and reporting discipline.
- `mobile-performance` — cross-platform startup/list/image/animation guidance; this capability adds RN-specific tools and causes.
- `react-native-ui` — list, gesture and image primitives whose configuration affects performance.
- `react-native-native-modules` — when native/thread work is the bottleneck.
- `mobile-data` — cache hydration, pagination and refetch behavior.
- `react-native-testing` — repeatable scenario/regression tests.
- `expo` / `expo-frontend` — Expo image, bundle and startup configuration when applicable.

Load performance plus the specific UI/native/data skill that owns the cause; do not load release or auth unless the investigation crosses them.

## External recommendations

- `vercel-native` — optional React Native performance guidance from Vercel Labs; use as a checklist, verify the selector/license, and still measure.
- `expo-official` — optional Expo performance/image guidance for Expo projects.

Unbundled and advisory; official React Native and platform profiler docs are the fallback.

## Reference topics

- `references/threads-and-tools.md` — planned JS/UI thread model and tool selection.
- `references/lists-images-memory.md` — planned virtualization, image and memory decision tables.
- `references/startup.md` — planned startup phase map and deferral patterns.
- `references/failure-modes.md` — planned false-attribution, leak and jank diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/performance — verify current performance guidance at authoring time.
- https://reactnative.dev/docs/optimizing-flatlist-configuration — verify current list tuning at authoring time.
- https://reactnative.dev/docs/profiling — verify current profiling tooling at authoring time.
- https://reactnative.dev/docs/hermes — verify current engine/profiler guidance at authoring time.
- https://developer.android.com/studio/profile — verify current Android profiling tools at authoring time.
- https://developer.apple.com/documentation/xcode/improving-your-app-s-performance — verify current Xcode/Instruments guidance.

Tool names and supported workflows change by release; verify before giving commands. Do not invent benchmark numbers or claim a profile was captured.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): test on the smallest supported screen; do not claim unverified behavior; do not add a native dependency without approval when a performance fix would require one.

## Open questions

- None blocking. Implementation should decide whether budgets are absolute per device class or relative regression thresholds.
