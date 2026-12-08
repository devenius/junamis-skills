# Sources and verification log

Opened 2026-12-08. Versions are anchors; check the project.

## Version anchors

| Project | Version at check | Date | Source |
|---|---|---|---|
| Kotlin | 2.5.0 | 2026-12-02 | https://kotlinlang.org/docs/releases.html |
| Gradle | 9.9.3 | 2026-11-27 | https://gradle.org/releases/ |
| kotlinx.coroutines | 1.11.0 | 2026-05-08 | https://github.com/Kotlin/kotlinx.coroutines/releases/tag/1.11.0 |
| ktlint | 2.0.0 | 2026-12-07 | https://github.com/ktlint/ktlint/releases/tag/2.0.0 |
| ktlint Gradle plugin | 15.0.0 | 2026-12-07 | https://plugins.gradle.org/plugin/org.jlleitschuh.gradle.ktlint |
| detekt | 1.23.8 stable; 2.0.0-alpha.7 pre-release | 2026-12-08 | https://github.com/detekt/detekt/releases |

## Compatibility

Kotlin Gradle plugin 2.5.0: Gradle 8.14–9.8.1, AGP 8.8.2–9.4.1 (from https://kotlinlang.org/docs/gradle-configure-project.html). Gradle 9.9.3 is newer than the fully supported maximum, so record any deviation. Kotlin Multiplatform requires Gradle 8.14+.

## Documentation

| Topic | URL |
|---|---|
| Gradle configuration for Kotlin | https://kotlinlang.org/docs/gradle-configure-project.html |
| Version catalogs | https://docs.gradle.org/current/userguide/version_catalogs.html |
| Gradle releases | https://gradle.org/releases/ |
| Kotlin releases | https://kotlinlang.org/docs/releases.html |
| ktlint | https://github.com/ktlint/ktlint/releases/tag/2.0.0 |
| detekt | https://github.com/detekt/detekt/releases |

## Caveats

- The Kotlin Gradle plugin's supported Gradle/AGP window lags the newest Gradle; "works" and "fully supported" are different claims.
- ktlint 2.0.0 is a breaking integration release (new coordinates, Kotlin Analysis API). Verify custom rulesets and the wrapper plugin version.
- detekt 2.0 is pre-release and built against newer baselines; keep it separate from the stable line.
- Test framework variants are resolved by Gradle; the JVM default for `kotlin("test")` is JUnit 4 unless the test task selects another platform.
- No external skill recommendation applies; nothing was installed or copied.
