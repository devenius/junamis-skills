# Platform and version selection

Use this when a Kotlin task is broad, when two concerns overlap, or when the platform boundary decides the answer.

## 1. Identify the platform before the language

Kotlin compiles to several runtimes with different libraries, threading models and lifecycles:

| Target | Typical entry | What changes the advice |
|---|---|---|
| JVM | `kotlin("jvm")`, Spring Boot, server CLI | Full JDK, JVM-only libraries, threads and virtual threads, Java interop |
| Android | `com.android.application` + Kotlin plugin | Lifecycle, main thread, resources, AGP and SDK levels, desugaring |
| Kotlin/Native | `macosX64`, `iosArm64`, `linuxX64` and similar targets | Different memory model and stdlib surface; no JVM-only APIs |
| Kotlin/JS | `js(IR) { ... }` | JavaScript runtime, `dynamic`, npm dependencies |
| Kotlin/Wasm | `wasmJs` / `wasmWasi` | Stable since Kotlin 2.5.0 per the release notes; browser/WASI boundaries |
| Multiplatform | `kotlin("multiplatform")` | `commonMain` is restricted to common APIs; each target has its own source set |

A snippet that is correct on the JVM can be wrong on Android and uncompilable in `commonMain`. State the target in the first sentence of the plan.

## 2. Establish the version line

Collect, in order:

1. The Kotlin Gradle plugin (or Maven plugin) version.
2. The Gradle wrapper version and the JDK running the daemon.
3. The Android Gradle Plugin version, if Android is present.
4. `languageVersion` and `apiVersion`, if set explicitly.
5. The `kotlinx` library versions, especially coroutines.

As of the 2026-12-08 check, Kotlin 2.5.0 is the latest stable release and 2.4.21 the latest 2.4 line. Gradle 9.9.3 is current. Kotlin Gradle plugin 2.5.0 is fully supported on Gradle 8.14–9.8.1 and AGP 8.8.2–9.4.1. A project on a newer Gradle is not automatically broken, but "supported" is a claim that needs the exact pair.

## 3. Choose the capability

- **Language shape** (types, nullability, sealed hierarchies, extensions, delegation, generics, inline, context declarations, Java interop): `kotlin-language`.
- **Concurrent shape** (scope ownership, cancellation, Flow, shared state, exception policy): `kotlin-coroutines`.
- **Build shape** (Gradle DSL, catalogs, source sets, lint, tests, compiler flags): `kotlin-tooling`.

Pick one. Add a second only when the evidence crosses the boundary, and say which change belongs to which.

## 4. Cross-domain hand-off

- Android UI/lifecycle/resources/release → `android` family.
- Spring configuration/web/data/security/operations → `spring-boot` family.
- JVM internals, GC, class files, JPMS → `java-jvm`; pure Java → `java-language`.
- General process or review discipline → `software-engineering`.

Hand off the concern, keep the Kotlin seam, and record what was not covered.

## 5. Decision record

Write down: target platforms, Kotlin line, Gradle/AGP pair, compiler mode, selected capability, and the one command that will prove the change. If any item is unknown, it is a discovery task, not an implementation task.
