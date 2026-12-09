# Sources

All sources opened on **2026-12-08**. The API reference footer reported Dart **3.14.3**, consistent with the 3.14 stable line.

| Source | Version / date | URL | Supports |
|---|---|---|---|
| Concurrency in Dart | Dart 3.14 docs, updated 2026-12-01 | https://dart.dev/language/concurrency | Event loop, futures, streams, isolates, isolate groups, sendability, web limitations |
| Isolates | Dart 3.14 docs | https://dart.dev/language/isolates | `Isolate.run`, `spawn`, ports, handshake, robust worker protocol |
| Asynchronous programming | Dart 3.14 docs | https://dart.dev/language/async | `async`/`await`, futures, `await for`, error handling |
| dart:async library | Dart 3.14 docs | https://dart.dev/libraries/dart-async | Future/Stream APIs, `Future.wait`, `ParallelWaitError`, stream listeners |
| Zone class API | Dart 3.14.3 | https://api.dart.dev/dart-async/Zone-class.html | Zone model, `Zone.current`, fork, error zone, `runZonedGuarded`, callback binding |
| Dart changelog | 3.14 released 2026-11-11 | https://dart.dev/changelog | Current stable line |

## Version caveats

- Isolates exist only on the Dart Native platform. Web builds use web workers instead, with copied messages and separate entrypoints.
- `Isolate.run` is the recommended one-off API; `Isolate.spawn` is for long-lived workers. Older code may use `compute` (Flutter) or manual ports everywhere.
- Stream and Future extension APIs (for example `.wait` on records) are language-version gated; check the package's SDK lower bound.
- `package:async` helpers such as `CancelableOperation` change independently of the SDK; read `pubspec.lock`.
- The event loop is documented as a model; exact scheduling details are implementation-defined. Do not build correctness on undocumented ordering beyond microtasks-before-events.
- Zone behavior is stable API, but frameworks (Flutter, test) choose their own zone boundaries; inspect the framework version in use.
