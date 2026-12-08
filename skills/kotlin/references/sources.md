# Sources and verification log

All sources were opened during authoring on 2026-12-08 unless noted. Versions are anchors, not installation instructions: always rediscover what the project uses.

## Version anchors

| Project | Latest stable at check | Other supported line | Source |
|---|---|---|---|
| Kotlin | 2.5.0 (released 2026-12-02) | 2.4.21 (2.4 line; support to 2027-12-03) | https://kotlinlang.org/docs/releases.html |
| Gradle | 9.9.3 (released 2026-11-27) | 8.14.8 (maintenance) | https://gradle.org/releases/ |
| kotlinx.coroutines | 1.11.0 (released 2026-05-08) | — | https://github.com/Kotlin/kotlinx.coroutines/releases/tag/1.11.0 |

Kotlin 2.5 support runs to 2028-06-02. The Kotlin Gradle plugin 2.5.0 is fully supported with Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1; Gradle 9.9.3 is newer than the fully supported maximum, so pin deliberately and expect warnings at worst.

## Documentation pages

| Topic | URL | Note |
|---|---|---|
| Release process and support windows | https://kotlinlang.org/docs/releases.html | Kotlin release history, 2.x cycle |
| Gradle configuration | https://kotlinlang.org/docs/gradle-configure-project.html | Plugin setup, compatibility table, source sets |
| Coroutines overview | https://kotlinlang.org/docs/coroutines-overview.html | Concepts, builders, Flow/Channel/StateFlow |
| Null safety | https://kotlinlang.org/docs/null-safety.html | Nullable types, platform types, operators |
| Java interop | https://kotlinlang.org/docs/java-interop.html | Platform types, mapped types, annotations |
| Context parameters | https://kotlinlang.org/docs/context-parameters.html | Replaces context receivers; experimental |
| Flow | https://kotlinlang.org/docs/coroutines-flow.html | Cold/hot flows, operators, exceptions |
| Coroutine exception handling | https://kotlinlang.org/docs/exception-handling.html | Supervision, aggregation |
| Gradle version catalogs | https://docs.gradle.org/current/userguide/version_catalogs.html | TOML format, accessors |

## Caveats

- The documentation site is versioned to the latest stable line. A project on an older line may not have a feature described here; check the installed version.
- Coroutines 1.11.0 was built against Kotlin 2.2.20. Pairing it with a much newer or older Kotlin compiler can produce metadata warnings; verify with the project's build.
- The `.kotlin` project-data directory is generated and should not be committed.
- No external skill recommendation applies to this family; nothing was installed or copied.
