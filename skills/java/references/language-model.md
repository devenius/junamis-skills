# Language and runtime routing

Use this reference to split a mixed Java problem into the three family capabilities and to keep a language guarantee separate from a runtime or build assumption.

## The three children

| Child | Owns | Typical evidence |
|---|---|---|
| `java-language` | Source semantics: records, sealed types, patterns, generics/erasure, `var`, exceptions, collections/streams, virtual threads and structured concurrency, `ScopedValue`, JPMS declarations | Compiler output, unit tests, `-Xlint` warnings, API shape |
| `java-jvm` | Runtime: class loading, heap/metaspace/stacks, GC, JIT, JFR, thread dumps, heap dumps, container awareness | `jcmd`, GC logs, JFR recordings, dumps, flags |
| `java-tooling` | Build and delivery: Maven/Gradle, dependencies, toolchains, JUnit/Testcontainers, `jlink`/`jpackage`, AOT, reproducibility | Wrapper versions, dependency trees, build output, artifact |

The family entry `java` stays active only while the task is genuinely mixed or the technology is not yet identified. Once one child explains the evidence, load that child and drop the rest.

## Routing examples

- "The service throws `OutOfMemoryError` after a deploy." Start in `java-jvm`: heap histogram and dump, metaspace, container limit. If the cause is a cache keyed by a mutable record, the fix may then belong to `java-language`.
- "A teammate added a sealed interface and the switch no longer compiles." `java-language`: exhaustiveness is the intended behaviour.
- "CI fails with `NoSuchMethodError` but the IDE is fine." `java-tooling`: dependency tree and `--release` first, then `java-language` if the code uses a newer API.
- "Virtual threads made throughput worse." `java-language` for pinning and pooling mistakes; `java-jvm` if carrier or scheduler evidence is needed.
- "The jar starts locally but not in the container." `java-jvm` for the container/flag side; `java-tooling` for the artifact and runtime image.
- "Should we upgrade from 21 to 25?" `java` for support policy, then `java-tooling` for the build and `java-language`/`java-jvm` for behaviour changes.

## Separation rules

1. **Language guarantee vs. runtime observation.** "`switch` is exhaustive" is a compile-time guarantee. "No GC pause over 200 ms" is a runtime measurement. Do not support one with the other.
2. **Build configuration vs. runtime flag.** A GC flag can come from the build (`argLine`, `jvmArgs`), the launch script or `JAVA_TOOL_OPTIONS`. Locate the source before changing it.
3. **Framework vs. Java.** Spring Boot's executor, transaction or proxy behaviour belongs to `spring-boot-*`; the Java type or thread model behind it belongs here.
4. **One change at a time.** A language fix, a JVM flag and a build change in one diff cannot be attributed. Split them.

## Cross-domain hand-offs

- `spring-boot*` for framework behaviour, configuration and actuator.
- `kotlin*` when Kotlin source or Kotlin Gradle configuration is involved.
- `database*` for schema, query and transaction decisions.
- `testing*` for test strategy and topology beyond JUnit mechanics.
- `security*` for threat modelling, secrets and supply chain.
- `devops*`, `docker`, `kubernetes` for pipeline, image and rollout.
- `software-engineering*` for general review, refactoring and debugging discipline.
- `reliability-*` during an incident.

Name the hand-off and the boundary in the answer. Do not silently absorb another skill's responsibility.
