---
name: java-language
description: "Use when the question is about Java source semantics: designing with records and sealed types, exhaustiveness and pattern matching, generics and wildcards (and their erasure), var inference, checked versus unchecked exceptions, collections and streams, virtual threads, structured concurrency, ScopedValue, or JPMS module declarations. Covers the Java SE 8 through 27 feature set and gates advice on the project's effective language level."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: java
  category: languages
  kind: capability
---

# Java language

## Purpose and activation

Use this capability for decisions that live in Java source: choosing a data carrier, making a hierarchy exhaustive, fixing a generic signature, handling an exception correctly, or moving blocking work onto virtual threads. It covers the modern language surface while respecting older effective levels, because many projects compile with `--release 11`, 17 or 21 even when they build on a newer JDK.

The outcome is a small, idiomatic change with a compile-time justification: the type expresses the invariant, the pattern match is exhaustive, the generic bounds are honest, the exception path is complete, and the concurrency model matches the work. Every feature recommendation names the release that made it final.

Activate when:

- a domain type should be a record, a sealed interface, an enum or a plain class;
- a `switch` or `instanceof` chain needs patterns, exhaustiveness or guards;
- a generic API is over- or under-constrained, or a wildcard is guessed rather than derived;
- `var` makes code clearer or hides a type that matters;
- exception handling is wrong: swallowed interrupts, caught `Throwable`, checked exceptions leaking through layers;
- blocking I/O work should use virtual threads, or a structured-concurrency / `ScopedValue` design is being considered;
- `module-info.java`, `--add-opens` or a classpath-to-module-path migration is in scope.

## When not to use

- **Heap, GC, JIT, JFR, thread dumps or container flags:** use `java-jvm`.
- **Maven/Gradle, dependencies, toolchains, test frameworks or packaging:** use `java-tooling`.
- **Which JDK or LTS line to target:** use `java` for the discovery and support decision.
- **Spring Boot wiring, web, data or security:** use `spring-boot-*`; this capability shapes the Java, not the framework.
- **Kotlin or Scala source:** use `kotlin-language` or the matching language skill.
- **SQL, schema or transaction design:** use `database-*`.
- **General API contract or architecture design:** use `api-design-*` or `software-architecture`.
- **A broad refactor or review:** use `software-engineering-refactoring` or `software-engineering-code-review`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Effective level | `maven.compiler.release`, `<release>`, `<source>/<target>`, Gradle `options.release`, `java.toolchain.languageVersion`, `sourceCompatibility`; `javac --version`; the JDK in CI. |
| Language profile | Is `--enable-preview` enabled? Is the code style records-first, pre-records, or mixed? Are text blocks, switch expressions and patterns already used? |
| Dependencies | Guava, Jackson, Lombok, Vavr, Kotlin stdlib interop - they change the idiomatic choice for collections and data carriers. |
| Concurrency model | Servlet/thread-per-request, reactive, `CompletableFuture`, `ExecutorService`, virtual threads, Spring `@Async`, framework-managed executors. |
| Module posture | `module-info.java` present? Classpath only? Automatic modules? `--add-opens`/`--add-exports` in launch scripts? |
| Compatibility | Android, GraalVM native image, or an older container/runtime that may lag a language feature. |
| Acceptance | The concrete test or compiler invariant: an exhaustive switch, a sealed hierarchy with no default, a race-free test, a clean `javac -Xlint:all`. |

At authoring time (2026-12-08) the latest JDK is 27 and the latest LTS is 25, but language features are gated by the *effective* level, not the installed JDK. Confirm the level before suggesting any modern construct.

## Workflow

1. **Establish the effective language level.** Read the build configuration; do not infer it from `java -version`.
2. **Model the data first.** Ask what the value is: a transparent tuple (record), a closed alternative set (sealed interface or enum), or an object with behaviour and invariants (class).
3. **Make illegal states unrepresentable.** Prefer a constructor that validates, a sealed hierarchy instead of a string "kind", and an enum instead of magic constants.
4. **Use patterns for dispatch.** A `switch` over a sealed type should be exhaustive without `default`; add a guard (`when`) only when the pattern alone cannot express the condition.
5. **Check generics at the boundary.** Use `? extends T` for producers and `? super T` for consumers; avoid raw types; keep type parameters on methods when they improve the call site.
6. **Handle exceptions at the right layer.** Catch what can be handled, translate at boundaries, restore interrupts, and never leave a resource to GC.
7. **Choose the concurrency model by the work.** Virtual threads for blocking I/O with high concurrency; bounded platform pools for CPU-bound work; structured concurrency only where its preview status is acceptable.
8. **Compile and test.** Use `-Xlint:all`, run the unit tests, and prove the specific invariant (exhaustiveness, no unchecked warning, race test).

### Data-carrier selection

| Need | Prefer | Avoid |
|---|---|---|
| Transparent immutable tuple with generated `equals`/`hashCode`/`toString` | `record` | A class with boilerplate getters |
| Closed set of alternatives, each carrying different data | `sealed interface` + records | A class with a `String kind` and nullable fields |
| Fixed named constants with no payload | `enum` | `static final int` constants |
| Identity, mutable state or lifecycle behaviour | A class | A record used as a mutable bean |
| A compile-time-checked union with exhaustive dispatch | Sealed hierarchy + `switch` pattern | `instanceof` chains ending in `else` |
| Optional return value | `Optional` at API boundaries | `Optional` fields, parameters or collection elements |

## Correctness, security and operations

- **Records are shallowly immutable.** The generated accessors return the component references; a `List` or array component is still mutable. Defensively copy in a compact constructor when that matters. Records cannot extend a class, but they can implement interfaces and be local or nested.
- **Sealed hierarchies are only as closed as their permits clause.** Every direct subtype must be `final`, `sealed` or `non-sealed`. Exhaustiveness in `switch` relies on that closure; adding a subtype is a compile error at the switch, which is the point.
- **Pattern order matters.** `switch` checks cases top-down; use guards for conditions, and keep the most specific type first. A `default` over a sealed type can hide a new subtype - omit it when exhaustiveness is desired.
- **Generics are erased.** No runtime `instanceof List<String>`, no generic array creation, no overloading on type parameters alone. `List<String>` and `List<Integer>` share one class at runtime. Heap pollution is possible through raw types and varargs; annotate with `@SafeVarargs` only when the method truly is safe.
- **Wildcards follow PECS.** Producer `extends`, consumer `super`. A method that only reads can accept `Collection<? extends T>`; one that only writes can accept `Collection<? super T>`.
- **`var` is a readability tool, not a type system.** It is local-only, requires an initializer, and preserves static typing. Do not use it when the initializer hides the type a reader needs (`var result = service.call()`).
- **Checked exceptions are part of the contract.** Do not wrap them in `RuntimeException` merely to avoid `throws`; do translate at a boundary with the cause attached. Never swallow `InterruptedException`: either rethrow or call `Thread.currentThread().interrupt()`.
- **Try-with-resources closes in reverse order.** Resources must implement `AutoCloseable`; a suppressed exception is attached to the primary one. Do not return a resource from inside the block.
- **Virtual threads help blocking I/O, not CPU work.** They are daemon threads, are cheap to create, and should not be pooled. Use `Executors.newVirtualThreadPerTaskExecutor()`; bound concurrency with a `Semaphore` when the downstream resource is limited. On JDK 21-23, `synchronized` can pin a virtual thread to its carrier; JDK 24+ removes that particular pinning (JEP 491). Verify on the target JDK.
- **Structured concurrency is still a preview API through JDK 27.** `StructuredTaskScope` has changed shape across previews; do not present a preview snippet as stable. `ScopedValue` became final in JDK 25 and is the bounded-lifetime alternative to `ThreadLocal`.
- **The module system is a strong-encapsulation contract.** `requires`, `exports`, `opens`, `uses` and `provides` decide readability and reflection. `--add-opens`/`--add-exports` are compatibility escapes; record and retire them. Automatic modules derive their name from the jar.
- **Collections and streams have version gates.** `List.of`/`Map.of` are Java 9; sequenced collections (`getFirst`, `getLast`, `reversed`) are Java 21. Prefer immutable factories for constants and `stream().toList()` (16) for collected results. Never mutate an unmodifiable factory collection.
- **Text blocks (15) and switch expressions (14) are final.** Arrow cases do not fall through; `yield` returns a value from a block.
- **Preview features require `--enable-preview` at compile and run time** and are locked to one JDK. Primitive patterns are still preview in JDK 27. Never recommend a preview for production without naming the exact JDK and the risk.

Version-dependent advice: records (16), sealed classes (17), record patterns and switch patterns (21), unnamed patterns `_` (22), virtual threads (21), `ScopedValue` (25), module import declarations (25), compact source files (25), flexible constructor bodies (25), primitive patterns (preview 23-27) and structured concurrency (preview 21-27) all depend on the effective level. Confirm it first.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Modern syntax below the effective level | `javac: invalid source release` or pattern syntax errors | Check the build-level release; either raise it deliberately or rewrite with the older construct |
| Non-exhaustive switch over a sealed type | Compiler error after adding a subtype | That is the invariant working; handle the new case instead of adding a `default` |
| `ClassCastException` from a raw type | Unchecked warning ignored | Remove the raw type, fix the cast, add `-Xlint:unchecked` |
| Heap pollution | `@SafeVarargs` on an unsafe method, or a raw collection | Fix the generic signature; do not suppress the warning |
| Swallowed interrupt | Thread will not stop; `InterruptedException` caught and ignored | Restore the flag or rethrow |
| Leaked resource | File/socket exhaustion | Try-with-resources; check `close()` failure via suppressed exceptions |
| Mutable record component | Caller mutates the list returned by an accessor | Defensive copy in the compact constructor and accessor |
| Virtual-thread pinning | Carrier blocked; low throughput with `synchronized` on JDK 21-23 | Replace with `ReentrantLock` or upgrade to a JDK with JEP 491 |
| Pooled virtual threads | Semaphore-like starvation, thread-local reuse | Use a new virtual thread per task; bound the scarce resource, not the threads |
| Preview API in production | `--enable-preview` in the launch script | Pin the JDK, document the risk, or replace with a final API |
| Reflection blocked by modules | `InaccessibleObjectException` | Open the package deliberately with `opens` or a scoped `--add-opens`, not a blanket one |

When a JDK, compiler level or dependency is unavailable, stop and report the blocker with the exact `javac` command. Never claim a test or compile passed when it was not run.

## Verification and completion criteria

```bash
javac --version
mvn -q -DskipTests compile       # or ./mvnw ...
./gradlew compileJava           # Gradle
javac -Xlint:all -d /tmp/out $(find src/main/java -name '*.java')
mvn test                        # or ./gradlew test
java --enable-preview ...       # only for a preview experiment, never a production claim
```

Complete when:

- the effective language level and whether preview is enabled are recorded;
- the design choice (record, sealed hierarchy, enum, class) is justified by the invariant it encodes;
- generics compile without unchecked warnings, or each suppression is justified;
- exception paths restore interrupts and close resources;
- the concurrency model matches the workload, and any preview API is labelled as such;
- the tests that prove the invariant pass, or their failure is reported;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

- `java` - family entry when the task spans language, runtime and build.
- `java-jvm` - when the symptom is runtime memory, GC, JIT or thread behaviour rather than source semantics.
- `java-tooling` - when the effective language level, compiler plugin or test runner is the real lever.
- `spring-boot-*` - framework integration around Java types and executors.
- `kotlin-language` - when mixed Java/Kotlin interop affects nullability or generics.
- `database-*` - when JDBC/JPA types and transactions dominate.
- `testing`, `testing-unit` - test design beyond the JUnit mechanics.
- `security`, `security-secure-design` - deserialization, reflection and untrusted input.
- `software-engineering-code-review`, `software-engineering-refactoring` - review and change discipline.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to the Java language. The Java Language Specification and the Java SE API documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Java SE 27 Language Changes Summary: feature-to-release table (records 16, sealed 17, patterns 21, module imports 25, compact source files 25, flexible constructor bodies 25) and preview status. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/27/language/java-language-changes-summary.html
- JDK 25 JEP list: scoped values (JEP 506), module import declarations (JEP 511), compact source files (JEP 512), flexible constructor bodies (JEP 513), structured concurrency fifth preview (JEP 505). Accessed 2026-12-08. https://openjdk.org/projects/jdk/25/
- JDK 27 JEP list: structured concurrency seventh preview (JEP 533), primitive patterns fifth preview (JEP 532). Accessed 2026-12-08. https://openjdk.org/projects/jdk/27/
- Oracle Java SE support roadmap: JDK 25 LTS, JDK 27 non-LTS, JDK 29 next LTS. Accessed 2026-12-08. https://www.oracle.com/java/technologies/java-se-support-roadmap.html

## Reference map

| File | Load when |
|---|---|
| [Language model](references/language-model.md) | Choosing data carriers, patterns, generics, `var`, exceptions or module structure |
| [Concurrency](references/concurrency.md) | Deciding between platform threads, virtual threads, structured concurrency and `ScopedValue` |
| [Failure modes and recovery](references/failure-modes.md) | Diagnosing compile-level mismatches, erasure bugs, exception mistakes and concurrency traps |
| [Sources](references/sources.md) | Checking which release introduced a feature or which page supports a claim |
