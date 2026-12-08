# Measurement protocol

## When to load this reference

Load when preparing a trace, choosing a metric, or writing a before/after performance report.

## 1. Define the metric before touching code

A symptom is not a metric. Convert it:

| Complaint | Candidate metric | Unit |
|---|---|---|
| "Slow to open" | Time to first meaningful content; time to interactive | ms |
| "The feed lags" | Dropped frames per 1000 px scroll; p95 frame time | frames, ms |
| "Animations stutter" | Fraction of frames over the display budget | % |
| "Gets killed" | Peak resident memory; memory after N screens | MB |
| "Bundle keeps growing" | Startup JS parse/eval time; app binary size | ms, MB |

Pick one primary metric and at most two guards. A change that improves the primary metric but regresses a guard is not a win.

## 2. Frame budget is a device property

The budget per frame is the display refresh interval: roughly 16.7 ms at 60 Hz and 8.3 ms at 120 Hz. A frame that misses the budget is a dropped frame. Do not assume a refresh rate; read it from the device or the trace. On a 120 Hz device the same work that fits at 60 Hz can drop half its frames.

## 3. Environment record (include in every report)

- Device model, chipset, RAM, OS version.
- Build type and hash (release or profile preferred; debug is not evidence).
- Thermal state and battery level; charging or not.
- Data set size and shape (for example 500 rows with remote images).
- Network state (Wi-Fi, cellular, offline) if any network is involved.
- Whether caches were cleared (cold) or kept (warm).

## 4. Capture the baseline

1. Start the trace at the user action or process launch, not after the screen appears.
2. Mark first meaningful content and interactivity separately; a fast first paint with a long interactive delay is still slow.
3. Save the raw trace plus a short summary.
4. Repeat the run several times and record the spread, not just the best run.

## 5. Tool by question

| Question | Tool |
|---|---|
| Which JS function is hot? | Hermes sampling profiler; React DevTools Profiler |
| Which component re-renders and why? | React DevTools Profiler with "record why each component rendered" |
| Is the UI/main thread or the JS thread the bottleneck? | Frame-timing overlay; Perfetto/Studio Profiler on Android; Instruments on iOS |
| What is allocated and retained? | Xcode Instruments Allocations/Leaks; Android Studio memory profiler |
| How long is startup, before vs after? | Platform startup metrics; Macrobenchmark (Android); Instruments app launch (iOS) |
| Did a profile-guided build help startup? | Macrobenchmark with Baseline/Startup Profiles (Android) |
| Scroll smoothness on a physical device | Frame timing plus a scripted scroll; device-farm benchmark if available |

Name the tool for the question. There is no single universal profiler.

## 6. Report template

```
Symptom: ...
Metric: ... (primary), ... (guards)
Device/build: model, OS, build type, hash
Data: ...
Baseline: median X, range [a, b] over N runs
Change: one sentence
After: median Y, range [c, d] over N runs
Delta: ...% (state whether within variance)
Regressions checked: scroll-to-end, rotate, background/foreground, low memory, offline, large font, dark mode, screen reader
Untested: ...
```

## 7. Guardrails

- Never quote a benchmark number you did not measure on the stated device.
- Never present simulator numbers as device performance.
- If N is too small to distinguish the change from noise, say so; do not round a noisy result into a win.
- Keep raw traces (redacted) so a reviewer can re-check the claim.
