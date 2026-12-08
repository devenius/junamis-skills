# Failure modes

Load when a platform capability fails silently or behaves differently on device.

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Permission prompt never appears | Missing/mismatched purpose string, already-decided state, or requesting off main actor | `Info.plist` keys, `UNUserNotificationCenter.getNotificationSettings`, app reinstall | Add the exact key, request in context, handle denied; uninstall to reset during development. |
| Push registration returns an error | No push capability/entitlement, no APNs environment, simulator | Entitlements, device console, `didFailToRegisterForRemoteNotificationsWithError` | Fix capability and profile; test on device. |
| Push arrives in development but not TestFlight | Sandbox vs production APNs token/environment mismatch | `aps-environment`, server environment | Configure both server environments and re-register tokens. |
| Background task never executes | Identifier not registered/permitted, no budget, or capability missing | `Info.plist`, `BGTaskScheduler` logs, debugger simulation | Register before launch, add `UIBackgroundModes`, reschedule, test with the debugger command. |
| Widget shows old data | App and widget use different containers, or timeline not reloaded | App group paths, `WidgetCenter` calls | Share the container, reload timelines after writes, add a timeline policy. |
| Widget crashes | Heavy work, migration or large files in the extension | Extension crash logs, memory limit | Move work to the app; keep the widget read-only and small. |
| Keychain read fails in extension | Different access group or accessibility before first unlock | Entitlements, `kSecAttrAccessGroup`, `kSecAttrAccessible` | Align groups and choose an accessibility that fits background timing. |
| Universal link opens Safari | AASA not served correctly, entitlement missing, association cached | `curl` AASA, entitlements, Apple's CDN status, reinstall | Fix server file and entitlement, reinstall, test from Messages. |
| Deep link bypasses auth | Route shown before session check | Routing code | Gate protected routes on authentication and authorization. |
| ATS blocks a request | HTTP or weak TLS | Xcode console error with domain | Fix the server; scope any exception narrowly. |
| Requests hang offline | No timeout, waiting for connectivity without feedback | Session config, `waitsForConnectivity` | Set timeouts, show offline state, retry with backoff. |
| 401 refresh storm | Every request refreshes independently | Logs around refresh | Serialize refresh in an actor and retry originals once. |
| Privacy rejection for data collection | App Store answers, manifest and SDK behavior disagree | Privacy manifest, usage strings, SDK docs | Reconcile declarations; remove SDKs that cannot be justified. |
| Required-reason API rejection | Missing `NSPrivacyAccessedAPITypes` entry | `PrivacyInfo.xcprivacy`, third-party manifests | Add the correct category and reason code. |
| Token in UserDefaults discovered | Convenience shortcut | Search `UserDefaults` for token keys | Migrate to Keychain, rotate the token, remove the old value. |
| Capability works in debug, not release | Different entitlements/configuration or cached provisioning | Compare build settings and entitlements per configuration | Make capabilities consistent across configurations. |
| Extension and app fight over the database | Concurrent access across processes | Store lock errors, container paths | Use app group + WAL / coordinated access; app owns migrations. |

## Reporting

Always state whether verification was on simulator or signed device, and which capability could not be tested. Push, universal links, background tasks and Keychain sharing are routinely unverifiable in a simulator; do not claim they passed.
