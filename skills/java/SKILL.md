---
name: java
description: "Use when a Java task is broad or mixed: choosing a JDK and language level, deciding between language design, JVM/runtime behaviour and build/tooling work, or when the failure class is unclear across a Maven or Gradle project. Family entry point that discovers the JDK vendor and version, language level, build tool and runtime flags, applies cross-cutting Java rules, and routes to java-language, java-jvm or java-tooling without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: java
  category: languages
  kind: language
---

# Java

## Purpose and activation

Use this family to build and review JVM applications whose behaviour can be reproduced from the JDK, the build file and the runtime flags. It owns the connections that are usually learned separately: the language model (records, sealed types, patterns, generics, exceptions, virtual threads), the runtime (class loading, memory, GC, JIT, JFR) and the toolchain (Maven/Gradle, toolchains, tests, packaging).

The outcome is a scoped decision or change that names the JDK vendor and version, the language level, the build tool and the runtime configuration, selects the matching capability, and is verified with the project's own commands. Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task names Java but not a specific concern ("review this Java service", "make this idiomatic Java");
- several concerns interact - a `OutOfMemoryError` caused by a cache in a Spring bean that is also built with the wrong `--release` level;
- a new application, module or `module-info.java` boundary must be chosen;
- the same symptom could be language, JVM or build (tests pass in the IDE but fail in CI, or a jar runs locally but not in a container);
- a review must separate a language guarantee from a runtime or deployment assumption.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the whole family.

## When not to use

- **Records, sealed types, pattern matching, generics, `var`, exceptions, virtual threads, structured concurrency or JPMS basics:** use `java-language`.
- **Class loading, heap/metaspace, GC choice and tuning, JIT, JFR, thread dumps, heap dumps or container awareness:** use `java-jvm`.
- **Maven/Gradle, dependency management, toolchains, JUnit, Testcontainers, `jlink`/`jpackage` or AOT:** use `java-tooling`.
- **Spring Boot application structure, configuration, web, data or security:** use `spring-boot` or `spring-boot-*`.
- **Kotlin source, coroutines or Kotlin Gradle setup:** use `kotlin`, `kotlin-language`, `kotlin-coroutines` or `kotlin-tooling`.
- **Schema, query plans, transactions or migrations:** use `database` or `database-*`; this family only shapes the Java side of data access.
- **Container orchestration, pipelines or rollout:** use `devops-*`, `docker` or `kubernetes`.
- **A general refactor, review or dependency policy decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| JDK | `java -version`, `javac -version`, `JAVA_HOME`, `java -XshowSettings:properties -version` (vendor, `java.version`, `java.vm.name`, `java.vendor`), and the JDK used by the build and by the container separately. |
| Release type | Major version and whether it is an LTS line. Do not infer support from the major number alone; the vendor decides. |
| Language level | `maven.compiler.release`, `<release>` or `<source>/<target>`, Gradle `options.release`, `java.toolchain.languageVersion`, `sourceCompatibility`. The effective level can be lower than the JDK. |
| Build tool | `mvn -version` or `./mvnw -version`; `gradle -version` or `./gradlew -version`; wrapper files; `pom.xml` versus `build.gradle(.kts)` and `settings.gradle(.kts)`. |
| Dependencies | Direct and managed versions, BOM imports, dependency locks, repositories, and the resolved tree (`mvn dependency:tree`, `./gradlew dependencies`). |
| Runtime flags | `JAVA_TOOL_OPTIONS`, `JDK_JAVA_OPTIONS`, `_JAVA_OPTIONS`, `MAVEN_OPTS`, `GRADLE_OPTS`, the container entrypoint, `-Xms/-Xmx`, `-XX:MaxRAMPercentage`, GC flags, `--enable-preview`, `--add-opens`, `--add-exports`. |
| Modules | `module-info.java`, automatic modules, classpath versus module path, and any `--add-opens` that reveals a classpath assumption. |
| Artifact | Jar, shaded/uber jar, WAR, `jlink` runtime image, `jpackage` installer, native image or AOT cache; target OS/architecture and container base. |
| Acceptance | The observable guarantee: a failing test, a reproducible build, a GC/heap comparison, a startup-time measurement, an artifact that starts in the target image. |

At authoring time (2026-12-08) JDK 27 is the latest feature release (GA 2026-09-15, non-LTS) and JDK 25 is the latest LTS (GA 2025-09-16). JDK 21, 17, 11 and 8 remain LTS lines in wide use, and JDK 29 is the next planned LTS (2027-09). Feature releases ship every six months (March and September) and LTS lines every two years. Do not assume any of them is installed.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed. "The service must start under a 512 MiB container limit without OOM-kill" is an outcome.
2. **Discover the JDK, level and build tool.** Complete the table. Capture a baseline build and test with the project's own commands before editing.
3. **Classify the failure.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Java.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, runtime and build changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's build and tests with the recorded JDK, start the real artifact under the real flags, and collect JFR or heap evidence only when the question is runtime behaviour.
7. **Report.** State the JDK and build facts, the failure class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | A type or pattern design is unclear; generics are over- or under-used; concurrency code is wrong or leaks; an exception is swallowed | `java-language` | Simpler representation, sealed hierarchy, correct executor, regression test |
| JVM/runtime | Heap grows; GC pauses dominate; startup is slow; metaspace or class loading grows; a container is OOM-killed | `java-jvm` | GC/heap evidence, thread dump, JFR recording, flag change with a measurement |
| Build/tooling | Local build passes but CI fails; dependency conflict; wrong JDK; tests need containers; packaging is not reproducible | `java-tooling` | Reproducible build, toolchain pin, dependency resolution, test topology |
| Framework | Spring wiring, configuration, web, data or security dominates | `spring-boot` / `spring-boot-*` | Delegate the framework decision; keep the JVM seam thin |
| Data access | Query shape, transaction boundary or migration is the cause | `database-*` | Delegate the data decision |
| General engineering | The defect is process, review or refactoring discipline | `software-engineering` | Hand off; do not invent a Java-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security, performance and operations

- **The language level is a contract.** `--release N` controls both the bytecode version and the visible API; `source`/`target` alone can compile against newer APIs and fail at runtime on the older JDK. Prefer the toolchain plus `--release` when they differ.
- **LTS is a support decision, not a language decision.** The same language features may exist on several lines. Pin the vendor and update stream deliberately; a non-LTS release is a short-lived choice.
- **The JDK vendor matters.** Oracle JDK, Eclipse Temurin, Amazon Corretto, Azul, Microsoft, Red Hat and others ship the same specification with different support windows and licences. Record the distribution, not just "Java 21".
- **Preview features are not production features.** `--enable-preview` is tied to a specific JDK and must be passed at compile and run time; the API may change or disappear. State the exact version when a preview is involved.
- **Match the executor to the work.** Virtual threads help I/O-bound blocking work; CPU-bound work still needs bounded platform-thread pools. A virtual thread can pin its carrier in some situations; verify on the target JDK instead of assuming.
- **Exceptions carry meaning.** Do not swallow `InterruptedException` without restoring the interrupt flag; do not catch `Throwable` to keep going; use try-with-resources for anything `AutoCloseable`.
- **The heap is bounded by the container, not the host.** In a container, the JVM reads cgroup limits, but `-Xmx` or a percentage can still exceed the limit once metaspace, code cache, thread stacks and direct buffers are counted.
- **Verify GC claims with data.** G1 has been the server-class default since JDK 9 and the default in all environments since JDK 27 (JEP 523). ZGC (generational by default since JDK 23) and Shenandoah (generational in JDK 25) trade throughput and footprint for pause time. There is no universally best collector; measure pause, throughput and footprint on the real workload.
- **JPMS is a boundary, not a formality.** `module-info.java` changes what is readable and reflective. `--add-opens` and `--add-exports` are compatibility escapes; record them and plan their removal.
- **Protect untrusted input at the Java seam.** Bound deserialization (prefer records and explicit formats), validate before converting, avoid `ObjectInputStream` on untrusted data, and never log secrets or full tokens.
- **Measure before optimizing.** Use JFR, a benchmark harness with warm-up, or a heap histogram. A documented JVM default is not a measurement of the user's program.

Version-dependent advice: records (16), sealed classes (17), record patterns and pattern matching for `switch` (21), virtual threads (21), `ScopedValue` (25), module import declarations (25), compact source files (25), primitive types in patterns (preview through 27), structured concurrency (preview through 27), compact object headers (opt-in 25, default 27) and G1 as the default everywhere (27) all depend on the exact JDK. Confirm the version before recommending either.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong JDK in CI versus laptop | Build fails on a newer API, or `--release` is missing | Record `java -version` per environment; pin a toolchain; add `--release` |
| Language feature used below its release | `javac` reports "invalid source release" or an unknown pattern | Confirm the effective level; either raise it deliberately or rewrite with the older construct |
| Dependency conflict | `NoSuchMethodError`, `ClassNotFoundException`, duplicate classes on the classpath | Inspect the dependency tree, manage versions with a BOM, exclude the stale artifact |
| Heap growth or OOM-kill | RSS rises, GC overhead rises, the container kills the process | Route to `java-jvm`; take a heap dump and GC log before changing flags |
| Pause-time complaint with no measurement | Team says "GC is slow" without data | Enable JFR or GC logging, compare pause/throughput/footprint, then decide |
| Preview feature in production | `--enable-preview` in the deployment script | Pin the exact JDK, document the risk, or replace with a final feature |
| Works on classpath, fails on module path | `IllegalAccessError`, `InaccessibleObjectException` | Record the `--add-opens`/`--add-exports`; fix the module descriptor or the reflection |
| Tests pass, packaged artifact fails | Missing resource, service file or runtime dependency | Compare `mvn dependency:tree` with the runtime classpath; test the built artifact |
| Broad refactor for a narrow defect | Diff touches unrelated packages and cannot be verified | Bound the change; keep behaviour and verify with a characterization test |
| Unverified performance claim | No baseline, recording or benchmark | Measure first; report `unmeasured` rather than inventing a number |

When a JDK, build tool, dependency mirror or container runtime is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, GC run, profile or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
java -version
javac -version
java -XshowSettings:properties -version
mvn -version            # or ./mvnw -version
gradle -version         # or ./gradlew -version
./gradlew javaToolchains   # Gradle projects with toolchains
mvn verify              # or ./gradlew check
java -XX:+PrintFlagsFinal -version | grep -E 'Use(G1|Z|Shenandoah|Serial|Parallel)GC|MaxHeapSize'
```

Complete when:

- the JDK vendor, version, release type, language level, build tool and runtime flags are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's build and tests pass with the recorded JDK, or failures are reported honestly;
- a runtime claim has JFR, GC-log, heap or thread evidence, and a build claim has the actual artifact;
- the real artifact starts under the target flags and container limit, or the missing environment is named;
- version-gated advice cites the version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them. If a named cross-domain skill is unavailable, apply this family's method and record the gap.

- `java-language` - records, sealed types, pattern matching, generics and erasure, `var`, exceptions, virtual threads, structured concurrency and JPMS basics.
- `java-jvm` - class loading, heap/stack/metaspace, GCs, JIT tiers, JFR, thread dumps, heap analysis and container awareness.
- `java-tooling` - Maven versus Gradle, dependency management, toolchains, JUnit/Testcontainers, `jlink`/`jpackage` and AOT.
- `spring-boot`, `spring-boot-web`, `spring-boot-data`, `spring-boot-security`, `spring-boot-operations`, `spring-boot-architecture` - framework behaviour around a Java service.
- `kotlin`, `kotlin-language`, `kotlin-coroutines`, `kotlin-tooling` - Kotlin sources or Kotlin Gradle configuration.
- `database`, `database-transactions`, `database-performance`, `database-migrations` - schema, query and transaction decisions behind JDBC/JPA.
- `testing`, `testing-unit`, `testing-integration` - test strategy and topology beyond the JVM test framework.
- `security`, `security-secrets`, `security-supply-chain` - threat modelling, secret handling and dependency provenance.
- `devops-*`, `docker`, `kubernetes` - pipeline, image and rollout mechanics.
- `software-engineering`, `software-engineering-code-review` - general change and review discipline.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Java at this time. The Java Language Specification, the JDK documentation and the Maven/Gradle documentation are the authorities; no external skill is required, bundled or silently applied.

## Sources

- Oracle Java SE support roadmap and JDK release list: JDK 27 GA 2026-09-15 (non-LTS), JDK 25 LTS GA 2025-09-16, JDK 21 LTS, JDK 17 LTS, next LTS 29 in 2027. Accessed 2026-12-08. https://www.java.com/releases/ and https://www.oracle.com/java/technologies/java-se-support-roadmap.html
- Java SE 27 Language Changes Summary: records (16), sealed (17), patterns (21), module import declarations (25), compact source files (25). Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/27/language/java-language-changes-summary.html
- JDK 25 JEP list (LTS): scoped values, module imports, compact source files, flexible constructor bodies, compact object headers, AOT improvements. Accessed 2026-12-08. https://openjdk.org/projects/jdk/25/
- JDK 27 JEP list: G1 default in all environments (JEP 523), compact object headers by default (JEP 534), JFR in-process redaction (JEP 536). Accessed 2026-12-08. https://openjdk.org/projects/jdk/27/
- HotSpot Garbage Collection Tuning Guide. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/gctuning/introduction-garbage-collection-tuning.html
- HotSpot Virtual Machine Technology Overview. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/vm/java-virtual-machine-technology-overview.html
- Java SE Monitoring and Management Guide. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/management/overview-java-se-monitoring-and-management.html
- Troubleshooting Guide. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/troubleshoot/general-java-troubleshooting.html

## Reference map

| File | Load when |
|---|---|
| [JDK discovery and release policy](references/jdk-discovery.md) | Identifying the vendor, version, LTS status, language level and runtime flags, or comparing support windows |
| [Language and runtime routing](references/language-model.md) | Classifying a mixed task, choosing among the three children, or separating a language guarantee from a runtime assumption |
| [Failure modes and recovery](references/failure-modes.md) | Diagnosing a build/runtime mismatch, dependency conflict, OOM, or a version-gated feature error |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
