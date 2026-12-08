# Multiplatform setup

## Plugin and targets

```kotlin
plugins {
    alias(libs.plugins.kotlin.multiplatform)
    // androidTarget also needs the Android plugins
}

kotlin {
    jvmToolchain(21)

    jvm()
    androidTarget()
    iosArm64()
    iosSimulatorArm64()
    js { browser() }
    wasmJs { browser() }

    sourceSets {
        commonMain.dependencies {
            implementation(libs.kotlinx.coroutines.core)
        }
        commonTest.dependencies {
            implementation(kotlin("test"))
        }
        jvmMain.dependencies {
            implementation(libs.some.jvm.library)
        }
    }
}
```

The `kotlin-multiplatform` plugin requires Gradle 8.14 or later (checked 2026-12-08). Android targets also need a compatible AGP; Kotlin Gradle plugin 2.5.0 supports AGP 8.8.2–9.4.1.

## Source sets

| Source set | Contains |
|---|---|
| `commonMain` | Code using only common APIs |
| `commonTest` | Common tests |
| `jvmMain` / `androidMain` / `iosMain` / `jsMain` / `wasmJsMain` | Platform code and dependencies |
| Intermediate sets (for example `appleMain`) | Shared code across a subset of targets, created by the default hierarchy or manually |

A dependency in `commonMain` must resolve for every target. A JVM-only or Android-only artifact belongs in that platform's source set.

## expect / actual

```kotlin
// commonMain
expect fun platformName(): String

// jvmMain
actual fun platformName(): String = System.getProperty("os.name")

// iosMain
actual fun platformName(): String = platform.UIKit.UIDevice.currentDevice.systemName()
```

Every `expect` needs an `actual` in every target (or an intermediate set). Prefer dependency injection or interfaces when the variation is large; `expect`/`actual` is best for a small, genuinely platform-specific primitive.

## Generated sources

```kotlin
val generator = tasks.register("generator") { /* ... */ }
kotlin.sourceSets.named("commonMain") {
    kotlin.srcDir(generator)
}
```

Register generated directories so the IDE and incremental build see them.

## Java sources in multiplatform

Only JVM and Android targets can compile Java. Keep Java in `src/jvmMain/java` or `src/androidMain/java`; do not place it in `commonMain`.

## Testing

```bash
./gradlew allTests
./gradlew jvmTest
./gradlew iosSimulatorArm64Test
```

`kotlin("test")` selects the platform variant; on the JVM it defaults to JUnit 4 unless `useJUnitPlatform()` is set. Native test binaries run per target and may need a simulator or device.

## Common failures

| Failure | Cause | Fix |
|---|---|---|
| Unresolved reference in `commonMain` | Platform-only API | Move to a platform set or add `expect`/`actual` |
| Variant resolution error | Artifact not published for a target | Check the library's target list; scope it |
| Missing `actual` | New target added | Implement it in that target or an intermediate set |
| `compileKotlinMetadata` fails | Common code has a platform dependency | Same as above |
| Android target fails | AGP/Kotlin plugin mismatch | Align the triangle |
| Native link error | Missing library for that target | Use a multiplatform artifact or drop the target |
