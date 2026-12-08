---
name: kotlin
description: "Use when a Kotlin task is broad or its platform and concern are not yet identified: choosing between language, coroutines/Flow and Gradle/tooling work, reconciling JVM, Android, Native or multiplatform source sets, or deciding whether Java, Android or Spring Boot guidance owns part of the task. Family entry point that discovers the Kotlin, Gradle, compiler and target versions, then routes to kotlin-language, kotlin-coroutines or kotlin-tooling without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kotlin
  category: languages
  kind: language
---

# Kotlin

## Purpose and activation

Produce a Kotlin-specific decision or change that names the Kotlin version, the compiler and the target platforms, selects the narrowest capability, and is verified with the project's own Gradle tasks. Kotlin is one language across several very different runtimes, so a correct answer depends on where the code runs, not only on how it reads.

Activate when:

- the task names Kotlin but not a specific concern ("review this Kotlin module", "make this idiomatic");
- several concerns interact — a coroutine leak inside a multiplatform module whose Gradle setup is also wrong;
- a new project, module or source set must choose between JVM, Android, Native, JS/Wasm or shared multiplatform code;
- the same symptom could be language semantics, coroutine behaviour or build configuration (compiles locally, fails in CI; runs on JVM, breaks on Android);
- a review must separate a Kotlin language guarantee from a platform or toolchain assumption;
- the task mentions Java interop, Android or Spring Boot and it is unclear which skill owns the Kotlin side.

Deactivate once the task resolves to one concern: load that capability directly instead of carrying the whole family.

## When not to use

- **Null safety, sealed/data classes, extensions, delegation, generics/variance, inline functions, context receivers/parameters, Java interop details:** use `kotlin-language`.
- **Structured concurrency, scopes and jobs, dispatchers, cancellation, Flow, state sharing or coroutine exception handling:** use `kotlin-coroutines`.
- **Gradle Kotlin DSL, version catalogs, multiplatform source sets, ktlint/detekt, test frameworks or compiler flags:** use `kotlin-tooling`.
- **Android UI, lifecycle, resources, manifest or Play release mechanics:** use `android`, `android-ui`, `android-platform`, `android-architecture` or `android-release`. This family keeps only the shared Kotlin code.
- **Spring Boot configuration, web layer, data access, security or operations:** use `spring-boot`, `spring-boot-web`, `spring-boot-data`, `spring-boot-security` or `spring-boot-operations`; Kotlin-specific Spring idioms stay thin here.
- **JVM internals, GC, JFR, class files or the Java module system:** use `java-jvm`; **pure Java language questions:** use `java-language`.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-incident-response` first.

## Project discovery

Record evidence before recommending anything. Do not infer a version from a tutorial or from the machine you happen to be using.

| Area | Evidence to collect |
|---|---|
| Kotlin version | `gradle/libs.versions.toml`, `plugins {}` version, `kotlin.version` in Maven, `build.gradle(.kts)`; the wrapper's Gradle version. |
| Toolchain | `./gradlew --version`; JDK used by the daemon; `kotlin { jvmToolchain(...) }`; Android Gradle Plugin version when Android is a target. |
| Compiler | K1 versus K2 (K2 has been the default since Kotlin 2.0.0); `languageVersion` and `apiVersion`; `freeCompilerArgs`; any `-X` flags. |
| Targets | JVM, Android, Native, JS, Wasm, or a multiplatform set; each target's source sets and dependencies. |
| Source layout | `src/main/kotlin`, `src/commonMain/kotlin`, platform-specific source sets, generated sources, Java sources beside Kotlin. |
| Dependencies | Kotlin stdlib and `kotlinx` versions (especially `kotlinx-coroutines-core`), BOMs, platform variants. |
| Build health | Baseline result of `./gradlew build`, `check`, `test`; configuration-cache and incremental-compilation settings. |
| Acceptance | The exact Gradle task, test, target or runtime behaviour that proves the change works on a named platform. |

Useful read-only checks:

```bash
./gradlew --version
./gradlew kotlinDslAccessorsReport 2>/dev/null || true
./gradlew projects tasks --all
find . -name '*.gradle.kts' -o -name 'libs.versions.toml' | sort
```

At authoring time (2026-12-08) Kotlin 2.5.0 is the latest stable release (released 2026-12-02); 2.4.21 is the latest 2.4 line. The 2.5 line is supported until 2028-06-02 and 2.4 until 2027-12-03. Gradle 9.9.3 is the current release. The Kotlin Gradle plugin 2.5.0 is fully supported on Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1, so a newer Gradle may work with warnings rather than full support. Do not assume any of these is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true, on which platform, and how it will be observed. "The shared module must expose a cancellable Flow that the Android and JVM targets both compile" is an outcome.
2. **Discover.** Complete the table. Capture a baseline build and test before editing.
3. **Classify the task.** Use the selection table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Kotlin.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, coroutine and build changes separable so each can be verified on its own.
6. **Verify at the real edge.** Run the project's Gradle tasks for the affected targets, not only the default one. Collect a failing test, a compiler diagnostic, a cancellation test or a build-scan difference as evidence.
7. **Report.** State the Kotlin, Gradle and target versions, the class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Child and cross-domain selection

| Symptom or task | Load | Why |
|---|---|---|
| Nullable/platform-type bug, sealed hierarchy, extension or DSL design, variance, inline/context question, Java interop annotation | `kotlin-language` | Owns type-system and idiom decisions. |
| Suspended work that never resumes, leaked scope, ignored cancellation, Flow not emitting, hot/cold confusion, swallowed exception | `kotlin-coroutines` | Owns structured concurrency, Flow and exception policy. |
| Gradle script fails, dependency version drift, multiplatform source set missing, lint/test task misconfigured, compiler flag needed | `kotlin-tooling` | Owns build, targets, quality and test setup. |
| Shared Kotlin code inside an Android app | `android` family | Android owns lifecycle, resources and UI; this family owns the shared logic. |
| Kotlin service on Spring Boot | `spring-boot` family | Spring owns configuration and the web/data layers; this family owns Kotlin idioms. |
| Java library or JVM runtime question | `java*` | Java owns the JVM contract; Kotlin interop details stay here. |
| New project with no decision made yet | Stay in this family | Discover first, then select at most one child. |

Do not load every child. A Gradle failure does not require coroutine guidance; a cancellation bug does not require language design.

## Correctness, security and operations

- **Version-gate every claim.** Language features, stdlib APIs and compiler flags depend on the Kotlin version and sometimes on the target. Confirm against the detected version before relying on one; do not quote a default from memory.
- **Respect the platform boundary.** `commonMain` may use only common APIs. A JVM-only call in shared code compiles on one target and breaks another; place it in the matching source set or use `expect`/`actual`.
- **Nullability is a contract.** Prefer non-null types and explicit handling (`?.`, `?:`, smart casts) over `!!`. Platform types from Java (`T!`) carry no guarantee: annotate or assert deliberately at the boundary.
- **Coroutines need an owner.** Every scope, job and launched coroutine should have a lifecycle and an exit. Structured concurrency is the default; `GlobalScope` is a delicate API with narrow legitimate uses.
- **Keep build logic reproducible.** Pin plugin and dependency versions (a version catalog is the usual home), commit the Gradle wrapper, and do not commit the `.kotlin` project-data directory.
- **Treat build scripts as code.** Gradle Kotlin DSL is compiled and type-checked; an undeclared repository or a leaked local path breaks CI even when the laptop build passes.
- **Protect untrusted input at the Kotlin seam.** Validate before deserialising, avoid string-built queries and shell commands, and never log secrets or tokens.
- **Measure before optimising.** Use the project's benchmark or profiling setup and state the method; an unmeasured "faster" claim is not evidence.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Local Kotlin newer than CI | Build passes locally, fails in CI with an unknown API or language feature | Align the Gradle plugin, wrapper and CI image deliberately; record the chosen line |
| Gradle plugin above supported Gradle/AGP range | Warnings, missing DSL accessors or a configuration failure | Check the KGP compatibility table; pin a supported pair instead of guessing |
| `commonMain` uses a platform API | One target compiles, another does not | Move the call to the platform source set or add `expect`/`actual` |
| Coroutine leak or hang | Process does not exit; tests never complete | Route to `kotlin-coroutines`; find the unowned job or blocking call |
| Platform type treated as non-null | `NullPointerException` at the Java boundary | Add nullability annotations or an explicit safe call; do not blanket-`!!` |
| Version catalog drift | Plugin and library versions disagree | Keep one `[versions]` entry per dependency family; update the plugin and stdlib together |
| Broad refactor for a narrow defect | Diff touches unrelated source sets and cannot be verified | Bound the change; keep behaviour and verify with a characterisation test |
| Unverified performance claim | No baseline, profile or benchmark | Measure first; report `unmeasured` rather than inventing a number |

When a toolchain, SDK, target platform or dependency is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, cancellation check or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's wrapper and tasks, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
./gradlew --version
./gradlew projects
./gradlew build
./gradlew check
./gradlew test
# target-specific evidence, when relevant
./gradlew :shared:allTests
./gradlew :app:assembleDebug
./gradlew compileKotlinMetadata
```

Complete when:

- the Kotlin version, Gradle version, compiler mode and target platforms are recorded;
- the task class is named and the selected child (or fallback) is justified;
- the affected targets build and their tests pass, or failures are reported with the exact task;
- nullability, cancellation and source-set boundaries touched by the change have platform-specific evidence;
- version-gated advice cites the version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them.

- `kotlin-language` — null safety and platform types, sealed/data classes, extensions and DSLs, delegation, generics and variance, inline functions, context receivers/parameters, Java interop.
- `kotlin-coroutines` — structured concurrency, scopes and jobs, dispatchers, cancellation, `supervisorScope`, Flow, state sharing and exception handling.
- `kotlin-tooling` — Gradle Kotlin DSL, version catalogs, multiplatform setup, ktlint/detekt, test frameworks and compiler flags.

Cross-domain, only when the task needs them:

- `android`, `android-ui`, `android-platform`, `android-architecture`, `android-release` — Android application concerns around shared Kotlin code.
- `spring-boot`, `spring-boot-web`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations` — a Kotlin service built on Spring Boot.
- `java`, `java-jvm`, `java-language`, `java-tooling` — JVM behaviour, Java interop from the Java side, or a mixed Java/Kotlin module.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.
- `testing`, `testing-integration` — test strategy beyond the Gradle test task.
- `security`, `security-secrets`, `security-supply-chain` — secret handling and dependency provenance.

## External recommendations

None. No entry in the external-skills catalog applies to the Kotlin family; the Kotlin, Gradle, JetBrains and `kotlinx` documentation are authoritative. A project may have its own approved Kotlin conventions; treat them as conditional advice and keep this family's version and evidence checks as the fallback.

## Sources

- Kotlin documentation, *Kotlin release process* (checked 2026-12-08; Kotlin 2.5.0 released 2026-12-02, 2.4.21 latest 2.4 line; 2.5 supported to 2028-06-02, 2.4 to 2027-12-03): https://kotlinlang.org/docs/releases.html
- Kotlin documentation, *Configure a Gradle project* (checked 2026-12-08; includes the KGP 2.5.0 Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1 compatibility table): https://kotlinlang.org/docs/gradle-configure-project.html
- Gradle, *Releases* (checked 2026-12-08; Gradle 9.9.3 released 2026-11-27, 8.14.8 maintenance): https://gradle.org/releases/
- Kotlin documentation, *Coroutines* overview (checked 2026-12-08): https://kotlinlang.org/docs/coroutines-overview.html
- Kotlin documentation, *Null safety* (checked 2026-12-08): https://kotlinlang.org/docs/null-safety.html
- Kotlin documentation, *Calling Java from Kotlin* (checked 2026-12-08): https://kotlinlang.org/docs/java-interop.html

## Reference map

| File | Load when |
|---|---|
| [Platform and version selection](references/selection.md) | The task is broad, several concerns overlap, or JVM/Android/Native/multiplatform boundaries must be decided |
| [Project discovery checklist](references/discovery.md) | Establishing Kotlin, Gradle, compiler and target facts before changing anything |
| [Failure modes and recovery](references/failure-modes.md) | Diagnosing a version mismatch, source-set error or unverifiable claim |
| [Sources and verification log](references/sources.md) | Checking which page or version supports a claim, or recording what was verified |
