# Mixins, sealed types and class modifiers

Dart 3 class modifiers let a library author state how a type may be used from other libraries: constructed, extended, implemented or mixed in. They are part of the API contract and matter for versioning.

## Modifiers

| Modifier | Can be constructed | Can be extended outside library | Can be implemented outside library | Can be mixed in |
|---|---|---|---|---|
| `class` (none) | yes | yes | yes | yes (if a mixin class) |
| `abstract class` | no | yes | yes | yes (if a mixin class) |
| `base class` | yes | yes (subtype must be base/final/sealed) | no | no |
| `interface class` | yes | no | yes | no |
| `final class` | yes | no | no | no |
| `sealed class` | no (implicitly abstract) | no | no | no |
| `mixin class` | yes | yes | yes | yes |
| `mixin` | no | n/a | n/a | yes |

Combinations follow an order: optional `abstract`, then one of `base`/`interface`/`final`/`sealed`, then optional `mixin`, then `class`. `abstract` cannot combine with `sealed` (sealed is already abstract). `interface`, `final` or `sealed` cannot combine with `mixin`.

These modifiers (other than `abstract`) require language version 3.0 or later.

## What each guarantees

- **`base`** ensures the constructor and private members are inherited. Subtypes must also be `base`, `final` or `sealed`. Use for classes whose implementation must stay consistent.
- **`interface`** allows `implements` but not `extends`. Use when the class is a contract and its concrete methods must not be overridden by inheritance.
- **`final`** forbids subtyping outside the library. Use when the type is closed but not a known variant set.
- **`sealed`** forbids subtyping outside the library and enables exhaustiveness checking. Use for closed algebraic data types.
- **`mixin class`** can be used both as a class and as a mixin. It cannot have `extends`, `with`, or an `on` clause.

## Sealed versus final

- `sealed` is for a known, enumerable set of direct subtypes, all in the same library. Switches over it can be exhaustive. Adding a subtype is a breaking change for exhaustive switches (usually desirable: the compiler tells you every place to update).
- `final` is for a closed implementation that may still evolve internally. Callers cannot subtype it, but there is no exhaustiveness guarantee because there is no enumerable subtype set.

Choose `sealed` when callers are expected to switch over the variants; choose `final` when they should only use the API.

## Mixins

```dart
mixin Musical {
  bool canPlayPiano = false;
  void entertainMe() {
    if (canPlayPiano) print('Playing piano');
  }
}

class Musician extends Performer with Musical { ... }
```

- `mixin` declarations cannot have `extends` or generative constructors.
- Abstract members declare what the mixin needs from its host.
- `on` constrains the superclass and enables `super` calls.
- A `mixin class` is both a class and a mixin.
- Mixin application order matters: later mixins override earlier ones. Keep the stack shallow and document the order.

## Version history worth knowing

- Dart 3.0 (2023): class modifiers, records, patterns, `mixin class`; sound null safety enforced.
- Extension types: Dart 3.3.
- Newer features arrive with later language versions; check the Dart changelog before claiming availability.

## Review checklist

- Is the modifier intentional and documented for public types?
- Could adding `final` or `sealed` break downstream implementers? Treat it as a breaking change.
- Does a sealed switch omit `default` so it stays exhaustive?
- Is the mixin stack shallow and order-documented?
- Does a `base` type's subtype hierarchy stay `base`/`final`/`sealed`?
- Is `interface` used where only a contract is intended?

## Sources

- Class modifiers: https://dart.dev/language/class-modifiers
- Mixins: https://dart.dev/language/mixins
- Modifier reference: https://dart.dev/language/modifier-reference

Accessed 2026-12-08.
