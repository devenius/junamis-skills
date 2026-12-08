# Null safety and type promotion

Dart has sound null safety: a value of a non-nullable type can never be `null` at runtime. This file covers the practical consequences.

## The type lattice

- `Object?` is the top type: everything is a subtype, including `null`.
- `Object` is the non-nullable top: everything except `null`.
- `Never` is the bottom type: an expression that never returns a value (a throw, an infinite loop).
- `T?` is the nullable version of `T`. `T` is a subtype of `T?`.
- `Null` is the type of `null`, and is a subtype of every nullable type.

A generic parameter `T` is nullable by default: `T` may be instantiated with `int?`. Write `T extends Object` when the type must be non-nullable.

## What null safety eliminates

- Calling a member on `null`.
- Assigning `null` to a non-nullable variable.
- Passing `null` where a non-nullable parameter is required.
- Returning `null` from a function with a non-nullable return type.

The analyzer catches these at edit time; the compiler and runtime enforce the same rule, which is what makes the safety *sound*.

## Required initialization

A non-nullable field must be initialized before use. Options:

1. Constructor parameter: `final String name; Foo(this.name);`
2. Initializer list: `Foo() : name = 'x';`
3. Field initializer: `final String name = 'x';`
4. `late` when initialization must be deferred.

```dart
class Example {
  late final String value; // Throws if read before assignment.

  void init() {
    value = 'ready';
  }
}
```

`late` moves a compile-time guarantee to runtime. Use it only when the lifecycle guarantees assignment before read, and document that lifecycle.

## Promotion

The analyzer promotes a variable from `T?` to `T` after a check like `if (x != null)` or `if (x is T)`.

Promotion works for:

- local variables;
- parameters;
- `final` fields;
- private final fields in the same library;
- expressions that are stable.

It does not work for:

- non-final fields;
- public getters that could return different values on each call;
- values that could be modified by a callback or another thread-like actor between the check and the use.

Workarounds:

```dart
// Copy to a local.
final value = maybeValue;
if (value != null) {
  use(value); // promoted
}

// Pattern.
if (data case {'user': [String name, int age]}) {
  use(name, age);
}

// Null-aware operators.
final length = maybeText?.length ?? 0;
```

## Operators

- `?.` calls a member only when the receiver is non-null.
- `??` supplies a fallback when the left side is null.
- `??=` assigns only when the target is null.
- `!` asserts non-null and throws if wrong.

`!` is a runtime check with no recovery. Prefer a branch, a pattern, or a redesign. If `!` is correct because an invariant guarantees non-null, state the invariant in a comment or encode it in the type.

## Migration and legacy libraries

Sound null safety is enforced from Dart 3. A library with `// @dart = 2.x` is legacy and runs in unsound mode; mixing it with null-safe code weakens guarantees at the boundary. Prefer migrating or isolating legacy code.

## Review checklist

- Does each `?` mean absence is a valid state?
- Is each `!` justified by an invariant, or hiding a bug?
- Is each `late` guaranteed to be initialized before read?
- Did promotion fail because the value is a mutable field or getter?
- Is `T` accidentally nullable in a generic API?
- Are null-aware operators used instead of nested `if`?
