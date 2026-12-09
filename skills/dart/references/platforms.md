# Platforms, Flutter and interop

Dart runs in more than one environment, and the environment decides which libraries, concurrency primitives and APIs exist. Establish the target before writing or reviewing code.

## Targets

| Target | Runtime | Typical use | Key limits |
|---|---|---|---|
| Dart Native (VM/JIT) | Dart VM | Command-line tools, servers, development | Full `dart:io`, isolates, FFI |
| Dart Native (AOT) | Dart AOT runtime | Production executables, mobile/desktop via Flutter | Same libraries; no runtime JIT; slower builds |
| Dart Web (JavaScript) | Browser JS engine | Web apps | No `dart:io`, no isolates (use web workers), no FFI; interop via `dart:js_interop` |
| Dart Web (WebAssembly) | Browser WasmGC | Web apps needing predictable performance | Same web limits; WasmGC support depends on the browser |
| Flutter | Dart VM/JIT in debug, AOT in release | UI apps on mobile, desktop and web | Flutter owns the UI; Dart family owns the language/runtime seam |

The web platform has no isolate support. Web apps can use web workers, but creating and communicating with them differs from isolates. On Flutter web, multiple isolates are not supported either.

## Flutter is a host, not this family

Flutter is a UI toolkit built on Dart. When the task is about widgets, layout, navigation, state management, accessibility, animation, platform channels, app signing or store release, hand it to `flutter` or the relevant `flutter-*` skill.

The Dart family still matters inside a Flutter app for:

- language-level correctness (null safety, patterns, sealed state models);
- async ownership (subscriptions in `initState`/`dispose`, streams, cancellations);
- isolates for heavy parsing or computation (with `compute`/`Isolate.run` where Flutter provides them);
- pub, analyzer, formatting and test configuration, including `flutter test` and `flutter analyze`;
- SDK constraints, since the Flutter SDK pins a Dart SDK range.

Do not restate Flutter guidance here. Keep the Dart-level change and say which Flutter skill owns the rest.

## Interop

- **C:** `dart:ffi` with `DynamicLibrary`, `Pointer`, `NativeFunction` and `lookupFunction`; native assets/build hooks may be involved. FFI is native-only.
- **JavaScript:** `dart:js_interop` with `@JS` external declarations and `package:web`; prefer the modern interop over the legacy `dart:js`.
- **Objective-C/Swift and Java/Kotlin:** interop is available through the corresponding Dart interop libraries, but setup usually belongs to the iOS/Android or Flutter skill.
- **Isolate boundary:** most objects can be sent, but native resources, `ReceivePort`, `DynamicLibrary`, `Finalizer`, `Pointer` and `@pragma('vm:isolate-unsendable')` objects cannot. `Isolate.run` transfers the result rather than copying it.

## Conditional imports

When one package must run on both native and web, the common pattern is a stub library with conditional imports:

```dart
export 'src/impl_stub.dart'
    if (dart.library.io) 'src/impl_io.dart'
    if (dart.library.js_interop) 'src/impl_web.dart';
```

Verify both targets. A stub that compiles on the web but throws at runtime is not cross-platform support.

## Discovery questions

1. Which target(s) must run this code: VM, AOT, web, Flutter?
2. Does every import exist on every target?
3. If an isolate is used, is the platform native?
4. If FFI is used, which platforms and architectures?
5. Which SDK does the host provide: standalone Dart, or the Dart bundled with Flutter?
6. Is generated code platform-specific?
