# Idioms and DSLs

## Extension functions

```kotlin
fun String.slug(): String = lowercase().replace(Regex("[^a-z0-9]+"), "-")

fun String?.orEmpty(): String = this ?: ""
```

- Resolved statically by the declared type; they do not override members and are not virtual.
- A member with the same name and signature wins over the extension.
- They compile to static methods; Java sees them as `FooKt.slug(str)`.
- Use them for utilities on types you do not own. Do not use them to reach into another type's internals.

For Nullable receivers, the extension can handle `null` inside, which is often cleaner than a call-site check.

## Delegation

### Property delegation

```kotlin
val expensive by lazy { compute() }
var observed by Delegates.observable(0) { _, old, new -> println("$old -> $new") }
val port by mapOf("port" to "8080")   // Delegates to Map by property name
```

`lazy` defaults to `LazyThreadSafetyMode.SYNCHRONIZED`; use `PUBLICATION` or `NONE` deliberately. Custom delegates implement `getValue`/`setValue` (operator functions).

### Interface delegation

```kotlin
class LoggingRepository(
    private val delegate: Repository,
) : Repository by delegate {
    override fun save(item: Item) {
        log.info("saving $item")
        delegate.save(item)
    }
}
```

`by delegate` generates forwarding for every member. Override only what you mean to change; forgetting a member silently forwards it.

## Inline functions

```kotlin
inline fun <T> measure(block: () -> T): T {
    val start = System.nanoTime()
    try { return block() } finally { println(System.nanoTime() - start) }
}

inline fun <reified T> Gson.fromJson(json: String): T = fromJson(json, T::class.java)
```

- `inline` removes lambda allocation and enables `reified`, `return` from the lambda, and suspend lambdas.
- Public inline functions expose their body: private members need `@PublishedApi internal`.
- `noinline` keeps a parameter as a real function value; `crossinline` forbids non-local returns.
- Large inline functions increase bytecode size at every call site.
- `reified` works only with `inline` and only where the type argument is known statically.

## DSL design

A good DSL reads like the domain and fails at compile time.

```kotlin
@DslMarker
annotation class HtmlDsl

@HtmlDsl
class HtmlBuilder {
    private val children = mutableListOf<String>()
    fun p(text: String) { children += "<p>$text</p>" }
    fun render(): String = children.joinToString("\n")
}

fun html(block: HtmlBuilder.() -> Unit): String = HtmlBuilder().apply(block).render()
```

Guidelines:

- Receiver lambdas (`T.() -> Unit`) give a natural scope.
- `@DslMarker` prevents accidentally calling an outer receiver's methods inside a nested block.
- Keep builders mutable internally and return an immutable model.
- Do not build a DSL for a one-off call. A named function with default parameters is clearer.
- Provide a plain API as the escape hatch; a DSL is not the only way in.

## Context receivers and context parameters

Both express "this function needs these values implicitly". They are experimental and version-gated.

- **Context receivers** (`context(Service)`) are the older experimental form; the prototype appeared in Kotlin 1.6.20.
- **Context parameters** (`context(users: UserService)`) are the current form that replaces them; the syntax names the parameters and supports `_` for anonymous ones.

Restrictions noted in the documentation include no context parameters on constructors, and context properties cannot have backing fields or use delegation. Explicit context arguments at the call site are an additional experimental feature.

Prefer constructor injection for application wiring. Use context declarations for scoped DSLs where the dependency is genuinely ambient, and record the compiler flag/opt-in and Kotlin version.

## Scope functions

`let`, `run`, `with`, `apply`, `also`: choose by what they return and what `this`/`it` means.

| Function | Receiver | Returns |
|---|---|---|
| `let` | `it` | Lambda result |
| `run` | `this` | Lambda result |
| `with` | `this` | Lambda result |
| `apply` | `this` | Receiver |
| `also` | `it` | Receiver |

Do not nest them deeply; readable code beats clever chains.

## Collections

Prefer read-only interfaces in APIs (`List`, `Map`, `Set`) and mutable types internally. `buildList`/`buildMap` create immutable results. `filterNotNull`, `mapNotNull`, `groupBy`, `associateBy` and `partition` remove manual loops. `Sequence` is lazy and useful for large chains without intermediate lists; do not use it for small collections where eager `List` is simpler.
