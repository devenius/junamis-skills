# Profiling Flutter apps

Load when a screen is janky, slow to start or memory-heavy, or when a performance claim needs evidence.

## Ground rules

- Profile on a **physical device** in **profile mode**: `flutter run --profile -d <device-id>`.
- Debug mode is not performance evidence: it has asserts, no AOT and extra checks.
- Release mode is for final startup, size and real-world behavior, but has less observability.
- Record the device, OS version, build mode, refresh rate and scenario with every number.
- Warm up, run the same scenario before and after, and repeat it. Discard differences within noise.

## Frame budget

At 60 Hz a frame has about 16.7 ms; at 120 Hz about 8.3 ms. Flutter uses two threads:

- **UI thread**: widget builds, layout, paint, semantics, and Dart work in the frame.
- **Raster (GPU) thread**: turns the layer tree into GPU commands and composites.

Both must fit the budget. A frame is janky if either exceeds it. A slow UI thread is a Dart/layout problem; a slow raster thread is a drawing/shader/overdraw problem.

## DevTools performance view

1. Open DevTools (`flutter run` prints the URL; or `dart devtools`).
2. Go to **Performance**, select the app.
3. Reproduce the exact scenario for a few seconds, then stop.
4. Read the frame chart: red/over-budget frames, UI and Raster bars.
5. Open a janky frame and inspect the event timeline: find the longest events, not the average.

Enable **Track widget builds**, **Track layouts** and **Track paints** to attribute UI cost. The **Timeline events** tab shows named events from the framework and from your own `Timeline`/`dart:developer` `TimelineTask` instrumentation.

## Attributing UI-thread cost

| Evidence | Likely cause | Direction |
|---|---|---|
| Many widget builds per frame | State change rebuilds a large subtree | Narrow the listened scope (`flutter-state`), split widgets |
| Expensive layout | Deep trees, intrinsic passes, unconstrained lists | `ListView.builder`, avoid `IntrinsicHeight` in heavy trees |
| Long Dart event | JSON decode, sorting, regex, sync I/O | Move to an isolate, cache, paginate |
| Paint cost | saveLayer, opacity, clipping, shadows | Reduce layers, use opaque colors, RepaintBoundary deliberately |
| Semantics cost | Huge tree rebuilt | Only when accessibility is actively used |

## Attributing raster-thread cost

| Evidence | Likely cause | Direction |
|---|---|---|
| High raster time on images | Oversized or decoded images | Resize at load, `cacheWidth`/`cacheHeight`, correct format |
| Shader compilation jank | First-run shader compilation (engine-dependent) | Check Impeller availability; warm up; verify on device |
| Overdraw | Stacked translucent layers | Inspect with the debug paint / overdraw tools |
| Platform views | Hybrid composition cost | Minimize their count and size |
| Long clip/opacity | saveLayer all over | Remove unnecessary clips and opacity |

## Rebuilds and keys

- Use DevTools widget rebuild counts or the widget inspector's repaint rainbow.
- `const` constructors and small leaf widgets reduce rebuild scope.
- A `GlobalKey` can move state but forces extra work; use it only when identity must be preserved.
- `RepaintBoundary` isolates painting but adds layers; measure before and after.

## Images

- Decode at display size, prefer modern formats, and let Flutter's image cache do its job.
- Clear or bound caches for very large galleries.
- Huge assets also increase app size; check `flutter build ... --analyze-size`.

## Memory

1. Open DevTools **Memory**.
2. Navigate to the suspect screen and back several times.
3. Take a snapshot, then another after GC.
4. Diff and look for retained widgets, controllers, subscriptions, streams, image cache entries or closures holding context.

Common leaks: uncancelled `StreamSubscription`, undisposed `AnimationController`/`TextEditingController`, a static singleton holding a widget, and a listener never removed.

## Startup

Define the boundary: process start to first meaningful frame. Use `flutter run --profile --trace-startup` and read the timeline, or the platform's startup tooling for process-level numbers. Look for work in `main()` before `runApp`, synchronous initialization of heavy services, plugin registration, and large first-frame builds. Defer non-critical work after the first frame.

## App size

```bash
flutter build appbundle --release --analyze-size
flutter build ipa --release --analyze-size
```

The output breaks size down by library and asset. Remove unused packages, tree-shake icons, compress or drop assets, and verify the change does not regress functionality.

## Regression harness

For a metric worth guarding:

- script the scenario (an integration test is the most reproducible);
- capture frame timings and compute jank percentage and p90/p99;
- compare against a stored baseline with a tolerance;
- run on a dedicated device, not a shared noisy runner;
- store the trace artifact for the failing run.

Never paste a benchmark number into documentation as a guarantee; it is device- and version-specific.
