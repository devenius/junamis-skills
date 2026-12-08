# Permissions and notifications

## When to load this reference

Load when declaring or requesting a device permission, designing denial recovery, registering a push token, creating Android channels, handling notification events, or mapping a notification tap to a route.

## Permission flow

1. **Declare only what is used.** iOS needs an accurate purpose string for camera, photos, microphone, location, contacts, Bluetooth and tracking. Android needs the manifest permission. In CNG projects express these through the library's config plugin or the app config; inspect the generated manifest/plist after prebuild.
2. **Explain before the prompt.** Show a short rationale at the moment the feature is used, not on first launch and not for a feature the user did not choose.
3. **Request the specific permission.** Use the module's `get*PermissionsAsync` first, then `request*PermissionsAsync` only when the status is undetermined.
4. **Branch on the response.** Handle `granted`, `denied` with `canAskAgain`, and permanently denied. A permanent denial needs a settings path (`Linking.openSettings()`), not another prompt.
5. **Degrade honestly.** Hide or disable the feature with a reason; never leave a blank screen or a spinner.
6. **Reset between tests.** Simulator/device settings can reset the prompt state; test grant, deny, permanent denial and recovery.

## Declaration matrix

| Capability | iOS declaration | Android declaration | Runtime API family |
|---|---|---|---|
| Camera | `NSCameraUsageDescription` | `android.permission.CAMERA` | Camera permission |
| Photos/media | `NSPhotoLibraryUsageDescription` and add/save strings as applicable | Media permissions for the target API level | Media library permission |
| Microphone | `NSMicrophoneUsageDescription` | `android.permission.RECORD_AUDIO` | Audio permission |
| Location | `NSLocationWhenInUseUsageDescription`; background string only if used | `ACCESS_FINE_LOCATION`/`ACCESS_COARSE_LOCATION`; background only if used | Location permission |
| Bluetooth | `NSBluetoothAlwaysUsageDescription` where required | Bluetooth permissions for the target API level | Bluetooth permission |
| Tracking | `NSUserTrackingUsageDescription` | Not applicable | Tracking transparency |
| Notifications | No usage string for local notifications; APNs entitlement for remote | `POST_NOTIFICATIONS` behaviour from API 33; channel required first | Notifications permission |
| Face ID / biometrics | `NSFaceIDUsageDescription` | Keystore-backed authentication | SecureStore `requireAuthentication` |

Exact keys and API-level behaviour vary by SDK and OS. Read the installed module's current documentation and the generated manifest rather than copying a key from memory.

## Notification setup

1. Install `expo-notifications` (and `expo-constants` when resolving the project ID). Add the `expo-notifications` config plugin for icon, color, sounds, default channel and iOS remote/background options.
2. On Android, create a notification channel with `setNotificationChannelAsync` before requesting a token. Since Android 13 the notification permission prompt is tied to a channel; the OS prompt will not appear until at least one channel exists.
3. Request permission, then obtain an Expo push token with `getExpoPushTokenAsync({ projectId })` or a native device token with `getDevicePushTokenAsync`. Handle offline/timeout failures and retry later.
4. Register the token with the backend after login and on token rollover via `addPushTokenListener`; remove the old token on logout.
5. Set a foreground handler with `setNotificationHandler` and decide banner/list/sound/badge behaviour deliberately.
6. Add `addNotificationReceivedListener` for received events and `addNotificationResponseReceivedListener` for taps. Remove both subscriptions on cleanup.
7. For terminated/background handling, use `expo-task-manager` and `registerTaskAsync`; define the task in module scope loaded early by the app. iOS background notifications need the `remote-notification` background mode and a data-only payload.
8. Test foreground, background and terminated taps, plus duplicate delivery and a tap while logged out.
9. Android exact alarms are a separate permission and policy surface; not every app qualifies. Do not add exact-alarm permissions speculatively.

## Tap-to-route rules

- Treat `content.data` as untrusted input: validate the path, allowlist routes and reject unexpected parameters.
- Route once. Clear a consumed initial response so a relaunch does not repeat navigation.
- Queue the initial notification URL until the router and auth gate are ready; never navigate into a protected screen before the session is known.
- Do not put access tokens or sensitive order details in the payload. A lock-screen preview may expose the body.
- On a cold start, distinguish "app opened normally" from "app opened by tapping a notification".

## Checklist

- [ ] Each permission has a user-facing reason and a just-in-time request.
- [ ] Denial, permanent denial and settings recovery are implemented and tested.
- [ ] No unused permission is declared; merged manifests were inspected.
- [ ] Android channel exists before token registration.
- [ ] Token registration, rollover and logout removal are handled.
- [ ] Foreground/background/terminated notification events are tested.
- [ ] Tap payloads are validated and routed once after auth readiness.
- [ ] Decryption/export-compliance and privacy declarations are reviewed by the owner.

## Sources

- Expo, *Notifications* (SDK 58; `expo-notifications` ~58.1.11; permissions, channels, handlers, background tasks), https://docs.expo.dev/versions/latest/sdk/notifications/ — accessed 2026-12-08.
- Expo, *Expo push notifications setup* (updated 2026-11-02), https://docs.expo.dev/push-notifications/push-notifications-setup/ — accessed 2026-12-08.
- Expo, *SecureStore* (SDK 58; `expo-secure-store` ~58.0.3; Face ID permission), https://docs.expo.dev/versions/latest/sdk/securestore/ — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0; permissions, Info.plist, entitlements), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
