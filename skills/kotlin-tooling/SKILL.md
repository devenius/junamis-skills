---
name: kotlin-tooling
description: "Use when the Kotlin build, not the Kotlin code, is the problem or the decision: Gradle Kotlin DSL and convention plugins, version catalog drift, Kotlin Gradle plugin versus Gradle or Android Gradle Plugin compatibility, multiplatform source sets, ktlint or detekt configuration, test framework wiring, or compiler and JVM target flags. Produces a reproducible build with the exact plugin and toolchain versions recorded."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kotlin
  category: languages
  kind: capability
---

# Kotlin tooling

## Purpose and activation

Produce a Kotlin build that is reproducible across machines: pinned versions, declared repositories, explicit targets and compiler options, and a quality/test setup that runs the same way locally and in CI. Kotlin tooling is a version triangle (Kotlin Gradle plugin, Gradle, Android Gradle Plugin) plus a target matrix, and most "weird compiler errors" are a mismatched triangle or a missing source set.

Activate when:

- a Gradle Kotlin DSL script fails to configure, resolve or compile;
- the Kotlin Gradle plugin, Gradle and AGP versions disagree;
- a dependency version is duplicated or drifts between modules;
- a multiplatform module cannot find a source set, an `expect` or a platform dependency;
- ktlint or detekt is missing, misconfigured, or failing only in CI;
- JUnit, `kotlin.test`, TestNG or Kotest is wired to the wrong task;
- a compiler flag (`jvmTarget`, `languageVersion`, opt-ins, `-X` options) is needed.

## When not to use

- **Coroutine behaviour:** use `kotlin-coroutines`.
- **Type-system or idiom questions:** use `kotlin-language`.
- **Android app configuration beyond the Kotlin plugin:** use `android-platform` or `android-release`.
- **Spring Boot dependency management and runtime:** use `spring-boot` or `spring-boot-operations`.
- **JVM garbage collection, class files or JPMS:** use `java-jvm`; **pure Gradle/Java build questions:** `java-tooling`.
- **General dependency hygiene or CI design:** `software-engineering-dependency-management`, `devops-*`.
- **A broad project decision:** start at `kotlin`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Wrapper | `gradle/wrapper/gradle-wrapper.properties`; always run `./gradlew`, not a system `gradle`. |
| JDK | `./gradlew --version`; the daemon JVM; `kotlin { jvmToolchain(n) }`; `org.gradle.java.home`. |
| Kotlin plugin | Version in `plugins {}` or the catalog; `kotlin("jvm")`, `kotlin("multiplatform")`, `kotlin("android")`. |
| AGP | Version, `compileSdk`, `minSdk`/`targetSdk`, and whether the Kotlin plugin comes from AGP's built-in support or is applied explicitly. |
| Gradle | Wrapper version and whether configuration cache / build cache are enabled. |
| Catalog | `gradle/libs.versions.toml`, bundles, plugin aliases, duplicate version declarations. |
| Targets | `kotlin { jvm(); androidTarget(); iosArm64(); js(); wasmJs() }`, source sets, `expect`/`actual`. |
| Compiler | `compilerOptions` (jvmTarget, languageVersion, apiVersion, opt-ins, freeCompilerArgs). |
| Quality | ktlint and detekt plugins/versions, config files, tasks in `check`, CI jobs. |
| Tests | `kotlin("test")`, JUnit 4/5, TestNG, Kotest; `useJUnitPlatform()`; which task runs which source set. |

At authoring time (2026-12-08) Kotlin 2.5.0 is the latest stable Kotlin, Gradle 9.9.3 the current Gradle, ktlint 2.0.0 the latest ktlint, and detekt 1.23.8 the latest stable detekt (a 2.0 alpha line exists). The Kotlin Gradle plugin 2.5.0 is fully supported on Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1. Verify each in the project; do not assume the newest is installed.

## Workflow

1. **Reproduce with the wrapper.** `./gradlew <task> --stacktrace` on a clean checkout. Record the exact task and error.
2. **Read the version triangle.** Kotlin plugin, Gradle, AGP. Compare with the compatibility table before changing any one of them.
3. **Check the catalog.** One version per family; plugin and library versions that must agree (Kotlin plugin, stdlib, `kotlinx` metadata) are derived from one entry where possible.
4. **Check source sets and targets.** A missing directory, an unregistered generated source or a platform-only dependency in `commonMain` looks like a compiler error.
5. **Change one variable.** Pin or upgrade one component, re-run the same task, compare.
6. **Configure compiler options explicitly.** `jvmTarget` should match the Java toolchain; language version only when deliberately not tracking the plugin.
7. **Run the full gate.** `./gradlew build check` and the CI-equivalent environment if possible.
8. **Report.** Versions before/after, the task output, and anything that could not be reproduced locally.

### Decision points

| Question | Default | Deviate when |
|---|---|---|
| Groovy or Kotlin DSL? | Match the project; Kotlin DSL for new builds | A large legacy build stays Groovy |
| Version catalog or inline versions? | Catalog for multi-module builds | A single-module toy build may stay inline |
| `jvmToolchain` or manual `jvmTarget`? | `jvmToolchain` | Android-only modules with an AGP-managed toolchain |
| Single module or convention plugins? | Convention plugins in `build-logic` once several modules repeat the same block | Do not abstract a one-off |
| JUnit 4 or 5? | Match the project; JUnit 5 for new JVM tests via `useJUnitPlatform()` | Android instrumentation may still need the older stack |
| ktlint or detekt? | ktlint for formatting, detekt for smells | Both, if the project already uses both |
| Upgrade Kotlin or stay? | Stay unless a fix/feature needs it | Upgrade all of plugin, stdlib and compatible Gradle/AGP together |

## Correctness, security and operations

- **Respect the compatibility triangle.** KGP 2.5.0 supports Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1. A newer Gradle can work but is outside full support; do not claim compatibility you did not test.
- **Pin everything.** Plugin versions, library versions and the wrapper. Ranges and `+` versions make builds non-reproducible.
- **Declared repositories only.** `mavenLocal()` leaks machine state; `failOnDynamicVersions` or dependency verification protects supply-chain integrity where available.
- **Align JVM targets.** Kotlin `jvmTarget` and Java `targetCompatibility` must match, or the build fails on Gradle 8+ (`kotlin.jvm.target.validation.mode` controls the severity; do not set it to `ignore` to hide a real mismatch).
- **One target matrix, one truth.** `commonMain` gets common dependencies only; each platform source set declares its own. The stdlib is added automatically.
- **Do not commit generated state.** `.gradle`, `build`, `.kotlin` are generated. Commit the wrapper.
- **Compiler flags are a contract.** Opt-ins and `-X` flags must be justified and recorded; an experimental flag in production should be visible in review.
- **Lint config is code.** Suppressions need a reason; baselines hide debt and should shrink, not grow silently.
- **Tests must be wired to real tasks.** A test source set that no task runs is worse than no test: it reports green without evidence.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unsupported KGP/Gradle/AGP combination | Missing DSL accessor, deprecation flood, plugin error | Pin a supported triple from the compatibility table |
| Wrong JDK | `UnsupportedClassVersionError`, toolchain download failure | Set `jvmToolchain`, configure a toolchain resolver, or align `JAVA_HOME` |
| jvmTarget mismatch | `Inconsistent JVM-target compatibility` error | Align `kotlin.compilerOptions.jvmTarget` and `java.targetCompatibility` |
| Catalog drift | Two Kotlin versions, stdlib conflict | One `[versions]` entry; reference it from libraries and plugins |
| Missing source set | Unresolved reference only on one target | Create `src/<target>Main/kotlin` or a hierarchical source set |
| Platform dependency in common | Variant resolution error | Move to the platform source set |
| `expect` without `actual` | Compiler error per target | Implement each target or remove the `expect` |
| ktlint/detekt passes locally, fails CI | Different plugin version or config path | Pin the plugin in the catalog; share the config file; run the same task |
| Test task not running | `check` green, no test report | Inspect `tasks --all`, wire the source set, use `useJUnitPlatform()` |
| Configuration cache breaks | Error when `--configuration-cache` | Fix the offending task input; do not disable the cache globally without a reason |

## Verification and completion criteria

```bash
./gradlew --version
./gradlew help
./gradlew build
./gradlew check
./gradlew test
./gradlew :module:allTests            # multiplatform
./gradlew dependencies --configuration runtimeClasspath
./gradlew ktlintCheck detekt 2>/dev/null || true
```

Complete when:

- Kotlin, Gradle, AGP and JDK versions are recorded with their source;
- the version triangle is inside the supported range, or the deviation is stated;
- dependencies resolve from declared repositories with the wrapper;
- every target compiles and its tests run, or the untested target is named;
- lint and test tasks are actually part of `check`;
- compiler flags and opt-ins are listed with a reason;
- no unrun task is reported as passing.

## Related first-party skills

- `kotlin` — family entry for a mixed task.
- `kotlin-language` — compiler options that change language behaviour, context features.
- `kotlin-coroutines` — coroutine dependency and test dispatcher setup.
- `java-tooling`, `java-jvm` — Gradle/Java toolchain and JVM target details.
- `android-platform`, `android-release` — AGP, SDK levels and app packaging.
- `spring-boot`, `spring-boot-operations` — Spring Boot plugin and dependency management.
- `software-engineering-dependency-management` — general dependency policy.
- `devops-*` — CI pipeline and caching around the build.

## External recommendations

None. No external-skills catalog entry applies. Gradle, Kotlin and JetBrains documentation are authoritative.

## Sources

- Kotlin documentation, *Configure a Gradle project* (checked 2026-12-08; KGP 2.5.0 supports Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1; multiplatform needs Gradle 8.14+): https://kotlinlang.org/docs/gradle-configure-project.html
- Gradle documentation, *Version Catalogs* (checked 2026-12-08; TOML sections, accessors, plugin aliases): https://docs.gradle.org/current/userguide/version_catalogs.html
- Gradle, *Releases* (checked 2026-12-08; Gradle 9.9.3): https://gradle.org/releases/
- Kotlin documentation, *Kotlin release process* (checked 2026-12-08; Kotlin 2.5.0): https://kotlinlang.org/docs/releases.html
- ktlint 2.0.0 release (checked 2026-12-08; Maven coordinates moved to `io.github.ktlint.core`): https://github.com/ktlint/ktlint/releases/tag/2.0.0
- detekt releases (checked 2026-12-08; 1.23.8 stable, 2.0 alphas): https://github.com/detekt/detekt/releases

## Reference map

| File | Load when |
|---|---|
| [Gradle and version catalogs](references/gradle.md) | Build script, plugin and dependency configuration |
| [Multiplatform setup](references/multiplatform.md) | Source sets, targets, `expect`/`actual` and platform dependencies |
| [Quality and tests](references/quality-and-tests.md) | ktlint, detekt, test frameworks and compiler options |
| [Sources](references/sources.md) | Checking a version or the page behind a claim |
