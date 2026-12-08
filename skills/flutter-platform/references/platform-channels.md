# Platform channels

Load when defining or debugging a Dart/native contract, adopting Pigeon, or structuring a plugin.

## Channel types

| Type | Use | Dart | Native |
|---|---|---|---|
| `MethodChannel` | Request/response with typed arguments | `invokeMethod<T>`, `setMethodCallHandler` | `MethodChannel` (Kotlin), `FlutterMethodChannel` (Swift) |
| `EventChannel` | Continuous events: sensors, status, streams | `receiveBroadcastStream` | `EventChannel` / `StreamHandler` |
| `BasicMessageChannel` | Raw message exchange with a codec | `send`, `setMessageHandler` | `BasicMessageChannel` |
| `PlatformView` | Embedding a native view | `AndroidView`/`UiKitView` | Platform-view factory |

Default codec is `StandardMethodCodec`, which maps Dart `null`, `bool`, `int`, `double`, `String`, `Uint8List`, `List` and `Map` to platform types. `JSONMethodCodec` exchanges JSON strings and is easier to inspect but slower and lossier for binary data.

## Contract rules

- Use a unique, versioned channel name, for example `com.example.app/device_info/v1`.
- Define method names and argument keys once, in both implementations. A typo appears as `MissingPluginException`.
- Treat arguments as untrusted: validate presence and type on the native side and return a structured error.
- Reply exactly once: `success`, `error` or `notImplemented`. Never return after replying, and never throw past the handler without a reply.
- Keep errors stable and machine-readable:

```dart
try {
  final info = await channel.invokeMapMethod<String, Object?>('getInfo');
  return DeviceInfo.fromMap(info ?? const {});
} on PlatformException catch (e) {
  throw DeviceFailure(code: e.code, message: e.message);
} on MissingPluginException {
  throw const DeviceFailure(code: 'unsupported');
}
```

## Threading

Dart handlers run on the platform UI thread. Blocking work (disk, crypto, network, database) must move to a background executor and reply on the original thread. Updating UI from a background thread is a crash or corruption bug on both platforms.

For long-running events, use `EventChannel` rather than polling `invokeMethod` from a timer.

## Pigeon

Pigeon generates type-safe Dart, Kotlin, Swift and Objective-C interfaces from a Dart definition:

```dart
@HostApi()
abstract class DeviceHostApi {
  @async
  DeviceInfo getInfo();
}
```

Advantages: shared types, no string keys, compile-time errors, easier testing. Keep generated files untracked or committed per project policy, and never edit them by hand. Regenerate after changing the definition. Verify the Pigeon version from the lockfile; output locations and null-safety options differ between major versions.

## Federated plugins

Split responsibilities:

- **App-facing package**: the API the app imports.
- **Platform interface**: the abstract contract with a `PlatformInterface` token.
- **Platform implementations**: one per platform, registered with `default_package` in the app-facing `pubspec.yaml`.

```dart
abstract class DevicePlatform extends PlatformInterface {
  DevicePlatform() : super(token: _token);
  static final Object _token = Object();
  static DevicePlatform _instance = MethodChannelDevice();
  static DevicePlatform get instance => _instance;
  static set instance(DevicePlatform value) {
    PlatformInterface.verifyToken(value, _token);
    _instance = value;
  }
  Future<DeviceInfo> getInfo();
}
```

This lets tests inject a fake and lets other packages implement the platform without forking.

## Registration and embedding

- The Flutter tool generates `GeneratedPluginRegistrant`; do not edit it.
- On Android, `FlutterActivity`/`FlutterFragment` with the v2 embedding register plugins automatically.
- On iOS, `FlutterAppDelegate` and the generated registrant handle registration.
- Adding a plugin requires a full restart, not hot reload.
- For add-to-app, verify the host app's embedding and lifecycle, not only a fresh `flutter create` project.

## Native code shape

**Kotlin (Android):**

```kotlin
override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
  super.configureFlutterEngine(flutterEngine)
  MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "com.example.app/info/v1")
    .setMethodCallHandler { call, result ->
      when (call.method) {
        "getInfo" -> result.success(mapOf("model" to Build.MODEL))
        else -> result.notImplemented()
      }
    }
}
```

**Swift (iOS):**

```swift
let controller = window?.rootViewController as! FlutterViewController
let channel = FlutterMethodChannel(name: "com.example.app/info/v1",
                                   binaryMessenger: controller.binaryMessenger)
channel.setMethodCallHandler { call, result in
  switch call.method {
  case "getInfo": result(["model": UIDevice.current.model])
  default: result(FlutterMethodNotImplemented)
  }
}
```

Keep native code minimal and move reusable logic into a plugin.

## Testing

- Dart: mock the channel with `TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(channel, handler)`.
- Pigeon: implement the generated host API with a fake.
- Native: plugin unit tests in Kotlin/Swift where the project supports them.
- Integration: exercise the real channel on an emulator or device; channel mocks cannot prove the native code works.
