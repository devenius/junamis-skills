# Language model

Use this reference for source-level design decisions. Check the effective language level first: every construct below has a release gate.

## Data carriers

### Records (final in 16, JEP 395)

```java
public record Money(long cents, String currency) {
    public Money {
        if (cents < 0) throw new IllegalArgumentException("negative");
        currency = Objects.requireNonNull(currency);
    }
}
```

- The canonical constructor is the compact block; accessors are `cents()` and `currency()`.
- `equals`, `hashCode` and `toString` are generated from all components.
- Records are **shallowly immutable**: an array or mutable list component is shared. Copy defensively.
- A record cannot extend another class, but can implement interfaces, be nested, local or generic.
- Do not use a record as a mutable bean or as a JPA entity with a no-arg requirement.

### Sealed types (final in 17, JEP 409)

```java
public sealed interface Shape permits Circle, Square, Polygon {}
public record Circle(double r) implements Shape {}
public record Square(double side) implements Shape {}
public non-sealed class Polygon implements Shape {}
```

- `permits` lists direct subtypes; they must be `final`, `sealed` or `non-sealed`.
- A sealed hierarchy plus exhaustive `switch` makes adding a subtype a compile error at dispatch sites - the intended safety net.
- Put subtypes in the same package/module (or named module) as required by the declaration rules.

### Enums versus sealed hierarchies

Use an `enum` for a fixed set of constants, optionally with fields and methods. Use a sealed hierarchy when alternatives carry different data or when external extension of some branches is needed (`non-sealed`).

## Pattern matching

```java
String describe(Shape s) {
    return switch (s) {
        case Circle c when c.r() > 10 -> "big circle";
        case Circle c -> "circle " + c.r();
        case Square q -> "square";
        case Polygon p -> "polygon";
    };
}
```

- `instanceof` patterns: final in 16.
- `switch` patterns with `when` guards and record patterns: final in 21 (JEPs 441, 440).
- Exhaustiveness over a sealed type means no `default` is needed; the compiler checks it.
- Order is top-down. More specific type patterns must come before broader ones, and `null` needs its own case if it is possible.
- Unnamed patterns and variables `_` are final in 22 (JEP 456).
- Primitive type patterns are still preview in 27 (JEP 532), so they are version-locked and not for production.

## Generics and erasure

```java
public static <T extends Comparable<? super T>> T max(List<? extends T> values) { ... }
```

- Generics are erased: no runtime `instanceof List<String>`, no generic arrays, no overloads that differ only in type arguments.
- Wildcards: producer `? extends T`, consumer `? super T` (PECS).
- Raw types disable checking and can cause heap pollution; fix the signature instead of suppressing.
- `@SafeVarargs` is allowed only on `final`, `static` or private methods (and constructors) that do not store into the varargs array.
- Bridge methods are generated for covariant overrides; they appear in stack traces and reflection.
- No primitive type arguments: `List<int>` is invalid (Valhalla would change this; do not assume it shipped).

## `var` (final in 10, JEP 286)

```java
var users = new ArrayList<User>();   // ArrayList<User>
var count = 0;                      // int
```

- Local variables, `for` loops, try-with-resources and (11+) lambda parameters only.
- Requires an initializer; no `null` initializer; not a field, parameter or return type.
- Still statically typed. Prefer it when the initializer makes the type obvious; avoid it when the type is the documentation.

## Exceptions

Hierarchy: `Throwable` -> `Error` (VM problems) and `Exception` -> checked exceptions plus `RuntimeException` (unchecked).

- Checked exceptions are part of the method contract; declare them or translate at a boundary with the cause.
- Do not catch `Throwable` or `Error` to continue.
- `InterruptedException`: rethrow, or restore with `Thread.currentThread().interrupt()`.
- Try-with-resources (7, effectively-final resources 9) closes in reverse order and attaches suppressed exceptions.
- Multi-catch (7) is useful when the recovery is identical.
- Never use exceptions for ordinary control flow in hot loops.
- `Optional` is for return values, not fields or parameters.

## Collections and streams

- Immutable factories: `List.of`, `Set.of`, `Map.of`, `Map.entry` (9). They reject `null` and are unmodifiable.
- Sequenced collections (21): `getFirst`, `getLast`, `reversed` on `List`, `Deque`, `LinkedHashSet` and `LinkedHashMap` views.
- `Collectors.toUnmodifiableList()` and `Stream.toList()` (16) return unmodifiable lists.
- Streams are lazy and single-use; do not reuse a stream or mutate the source inside a parallel stream.
- Prefer a loop to a stream when it is clearer, when checked exceptions intervene, or when profiling shows the allocation matters.

## Modules (JPMS, Java 9, JSR 376)

```java
module com.example.service {
    requires java.sql;
    requires transitive com.example.api;   // consumers also read api
    exports com.example.service.api;
    opens com.example.service.model to com.example.framework;
    uses com.example.spi.Plugin;
    provides com.example.spi.Plugin with com.example.service.DefaultPlugin;
}
```

- The module path differs from the classpath: modules must `require` what they read, and non-exported packages are inaccessible even by reflection unless `opens` is declared.
- The unnamed module (classpath) reads all modules; a named module does not read the classpath automatically.
- Automatic modules take their name from the jar and export everything - convenient during migration, weaker than a real descriptor.
- `--add-opens` and `--add-exports` are migration escapes; record them and retire them.
- `jlink` can build a runtime from the module graph (see `java-tooling`).

## Version gates

| Feature | Final in |
|---|---|
| `var`, `List.of`/`Map.of`, module system | 9-10 |
| Text blocks, switch expressions | 14-15 |
| Records, `instanceof` patterns | 16 |
| Sealed classes | 17 |
| Record patterns, switch patterns, virtual threads | 21 |
| Unnamed patterns | 22 |
| `ScopedValue`, module imports, compact source files, flexible constructors | 25 |

Confirm with the project's `--release` or toolchain, not with `java -version`.
