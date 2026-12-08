# Gradle and version catalogs

## Layout

```
settings.gradle.kts        pluginManagement, dependencyResolutionManagement, includes
build.gradle.kts           root plugins, shared conventions
gradle/libs.versions.toml   versions, libraries, bundles, plugins
gradle/wrapper/            committed wrapper
build-logic/ or buildSrc/  convention plugins for multi-module builds
module/build.gradle.kts    module-specific configuration
```

## Settings

```kotlin
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
        google()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        mavenCentral()
        google()
    }
}

rootProject.name = "app"
include(":core", ":app")
```

`FAIL_ON_PROJECT_REPOS` stops modules from silently adding repositories (and `mavenLocal()`).

## Version catalog

```toml
[versions]
kotlin = "2.5.0"
coroutines = "1.11.0"
junit = "5.12.0"

[libraries]
kotlinx-coroutines-core = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-core", version.ref = "coroutines" }
kotlinx-coroutines-test = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-test", version.ref = "coroutines" }
junit-jupiter = { module = "org.junit.jupiter:junit-jupiter", version.ref = "junit" }

[bundles]
coroutines = ["kotlinx-coroutines-core", "kotlinx-coroutines-test"]

[plugins]
kotlin-jvm = { id = "org.jetbrains.kotlin.jvm", version.ref = "kotlin" }
kotlin-multiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
```

Usage:

```kotlin
plugins {
    alias(libs.plugins.kotlin.jvm)
}

dependencies {
    implementation(libs.bundles.coroutines)
    testImplementation(libs.junit.jupiter)
}
```

Notes:

- Dashes in an alias become nested accessors (`kotlin-jvm` → `libs.plugins.kotlin.jvm`).
- Catalogs declare requested versions; conflict resolution can still pick another.
- A catalog cannot express classifiers, artifact types (`@aar`), excludes or capabilities; use the dependency declaration for those.
- `gradle/libs.versions.toml` is imported automatically as `libs`.

## Kotlin DSL specifics

- `build.gradle.kts` is compiled; typos and missing accessors fail at configuration time.
- Use `tasks.register(...)` (lazy) instead of `tasks.create(...)`.
- `plugins {}` cannot contain arbitrary code; versions must be literals or catalog aliases.
- `android {}`, `kotlin {}` and `java {}` extensions differ; check which plugin provides the block.
- Prefer `tasks.withType<KotlinCompile>().configureEach { }` for shared compiler options.

## Convention plugins

When several modules repeat the same block, move it to `build-logic`:

```kotlin
// build-logic/src/main/kotlin/kotlin-library.gradle.kts
plugins {
    id("org.jetbrains.kotlin.jvm")
}

kotlin {
    jvmToolchain(21)
}
```

Do not abstract a single module's configuration; convention plugins add indirection that must pay for itself.

## Reproducibility

- Commit the wrapper (`gradlew`, `gradlew.bat`, `gradle-wrapper.jar`, properties).
- Pin all versions; avoid `+` and `latest.release`.
- Enable dependency verification or a lockfile where the project uses them.
- Do not commit `.gradle/`, `build/`, `.kotlin/`.
- Record the JDK used by CI; a toolchain makes it explicit.
