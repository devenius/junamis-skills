# Links and platform APIs

## When to load this reference

Load when configuring deep or universal links, handling a cold-start URL, choosing filesystem or secure storage, scheduling background tasks, or wrapping an Expo module behind a typed adapter.

## Link types

| Type | Example | Trust | Notes |
|---|---|---|---|
| Custom scheme | `myapp://orders/42` | Low; any app can register it | Set `scheme` in app config; build-time, no effect in Expo Go; rebuild required |
| Universal link (iOS) | `https://example.com/orders/42` | Higher when verified | Requires `ios.associatedDomains` (`applinks:example.com`) and an Apple App Site Association file |
| App link (Android) | `https://example.com/orders/42` | Higher when verified | Requires an intent filter with `autoVerify` and an asset-links file |
| Dev-client launch URL | `myapp://expo-development-client/?url=...` | Tooling | Use `expo-linking` `unwrapDevLaunchURL` where applicable |

For sensitive flows, prefer verified universal/app links. A custom scheme can be claimed by another app; never treat scheme possession as authentication.

## Handling inbound URLs

1. Read the initial URL with `Linking.getInitialURL()` or `useLinkingURL()`; subscribe to later URLs with `addEventListener('url', handler)`.
2. Parse with `Linking.parse()` and validate scheme/host/path against an explicit allowlist.
3. Reject unknown paths, malformed parameters and expired/consumed tokens.
4. If the router or auth state is not ready, store the pending URL and resolve it after readiness. Clear it after one handling.
5. Map to a route with typed parameters; never `eval`, execute or blindly navigate to an arbitrary URL.
6. Test cold start, warm start, app already on the target screen, logged-out start and a clean install for universal links.

For OAuth, use PKCE and a state/nonce check, exchange the code for tokens at the server or trusted boundary, and never accept an access token directly from the query string. Deep links are not a secure channel.

## Filesystem

`expo-file-system` (SDK 58) exposes `File`, `Directory`, `Paths`, `File.downloadFileAsync`, `file.upload`, streams and a legacy import path.

- Use `Paths.document` for user data that must survive; `Paths.cache` for regenerable data the OS may delete.
- Check `exists`, handle read/write/delete failures, and create parent directories explicitly.
- Bound cache growth and provide a reset path; the OS can evict cache but is not a storage policy.
- Use streaming or `FileHandle` for large files instead of loading everything into memory.
- Do not store secrets in plain files; use secure storage.
- Test low-disk, permission-denied, missing-file and interrupted-download paths.

## Secure storage

`expo-secure-store` uses Keychain on iOS and Keystore-backed encrypted preferences on Android.

- Store small secrets such as tokens, not whole caches or large blobs. The platform may reject large values; handle native errors.
- Choose `keychainAccessible` deliberately; `WHEN_UNLOCKED` is the default and `AFTER_FIRST_UNLOCK` is for background access.
- `requireAuthentication` adds biometric/device-credential gating. It changes behaviour on biometric enrollment, can be unavailable in Expo Go and needs a real device to test.
- iOS Keychain data can survive reinstall with the same bundle ID; do not treat uninstall as revocation. Android data does not survive uninstall.
- Clear secrets on logout and account switch, and test cancellation, lockout and invalidation.
- Set `ios.config.usesNonExemptEncryption` appropriately with the compliance owner; do not guess.

## Background tasks

`expo-background-task` uses WorkManager on Android and BGTaskScheduler on iOS through `expo-task-manager`.

- Define the task in module scope with `TaskManager.defineTask`; register it with `BackgroundTask.registerTaskAsync`.
- Scheduling is inexact: minimum interval is 15 minutes, default is about 12 hours, and the OS may delay further based on battery, network and usage.
- Only one native worker exists; multiple JS tasks share it and the last registration determines the interval.
- iOS simulators do not support the Background Tasks API; use a physical device.
- `triggerTaskWorkerForTestingAsync()` works only in development/debug builds.
- Tasks stop when the user kills the app and resume after restart; iOS swipe-away terminates differently from Android recent-app removal.
- Use `addExpirationListener` on iOS to save state when the system stops a task.
- Do not use background tasks for user-visible immediacy or guaranteed sync.

## Typed native adapter

```ts
type Availability = 'available' | 'unavailable' | 'denied';

export async function readNativeCapability(): Promise<Availability> {
  try {
    const permission = await NativeModule.getPermissionAsync();
    if (!permission.granted) return 'denied';
    return (await NativeModule.isAvailableAsync()) ? 'available' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}
```

Wrap the module, validate inputs, convert native errors into a small typed result, and remove every listener/subscription in cleanup. A JS reload cannot add a missing native module; rebuild the client.

## Checklist

- [ ] Link type matches the sensitivity of the flow.
- [ ] Universal/app-link verification is tested on a clean install.
- [ ] Initial URL is queued until router/auth readiness.
- [ ] Files use document versus cache deliberately; failures handled.
- [ ] Secrets are in secure storage with a deliberate accessibility level.
- [ ] Background work is deferrable and its scheduling limits are accepted.
- [ ] Native listeners are removed and errors are contained.
- [ ] A new binary is planned for every native/config change.

## Sources

- Expo, *Linking into your app* (updated 2026-07-17), https://docs.expo.dev/linking/into-your-app/ — accessed 2026-12-08.
- Expo, *Linking* (SDK 58; `expo-linking` ~58.0.17), https://docs.expo.dev/versions/latest/sdk/linking/ — accessed 2026-12-08.
- Expo, *FileSystem* (SDK 58; `expo-file-system` ~58.0.16), https://docs.expo.dev/versions/latest/sdk/filesystem/ — accessed 2026-12-08.
- Expo, *SecureStore* (SDK 58; `expo-secure-store` ~58.0.3), https://docs.expo.dev/versions/latest/sdk/securestore/ — accessed 2026-12-08.
- Expo, *BackgroundTask* (SDK 58; `expo-background-task` ~58.0.14), https://docs.expo.dev/versions/latest/sdk/background-task/ — accessed 2026-12-08.
- React Native, *Security* (RN 0.88; deep links, PKCE and secret storage; updated 2026-10-27), https://reactnative.dev/docs/security — accessed 2026-12-08.
