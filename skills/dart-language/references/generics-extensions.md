# Generics and extensions

## Generics

Dart generics are reified: type arguments exist at runtime.

```dart
var names = <String>[];
print(names is List<String>); // true
```

Consequences:

- Runtime type checks can distinguish `List<String>` from `List<int>`.
- Generic code carries its type arguments, so casts fail at the boundary rather than silently succeeding.
- Java-style erasure intuition does not apply.

### Bounds

```dart
class Cache<T extends Object> { ... } // T is non-nullable.
class Repo<T extends Entity> { ... }  // T has Entity members.
```

- The default bound is `Object?`, so `T` may be nullable.
- Use `T extends Object` to exclude null.
- F-bounds express self-reference: `T extends Comparable<T>`.

### Variance

Dart's generics are covariant at use sites: `List<Dog>` is a `List<Animal>` if `Dog` is an `Animal`. That is convenient but unsound for mutation, so the runtime checks on write:

```dart
List<Animal> animals = <Dog>[];
animals.add(Cat()); // throws at runtime
```

Prefer the read-only `Iterable<Animal>` for parameters when you only consume. Choose `List<Animal>` only when mutation is intended.

### Inference

- Collection literals infer from context; a raw `<...>` is often better than `dynamic`.
- Enable `strict-raw-types` and `strict-inference` in `analysis_options.yaml` to make inference failures visible.
- A function type parameter is inferred from the arguments; annotate when the result matters.

### Generic methods

```dart
T first<T>(List<T> ts) => ts.first;
```

The type parameter is scoped to the method and may be used in the return type, parameters and locals.

## Extension methods

An extension adds members to a type you do not own.

```dart
extension NumberParsing on String {
  int parseInt() => int.parse(this);
}

'42'.parseInt();
```

Rules:

- Resolution is static: the static type of the receiver decides. `dynamic` never sees extensions.
- Named extensions can be applied explicitly to resolve conflicts: `NumberParsing('42').parseInt()`.
- Imports control visibility; use `show`/`hide` or a prefix when two extensions conflict.
- Unnamed extensions are visible only in their library.
- Extensions can define methods, getters, setters, operators and static members.
- Extensions can be generic: `extension MyFancyList<T> on List<T> { ... }`.
- Extensions cannot add fields to the receiver; there is no per-instance storage.

## Extension types

An extension type is a zero-cost wrapper with a distinct static type, introduced in language version 3.3.

```dart
extension type UserId(String value) {
  bool get isValid => value.isNotEmpty;
}
```

- The representation type is available inside the declaration via `this` or a named representation field.
- At runtime the wrapper is erased to the representation object, so there is no allocation cost.
- It provides static safety, not encapsulation: callers can still construct the representation unless the constructor is restricted.
- Use for IDs, units and validated wrappers. Use a class when you need a runtime distinction, invariants enforced on every access, or a different memory layout.

## Choosing

| Need | Tool |
|---|---|
| Reusable algorithm over many element types | Generic function or class |
| New behavior on a type you do not own | Extension method |
| Distinct static type with no runtime cost | Extension type |
| New type with invariants and identity | Class |
| Shared implementation across unrelated hierarchies | Mixin |

## Pitfalls

- Raw collection types (`List` without argument) silently become `List<dynamic>`.
- Covariant writes fail late; prefer read-only interfaces in parameters.
- An extension is invisible on `dynamic` and on types that already have the member.
- Extension types do not validate construction unless you restrict constructors or use a factory.
- A generic bound that is too wide loses members; too narrow rejects valid callers.
