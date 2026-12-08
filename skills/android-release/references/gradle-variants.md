# Gradle variants

## The matrix

A variant is the product of build types and flavors:

```
buildTypes: debug, release
flavors:    dev, staging, prod   (dimension "environment")

variants: devDebug, devRelease, stagingDebug, stagingRelease, prodDebug, prodRelease
```

Every dimension multiplies the matrix and the test surface. Add a dimension only
when something real differs: API host, signing identity, feature set, package id.

## Build types

```kotlin
android {
    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
            isDebuggable = true
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.getByName("release")
        }
        create("benchmark") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += listOf("release")
            isDebuggable = false
            proguardFiles("benchmark-rules.pro")
        }
    }
}
```

- `debug` should not point at production infrastructure by default.
- `release` must be the thing you test; R8 and resource shrinking change behavior.
- A `benchmark` type is a real convention for macrobenchmarks; it is signed with
  a debug-like key but is not debuggable.

## Product flavors

```kotlin
android {
    flavorDimensions += "environment"
    productFlavors {
        create("dev") {
            dimension = "environment"
            applicationIdSuffix = ".dev"
            buildConfigField("String", "BASE_URL", "\"https://dev.example.com\"")
            resValue("string", "app_name", "Example Dev")
        }
        create("prod") {
            dimension = "environment"
            buildConfigField("String", "BASE_URL", "\"https://example.com\"")
        }
    }
}
```

Rules:

- Non-production flavors get an `applicationIdSuffix` so they can coexist and
  never overwrite production.
- `buildConfigField` is fine for public configuration, never for secrets.
- Use `resValue` for names and icons rather than duplicating resource trees.
- `matchingFallbacks` resolves library flavors that do not have the same set.
- A single production flavor is often better than many; complexity must pay rent.

## Variant-specific source sets

```
src/main/
src/debug/
src/prod/
src/prodRelease/
```

Use them for real differences (manifest entries, resources, a debug-only
activity), not for scattering the same class in five places.

## Variant selection in commands

```bash
./gradlew :app:assembleProdRelease
./gradlew :app:bundleProdRelease
./gradlew :app:testProdReleaseUnitTest
./gradlew :app:lintProdRelease
./gradlew :app:tasks --all | grep -i bundle
```

Always name the variant. A bare `assembleRelease` may resolve to an unintended
flavor or fail when several match.

## Version code per variant

If several variants ship (for example free/paid, or different app ids), each app
id has its own `versionCode` sequence. If they share a track or an app id, the
codes must not collide. Use `versionCodeOverride` only with a documented scheme.

## Dependency configuration

- `implementation` by default; `api` only for public types.
- `debugImplementation` for leak canaries, debug menus and inspection tools.
- `releaseImplementation` rarely; if you need it, question the design.
- Keep the release dependency graph lean: it affects size and startup.

## Verification

```bash
./gradlew :app:dependencies --configuration prodReleaseRuntimeClasspath
./gradlew :app:properties | grep -i version
```

Confirm the variant's application id, version, signing config, base URL and
minify flag before shipping. The Gradle build is the source of truth, not the IDE
dropdown.
