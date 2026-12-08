# Data and security

Load when choosing storage, designing permission flows, or reconciling privacy declarations.

## Storage decision table

| Data | Use | Do not use |
|---|---|---|
| Auth tokens, API keys, passwords | Keychain | UserDefaults, plist, Core Data plaintext |
| Small preferences | UserDefaults / @AppStorage | Keychain (overkill), database |
| Structured records | SwiftData / Core Data / SQLite | UserDefaults |
| Large files, media, exports | FileManager in the container | Database blobs by default |
| Cache | Caches directory, URLCache | Documents (it gets backed up) |
| Shared with extension | App group container | Duplicated copies |

## Keychain

```swift
let query: [String: Any] = [
    kSecClass as String: kSecClassGenericPassword,
    kSecAttrService as String: "com.example.session",
    kSecAttrAccount as String: "token",
    kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    kSecValueData as String: data
]
SecItemAdd(query as CFDictionary, nil)
```

Rules:

- One service/account namespace per secret.
- Choose accessibility deliberately:
  - `WhenUnlockedThisDeviceOnly` for foreground secrets that need not survive a backup.
  - `AfterFirstUnlockThisDeviceOnly` for tokens needed by background work.
  - Avoid `Always` unless required and justified.
- `ThisDeviceOnly` prevents migration through encrypted backups. Decide whether that is desired.
- Update (`SecItemUpdate`) or delete-then-add; handle `errSecDuplicateItem` and `errSecItemNotFound`.
- Share with extensions through a Keychain access group in entitlements.
- Clear on logout; decide what happens on reinstall.
- Do not log the secret or include it in error descriptions.

## Files

- Documents: user-visible and backed up.
- Application Support: app data, backed up.
- Caches: evictable.
- tmp: transient.
- Set data protection for sensitive files, and exclude caches from backup.
- Use `FileManager.default.urls(for:in:)`, never hard-coded paths.
- For user-selected external files, use security-scoped bookmarks and balance `startAccessingSecurityScopedResource()`.

## App groups

```swift
let url = FileManager.default.containerURL(
    forSecurityApplicationGroupIdentifier: "group.com.example.shared"
)
```

- Entitlement `com.apple.security.application-groups` must exist in every participating target.
- Share the smallest possible schema; both app and extension may run different versions.
- Keychain sharing is separate (access groups), not the app group.

## Permission flow

Design per permission:

```
Explain in context → request → handle result
  granted → use the feature
  denied  → show why + link to Settings (UIApplication.openSettingsURLString)
  limited → offer what is available (photos, contacts)
  restricted → explain policy/device restriction
```

- Never request at launch without context.
- Never loop the prompt; iOS shows it once.
- Reset during development by uninstalling or using `simctl privacy`.
- Provide a manual path when denied.

## Privacy manifests

`PrivacyInfo.xcprivacy` is a property list describing:

- `NSPrivacyCollectedDataTypes`: data collected and linked to the user.
- `NSPrivacyAccessedAPITypes`: required-reason APIs and reason codes (for example file timestamps, UserDefaults, disk space).
- `NSPrivacyTracking`: whether tracking occurs, and domains if so.

Add it to the app target and each extension/SDK that needs it. Reconcile with:

- `Info.plist` usage strings.
- Entitlements (tracking, push).
- App Store Connect privacy answers.
- Third-party SDK manifests.
- ATT prompt if tracking.

## Threat model

- The device is untrusted at the boundary: validate deep links, pasteboard, files and network payloads.
- Local storage is protected by the OS and the user's passcode; treat backups and jailbroken devices as risks.
- Client-side checks can be bypassed; authorization belongs on the server.
- Avoid logging PII, tokens or full request bodies.
- Use App Transport Security; do not disable it broadly.

## Verification

```bash
plutil -p <app>/Info.plist | rg 'UsageDescription'
plutil -p <app>/PrivacyInfo.xcprivacy
codesign -d --entitlements :- <app>
```

Complete when each permission has a purpose string, each required-reason API has a manifest entry, secrets are in the Keychain with a stated accessibility, and declarations match behavior.
