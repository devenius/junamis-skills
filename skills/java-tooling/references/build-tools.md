# Build tools

Use this reference when the build itself is the subject: tool choice, dependency resolution, multi-module layout, wrappers or plugins.

## Maven versus Gradle

| Aspect | Maven | Gradle |
|---|---|---|
| Model | Declarative `pom.xml`, fixed lifecycle | Programmable `build.gradle(.kts)`, task graph |
| Version | Maven 3.x widely deployed; Maven 4 line documented | Gradle 9.x at the time checked (9.9.3) |
| Wrapper | `./mvnw`, `.mvn/wrapper/maven-wrapper.properties` | `./gradlew`, `gradle/wrapper/gradle-wrapper.properties` |
| Dependency mediation | Nearest definition wins | Highest version wins by default |
| Multi-module | Reactor, `-pl`, `-am`, `-T` parallel | Included builds, composite builds, project dependencies |
| BOM | `<dependencyManagement>` with `import` scope | `platform(...)`, `enforcedPlatform(...)` |
| Version catalog | Not native (properties or parent POM) | `gradle/libs.versions.toml` |
| Locking | Dependency lock mechanisms, `dependencyManagement` | `gradle.lockfile`, dependency verification |
| Incremental/caching | Plugin-dependent | Build cache, configuration cache, up-to-date checks |
| Typical command | `./mvnw clean verify` | `./gradlew clean check` |

Neither is "better" in the abstract. Use the tool the project already uses and diagnose with that tool's model.

## Wrappers

Commit the wrapper and use it everywhere, including CI:

```bash
./mvnw -version
./gradlew -version
./gradlew --version --offline
```

`gradle-wrapper.properties` pins `distributionUrl` (and can pin `distributionSha256Sum`). The Maven wrapper properties pin the Maven distribution. A globally installed `mvn` or `gradle` is not the project's build.

## Maven essentials

- Coordinates: `groupId:artifactId:version[:packaging[:classifier]]`.
- Lifecycle: `validate` -> `compile` -> `test` -> `package` -> `verify` -> `install` -> `deploy`. `verify` is the normal CI gate (it runs integration tests bound to it).
- Scopes: `compile` (default), `provided`, `runtime`, `test`, `system` (avoid), `import` (BOM only in `dependencyManagement`).
- Mediation: nearest definition; a direct declaration always wins. Two versions at the same depth: first declaration wins.
- `dependencyManagement` overrides mediation for transitive dependencies; importing a BOM keeps a family aligned.
- Plugin versions are part of reproducibility. Pin them, including surefire, failsafe, compiler, jar and shade.
- Useful diagnostics:

```bash
./mvnw -q dependency:tree
./mvnw -q dependency:analyze
./mvnw -q help:effective-pom
./mvnw -q versions:display-dependency-updates
```

- Settings live in `~/.m2/settings.xml` (mirrors, servers, proxies) and can change resolution between machines. CI must use an equivalent, controlled settings file.
- `-o` runs offline against the local repository; it succeeds only if everything is already cached.

## Gradle essentials

- Configurations: `implementation`, `api` (for published libraries), `compileOnly`, `runtimeOnly`, `testImplementation`, `testRuntimeOnly`.
- The `java` plugin provides `compileJava`, `test`, `jar`, `check`, `build`; `java-library` adds `api`.
- `platform('group:artifact:version')` imports a BOM; `enforcedPlatform` forces its versions.
- Version catalog `gradle/libs.versions.toml` centralizes versions, libraries and bundles.
- Dependency locking: `dependencyLocking { lockAllConfigurations() }` with `./gradlew dependencies --write-locks`.
- The configuration cache (`--configuration-cache`) and build cache are performance features; a build that fails only with them enabled has a real configuration problem.
- Useful diagnostics:

```bash
./gradlew dependencies --configuration runtimeClasspath
./gradlew dependencyInsight --dependency jackson-core --configuration runtimeClasspath
./gradlew buildEnvironment
./gradlew javaToolchains
```

## Multi-module layout

- Maven reactor: root aggregator plus modules; `-pl :service -am` builds a module and its dependencies; `-T 1C` parallelizes.
- Gradle: `settings.gradle(.kts)` `include(...)`; project dependencies (`implementation(project(":core"))`); composite builds (`includeBuild`) for independent repositories.
- Keep the dependency direction acyclic and explicit. A shared `platform`/BOM module is a good place for version alignment.

## Repositories and supply chain

- Prefer HTTPS and a controlled mirror/proxy. A repository added casually to a POM or `settings.gradle` is a supply-chain input.
- Pin plugin versions and wrapper distributions; verify checksums where supported.
- Do not resolve SNAPSHOTs or dynamic versions in a release build.
- Treat credentials in `settings.xml` or `gradle.properties` as secrets: never commit them, use environment variables or a credential store.

## Reproducible builds

- Pin the JDK/toolchain, the build tool wrapper, all plugins and all dependency versions.
- Use a lockfile or a complete `dependencyManagement`.
- Maven: set `project.build.outputTimestamp` (a fixed ISO-8601 value or the source-date epoch) so archive entries are stable.
- Gradle: configure archive tasks with reproducible file order and no preserved timestamps:

```kotlin
tasks.withType<AbstractArchiveTask>().configureEach {
    isPreserveFileTimestamps = false
    isReproducibleFileOrder = true
}
```

- Build twice from clean and compare checksums. If they differ, identify the non-deterministic input rather than declaring it impossible.
