# Test and performance failure modes

Load when tests are flaky, goldens drift, a benchmark misleads, or CI is slow.

## Widget and unit tests

| Symptom | Cause | Recovery |
|---|---|---|
| `pumpAndSettle` timed out | Infinite animation, repeating timer, never-ending spinner | Pump a bounded duration; complete the timer or fake the animation |
| `setState() called after dispose` | Async callback after teardown | Guard with `mounted`; cancel in `dispose` |
| Test passes alone, fails in suite | Leaked singleton, override or timer | Restore in `tearDown`; isolate state |
| Network error in a widget test | Real client not replaced | Inject `MockClient` or a fake repository |
| `Finder` finds nothing | Wrong text, offstage widget, lazy list | Use a key, scroll, or `skipOffstage: false` deliberately |
| Pixel overflow in test | Surface too small | Set `tester.view.physicalSize`; reset after |
| Golden always differs | Font, DPR, OS or renderer | Fix fonts/size/theme; generate in CI image |

## Golden tests

| Symptom | Cause | Recovery |
|---|---|---|
| Diff only on CI | Different font rendering or platform | Pin the container and fonts; regenerate there |
| Diff after a harmless change | Text, date or image is dynamic | Inject stable values; mask dynamic regions |
| Huge binary churn | Tests capture whole screens | Golden a focused widget, not the page |
| Update accepted blindly | `--update-goldens` without review | Inspect the image diff before committing |

## Integration tests

| Symptom | Cause | Recovery |
|---|---|---|
| Timeout on CI only | Slow emulator boot, no device, animation | Wait on finders; raise only the boot timeout |
| Flaky taps | Element not yet hit-testable | `ensureVisible`, pump until found, then tap |
| State leaks between tests | App not restarted or data not reset | Reset storage and auth; one flow per test |
| Passes with production data | Test depends on live backend | Seed a fake server or fixtures |
| Different result per device | Real plugin behavior | Record device and OS; test the supported matrix |

## Profiling

| Symptom | Cause | Recovery |
|---|---|---|
| "Smooth" but user sees jank | Measured in debug or on an emulator | Profile mode on a physical device |
| One bad frame, no cause | Averaging hides the long event | Inspect the specific frame timeline |
| Numbers not reproducible | Thermal throttling, background load, warm-up | Repeat, cool down, same scenario |
| UI thread fine, still janky | Raster thread or shader cost | Inspect raster events, images and overdraw |
| Memory grows | Undisposed controllers or listeners | Snapshot diff; dispose |
| Startup claim unverifiable | No defined boundary or trace | `--trace-startup`, profile mode, same device |

## CI

| Symptom | Cause | Recovery |
|---|---|---|
| Different Flutter on CI | Floating channel | Pin an exact SDK version |
| Slow pipeline | Device tests on every commit | Split host and device jobs; shard |
| Random benchmark failures | Shared noise | Dedicated device; tolerance; store traces |
| Golden job impossible on Linux | Fonts missing | Install fonts or use the pinned image |
| Coverage gate gamed | Global percentage | Gate changed code or review trends |

## Reporting

- Distinguish "test written" from "test run and passed".
- Report the device and build mode for any performance statement.
- If a device, SDK or renderer is unavailable, mark the check blocked and say what would verify it.
- Never claim a benchmark improved without a before/after trace from the same scenario.
