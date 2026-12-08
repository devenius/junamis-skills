# Plugins, permissions and storage

Load when choosing a plugin, declaring or requesting a permission, handling denial, or storing files and secrets.

## Plugin selection

Check, in order:

1. **Platform support**: every target that ships the feature (Android, iOS, macOS, Windows, Linux, web).
2. **Maintenance**: recent releases, open-issue health, compatible SDK constraint. Read the changelog, not only the version number.
3. **License**: compatible with the project; record it.
4. **Federated**: is the implementation official or community, and which platform package is used?
5. **Native requirements**: minimum SDK, deployment target, Gradle/Kotlin/Xcode constraints.
6. **Size and risk**: native dependencies, permissions it forces, transitive packages.

Versions on 2026-12-08 from pub.dev: `permission_handler` 13.1.1, `flutter_secure_storage` 11.2.0, `path_provider` 2.1.6, `app_links` 7.2.2, `flutter_local_notifications` 23.0.4, `package_info_plus` 10.2.2, `device_info_plus` 13.3.0. Always resolve against the project's Flutter version and lockfile.

Avoid pinning a plugin with a `dependency_overrides` entry unless you own the reason and the removal plan.

## Permissions

Flutter core has no permission API. Use `permission_handler` or the platform-specific plugin, and declare the permission in the native project.

### Android

- Add `<uses-permission android:name="..."/>` to `android/app/src/main/AndroidManifest.xml`.
- Dangerous permissions also require a runtime request; the manifest alone is not enough.
- Behavior depends on `targetSdk`: Android 13+ has `POST_NOTIFICATIONS`, granular media permissions and `READ_MEDIA_*`; older versions differ. Verify `compileSdk`/`targetSdk` in Gradle.
- Declare only what you use; unused sensitive permissions trigger store review problems.

### iOS and macOS

- Every protected resource needs a purpose string in `Info.plist`, for example `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSLocationWhenInUseUsageDescription`. Missing it terminates the app on first request.
- Entitlements (push, associated domains, keychain sharing) belong in the Xcode project and provisioning profile.
- Store review rejects vague or unused permission descriptions.

### Request flow

```dart
final status = await Permission.camera.status;
if (status.isDenied) {
  final asked = await Permission.camera.request();
  if (asked.isPermanentlyDenied) {
    await openAppSettings();
  }
}
```

- Request at the point of use, after explaining why.
- Handle `granted`, `denied`, `permanentlyDenied`, `restricted` and `limited` (iOS photo library) explicitly.
- On `permanentlyDenied`, the OS no longer shows a prompt; guide the user to settings.
- Do not batch every permission at startup.
- Test denial and permanent denial, not only grant.

## Secure storage

`flutter_secure_storage` uses the iOS/macOS Keychain and Android Keystore-backed encryption.

- Choose keychain accessibility deliberately (for example, after first unlock versus only when unlocked).
- On Android, review the encryption options of the installed major; older options are deprecated.
- iOS Keychain data can survive app uninstall; clear it on logout.
- Never log values. Never store large blobs; use it for tokens and keys, and encrypt bulk data with a key from secure storage.
- Biometric-gated access is a UX choice; a failure must have a fallback.

```dart
const storage = FlutterSecureStorage();
await storage.write(key: 'access_token', value: token);
final token = await storage.read(key: 'access_token');
await storage.deleteAll(); // logout
```

## Filesystem

Use `path_provider` and `path.join`:

| Directory | Use | Caveat |
|---|---|---|
| `getApplicationDocumentsDirectory` | User-visible or backed-up app data | May be backed up |
| `getApplicationSupportDirectory` | Private app data | Not user-visible |
| `getApplicationCacheDirectory` | Re-creatable cache | OS may delete it |
| `getTemporaryDirectory` | Short-lived files | May be cleared at any time |

- Never hard-code `/` or `\`.
- Write atomically: write a temporary file, flush, then rename.
- Handle `FileSystemException` (disk full, permission, missing parent).
- Web has no filesystem; use its storage APIs behind a conditional import.

## Platform detection

```dart
import 'package:flutter/foundation.dart' show kIsWeb, defaultTargetPlatform, TargetPlatform;

if (kIsWeb) {
  // web-safe path
} else if (defaultTargetPlatform == TargetPlatform.android) {
  // works without dart:io
}
```

`dart:io`'s `Platform` cannot be imported on web. Use `kIsWeb` first or a conditional import. For UI adaptation, prefer `Theme.of(context).platform` when the design should follow the app theme rather than the host OS.

## Verification

- Run on each shipping platform, with a real device for hardware-backed permissions.
- Toggle the permission in system settings and confirm the app reacts.
- Confirm no secret appears in logs or crash reports.
- Check the merged manifest (`flutter build apk --debug` then inspect `build/app/intermediates/merged_manifest/...`) and the built `Info.plist` for the actual declarations.
