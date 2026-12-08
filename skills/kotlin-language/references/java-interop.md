# Java interop

## Platform types

Java types without nullability annotations are `T!`. Kotlin relaxes null checks on them, so the compiler will not warn, but a `null` still fails at runtime.

```kotlin
val service = javaFactory.create()   // Service!
service.start()                      // compiles; NPE if create() returned null
```

Strategies, in order:

1. Annotate the Java source (JSpecify `@NullMarked`, JetBrains `@Nullable`/`@NotNull`, JSR-305).
2. Declare an explicit Kotlin type at the boundary: `val service: Service? = javaFactory.create()`.
3. Validate once with `requireNotNull` and keep the non-null type inside Kotlin.

Do not spread `!!` through the codebase to silence the boundary.

## Nullability annotations Kotlin understands

- JetBrains (`org.jetbrains.annotations`)
- JSpecify (`org.jspecify.annotations`), strict by default
- Android (`androidx.annotation`, `android.annotation`)
- JSR-305 (`javax.annotation`)
- FindBugs, Eclipse, Lombok, RxJava 3, Vert.x

Compiler options `-Xjsr305=...` and `-Xnullability-annotations=@<package>:<level>` tune the diagnostics. Confirm the option names for the installed version in the compiler reference.

## JVM annotations that change the signature

| Annotation | Effect |
|---|---|
| `@JvmStatic` | Companion/object member becomes a static method |
| `@JvmField` | Property becomes a public field, no getter |
| `@JvmOverloads` | Generates overloads for default parameters |
| `@JvmName` | Renames the generated method or file class |
| `@Throws` | Declares checked exceptions to Java callers |
| `@JvmSuppressWildcards` | Removes wildcards from a generic signature |
| `@JvmInline` | Required for `value class` on the JVM |
| `@Synchronized` | Synchronises the method |

Verify the result rather than trusting the annotation:

```bash
javap -classpath build/classes/kotlin/main -p com.example.MyClass
```

## Calling Java from Kotlin

- Getter/setter pairs become properties; `isX` getters keep their name.
- `void` methods return `Unit`.
- Checked exceptions are not enforced; catch them where they matter.
- `Object` maps to `Any`; `wait`/`notify` require a cast or `java.util.concurrent`.
- SAM conversion works for Java functional interfaces (`Runnable { }`).
- Java `static` members are accessed through the class name, not a Kotlin companion.
- Arrays are mapped (`int[]` → `IntArray`, `String[]` → `Array<String!>!`).
- Raw types become star projections (`List` → `List<*>!`).

## Calling Kotlin from Java

- Top-level functions live in a file class (`FooKt`); rename with `@file:JvmName`.
- Default parameters are not visible to Java unless `@JvmOverloads`.
- Properties become getters/setters; `val` has only a getter.
- Companion objects are accessed via `Companion`, unless `@JvmStatic`/`@JvmField`.
- Sealed hierarchies are ordinary classes from Java; exhaustiveness is not enforced there.
- Suspend functions compile to a state machine with a `Continuation` parameter; call them from a coroutine, not plain Java.
- Inline functions are inlined into Kotlin call sites; Java sees a non-inlinable method only if one is generated.

## Mixed modules

Keep Java and Kotlin in their conventional directories (`src/main/java`, `src/main/kotlin`); Kotlin compiles first on the JVM, then `javac` sees Kotlin output. A `.java` file inside `src/main/kotlin` is not compiled. Circular dependencies between the two languages are a build smell: break the cycle with an interface.

## Checklist

- [ ] Nullability annotated or explicitly handled at every Java boundary.
- [ ] Java-visible signatures inspected with `javap` when changed.
- [ ] Checked exceptions caught where behaviour requires it.
- [ ] Default parameters exposed with `@JvmOverloads` if Java calls them.
- [ ] Lombok/JSpecify versions coordinated.
- [ ] Mixed-source layout correct.
