# Failure modes and diagnostics

## When to load this reference

Load when a measurement looks wrong, a fix did not help, or you need to name the failure honestly in a report.

## Diagnostic table

| Symptom | First suspicion | Next probe |
|---|---|---|
| "It's slow" with no trace | No measurement | Capture a release-build profile before changing anything |
| Fast on iOS, janky on Android | UI thread, text over image, alpha compositing | Compare UI vs JS thread spans on both devices |
| Jank only in development | Dev mode, Strict Mode, remote debugging | Re-run a release/profile build |
| Scroll jank but JS idle | Native view/GPU cost, image decode | Check UI/render thread and image sizes |
| Taps delayed, animation freezes | JS thread saturated | Hermes profile; look for long tasks during interaction |
| Fix did not move the metric | Wrong attribution or noise | Repeat the baseline; check variance; revert if no real delta |
| Memory climbs | Leak or cache | Repeated-navigation graph; heap snapshots; platform memory tool |
| Startup slow but bundle small | Synchronous init, migrations, providers | Phase breakdown from process start to first frame |
| Worse after adding `memo` | Over-memoization overhead | Remove and re-measure |
| Release slower than debug | Minification, Hermes, `console.log`, R8/ProGuard differences | Compare release vs debug profiles; remove console calls |

## Anti-patterns

- Optimizing without a baseline or a re-measurement.
- Reporting simulator or debug-build numbers as device performance.
- Assuming an architecture migration fixes jank; measure before and after.
- Adding `memo`/`useMemo`/`useCallback` everywhere by default.
- Blaming React Native for a slow API, CDN or backend.
- Tuning list props blindly instead of finding the expensive row.

## Privacy and safety

Traces and profiles can include request headers with tokens, user text and images. Use a test account, redact before sharing, restrict retention, and treat an exposed credential as an incident: rotate it and escalate to `security-secrets` and `mobile` security guidance.

## Reporting blocked or unverified work

State exactly what was attempted, what evidence exists, and what is missing:

```
Investigated: feed scroll jank on Android.
Evidence: release-build Perfetto trace on a Pixel 6a shows UI thread
  spans crossing the 16.67 ms boundary during image rows.
Not verified: iPhone 12 behavior, low-memory path.
Blocker: no iOS device available in this environment.
Next: resize list thumbnails, then re-trace both platforms.
```

Never fill a gap with a plausible benchmark number.
