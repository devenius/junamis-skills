# Failure modes

Cross-cutting failures in a Dart project, with the evidence that identifies them and a recovery that does not hide the cause.

## Version and language failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| "The 'X' feature requires language version 3.x" | Package SDK lower bound is below the feature | `environment: sdk` in pubspec, `// @dart` overrides | Raise the constraint deliberately, or rewrite without the feature |
| New syntax rejected but the SDK is current | Language version is per package, not per SDK | `dart --version` versus pubspec lower bound | Understand that a newer SDK compiles older-language code; change the bound only with a compatibility decision |
| Null-safety error in a dependency's API | The dependency's nullability contract is unclear | The dependency version and its API signature | Read the signature; handle null explicitly; do not cast with `!` |
| Records/patterns unavailable | Language version below 3.0 | Pubspec lower bound | Either upgrade the package or use a class/switch statement equivalent |
| Formatter produces unexpected output | Formatter options require language version 3.7/3.8 | `analysis_options.yaml` `formatter:` and the package version | Align the language version or remove unsupported options |

## Platform failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `dart:io` import fails on web | Shared code imports a native library | Target platform, import graph | Split with conditional imports or platform-specific files |
| Isolate code throws on web | Web has no isolates | Target platform | Use async work or web workers; do not pretend isolates exist |
| FFI compiles but fails at runtime | FFI is native-only or the native library is missing | Platform, `DynamicLibrary.open` path | Gate the code by platform; verify the native asset is bundled |
| Flutter app and pure-Dart CLI disagree | Different SDK or dependency resolution | `flutter --version` versus `dart --version`, lockfiles | Record both SDKs; resolve with the host's tool |

## Async and lifecycle failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Error disappears | A future was created and not awaited | Analyzer `unawaited_futures`, missing error log | Await, return, or explicitly `unawaited` with an error handler |
| Listener fires after disposal | Subscription not cancelled | `StreamSubscription`, `dispose` order | Cancel in `dispose`/`finally`; close controllers |
| UI jank | CPU work on the main isolate | DevTools timeline, synchronous work in a handler | Move heavy work to an isolate (native) or chunk it |
| Process hangs | Open receive port or live isolate | `ReceivePort` count, isolate handles | Close ports, exit or kill the isolate, bound worker lifetime |
| Unhandled zone error crashes the app | Error escapes the zone that should catch it | Zone hierarchy, `runZonedGuarded` | Catch at the right boundary; do not swallow without reporting |

## Tooling failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Version solving failed | Incompatible constraints or a too-narrow SDK bound | `dart pub get` output, pubspec constraints | Widen or align constraints; do not hand-edit the lockfile |
| Analyzer disagrees with CI | Different SDK or `analysis_options.yaml` | Both SDK versions, included rule sets | Pin the SDK in CI and share one options file |
| Generated code stale | Forgot to rerun builders | `build_runner` output, `.g.dart` timestamps | Rerun the build; decide whether generated files are committed |
| Tests pass locally, fail in CI | Platform, concurrency, timezone, or dependency drift | CI log, `dart_test.yaml`, lockfile | Reproduce with the same SDK and lockfile; fix the nondeterminism |

## Reporting blocked work

When the required SDK, platform, package, device or credential is unavailable:

1. State the exact command attempted and its output.
2. State what could not be verified.
3. Offer the closest safe alternative.
4. Never claim a check passed that was not run.
