# Records, patterns and classes

Dart's data-modelling tools: classes for behavior and invariants, records for lightweight aggregates, patterns for matching and destructuring.

## Records

A record is an anonymous, immutable, fixed-size, heterogeneous aggregate. Language version 3.0+.

```dart
var record = ('first', a: 2, b: true);
(int, int) swap((int, int) r) => (r.$2, r.$1);
```

- Positional fields are accessed as `$1`, `$2`; named fields by name.
- Records are structurally typed: shape (field types and names) defines the type.
- Equality and `hashCode` are structural.
- Named-field order does not affect the type or equality.
- A typedef gives a record shape a readable name: `typedef Point = (double x, double y);`
- Use for multiple return values and local tuples; use a class for public API with behavior or validation.

## Patterns

Patterns match and destructure. Language version 3.0+.

```dart
switch (shape) {
  case Square(size: var s):
    return s * s;
  case Circle(radius: var r):
    return math.pi * r * r;
}
```

Pattern kinds include constant, variable, wildcard `_`, list, map, record, object, relational, logical-or, logical-and, null-check (`?`), null-assert (`!`), and cast.

Uses:

- variable declaration: `var (a, [b, c]) = ('str', [1, 2]);`
- assignment: `(b, a) = (a, b);`
- `if-case`: `if (json case {'user': [String name, int age]}) { ... }`
- switch statements and expressions;
- for-in destructuring: `for (var MapEntry(:key, value: count) in hist.entries)`.

## Switch expressions and exhaustiveness

```dart
double area(Shape s) => switch (s) {
  Square(length: var l) => l * l,
  Circle(radius: var r) => math.pi * r * r,
};
```

Over a `sealed` type the compiler knows all direct subtypes and requires exhaustiveness. Do not add `default` to an exhaustive switch over a sealed type: it suppresses the error you want when a new subtype is added.

Guards refine a case: `case (int a, int b) when a > b:`.

## Classes and constructors

- `final` fields for immutable state; `const` constructors for compile-time constants.
- Named constructors communicate intent: `Foo.fromJson`, `Foo.empty`.
- Factory constructors can return a cached instance, a subtype, or perform validation.
- Redirecting constructors delegate: `Foo() : this._(default)`.
- Initializer lists validate and compute before the body: `Foo(this.x) : assert(x >= 0);`
- `required` named parameters make call sites explicit.
- Private constructors (`Foo._()`) restrict creation.
- `abstract` classes can hold shared implementation but cannot be instantiated.

## Enums

Enhanced enums can have fields, constructors and methods:

```dart
enum Status {
  pending(0),
  active(1);

  const Status(this.code);
  final int code;
}
```

Exhaustive switches over an enum need no default.

## Sealed hierarchies as algebraic data types

```dart
sealed class Result<T> {}

final class Ok<T> extends Result<T> {
  Ok(this.value);
  final T value;
}

final class Err<T> extends Result<T> {
  Err(this.error);
  final Object error;
}
```

Combine with switch expressions for a total function. Keep subtypes in the same library, since `sealed` forbids outside subtyping.

## Choosing between them

| Question | Answer |
|---|---|
| Is it local, short-lived, no behavior? | Record |
| Does it have validation or methods? | Class |
| Is the set of variants closed? | Sealed class or enum |
| Can users add variants? | Abstract interface class |
| Is it just a wrapper with a distinct static type? | Extension type |

## Pitfalls

- Public API returning an untyped record is hard to evolve; use a typedef or a class.
- Pattern matching on `dynamic` moves errors to runtime; match on a precise type.
- A mutable class with structural equality needs a consistent `==`/`hashCode` and immutability of the fields used.
- `const` constructors require all fields to be `final` and the initializer to be constant.
