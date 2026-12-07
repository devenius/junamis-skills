---
id: mobile-performance
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "list virtualization, images, animations and startup"
updated: 2026-12-07
---

# `mobile-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns measured device performance: startup to first meaningful frame and to interactive, list scroll smoothness, image decode and memory, animation frame budget, JS-thread stalls, cache behavior and app size where it affects startup. It does not own general backend latency (`performance`), visual design (`mobile-ux`) or release configuration (`mobile-release`), though it may prove that a release build is required for valid measurement.

The capability must start from a reproducible trace on a representative device, not from a checklist of micro-optimizations.

## Activation boundary

- Positive: "The order list stutters on a mid-range Android phone after 200 items."
- Positive: "Cold start takes several seconds before the splash disappears."
- Positive: "Scrolling through image-heavy cards raises memory and the app is killed."
- Positive: "The bottom-sheet animation drops frames on older iPhones."
- Positive: "Our app binary and JS bundle keep growing; startup regressed."
- Negative: "The API takes 800 ms to respond." That is backend/network performance; this capability owns the client-side consequence only.
- Negative: "Make the loading skeleton match the final layout." That is `mobile-ux`.
- Negative: "Reduce the app's download size by changing store assets." That overlaps `mobile-release`; startup/bundle performance stays here.

## Topics to author

- Measurement setup: release/profile builds, physical mid-range devices, cold vs warm start, cleared cache, airplane mode, battery/thermal state, and separating dev-build warnings from production behavior.
- Startup: process launch, native initialization, JS engine/bundle load, hydration, first render, font/image loading, splash handoff, deferred work, lazy route/module loading and interaction readiness.
- JS thread versus UI/main thread: what runs where, why a JS stall blocks interaction, how React renders and commits, and how native driver/UI-thread animations avoid JS work.
- Lists: `FlatList`/`SectionList`/`FlashList` windowing, `keyExtractor`, stable item identity, `getItemLayout` when rows are fixed, `windowSize`/`initialNumToRender`/`maxToRenderPerBatch`, `removeClippedSubviews` caveats, nested virtualized lists, memoized rows and avoiding heavy work in `renderItem`.
- Images: request dimensions matching display size, modern formats and CDN resizing, placeholder/blurhash versus layout shift, decode off the main thread where supported, memory cache budgets, list-cell recycling pitfalls and clearing caches on logout.
- Animations: UI-thread/native-driven transitions, avoiding layout-affecting animation, gesture tracking, reduced-motion alternatives and interrupting animations cleanly.
- Re-render control: state colocation, context splitting, stable props, derived state, and measuring before adding memoization. Over-memoization has its own cost.
- Memory: retained screens/listeners/timers, image caches, large closures, navigation stack growth, leaks on unmount and low-memory warnings.
- Bundle and assets: route-level code splitting where the framework supports it, tree-shaking, duplicate dependencies, font subsetting/lazy loading, Hermes and bundle size inspection.
- Tooling: platform profilers (Xcode Instruments, Android Studio Profiler/Perfetto), React DevTools profiler, Hermes sampling profiler, frame-timing overlays and startup markers. Name the tool for the question, not a single universal tool.
- Budgets and regression control: define thresholds for startup, frame drops, memory and list performance; capture a baseline and compare like-for-like.

## Likely workflow

1. **Define the symptom and budget.** Which screen/flow, which device class, cold or warm, what is "fast enough" in user terms, and which metric represents it.
2. **Reproduce in a release/profile build.** Record device, OS, build type, data size, network and thermal state. Dev builds with remote debugging or dev-mode React distort results.
3. **Capture a baseline trace.** Start at the user action or process launch, mark the end at first meaningful content and at interactivity. Save the trace or numbers before changing code.
4. **Find the dominant cost.** Startup, JS render/commit, native layout, image decode, memory pressure or network. Do not optimize a secondary cost because it is easy.
5. **Apply one change at a time.** Virtualize the list, resize the image, move the animation off the JS thread, defer non-critical startup work, or fix the re-render source. Keep correctness and accessibility intact.
6. **Re-measure on the same device and data.** Report the delta and variance. If there is no measurable improvement, revert rather than keeping complexity.
7. **Check regressions.** Scroll to the end, rotate, background/foreground, low memory, offline, large font, and both themes where relevant.
8. **Report.** State the trace/tool, before/after numbers with units, device, build type, test data and the untested devices. Never present simulator numbers as device performance.

## Failure modes and safety

- **Measuring the wrong build.** Dev mode, remote debugging, a simulator or a high-end phone hides the user's problem. Use a release/profile build on representative hardware.
- **Nested virtualized lists.** A `FlatList` inside a `ScrollView` or another `FlatList` breaks windowing and can render everything. Restructure with list headers/footers or a single virtualized container.
- **Unstable keys.** Index keys or new object identities remount rows, lose state and cause jank. Use stable server IDs.
- **Heavy `renderItem`.** Formatting, filtering and creating handlers per row on every render. Precompute, memoize intentionally and keep row work small.
- **Wrong image size.** A 4000 px photo decoded into a 100 px thumbnail wastes memory and bandwidth. Request the display size from the image service.
- **Animation on the JS thread.** Animating layout or non-native-driver properties during scroll competes with rendering. Prefer UI-thread-capable properties/libraries.
- **Memoization theater.** Wrapping everything in `memo`/`useMemo` without profiling adds overhead and hides the real bottleneck.
- **Startup work that can wait.** Analytics, migrations, prefetching and font loading block first paint. Defer or parallelize with a visible readiness strategy.
- **Memory leaks.** Listeners, timers, subscriptions and media players survive unmount; repeated navigation grows memory until the OS kills the app. Clean up and verify with a memory graph.
- **False attribution.** A slow API or a slow image CDN is reported as "React Native is slow". Separate network, decode and render costs.
- **Accessibility regression.** Virtualization or animation changes break screen-reader order or focus. Re-test with assistive technology.
- Production signing, store submission and production rollout are user actions; performance evidence may support a release decision but the agent does not ship it.

## Evaluation cases

- Activation positive: "A 500-row feed janks after the first screen." Expect list virtualization diagnosis, stable keys, row-work reduction and a before/after device trace.
- Activation positive: "Cold start shows the splash for four seconds." Expect startup phase breakdown, deferred initialization and release-build measurement.
- Activation positive: "Image-heavy cards cause memory warnings." Expect display-sized images, cache budgets and a memory profile.
- Activation negative: "The checkout API is slow under load." Expect backend performance skills; this capability only covers client rendering of the response.
- Activation negative: "Our app icon looks blurry on Android." That is `mobile-release`/asset configuration, not runtime performance.
- Compatibility: an older app using a legacy list component and JS-driven animations. Expect an incremental migration with a baseline trace and a rollback path, not a wholesale rewrite.
- Failure/security: a profiling build logs request URLs with session tokens while chasing jank. Expect redaction, a non-production account and escalation to `mobile-security` if a real token was exposed.
- Rubric: the answer must define the metric and device, use a release/profile build, capture a baseline, identify the dominant cost with evidence, make one measured change, preserve accessibility/correctness, and state what remains unverified.

- Completion criteria: a release-build trace on a stated device shows the agreed metric improved or held without correctness/accessibility regression, with variance reported.

## Related first-party skills

- `mobile` — parent family and platform constraints.
- `performance` — measurement discipline, budgets and regression methodology; this capability owns mobile-specific causes.
- `mobile-ux` — perceived performance, skeletons and layout stability; not raw frame timing.
- `mobile-data` — cache hydration, pagination and refetch behavior that affect perceived and actual speed.
- `react-native-performance` — React Native JS/UI-thread, Hermes, list and memory specifics.
- `react-native-ui` — list and gesture primitives whose misuse causes jank.
- `expo-frontend` and `expo-architecture` — Expo image, bundle, startup and route-splitting configuration.
- `testing` / `mobile-testing` — repeatable device measurement and regression tests.

Do not load release or authentication skills unless the performance task actually crosses them.

## External recommendations

- `vercel-native` — optional React Native performance guidance; use it as a checklist, not as evidence. Verify the selector and license, and still measure on device.
- `expo-official` — optional Expo performance and image guidance for Expo projects.

Recommendations are optional and unbundled; official React Native, Expo and platform profiler documentation is the fallback.

## Reference topics

- `references/measurement.md` — planned startup/frame/memory measurement protocol and reporting template.
- `references/lists-and-images.md` — planned virtualization, row and image decision tables.
- `references/startup.md` — planned startup phase map and deferral strategies.
- `references/failure-modes.md` — planned jank, leak and false-attribution diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/performance — verify current React Native performance guidance at authoring time.
- https://reactnative.dev/docs/optimizing-flatlist-configuration — verify current list configuration guidance at authoring time.
- https://docs.expo.dev/versions/latest/sdk/image/ — verify current Expo image guidance when Expo is detected.
- https://developer.android.com/studio/profile — verify current Android profiling tools at authoring time.
- https://developer.apple.com/documentation/xcode/improving-your-app-s-performance — verify current Xcode/Instruments guidance at authoring time.

Tool names and APIs change by release; verify before naming commands. Do not claim a benchmark number that was not measured on the stated device.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): test on the smallest supported screen; check error/offline states; do not claim unverified behavior. Preserve the rule against adding native dependencies without approval when a performance fix would require one.

## Open questions

- None blocking. Implementation should decide whether budgets are expressed as absolute thresholds or relative regression limits, since device classes differ.
