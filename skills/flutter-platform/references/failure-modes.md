# Platform failure modes

Load when a native integration fails, especially when it works on one platform or build mode and not another.

## Channels

| Symptom | Cause | Diagnosis | Recovery |
|---|---|---|---|
| `MissingPluginException` | Plugin not registered; channel name typo; platform unsupported | Compare channel names on both sides; check plugin platform support | Full restart; fix name; add a fallback |
| Dart future hangs | Native handler never calls `result` | Log before and after native work | Reply exactly once, including on error |
| `PlatformException` with empty message | Native exception escaped or generic error | Native logcat/Xcode console | Catch, map to stable code and message |
| Wrong argument type | Dart `Map<String, dynamic>` cast on native side | Inspect the argument | Validate and cast defensively |
| Handler runs twice | Listener registered on each build | Log registration count | Register once in the engine/controller |
| Works hot reload, not restart | Native code not recompiled | Build logs | Full rebuild |

## Permissions

| Symptom | Cause | Recovery |
|---|---|---|
| App terminates on first request (iOS) | Missing `Info.plist` usage string | Add the correct key and description |
| Permission dialog never appears (Android) | Not declared, or `targetSdk` behavior | Manifest entry; check target SDK |
| Always denied after one denial | Permanently denied | Explain and open app settings |
| Granted but feature fails | Permission granted, hardware or service disabled | Check device capability, location services, notification channel |
| Store rejection | Unused or unexplained permission | Remove it or justify it in the description |

## Storage

| Symptom | Cause | Recovery |
|---|---|---|
| Files disappear | Written to cache/temp | Use documents or support directory |
| Path works on one OS only | Hard-coded separator | `path.join` and `path_provider` |
| Secure value missing after reboot | Keychain accessibility too strict | Choose an appropriate accessibility level |
| Token still present after uninstall (iOS) | Keychain persists | Clear on logout and first run |
| Web crash on file access | `dart:io` on web | Guard with `kIsWeb` or conditional import |

## Deep links and notifications

| Symptom | Cause | Recovery |
|---|---|---|
| App opens, no navigation | Router not ready or path unhandled | Defer until initialized; validate route |
| Link ignored on Android | Intent filter or verification missing | Check filter, `assetlinks.json` |
| Link ignored on iOS | Associated domain or AASA missing | Check entitlement and `apple-app-site-association` |
| Cold start loses link | Only stream handled | Read the initial URI |
| Notification silent | Channel missing, permission denied, Do Not Disturb | Check channel, permission and device state |
| Scheduled alarm late | Battery optimization or inexact alarm | Document the limit; request exact-alarm where justified |

## Builds

| Symptom | Cause | Recovery |
|---|---|---|
| Manifest merge failure | Plugin `minSdk` higher than app | Raise `minSdk` |
| Gradle/AGP/Kotlin mismatch | Mixed plugin versions | Align versions; read the error chain |
| iOS build fails after plugin add | Deployment target too low or pods stale | Raise target; `pod install`/SPM resolve |
| Debug ok, release crashes | Shrinking, signing, entitlement | Reproduce a release build; compare configs |
| Flavor not found | Missing `--flavor` or product flavor | Match Gradle/Xcode scheme and flag |
| Signing error | No identity or wrong profile | Hand off to the owner; do not seek credentials |

## Reporting blocked work

When a device, signing identity, developer account or platform SDK is missing:

1. Name the exact command and error.
2. State which platform and build mode remain unverified.
3. Give the smallest safe next step.
4. Do not claim native behavior works from a successful compile or a channel mock.
