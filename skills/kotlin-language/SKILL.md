---
name: kotlin-language
description: "Use when Kotlin's type system or idiom is the question: nullable and platform types, sealed or data class design, extension functions and DSLs, delegation, generics and variance, inline and reified functions, context receivers versus context parameters, or Java interop annotations. Explains the guarantee, the version gate and the tradeoff, and verifies against the project's Kotlin version and target."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kotlin
  category: languages
  kind: capability
---

# Kotlin language

## Purpose and activation

Produce a Kotlin type or idiom decision that is correct for the installed compiler, explicit about nullability and variance, and interoperable with Java where the boundary exists. Kotlin's concise syntax hides real semantic choices: an extension is not a virtual method, a `data class` is not a value object, a `fun interface` is not a `sealed` hierarchy, and a platform type is not non-null.

Activate when:

- a `NullPointerException` comes from Java code, a `lateinit` property or a `!!`;
- a sealed hierarchy, `data class`, value class or enum should replace a pile of constants;
- an extension function is shadowed, a DSL is being designed, or a builder reads ambiguously;
- generics, `out`/`in` variance or a star projection do not compile or are over-constrained;
- delegation (`by`) is proposed for properties or interfaces;
- an `inline`/`reified` function is needed, or a public inline function leaks implementation details;
- context receivers or context parameters are mentioned and the Kotlin version is unclear;
- Java annotations (`@JvmStatic`, `@JvmOverloads`, `@JvmField`, `@Throws`) or platform types must cross a boundary.

## When not to use

- **Scope, job, dispatcher, Flow or cancellation:** use `kotlin-coroutines`.
- **Gradle, source sets, lint, tests or compiler flags:** use `kotlin-tooling`.
- **JVM internals or Java-only language questions:** use `java-jvm` or `java-language`.
- **Android resources, lifecycle or UI:** use the `android*` family.
- **Spring wiring and web layers:** use the `spring-boot*` family.
- **General API or domain modelling independent of Kotlin:** use `software-engineering` or `api-design-rest`.
- **A broad architecture decision:** start at `kotlin`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Kotlin version | Plugin or `kotlin.version`; `languageVersion`/`apiVersion`; `freeCompilerArgs`. |
| Compiler | K2 (default since 2.0.0) versus a legacy setting; any experimental opt-ins. |
| Target | JVM, Android, Native, JS, Wasm or `commonMain`; available stdlib APIs differ. |
| Interop surface | Java sources, JSpecify/JSR-305/JetBrains annotations, Lombok, Kotlin callers of Java libraries. |
| Style | Existing sealed hierarchies, extension conventions, DSL markers, `@DslMarker`, delegation patterns. |
| Tests | Where behaviour tests live and which assertions are available (`kotlin.test`, JUnit). |

At authoring time (2026-12-08) Kotlin 2.5.0 is the latest stable release; 2.4.21 is the latest 2.4 line. Context parameters replace the older experimental context receivers; both are evolving and version-gated. Confirm the feature in the installed version before recommending it.

## Workflow

1. **State the guarantee you need.** "Cannot be constructed in an invalid state", "exhaustive over these cases", "callable from Java without a companion object", "zero allocation on this hot path".
2. **Read the existing types.** Changing a public type affects call sites, serialization, equality and Java consumers.
3. **Choose the smallest construct.**
   - Nullability and smart casts before a wrapper.
   - `sealed` for a closed set of cases; `enum` when instances are singletons; `data class` for structural value; `value class` for a single-field domain type (with its boxing caveats).
   - A member over an extension when polymorphism is required; an extension for a non-invasive utility.
   - A plain function over a DSL until the DSL removes real repetition.
   - `inline` only for lambdas that must not allocate or for `reified` types.
4. **Check variance and visibility.** Declaration-site `out`/`in` where it is a property of the type; use-site projection otherwise. Keep public API minimal.
5. **Gate version-dependent features.** Context receivers/parameters, `data object`, `value class`, `sealed interface`, `enum.entries`, `buildList`/`buildMap` and other stdlib APIs depend on the version and target.
6. **Verify.** Compile all affected targets, run tests, and check the Java-visible signature with `javap` when interop matters.
7. **Report.** State the version, the construct chosen, the alternative rejected and why, and what was not tested (for example, JS/Native parity).

### Decision table

| Need | Prefer | Avoid |
|---|---|---|
| Optional value | `T?` with `?.`, `?:`, smart cast | `!!`, sentinel strings |
| Closed set of cases | `sealed interface` + `when` | magic constants, open hierarchy |
| Structural value | `data class` | manual `equals`/`hashCode` |
| Single-field domain type | `value class` (check boxing) | raw `String`/`Long` everywhere |
| Add behaviour without inheritance | Extension function | Utility class of statics |
| Delegate property | `by lazy`, `by observable`, `by map` | hand-written getter with the same logic |
| Generic container of producers | `out T` at the declaration | use-site `out` at every call |
| Macro-like helper | `inline` + `reified` | reflection |
| Implicit dependencies | Constructor parameters | context receivers as a default |

### Version-gated features

Confirm each feature in the installed Kotlin version and target before recommending it.

| Feature | Gate to check |
|---|---|
| K2 compiler | Default since Kotlin 2.0.0; a project may still set legacy language options |
| Context receivers | Experimental, older form; the prototype appeared in 1.6.20 |
| Context parameters | Experimental, current form that replaces context receivers |
| Sealed interfaces, `data object`, `value class` | Language version and target support |
| Stdlib builders and `enum.entries` | Standard library version, not only the language version |
| Explicit backing fields | Language version; not available on every older compiler |

When a gate fails, fall back to a portable construct (an interface plus a private constructor, a regular class, constructor injection) and say which feature was unavailable.

## Correctness, security and operations

- **Nullability:** `!!` is a claim the compiler cannot check; every `!!` is a potential `NPE`. Prefer `requireNotNull(x) { "why" }` or explicit handling. Platform types (`T!`) from Java carry no guarantee; add annotations at the boundary.
- **Data classes:** `equals`/`hashCode` use the primary constructor properties; a mutable `var` in a `data class` used as a map key is a bug. `copy()` is shallow. `data class` is not a substitute for an invariant.
- **Sealed types:** `when` over a sealed hierarchy is exhaustive without `else`; adding a subtype breaks callers at compile time, which is the point. Keep subtypes in the same package/module where the version requires it.
- **Extensions are static:** they do not override members and are resolved by the declared static type, not the runtime type. An extension on a nullable receiver can handle `null` inside.
- **Delegation:** `by lazy` has a thread-safety mode (`LazyThreadSafetyMode`); the default is synchronised. Delegated interfaces forward every member, including ones you meant to override.
- **Variance:** Kotlin is declaration-site by default; `MutableList<T>` is invariant, `List<T>` is covariant (`out`). Arrays are invariant unlike Java. Star projection is read-only (`out Any?`).
- **Inline functions:** they expose the body to callers and cannot access private members unless `@PublishedApi internal`; a large public inline function increases binary size and is hard to change later. Rethink `crossinline`/`noinline` before adding them.
- **Context receivers/parameters:** experimental. Context receivers are the older form; context parameters are the current direction. Both need opt-in and can change between versions. Prefer constructor injection unless the DSL genuinely benefits.
- **Java interop:** `@JvmStatic`, `@JvmField`, `@JvmOverloads`, `@JvmName`, `@Throws` and `@JvmSuppressWildcards` change the generated signature. Verify with `javap`, not by assumption. Kotlin does not check Java declared exceptions; catching them is a choice.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `!!` turns into `NPE` | Stack trace at the assertion | Replace with explicit check; annotate the Java source |
| Extension never called | Member with the same name wins | Rename, or call the extension as a static-like function explicitly |
| Smart cast rejected | `var` changed or a getter used | Copy to a local `val`; use a stable property |
| `data class` equality surprise | Mutable property in `equals` | Use an immutable key or a custom equality |
| `when` not exhaustive | Compiler error after adding a subtype | Handle the new case; do not add `else` to silence it |
| Variance compile error | `MutableList` used where `List` expected, or vice versa | Change the declaration or add a projection |
| Inline visibility error | Public inline accesses private member | `@PublishedApi internal`, or remove `inline` |
| Context feature unavailable | Compiler error or opt-in warning | Check version; fall back to constructor parameters |
| Java sees `Foo?...` oddly | Platform type or wildcard mismatch | Add `@JvmSuppressWildcards`/`@JvmName`; verify with `javap` |
| Lombok/JSpecify mismatch | Nullability warning across the boundary | Coordinate annotations; prefer JSpecify where supported |

## Verification and completion criteria

```bash
./gradlew build
./gradlew test
./gradlew :module:compileKotlinMetadata   # multiplatform common code
javap -classpath build/classes/kotlin/main com.example.MyClass   # Java-visible signature
```

Complete when:

- the Kotlin version, target and compiler mode are recorded;
- the chosen construct is justified against at least one alternative;
- nullability is explicit at every boundary touched;
- variance and public API changes are compiled from Java and Kotlin call sites;
- version-gated features are confirmed against the installed version;
- tests pass on every affected target, or the untested target is named;
- no unrun check is reported as passed.

## Related first-party skills

- `kotlin` — family entry point for a mixed task.
- `kotlin-coroutines` — `suspend`, `Flow` and inline suspend lambdas in concurrent code.
- `kotlin-tooling` — compiler options, `-X` flags and language version configuration.
- `java`, `java-language`, `java-jvm` — Java side of the interop boundary and JVM behaviour.
- `android-platform`, `android-architecture` — Android-specific language constraints.
- `software-engineering` — design and review discipline independent of Kotlin.

## External recommendations

None. No external-skills catalog entry applies. The Kotlin language documentation and specification are authoritative.

## Sources

- Kotlin documentation, *Null safety* (checked 2026-12-08): https://kotlinlang.org/docs/null-safety.html
- Kotlin documentation, *Calling Java from Kotlin* (checked 2026-12-08; platform types, nullability annotations, mapped types): https://kotlinlang.org/docs/java-interop.html
- Kotlin documentation, *Context parameters* (checked 2026-12-08; replaces context receivers, experimental): https://kotlinlang.org/docs/context-parameters.html
- Kotlin documentation, *Kotlin release process* (checked 2026-12-08; 2.5.0 latest stable): https://kotlinlang.org/docs/releases.html
- Kotlin documentation, *Configure a Gradle project* (checked 2026-12-08; compiler and target configuration): https://kotlinlang.org/docs/gradle-configure-project.html

## Reference map

| File | Load when |
|---|---|
| [Type system](references/type-system.md) | Nullability, sealed/data/value classes, generics and variance |
| [Idioms and DSLs](references/idioms.md) | Extensions, delegation, inline functions, DSL design and context features |
| [Java interop](references/java-interop.md) | Platform types, JVM annotations and mixed Java/Kotlin modules |
| [Sources](references/sources.md) | Checking a version gate or the page behind a claim |
