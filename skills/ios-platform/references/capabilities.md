# Capabilities

Load when wiring notifications, background tasks, widgets/extensions or deep links.

## Notifications

### Authorization

```swift
let center = UNUserNotificationCenter.current()
let granted = try await center.requestAuthorization(options: [.alert, .badge, .sound])
```

- Request in context, not at launch with no explanation.
- Options are a set: alert, badge, sound, provisional (quiet delivery), critical (needs an entitlement).
- The user can change the decision in Settings; re-read `notificationSettings()` rather than caching forever.
- Denied is a normal state: show an in-app alternative.

### Local notifications

```swift
let content = UNMutableNotificationContent()
content.title = "Standup"
content.body = "Your reminder is due"
content.sound = .default
content.userInfo = ["route": "standup"]

var components = DateComponents()
components.hour = 9
let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
let request = UNNotificationRequest(identifier: "standup", content: content, trigger: trigger)
try await center.add(request)
```

- Stable identifiers allow replacement/cancellation.
- Set a category with registered actions for interactive notifications.
- Handle delivery in `UNUserNotificationCenterDelegate`; decide foreground presentation explicitly.
- Time-sensitive/interruption levels require entitlements and user settings.

### Remote push

1. Enable the Push Notifications capability and `aps-environment`.
2. Get the device token via `registerForRemoteNotifications()` and send it to your server.
3. Server sends through APNs with the matching environment (sandbox vs production).
4. Handle payloads in the app delegate / scene, plus a notification service extension for media.

Never bake an APNs key into the app. Tokens change; re-register on every launch. Test on a real device.

## Background tasks

```swift
BGTaskScheduler.shared.register(forTaskWithIdentifier: "com.example.refresh", using: nil) { task in
    handle(task as! BGAppRefreshTask)
}

let request = BGAppRefreshTaskRequest(identifier: "com.example.refresh")
request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
try BGTaskScheduler.shared.submit(request)
```

- Register all identifiers before the app finishes launching; list them in `Info.plist` and `UIBackgroundModes`.
- Set the task's expiration handler and cancel cooperative work.
- Reschedule the next request when one runs.
- The system decides scheduling; simulate only in the debugger (`_simulateLaunchForTaskWithIdentifier`).
- Use `BGProcessingTask` for longer work, with `requiresNetworkConnectivity`/`requiresExternalPower` as appropriate.
- Never do a long migration or UI work in the background; reconcile on foreground.

## Widgets and extensions

- WidgetKit widgets are separate processes with strict memory limits and timeline-driven updates.
- Share data through an app group container; use a small shared schema module.
- App Intents configure widgets and expose actions.
- Timelines: `.atEnd`, `.after(date)`, or reload from the app via `WidgetCenter.shared.reloadTimelines(ofKind:)`.
- Live Activities require ActivityKit and a widget extension; keep updates small.
- Extensions must not perform schema migrations; the app owns those.

## Deep links and universal links

### URL scheme

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array><string>example</string></array>
  </dict>
</array>
```

Handle in SwiftUI with `.onOpenURL { url in ... }` or in UIKit through `application(_:open:options:)` / `scene(_:openURLContexts:)`.

### Universal links

1. Associated Domains entitlement: `applinks:example.com`.
2. Server hosts `https://example.com/.well-known/apple-app-site-association` over HTTPS, no redirects, correct `Content-Type`.
3. Include app IDs (`TEAMID.bundle.id`) and path components.
4. Entitlement must be in the provisioning profile.
5. Test from Messages/Notes, not by typing the URL in Safari. Reinstall after changes; Apple's CDN caches the association.

Routing:

- Parse the URL into a typed route, validate it, and reject unknown or malformed input.
- Authenticate before showing protected content; a link must not bypass authorization.
- Decide behavior when the app is cold, warm or already deep in a stack (reset vs push).

## Camera, location and other permissions

- Add the specific `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, etc. The key must match the API you call.
- Request when the feature is used, explain briefly, handle denied and restricted.
- Location: choose when-in-use vs always deliberately; always requires a stronger review justification.
- Use `LocalAuthentication` for biometric gating, not as a replacement for server authorization.

## App Intents and shortcuts

- Expose actions through App Intents so widgets, Shortcuts and Siri share one implementation.
- Keep intents small and perform real work in shared code, not in the intent itself.
- Test with the Shortcuts app and a widget configuration.

## Verification

```bash
xcrun simctl push <device> <bundle-id> payload.json   # simulator push, limited fidelity
xcrun simctl openurl <device> example://path
```

Device testing is still required for real APNs, background scheduling, universal links and widget refresh.
