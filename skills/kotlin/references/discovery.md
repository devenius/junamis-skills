# Project discovery checklist

Establish these facts before changing Kotlin code. Every later claim inherits them.

## Build and toolchain

```bash
./gradlew --version          # Gradle, Kotlin DSL, JVM, OS
./gradlew projects           # module layout
./gradlew tasks --all        # real task names for this build
java -version
```

Read, without editing:

- `settings.gradle(.kts)` — plugin management, repositories, included builds.
- `build.gradle(.kts)` and `build-logic/` or `buildSrc/` convention plugins.
- `gradle/libs.versions.toml` and the Gradle wrapper properties.
- `gradle.properties` — JVM args, configuration cache, Kotlin properties.
- `pom.xml` and `.mvn/` if the project is Maven-based.

## Versions

| What | Where it usually is |
|---|---|
| Kotlin plugin | `plugins {}` version, catalog `[plugins]`, `kotlin.version` |
| Gradle | `gradle/wrapper/gradle-wrapper.properties` |
| JDK / toolchain | `jvmToolchain(...)`, `sourceCompatibility`, CI image |
| Android Gradle Plugin | catalog or `plugins {}`, `compileSdk` |
| kotlinx libraries | catalog `[libraries]`, `dependencies {}` |
| Coroutines | `kotlinx-coroutines-core`, test module, platform variant |

Record exact values. "Latest Kotlin" is not a version.

## Targets and source sets

```bash
find . -type d -name 'commonMain' -o -type d -name 'jvmMain' -o -type d -name 'androidMain'
grep -rn "expect fun\|expect val\|actual fun\|actual val" --include=*.kt . | head
```

Note which source set owns each declaration, and whether the project uses `expect`/`actual`, hierarchical source sets, or platform-specific modules.

## Compiler configuration

- K1 versus K2: K2 has been the default since Kotlin 2.0.0.
- `languageVersion`, `apiVersion` and `freeCompilerArgs` in the `kotlin {}` block.
- Opt-ins (`@OptIn`, `-opt-in=...`) and experimental flags such as context parameters.
- JVM target versus Java `targetCompatibility` (a mismatch is a build error on Gradle 8+).

## Tests and acceptance

```bash
./gradlew test
./gradlew check
./gradlew :module:allTests   # multiplatform
```

Record the baseline result. Identify the test framework (JUnit 4/5, `kotlin.test`, TestNG, Kotest) and the task that runs it. The acceptance test for the change should be one named command or one named scenario, not "the build is green".
