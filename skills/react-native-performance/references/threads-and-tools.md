# Threads, frame budget and tool selection

## When to load this reference

Load when you need to decide which thread owns a stall, pick a profiler, or read a trace you already captured.

## The threads that matter

| Thread | Runs | A stall here looks like |
|---|---|---|
| JS thread | React render/commit, hooks, business logic, `fetch` callbacks, touch-event dispatch, JS-driven animation | Taps feel late, JS animation freezes, list rows appear late |
| UI / main thread | Native measure, layout (Yoga), draw, native navigation transitions, scrolling | Dropped frames while scrolling or animating even when JS is idle |
| Native modules thread (legacy) | Native module calls, `UIManager` operations | Bursts around bridge traffic on the old architecture |
| Render thread (Android) | GPU command submission | Long `DrawFrame` spans crossing frame boundaries |

On the New Architecture, transport is JSI-based (Fabric renderer, TurboModules) and bridgeless mode removes the legacy bridge, but both JS and UI threads still exist and both still need headroom.

## Frame budget

At 60 Hz a frame has about 16.67 ms; at 120 Hz about 8.33 ms. Work that crosses the frame boundary drops a frame. A single 200 ms JS task drops roughly twelve frames at 60 Hz. Measure against the device's refresh rate, not an assumed 60 Hz.

## Tool selection

Choose the tool that answers the question you actually have.

| Question | Tool |
|---|---|
| Where is JS time going (function-level)? | Hermes sampling profiler, viewed in React Native DevTools / Chrome DevTools |
| Which component re-rendered and how long did commit take? | React DevTools Profiler (commit timings, "why did this render") |
| Is the UI/render thread the bottleneck? | Android Studio Profiler system trace or Perfetto; Xcode Instruments |
| Which native methods are hot? | Android Studio CPU Hotspot (Java/Kotlin recording); Instruments Time Profiler |
| Memory growth or leaks? | Instruments Allocations/Leaks; Android Studio Memory Profiler; Perfetto |
| Startup phases? | Custom marks plus a system trace spanning process start to first frame |
| Quick live FPS check? | Dev menu "Show Perf Monitor" (indicative only, not evidence) |

## Reading a trace

1. Enable VSync highlighting if the tool supports it.
2. Find your process and the JS, UI and render threads.
3. Look for spans that cross frame boundaries on a thread that should be idle.
4. If the JS thread is saturated, suspect render cost, event storms or synchronous work.
5. If the UI/render thread is saturated while JS is idle, suspect expensive native views, GPU work or layout thrash.
6. Correlate a user action marker with the first long span after it.

## Release-build caveats

Dev mode adds runtime warnings and validation, Strict Mode double-invokes effects in development, remote debugging moves JS elsewhere, and simulators/emulators do not represent device CPU or GPU. Capture profiles from a release or profile build on a physical device before drawing conclusions.

## Hermes profiling notes

Hermes is the default engine and Hermes V1 is the RN 0.88 default. The sampling profiler records stack samples at an interval; import the `.cpuprofile` into DevTools to see a flame chart and bottom-up view. Profiler availability and flags differ between debug and release builds and between engine versions, so confirm against the installed RN/Hermes release rather than a remembered command.
