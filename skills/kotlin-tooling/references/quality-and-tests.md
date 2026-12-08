# Quality and tests

## ktlint

Formatting and style. The 2.0.0 release (2026-12-07) moved Maven coordinates from `com.pinterest.ktlint` to `io.github.ktlint.core`; the Gradle wrapper plugin is `org.jlleitschuh.gradle.ktlint` (15.0.0 at check time).

```kotlin
plugins {
    id("org.jlleitschuh.gradle.ktlint") version "15.0.0"
}

ktlint {
    version.set("2.0.0")
    android.set(false)
    filter {
        exclude("**/generated/**")
    }
}
```

```bash
./gradlew ktlintCheck
./gradlew ktlintFormat
```

Use an `.editorconfig` as the shared rule source. Pin the ktlint version: an unpinned lint version changes results without a code change. Verify the coordinates for the version in use; 2.0.0 changed them.

## detekt

Static analysis for code smells, complexity and potential bugs. Stable at check time: 1.23.8; a 2.0 alpha line exists and requires a newer JVM/Gradle baseline. Do not move a production build to the alpha without a separate decision.

```kotlin
plugins {
    id("io.gitlab.arturbosch.detekt") version "<pinned>"
}

detekt {
    config.setFrom(files("config/detekt/detekt.yml"))
    baseline = file("config/detekt/baseline.xml")
}
```

```bash
./gradlew detekt
```

Guidelines:

- Keep the config in the repository and review changes to it.
- A baseline hides existing findings; make it shrink, never grow silently.
- Suppress with `@Suppress("RuleName")` and a reason, not globally.
- detekt and ktlint overlap on style; decide which owns which rule to avoid duplicate failures.

## Compiler options

```kotlin
kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_21)
        languageVersion.set(org.jetbrains.kotlin.gradle.dsl.KotlinVersion.KOTLIN_2_2)
        apiVersion.set(org.jetbrains.kotlin.gradle.dsl.KotlinVersion.KOTLIN_2_2)
        allWarningsAsErrors.set(true)
        freeCompilerArgs.addAll(
            "-Xjsr305=strict",
            "-opt-in=kotlin.time.ExperimentalTime",
        )
    }
}
```

Rules:

- `jvmTarget` must match the Java toolchain/`targetCompatibility`.
- Pin `languageVersion`/`apiVersion` only when deliberately not tracking the plugin.
- Every opt-in and `-X` flag needs a reason in the build file or review.
- `allWarningsAsErrors` is useful but makes dependency upgrades noisier; decide per project.

## Test frameworks

```kotlin
dependencies {
    testImplementation(kotlin("test"))
    testImplementation(libs.junit.jupiter)
}

tasks.test {
    useJUnitPlatform()
}
```

- `kotlin("test")` resolves to a platform variant; on the JVM it defaults to JUnit 4.
- `useJUnitPlatform()` selects JUnit 5 (Jupiter) or the platform-compatible engine.
- `useTestNG()` selects TestNG.
- Kotest, MockK and Turbine are separate dependencies; pin them in the catalog.
- Multplatform tests: put common tests in `commonTest`, platform-specific ones in the target test set, and run `allTests`.

## CI gate

A good `check` includes: compile all targets, unit tests, lint, static analysis, and any binary-compatibility check the project uses. Confirm the CI job runs the same tasks as local `./gradlew check`; a green local build that runs fewer tasks is not evidence.
