---
name: mobile-performance
description: "Diagnose and fix measured mobile performance problems: cold and warm startup, first meaningful frame and interactivity, scroll jank against the frame budget, JS-thread stalls, image decode and memory pressure, battery and thermal behavior, list virtualization, bundle size, and app size where it affects launch. Use when a real device stutters, is killed for memory, starts slowly, or a performance change needs a before/after trace. Cross-platform method with framework-specific causes; does not cover backend latency, visual design or release configuration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile performance

Performance work is measurement first. A user reports "slow" or "laggy"; the job is to turn that into a metric, a device class and a trace, find the dominant cost, change one thing, and re-measure on the same setup. A checklist of micro-optimizations applied without a trace usually adds complexity and hides the real bottleneck.

This skill covers the client-side causes of slow mobile apps. It does not cover server response time (that is `performance`), the visual design of loading and empty states (that is `mobile-ux`), or build signing and store configuration (that is `mobile-release`), though it may prove that a release build is required for a valid measurement.

## Purpose and activation

Activate when the task is to:

- explain or fix a stuttering list, dropped frames, or an animation that janks on a real device;
- shorten cold or warm startup, the splash-to-content handoff, or time to interactive;
- investigate memory growth, image-heavy screens, or the OS killing the app;
- reduce binary, JS bundle or font size because startup regressed;
- set frame, startup or memory budgets and add a regression check;
- decide which profiler applies to a symptom and how to report its numbers.

Outcome: a stated metric and device, a baseline trace, one evidenced change, a re-measured delta with variance, and an explicit list of what was not tested.

## When not to use

- The API is slow under load: use `performance` for backend and network latency; this skill only owns the client-side rendering of the response.
- The problem is perceived performance by design: skeleton layout, progressive disclosure, optimistic UI: use `mobile-ux`.
- The task is app size for download or store assets, signing or rollout: use `mobile-release`. Bundle size that delays startup is in scope here.
- The question is how to automate a regression test or choose a device farm: use `mobile-testing`; this skill defines the metric it should guard.
- React Native internals such as Hermes profiling, the New Architecture render path or FlashList specifics: load `react-native-performance` as well.
- Flutter widget rebuilds, Impeller shaders or DevTools: load `flutter-performance-testing`.
- A native iOS or Android trace in Instruments or Perfetto/Studio: load `ios` or `android` for platform tooling detail.

## Project discovery

Establish these before naming tools or numbers. Record the evidence, not a memory of "latest".

| Area | Evidence to collect |
|---|---|
| Framework and version | `package.json`/lockfile for React Native and Expo, `pubspec.yaml` and `.fvmrc` for Flutter, `build.gradle(.kts)`/`Podfile`/`Package.swift` for native. Installed version decides available APIs. |
| Architecture | React Native New Architecture (Fabric/TurboModules) vs legacy bridge, Hermes vs another engine; Flutter Impeller vs Skia; Compose vs View. |
| Symptom | Which screen or flow, triggered by what action, cold or warm start, after how many items, with what data size. |
| Device class | Exact model, OS version, RAM, chipset. A flagship phone and a simulator hide the user's problem. |
| Build type | Debug, profile or release. Dev builds and remote debugging distort timing; valid numbers normally need a release or profile build. |
| Baseline | The current number for the chosen metric, captured before any change, on the same device and data. |
| Tooling | Which profilers exist for this stack: Xcode Instruments, Android Studio Profiler/Perfetto, React DevTools Profiler, Hermes sampling profiler, Flutter DevTools, Macrobenchmark, frame-timing overlays. |
| Constraints | Cannot add a native dependency without approval, cannot ship this release, must keep accessibility, must support a minimum OS. |
| Acceptance | The metric and threshold that means "fixed", and in which build and device it must be observed. |

If the framework, build type or device class cannot be established, stop before recommending APIs and report the missing evidence. Simulator numbers are not device performance.

## Workflow

1. **Define the symptom and budget.** Translate the complaint into a metric: time to first meaningful content, time to interactive, dropped frames per scroll, p95 frame time, peak memory, or resident memory after N screens. State the device class and the "fast enough" target in user terms.
2. **Reproduce in a release or profile build.** Record device, OS, build type, data size, network state and thermal state. Clear caches for cold start; keep them for warm start. Note the battery level and whether the device is charging, because thermal throttling changes results.
3. **Capture a baseline trace.** Start the trace at the user action or process launch; mark the end at first meaningful content and again at interactivity. Save the trace or the numbers before editing anything.
4. **Find the dominant cost.** Decide whether the time is spent in startup initialization, JS render and commit, native layout and drawing, image decode, memory pressure or network. Do not optimize a secondary cost because it is easy.
5. **Apply one change at a time.** Virtualize the list, resize the image, move the animation off the JS thread, defer non-critical startup work, or fix the re-render source. Keep correctness and accessibility intact.
6. **Re-measure on the same device and data.** Report the delta and the variance across repeated runs. If there is no measurable improvement, revert rather than keeping complexity.
7. **Check regressions.** Scroll to the end, rotate, background and foreground, low-memory conditions, offline, large font and both themes where relevant. Re-check screen-reader order after virtualizing or animating.
8. **Report.** State the tool and trace, before/after numbers with units, device, build type, test data, and the devices or paths not tested. Never present simulator numbers as device performance.

### Choosing a budget

A budget is a decision, not a number copied from a blog. Set it from user expectations and the slowest supported device class, then track it like a test.

| Metric | Where it comes from | How to guard it |
|---|---|---|
| Cold start to interactive | Product target on the slowest supported device | Startup trace per release; fail if it regresses beyond variance |
| Frame drops during a scripted scroll | Display refresh interval | Frame-timing trace on a fixed data set |
| Peak memory after N screens | Device class and OS limits | Heap snapshot after repeated navigation |
| JS bundle parse/eval | Startup phase breakdown | Bundle-size report in CI |

Express each budget as an absolute target for the primary device and a relative regression limit elsewhere, because device classes differ. Record the baseline with the same build type, data and thermal state as the comparison; a budget compared across different setups is meaningless.

Re-check a budget when the display refresh rate, RN/Flutter major, list library, or image pipeline changes: those change what the same code costs. If a budget cannot be measured in the current environment, mark it unverified rather than passing it by assumption.

## Correctness, security and operations

- **Measure the shipping build.** Development mode, remote debugging, a simulator or a high-end phone changes the result. Mark any number taken in a non-shipping build.
- **One variable at a time.** Changing the list library, the image size and the memoization together makes attribution impossible.
- **Memory is not only leaks.** Large image caches, retained screens and navigation stacks raise memory until the OS kills the app. Clear caches on logout and release listeners, timers, subscriptions and media players on unmount.
- **Images dominate many lists.** Request the display size from the image service, use a modern format and CDN resizing, and set an explicit width and height to avoid layout shift. A full-resolution photo decoded into a thumbnail wastes memory and bandwidth.
- **Keys and row work.** Use stable server IDs, not indexes. Precompute formatting and handlers outside `renderItem`. Memoize only after profiling shows a re-render cost; over-memoization has its own overhead.
- **Animation thread.** Prefer UI-thread or native-driven animations for gestures and transitions. Animating layout-affecting properties during scroll competes with rendering.
- **Startup work that can wait.** Analytics, migrations, prefetching and font loading can block first paint. Defer or parallelize them behind a visible readiness strategy.
- **Accessibility.** Virtualization and animation changes can break reading order and focus. Re-test with assistive technology; a faster screen that is unusable is a regression.
- **Privacy in traces.** Profiling builds can log request URLs with session tokens or render PII. Redact before sharing a trace, and escalate to `mobile-security` if a real secret was captured.
- **Do not ship production changes as part of profiling.** Performance evidence supports a release decision; signing, submission and rollout remain owner actions.

## Failure modes and recovery

- **Wrong build measured.** Symptom looks fixed on a simulator but persists in the store build. Recovery: reproduce in release/profile on a representative device and discard the simulator number.
- **Nested virtualized lists.** A list inside a `ScrollView` or another list breaks windowing and can mount everything. Recovery: restructure with headers and footers or one virtualized container.
- **Unstable keys or identities.** Rows remount, lose state and jank. Recovery: stable IDs and a `keyExtractor` that returns them.
- **Heavy `renderItem`.** Formatting, filtering or new handlers per row on every render. Recovery: precompute and hoist; memoize deliberately.
- **Memoization theater.** `memo`/`useMemo` everywhere without a profile. Recovery: measure, remove what does not help.
- **False attribution.** A slow API or image CDN reported as "the framework is slow". Recovery: separate network, decode and render costs in the trace.
- **Ignoring thermal state.** A first run is fast and later runs throttle. Recovery: note device temperature, repeat runs, report the range.
- **Blocked measurement.** If the device, build or data is unavailable, say so and report which claims remain unverified rather than estimating.

## Verification and completion criteria

Use the project's own recorded commands and profilers. Typical evidence:

- a saved trace or profile for the baseline and the after-change run, from the same device and build;
- the metric before and after, with units, and the variance across at least a few runs;
- a scroll-to-end and a background/foreground pass showing no new memory growth or crash;
- an accessibility pass with a screen reader on the changed screen;
- a note of the exact device, OS, build hash and test data.

Completion test: a release-build trace on a stated device shows the agreed metric improved or held without a correctness or accessibility regression, and the report states variance and untested devices. Do not claim a benchmark ran unless it did.

## Related first-party skills

- `mobile` - parent family and cross-platform constraints.
- `performance` - measurement discipline, budgets and regression methodology; this skill owns the mobile-specific causes.
- `mobile-ux` - perceived performance, skeletons and layout stability.
- `mobile-data` - cache hydration, pagination and refetch behavior that affect speed.
- `mobile-testing` - repeatable device measurement and regression tests.
- `react-native-performance` - React Native JS/UI thread, Hermes, list and memory specifics.
- `react-native-ui` - list and gesture primitives whose misuse causes jank.
- `expo-frontend`, `expo-architecture` - Expo image, bundle, startup and route-splitting configuration.
- `android`, `ios` - platform profilers and startup tooling (Baseline/Startup Profiles, Instruments).

Load the framework child plus this capability; do not load release or authentication unless the task crosses them.

## External recommendations

- `vercel-native` - optional React Native performance guidance. Use it as a checklist, never as evidence; verify the selector and license, and still measure on the device.
- `expo-official` - optional Expo performance and image guidance for Expo projects.

Recommendations are unbundled. Official React Native, Expo and platform profiler documentation is the fallback.

## Sources

- React Native, *Performance Overview* and *Optimizing FlatList Configuration*, https://reactnative.dev/docs/performance and https://reactnative.dev/docs/optimizing-flatlist-configuration, checked 2026-12-08.
- React Native *Releases Overview*, https://reactnative.dev/releases/overview, checked 2026-12-08 (0.88.x active at authoring).
- Android Developers, *Baseline Profiles overview* and *Benchmark Baseline Profiles*, https://developer.android.com/topic/performance/baselineprofiles/overview, checked 2026-12-08.
- Android Developers, *Profile your app* tooling, https://developer.android.com/studio/profile, checked 2026-12-08.
- Apple, *Improving your app's performance* and Xcode Instruments, https://developer.apple.com/documentation/xcode/improving-your-app-s-performance, checked 2026-12-08.
- Expo, *Image* SDK reference, https://docs.expo.dev/versions/latest/sdk/image/, checked 2026-12-08.
- Flutter, *Performance* documentation, https://docs.flutter.dev/perf, checked 2026-12-08 (Flutter 3.50 stable).

Version anchors are orientation only; the project's lockfile decides what applies. See `references/sources.md` for the full dated table.

## Reference map

- `references/measurement.md` - load when setting up a trace, choosing a metric, or writing the before/after report.
- `references/lists-and-images.md` - load for scroll jank, list virtualization, row cost and image memory.
- `references/startup-and-memory.md` - load for slow launch, splash handoff, deferred initialization and memory growth.
- `references/sources.md` - load when a claim depends on a version, default or tool capability.
