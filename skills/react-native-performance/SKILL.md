---
name: react-native-performance
description: "Use for React Native runtime performance work on a real build and device: deciding whether time is spent on the JS thread or the UI thread, framing within the 16.67 ms frame budget, profiling with Hermes and platform tools, reducing re-renders and list jank, cutting startup and time-to-interactive, shrinking images, bundle and memory, and separating a client problem from a network or backend one. Covers both the New Architecture (Fabric/TurboModules) and the legacy bridge, FlashList versus FlatList, and where Expo or native profiling tools take over."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: capability
---

# React Native performance

## Purpose and activation

Measure and fix rendering, scrolling, startup and memory cost in a React Native app. The first question is always the same: which thread or phase is spending the time, and is that proven by a trace on a representative device? Optimizing the easiest suspect without that evidence is the main failure this skill prevents.

Activate when:

- a list stutters, taps feel late, or animations freeze while data loads;
- app startup shows the splash screen for seconds before the first screen;
- memory grows after navigating between screens;
- animations are smooth on iOS but janky on a mid-range Android;
- a release build behaves differently from a debug build;
- someone asks whether to memoize, virtualize, resize images or migrate architecture for speed.

## When not to use

- The delay is server or network latency (slow API, CDN, TTFB). That is backend/network work; this skill starts after the response. Use `performance` for generic measurement and the backend skill for the cause.
- The app is slow only because of a huge download or bundled video that never affects startup. That is release/packaging, not runtime profiling.
- The question is which state library or architecture to adopt. Measure the current render cost first; architecture selection is a separate decision.
- You need a UI implementation, not a measurement: use `react-native-ui`.
- You need a repeatable regression test rather than a diagnosis: use `react-native-testing`.
- Expo-specific build/OTA configuration is the cause: use the `expo` family.

## Project discovery

Record evidence before advising. Do not assume "latest".

| Area | Evidence to collect |
|---|---|
| Versions | `react-native`, `react`, `hermes`, `@shopify/flash-list`, `react-native-reanimated`, `react-native-gesture-handler`, `expo` from the lockfile |
| Architecture | New Architecture (Fabric/TurboModules) or legacy bridge; bridgeless mode; `newArchEnabled` in Gradle/properties or `app.json` |
| Engine | Hermes (default) versus JavaScriptCore; Hermes V1 is the default engine in RN 0.88 |
| Build type | Debug, profile or release; dev mode, Strict Mode and remote debugging distort timings |
| Device | Physical mid-range Android and an older supported iPhone; OS version; thermal and battery state |
| Data | Fixed, large, representative data set; cleared vs warm cache; cold vs warm start |
| Symptom | Flow, metric (jank, startup, memory, TTI), and an acceptance threshold |
| Lists | `FlatList`/`SectionList`/`FlashList` and version; FlashList 2.x is New Architecture only |
| Tooling | Hermes sampling profiler, React DevTools Profiler, Xcode Instruments, Android Studio Profiler/Perfetto, perf monitor overlay |

If the build type or device class cannot be established, say so and treat any timing as provisional.

## Workflow

1. **Define the user-visible symptom and metric.** Name the screen/flow, device class, cold or warm, and the threshold. "Feed scroll drops below 50 fps on a Pixel-class device" is measurable; "make it faster" is not.
2. **Reproduce in a release or profile build on a real device.** Record versions, build type, data size and thermal state. Simulators and debug builds mislead JS and UI timing.
3. **Capture a baseline.** Mark the start and end of the interaction, save the trace, and note dropped frames, JS stalls or peak memory. Change no code yet.
4. **Attribute the cost.** Read the trace: is the JS thread saturated, is the UI/render thread crossing frame boundaries, is it image decode, animation, network or startup work? Assign the cost to a phase before fixing it.
5. **Apply one targeted change.** Fix list identity/config, shrink a row, resize an image, move an animation to the UI thread, defer startup work, or split a context. Preserve behavior and accessibility.
6. **Re-measure under identical conditions.** Report the delta, variance and whether it is meaningful. Revert changes that do not help.
7. **Stress the edges.** Scroll to the end, fast-fling, rotate, background/foreground, low memory, large data and offline. Watch for new crashes or layout regressions.
8. **Report.** Tool, device/OS, build type, data set, before/after numbers with units, and what was not tested. Never present a simulator result as device performance.

Deep guidance lives in `references/threads-and-tools.md`, `references/lists-images-memory.md`, `references/startup.md` and `references/failure-modes.md`.

## Correctness, security and operations

**Thread model.** The JS thread runs React, business logic, API calls and touch-event processing. The UI/main thread performs native measure, layout and draw. A frame must be produced within about 16.67 ms at 60 Hz (8.33 ms at 120 Hz). Blocking the JS thread freezes JS-driven animation and delays touches; blocking the UI thread drops the frame regardless of JS. ScrollView can keep scrolling while JS is busy because native scrolling happens on the main thread, but the events it dispatches still queue on JS.

**Architecture-dependent.** The New Architecture changes transport (JSI, Fabric, TurboModules) but not the need to keep both threads free. Bridgeless mode removes the legacy bridge; do not carry bridge-specific advice into it. On the legacy bridge, chatty calls, large payloads, synchronous methods and event floods are real costs; batch work and move it native-side where justified.

**Engine.** Hermes compiles to bytecode at build time, improving startup and memory. Hermes V1 is the default in RN 0.88; JavaScriptCore is community-supported. Profiler commands and support differ by engine and release, so verify against the installed version.

**Animations.** `Animated` computes keyframes on JS unless `useNativeDriver: true`, which supports only a subset of properties (typically transform and opacity). Reanimated worklets run on the UI thread. `LayoutAnimation` is fire-and-forget and, on iOS, rides Core Animation. Keep per-frame work off JS.

**Security.** Profiles and traces can contain request headers, tokens, user text and images. Use a test account, redact, restrict retention, and escalate a real token exposure to `security-secrets`. Do not ship a profiler-enabled release build as a production binary without an explicit gate.

**Operations.** Performance evidence supports a release decision; it does not sign, submit or roll out. Keep measurements reproducible with a scenario script so a later change can be compared.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Debug-build measurement | Dev mode, Strict Mode, remote debugging and simulators distort timing. Re-measure a release/profile build on device. |
| Unstable list keys | Index keys or fresh object identities remount rows. Use stable IDs; avoid recreating data each render. |
| Heavy row render | Formatting, filtering, inline handlers and big trees per row. Precompute, keep rows small, memoize only after profiling. |
| Nested virtualization | A list inside a ScrollView renders everything. Use the list's header/footer or one list. |
| Oversized images | Full-resolution images decoded into thumbnails spike memory and jank. Request display dimensions and cap the cache. |
| JS-driven animation | Per-frame JS during gestures competes with rendering. Move to UI-thread-capable animation. |
| Context cascade | One global context update re-renders the tree. Split contexts or colocate state. |
| Startup blocking | Analytics, migrations, fonts or prefetch run before first paint. Defer, parallelize, or show a deliberate readiness state. |
| Memory leak | Listeners, timers, subscriptions and native resources survive navigation. Reproduce with repeated navigation and a platform memory graph. |
| False attribution | Blaming React Native for a slow API or a debug-only warning. Separate phases before optimizing. |
| Over-optimization | `memo`/`useMemo` everywhere adds complexity and can slow cheap components. Keep only measured wins. |
| Accessibility regression | Virtualization or animation changes break focus and announcements. Re-test with VoiceOver/TalkBack. |

When a profile cannot be captured, report the blocker (no device, no release build, profiler unsupported) and give the next best evidence rather than guessing numbers.

## Verification and completion criteria

Use the project's commands and record exact output. Typical evidence, adjusted to the project:

```bash
# release/profile build on a physical device
npx react-native run-android --mode release      # or the project's Gradle task
npx react-native run-ios --mode Release          # or Xcode Release/Profile scheme
# capture a Hermes profile / platform trace, then compare before vs after
```

Complete when:

- the symptom, device class, build type and metric are stated;
- a baseline trace and a re-measured trace exist under the same conditions;
- the cost is attributed to a thread/phase, and the change targets that cause;
- the delta and its variance are reported, and non-helping changes are reverted;
- accessibility and behavior are unchanged;
- untested devices, flows and confounders are listed;
- no benchmark number or profile result is claimed unless it was actually captured.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent, apply this skill's method and record the gap.

- `react-native` — parent framework, version and architecture context.
- `react-native-ui` — list, gesture and image primitives whose configuration affects performance.
- `react-native-native-modules` — when the bottleneck is native or thread work.
- `react-native-navigation` — when screen transitions or retained screens drive the cost.
- `react-native-testing` — repeatable scenario and regression tests around a budget.
- `performance` — generic measurement methodology, budgets and reporting discipline.
- `mobile` and `mobile-performance` — cross-platform startup/list/image/animation guidance.
- `mobile-data` — cache hydration, pagination and refetch behavior.
- `expo` and `expo-testing` — when the app is Expo-managed and startup/bundle config is involved.
- `security-secrets` — when a trace captures credentials or PII.

## External recommendations

None. The catalog lists no verified external recommendation for this skill, so nothing is proposed, installed or bundled. First-party fallback: this skill and the official React Native, Hermes and platform profiler documentation cited below.

## Sources

Versions checked 2026-12-08 against the pages below; the project's installed versions remain authoritative.

- React Native 0.88.1 (released 2026-10-27; 0.88.2 tagged 2026-12-07) with React 19.3.0, Hermes V1 default. `https://reactnative.dev/releases/overview`, `https://reactnative.dev/docs/hermes`.
- React Native, *Performance Overview* (0.88 docs, last updated 2026-10-27): JS/UI threads, frame budget, common causes. `https://reactnative.dev/docs/performance`.
- React Native, *Profiling* (0.88): Android Studio system tracing, Perfetto, thread identification, CPU hot spots. `https://reactnative.dev/docs/profiling`.
- React Native, *Optimizing FlatList Configuration* (0.88): `windowSize` default 21, `maxToRenderPerBatch` 10, `updateCellsBatchingPeriod` 50, `initialNumToRender` 10, `removeClippedSubviews` default true on Android, `getItemLayout`, `keyExtractor`, `memo`. `https://reactnative.dev/docs/optimizing-flatlist-configuration`.
- FlashList 2.3.3 (2026-10-01): v2 is New Architecture only and JS-only; v1 for legacy architecture. `https://github.com/Shopify/flash-list`, `https://www.npmjs.com/package/@shopify/flash-list`.
- Android Developers, *Profile your app performance*: Android Studio Profiler and system traces. `https://developer.android.com/studio/profile`.
- Apple, *Improving your app's performance*: Instruments and Xcode profiling. `https://developer.apple.com/documentation/xcode/improving-your-app-s-performance`.

See `references/sources.md` for the full dated table and caveats.

## Reference map

| File | Load when |
|---|---|
| [Threads and tools](references/threads-and-tools.md) | Deciding JS vs UI thread, choosing a profiler, or reading a trace |
| [Lists, images and memory](references/lists-images-memory.md) | Tuning virtualization, image decode/cache, or diagnosing retained memory |
| [Startup](references/startup.md) | Breaking down cold start, TTI and deferral of non-critical work |
| [Failure modes](references/failure-modes.md) | A measurement looks wrong or a fix did not help |
| [Sources](references/sources.md) | Checking the exact version, URL and retrieval date behind a claim |
