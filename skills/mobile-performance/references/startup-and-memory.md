# Startup and memory

## When to load this reference

Load for slow launch, a long splash screen, delayed interactivity, or memory growth and app kills.

## 1. Map startup into phases

Startup is a sequence, not one number. Break it apart and measure each phase:

1. **Process creation and native init** - loading the runtime, native libraries, dependency initialization.
2. **JS engine and bundle load** - Hermes bytecode load and evaluation, or Flutter/Dart engine startup.
3. **Root render and hydration** - first component tree, providers, context, restoring session.
4. **First meaningful content** - data or fonts present enough to be useful.
5. **Interactive** - touches respond, navigation works.

Two metrics matter and differ: time to initial display (first frame) and time to full display (content loaded and usable). A short first frame with a long full-display delay still feels slow.

## 2. Separate cold and warm

- **Cold:** process not running, caches cleared. The worst case and the one to optimize.
- **Warm:** process alive or OS caches warm. Useful for "returning to the app" but not a substitute for cold numbers.

Report which one you measured. A warm-start improvement does not prove a cold-start improvement.

## 3. Deferral strategies

Move work off the critical path only when the user does not need it immediately:

| Work | Can it wait? | Where to move it |
|---|---|---|
| Analytics/telemetry init | Usually yes | After first frame, or idle callback |
| Prefetching next screens | Sometimes | After interactive, or on navigation intent |
| Database migrations | Depends | Show progress if fast; background if slow, with a safe read path |
| Font loading | Depends | Subset fonts; show system font until ready to avoid blocking |
| Session restore | No, but can be parallel | Read token from secure storage in parallel with UI init |
| Feature flags | Sometimes | Cached last-known values; refresh after start |

Deferring is not free: if the deferred work is needed by the first interaction, you have only moved the stall. Measure interactivity, not just paint.

## 4. Profile-guided startup (Android)

Baseline Profiles and Startup Profiles let ART pre-compile hot and startup code paths. Startup Profiles optimize DEX layout and are documented as typically making startup 15-30% faster than Baseline Profiles alone (Android Developers, checked 2026-12-08). Generate them with Macrobenchmark and verify with `StartupTimingMetric` comparing compilation modes. Do not quote a percentage as your app's result; measure it.

## 5. Memory

Where memory goes wrong on mobile:

- **Retained screens and navigation stacks.** Pushed routes keep their state and media. Trim the stack and release on pop.
- **Listeners, timers, subscriptions, media players** that survive unmount. Clean up in the effect's teardown.
- **Image caches** without a budget.
- **Large closures and buffers** held by a callback captured in a global.
- **WebView instances** that are never destroyed.

Method: take a heap snapshot at baseline, navigate the suspect flow N times, take another snapshot, and diff retained objects. Growth that tracks N is a leak. Verify on a low-memory device or with the OS low-memory warning if available.

## 6. Battery and thermal

- Avoid wake locks, background timers and continuous polling that keep the radio or CPU busy.
- Heavy work on a hot device throttles; a first run can look good and later runs worse. Record temperature and repeat runs.
- Batch network and disk work; cancel work when the screen is not visible.

## 7. Verification

- Startup: cold-start metric before/after on the same device, several runs, with the phase breakdown.
- Memory: peak and post-flow resident memory, plus a leak diff over repeated navigation.
- Report device, build type, and what was not tested.
