# Type system

## Nullability

Kotlin distinguishes `T` from `T?` in the type system. The tools, in order of preference:

1. Non-null types and smart casts (`if (x != null)`, `when`, `requireNotNull`).
2. Safe calls and Elvis: `x?.y ?: default`.
3. Safe casts: `as?`.
4. Explicit assertion with a message: `requireNotNull(x) { "x required when ..." }`.
5. `!!` only where an invariant is documented and a crash is the correct outcome.

```kotlin
val name: String? = user?.profile?.name
val display = name ?: "anonymous"

if (name != null) {
    println(name.length)      // smart cast
}
```

Smart casts fail when the compiler cannot prove stability: a mutable `var`, a custom getter, or a property changed by another thread. Copy to a local `val`.

### Platform types

Java declarations arrive as `T!` ("T or T?"). Assigning to `T` inserts a runtime assertion; assigning to `T?` is safe. `T!` is not a guarantee that the value is non-null.

```kotlin
val item = javaList[0]      // platform type
val safe: String? = item    // safe
val risky: String = item    // may throw NPE at runtime
```

Add nullability annotations (JSpecify, JetBrains, JSR-305) at the Java source, or handle explicitly in Kotlin. The compiler option `-Xjspecify-annotations=<level>` changes JSpecify diagnostics; JSpecify is strict by default.

## Data classes

- `equals`, `hashCode`, `toString`, `copy`, and `componentN` come from the primary constructor.
- Use them for immutable value carriers. A mutable property in a map key or set breaks lookups.
- `copy()` is shallow: nested mutable objects are shared.
- They cannot be `abstract`, `open`, `sealed` or `inner`.
- For single-value wrappers, consider `value class` (see below).

## Sealed types

`sealed class` / `sealed interface` restrict subtypes to the same package and module (the exact rule depends on the version). `when` over them is exhaustive without `else`.

```kotlin
sealed interface Result<out T> {
    data class Ok<T>(val value: T) : Result<T>
    data class Err(val error: Throwable) : Result<Nothing>
}

fun <T> Result<T>.orNull(): T? = when (this) {
    is Result.Ok -> value
    is Result.Err -> null
}
```

Prefer `sealed interface` when a type may participate in several hierarchies; `sealed class` when you need shared state. `enum class` is for a fixed set of singleton instances and supports `values()`/`entries` depending on version.

## Value classes

```kotlin
@JvmInline
value class UserId(val raw: Long)
```

They give a distinct type over one field. Boxed when used as a nullable, as a generic argument, or in some collections; verify the generated signature with `javap` on the JVM. On Native/JS the representation differs.

## Generics and variance

Kotlin has declaration-site variance:

- `interface Producer<out T> { fun get(): T }` — covariant, produces `T`.
- `interface Consumer<in T> { fun put(t: T) }` — contravariant, consumes `T`.
- `MutableList<T>` is invariant; `List<out T>` is covariant.

Use-site projections (`List<out Animal>`, `MutableList<in Animal>`) apply variance at the call site. Star projection (`List<*>`) means `List<out Any?>` for a covariant type: you can read `Any?`, not write.

```kotlin
fun copy(from: List<String>, to: MutableList<String>) { to.addAll(from) }
fun copy(from: List<String>, to: MutableCollection<in String>) { to.addAll(from) }
```

Arrays are invariant, unlike Java's covariant arrays — this prevents `ArrayStoreException` at the cost of some conversions. Use `Array<out T>` at a Java boundary when needed.

## Bounds

```kotlin
fun <T : Comparable<T>> max(a: T, b: T): T = if (a > b) a else b
fun <T> foo(x: T) where T : CharSequence, T : Appendable { ... }
```

Kotlin's `Any` is non-null; `Any?` is the nullable root. Use `T : Any` to exclude nullability in a generic.

## Equality

`==` calls `equals` (structural); `===` is reference identity. Always override `hashCode` with `equals`. In `data class` the compiler does it; in a hand-written class it is your responsibility.
