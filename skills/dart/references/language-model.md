# Language model and family routing

Dart is a statically typed, object-oriented language with type inference, sound null safety and a single-threaded execution model per isolate. This file explains the model well enough to classify a task and route it; it is not a syntax tutorial.

## The model in one page

- **Everything is an object.** Even `int`, `bool` and functions are objects. There are no primitive types at the language level, though the runtime optimizes them.
- **Types are mandatory, annotations are optional.** Inference fills in omitted types. `dynamic` opts out of static checking and is checked at runtime; it should be a deliberate choice, not a default.
- **Null safety is sound.** A non-nullable type can never hold `null` at runtime. `?` makes a type nullable, `!` asserts non-null, and `late` defers initialization. `!` and `late` are escape hatches, not fixes.
- **Isolates are the unit of concurrency.** Each isolate has its own heap and event loop; isolates share no mutable state and communicate by messages. Futures and streams are cooperative concurrency inside one isolate, not parallelism.
- **Compilation target changes the runtime.** Native uses the Dart VM (JIT) or AOT compilation. Web compiles to JavaScript or WebAssembly. `dart:io`, isolates and FFI are native-side; `dart:js_interop` and `package:web` are web-side.
- **Language versioning is per package and per library.** The lower bound of `environment: sdk` sets the default language version; `// @dart = x.y` overrides it for one library. A newer SDK can compile older-language code.
- **The SDK ships the tools.** `dart` includes the analyzer, formatter, test runner, pub and compilers; a Flutter install bundles its own Dart SDK.

## Routing table

| Evidence in the task | Load | Why |
|---|---|---|
| Type errors, null-safety errors, generics, records, patterns, extension methods, mixins, sealed classes, class modifiers | `dart-language` | These are compile-time language semantics |
| Jank, hangs, unawaited futures, stream leaks, isolate startup/shutdown, ports, zone error handling, cancellation | `dart-concurrency` | These are runtime ownership and scheduling problems |
| Resolution conflicts, analyzer/lint policy, formatter diffs, failing or flaky tests, generated files, SDK constraints | `dart-tooling` | These are build and verification problems |
| Flutter widgets, layout, navigation, state, platform channels, app builds | `flutter*` | The Dart family is not the app framework owner |
| C/Swift/Java/Kotlin interop setup | `dart` plus the platform note; the native side may need its own skill | Interop spans Dart and the host language |
| General architecture, review or delivery process | `software-engineering*` | No Dart-specific cause |

When two rows apply, name both and load the narrower one first. A mixed symptom ("the analyzer is slow and the UI janks") is two tasks, not one.

## Cross-cutting review checklist

1. **Version.** Is the claim gated on an SDK or language version? Read the pubspec, not the developer's machine.
2. **Platform.** Does the code run on the VM, in a browser, in Flutter, or several? Does every import exist on every target?
3. **Ownership.** Who completes the future, closes the stream, kills the isolate, disposes the subscription?
4. **Nullability.** Which values are genuinely absent, and is `!`/`late` hiding a design error?
5. **Type precision.** Is `dynamic` load-bearing, or could a sealed type or generic make the invalid state unrepresentable?
6. **Verification.** What command proves the change, and what did it not cover?

## Anti-patterns

- Loading all three children because the repository contains Dart.
- Treating `dart:io` code as portable to the web.
- Fixing a null-safety warning with `!` without deciding whether null is valid.
- Using `Future.delayed` or an unbounded timer as a synchronization primitive.
- Editing `pubspec.lock` by hand to resolve a conflict.
- Raising the SDK constraint to silence an analyzer instead of deciding compatibility.
