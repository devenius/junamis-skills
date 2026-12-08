---
name: java-tooling
description: "Use when the Java build or test setup is the problem or the lever: Maven versus Gradle structure, dependency mediation and BOMs, version catalogs and lockfiles, toolchains and JDK switching, JUnit and Testcontainers integration, jlink/jpackage runtime images, AOT caches, or making a build reproducible. Covers Maven 3/4 and Gradle 9 wrappers, and gates commands on the wrapper and JDK actually present."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: java
  category: languages
  kind: capability
---

# Java tooling

## Purpose and activation

Use this capability when the question is how Java is compiled, resolved, tested, packaged or reproduced: a dependency conflict, a JDK mismatch between laptop and CI, a test that needs a container, a jar that will not start, or a build that produces a different artifact on every run.

The outcome is a build you can explain and repeat: the wrapper pins the build tool, the toolchain pins the JDK, dependencies resolve to one version per artifact, tests run in the same environment locally and in CI, the artifact is the intended one, and two clean builds produce identical bytes where the ecosystem supports it. Every command is one the project actually provides.

Activate when:

- a Maven or Gradle build fails only in CI, or resolves a different dependency graph;
- `NoSuchMethodError`, `ClassNotFoundException` or duplicate classes point at the classpath;
- the compiler uses a different JDK than the runtime, or `--release` is missing;
- tests need a database, broker or other service and Testcontainers is being introduced;
- surefire/failsafe or Gradle test tasks are misconfigured, or JUnit 4/5/6 are mixed;
- the deliverable is a runtime image (`jlink`), an installer (`jpackage`), a fat jar or a native/AOT artifact;
- artifact checksums differ between builds, or dynamic versions and SNAPSHOTs make them non-reproducible.

## When not to use

- **Source-level language design, generics, exceptions or virtual threads:** use `java-language`.
- **Heap, GC, JIT, JFR, thread dumps or container-related JVM behaviour:** use `java-jvm`.
- **Choosing the JDK/LTS line or interpreting vendor support:** use `java`.
- **Spring Boot application structure or plugin behaviour beyond the build:** use `spring-boot-*`.
- **Kotlin Gradle configuration or Kotlin compiler settings:** use `kotlin-tooling`.
- **CI pipeline, registry or deployment mechanics:** use `devops-ci-cd` or `devops-deployment`.
- **Dockerfile and image design:** use `docker`; this capability only produces the Java artifact.
- **General dependency policy or supply-chain strategy:** use `software-engineering-dependency-management` or `security-supply-chain`.
- **Database schema and migration content:** use `database-migrations`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Build tool and version | `mvn -version` / `./mvnw -version`; `gradle -version` / `./gradlew -version`; `pom.xml`, `build.gradle(.kts)`, `settings.gradle(.kts)`, `gradle.properties`, `gradle/wrapper/gradle-wrapper.properties`, `.mvn/wrapper/maven-wrapper.properties`. |
| JDK | `java -version`, `javac -version`, `JAVA_HOME`; toolchain declaration; `~/.m2/toolchains.xml`; `./gradlew javaToolchains`. |
| Language level | `<release>`, `maven.compiler.release`, `options.release`, toolchain language version, `sourceCompatibility`/`targetCompatibility`. |
| Dependencies | `dependencyManagement` / `platform()` / BOMs, version catalog (`gradle/libs.versions.toml`), lockfiles, `mvn dependency:tree` or `./gradlew dependencies`, dynamic versions, SNAPSHOTs, repositories and mirrors. |
| Tests | JUnit version(s), vintage engine, surefire/failsafe config, Gradle `useJUnitPlatform()`, `argLine`, Testcontainers dependencies and Docker/Podman availability. |
| Packaging | Jar, shaded jar, Spring Boot repackage, WAR, `jlink` image, `jpackage` installer, native image, AOT cache; target OS/arch. |
| Reproducibility | `project.build.outputTimestamp`, archive timestamp/order settings, pinned plugin versions, wrapper checksum, offline repository availability. |
| Acceptance | The concrete outcome: the same dependency tree in CI, a green `verify`/`check`, the artifact starts, a container-backed test passes, byte-identical rebuilds. |

At authoring time (2026-12-08) the Gradle documentation is version 9.9.3, the JUnit user guide is 6.1.3 (JUnit requires Java 17 or newer at runtime), and the current Testcontainers for Java release is 2.0.5. Maven's site documents both Maven 3 and the Maven 4 line, including Maven 4 BOM packaging. These are ecosystem anchors only: always use the versions the project pins.

## Workflow

1. **Read the wrapper, not the shell.** The project's `./mvnw` or `./gradlew` is the build tool. Record its version and distribution URL before running anything else.
2. **Establish the toolchain.** Which JDK compiles, which runs the tests, which runs the application? They may differ. Prefer one declared toolchain plus `--release` over ambient `JAVA_HOME`.
3. **Resolve the dependency graph once.** Capture the tree or the resolved configuration and look for conflicts, multiple versions, dynamic versions and SNAPSHOTs.
4. **Make the test environment explicit.** Pin the JUnit platform, configure the engine, and treat Testcontainers images as dependencies with tags or digests.
5. **Choose the artifact deliberately.** Thin jar, fat jar, modular runtime image, installer or native/AOT image - each has a different startup, size and support story.
6. **Verify from clean.** `mvn clean verify` or `./gradlew clean check`; then build the actual artifact and start it. Reproducibility means a second clean build, not a warm one.
7. **Report.** State the tool versions, the JDK/toolchain, the dependency decision, the test evidence and what remains unverified.

## Correctness, security and operations

- **The wrapper is the contract.** Commit `mvnw`/`mvnw.cmd` with `.mvn/wrapper`, or `gradlew`/`gradlew.bat` with `gradle/wrapper`. Verify the distribution checksum where the wrapper supports it. Do not rely on a globally installed `mvn` or `gradle`.
- **Maven and Gradle resolve differently.** Maven uses nearest-definition mediation; Gradle uses highest-version conflict resolution by default. The same declarations can produce different graphs. Diagnose in the tool the project uses.
- **`dependencyManagement`/BOM wins over mediation.** Import a BOM rather than copying versions; it keeps a family of artifacts aligned. In Gradle use `platform(...)` or the version catalog.
- **`--release` is stricter than `source`/`target`.** It also limits the visible API to the target version. A toolchain ensures the right JDK; `--release` ensures the right API surface. Use both when they differ.
- **Toolchains are per-machine declarations.** Maven reads `~/.m2/toolchains.xml` (usually with `maven-toolchains-plugin`); Gradle auto-detects installations and can auto-provision with a resolver plugin. CI must have the same JDKs, or the build will silently fall back.
- **Dynamic versions and SNAPSHOTs destroy reproducibility.** Pin versions, use lockfiles (`gradle.lockfile`, or Maven's dependency lock mechanisms), and resolve from a stable repository.
- **Testcontainers needs a container runtime.** Docker or Podman must be reachable, images must be pinned, and the resource-reaper behaviour must be understood in CI. Tests that silently skip when Docker is absent can hide failures - decide explicitly.
- **JUnit 4, 5 and 6 are different platforms.** JUnit 6 uses the Jupiter programming model on the JUnit Platform; the Vintage engine is a temporary bridge. Mixing engines without a reason produces duplicate or missing tests.
- **A fat jar hides version conflicts.** Shading relocates classes for a reason; check the merged `META-INF/services` files and the final dependency list.
- **`jlink` needs a known module set.** Derive it with `jdeps --print-module-deps` or from an explicit modular application, then test the image because it omits everything not requested (including some services).
- **`jpackage` bundles a runtime.** It produces platform-specific installers and must run on the target platform (or use cross-tooling that supports it). It needs a runtime image or a JDK.
- **AOT has two families.** The JDK's own AOT/CDS cache (Project Leyden; class-data sharing and AOT cache options, evolving since JDK 24) and GraalVM Native Image (`native-image`, with reflection/resource configuration) are different tools with different limits. Check the flags supported by the installed JDK with `java -XX:+PrintFlagsFinal -version` rather than assuming.
- **Reproducible archives need explicit settings.** Set a fixed output timestamp (`project.build.outputTimestamp` in Maven), disable preserved file timestamps and enable reproducible file order for Gradle archives, pin plugin versions, and build from a committed lockfile.
- **Build scripts are code and attack surface.** Treat repositories, plugins and wrapper URLs as supply-chain inputs; prefer HTTPS, checksums and a mirror you control.

Version-dependent advice: Maven 4 has a new model and lifecycle behaviour relative to Maven 3; Gradle 9 changed defaults, deprecations and configuration-cache behaviour relative to 7/8; JUnit 6 requires Java 17+ and differs from JUnit 5; Testcontainers 2.x differs from 1.x. Read the project's pinned versions before quoting a behaviour.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Different JDK in CI | `javac` level mismatch, "class file version" errors | Declare a toolchain, align CI, add `--release` |
| Missing `--release` | Compiles on 21 but fails on 17 with `NoSuchMethodError` | Set `release` and rebuild |
| Dependency conflict | Two versions of one artifact, `NoSuchMethodError` | `dependency:tree` / `dependencies`, BOM or constraint, exclude the stale path |
| Duplicate classes | Same class from two jars | Locate both artifacts, remove one, or shade with relocation |
| Testcontainers skipped | Tests pass without Docker | Fail or tag explicitly; never silently skip |
| Wrong JUnit engine | Tests not discovered, or run twice | Align the platform, engine and build-tool integration |
| Fat jar missing service files | `ServiceConfigurationError` | Merge `META-INF/services`, check the shade configuration |
| `jlink` image missing a module | `ClassNotFoundException` at runtime | Add the module or infer with `jdeps`, retest the image |
| AOT cache invalid after a change | JVM ignores or rejects the archive | Regenerate the cache as part of the build; do not commit a stale one |
| Non-reproducible artifact | Different checksums on clean builds | Pin timestamps, ordering, versions, plugins and toolchain |
| Wrapper not used | Local command works, CI uses another version | Call `./mvnw`/`./gradlew` everywhere, including CI |

When a JDK, wrapper distribution, repository or container runtime is unavailable, stop and report the blocker with the exact command. Never claim a build, test or container-backed test passed when it was skipped or not run.

## Verification and completion criteria

```bash
./mvnw -version                 # or mvn -version
./gradlew -version              # or gradle -version
./gradlew javaToolchains
./mvnw -q dependency:tree
./gradlew dependencies --configuration runtimeClasspath
./mvnw clean verify             # or ./mvnw -T 1C clean verify
./gradlew clean check
./mvnw -q package && java -jar target/app.jar
./gradlew build && java -jar build/libs/app.jar
jdeps --print-module-deps --ignore-missing-deps app.jar
```

Complete when:

- the wrapper version and distribution are recorded, and every command used the wrapper;
- the compiling, testing and running JDKs are identified and consistent (or the difference is deliberate);
- the dependency graph has one resolved version per artifact, with no unexplained dynamic version or SNAPSHOT;
- tests run in the same container environment locally and in CI, or the skip is explicit;
- the produced artifact is the intended one and starts;
- a second clean build is compared for reproducibility, or the ecosystem limit is stated;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

- `java` - family entry for JDK choice and routing.
- `java-language` - when the compiler level or language construct is the cause, not the build configuration.
- `java-jvm` - when runtime flags, GC or container limits are set through the build or launch script.
- `kotlin-tooling` - in mixed Java/Kotlin Gradle builds.
- `spring-boot-*` - framework plugin and dependency-management behaviour.
- `testing`, `testing-integration`, `testing-unit` - test strategy beyond the build-tool wiring.
- `security-supply-chain` - repositories, plugin provenance and dependency verification.
- `devops-ci-cd`, `devops-deployment`, `docker` - pipeline and image mechanics around the artifact.
- `software-engineering-dependency-management` - general dependency policy.
- `database-migrations` - migration content behind a Testcontainers test.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Java tooling. The Maven, Gradle, JUnit and Testcontainers documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Apache Maven, Introduction to the Dependency Mechanism (published 2026-12-08): mediation, scopes, `dependencyManagement`, BOM imports, Maven 4 BOM packaging. Accessed 2026-12-08. https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html
- Gradle User Manual, Toolchains for JVM projects (version 9.9.3): toolchain declaration, `--release`, `sourceCompatibility`, auto-detection and provisioning, `javaToolchains`. Accessed 2026-12-08. https://docs.gradle.org/current/userguide/toolchains.html
- JUnit User Guide 6.1.3: JUnit Platform/Jupiter/Vintage, Java 17+ runtime requirement, build-tool support. Accessed 2026-12-08. https://docs.junit.org/current/user-guide/
- Testcontainers for Java 2.0.5: prerequisites (Docker, JUnit 4/5/Spock), core/module artifacts and BOM usage. Accessed 2026-12-08. https://java.testcontainers.org/
- Oracle Java SE support roadmap: JDK 25 LTS, JDK 27 non-LTS. Accessed 2026-12-08. https://www.oracle.com/java/technologies/java-se-support-roadmap.html

## Reference map

| File | Load when |
|---|---|
| [Build tools](references/build-tools.md) | Choosing or debugging Maven versus Gradle, dependency resolution, multi-module builds and wrappers |
| [Toolchains, packaging and AOT](references/toolchains-and-packaging.md) | Switching JDKs, producing `jlink`/`jpackage`/fat-jar artifacts, AOT caches and reproducible builds |
| [Testing](references/testing.md) | Wiring JUnit 4/5/6, surefire/failsafe, Gradle test tasks and Testcontainers |
| [Failure modes and recovery](references/failure-modes.md) | Diagnosing build-only failures, dependency conflicts and packaging errors |
| [Sources](references/sources.md) | Checking which tool version or document supports a claim |
