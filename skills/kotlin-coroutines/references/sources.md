# Sources and verification log

Opened 2026-12-08. Versions are anchors: rediscover the project's actual versions.

## Version anchors

| Project | Version at check | Date | Source |
|---|---|---|---|
| kotlinx.coroutines | 1.11.0 | 2026-05-08 | https://github.com/Kotlin/kotlinx.coroutines/releases/tag/1.11.0 |
| Kotlin | 2.5.0 | 2026-12-02 | https://kotlinlang.org/docs/releases.html |

kotlinx.coroutines 1.11.0 was built against Kotlin 2.2.20. A project may use an older coroutines release with a newer Kotlin compiler; check the dependency, not this table.

## Documentation

| Topic | URL |
|---|---|
| Coroutines overview | https://kotlinlang.org/docs/coroutines-overview.html |
| Flows (cold/hot, operators, exceptions, sharing) | https://kotlinlang.org/docs/coroutines-flow.html |
| Coroutine exception handling (supervision, aggregation) | https://kotlinlang.org/docs/exception-handling.html |
| Gradle setup and dependency examples | https://kotlinlang.org/docs/gradle-configure-project.html |
| API reference | https://kotlinlang.org/api/kotlinx.coroutines/ |

## Version caveats

- Flow APIs and sharing operators evolve; confirm the operator exists in the resolved coroutines version.
- `kotlinx-coroutines-test` should match the core version.
- Android main dispatcher requires `kotlinx-coroutines-android`; a JVM-only project has no `Dispatchers.Main` unless a test dispatcher or a UI toolkit provides it.
- No external skill recommendation applies; nothing was installed or copied.
