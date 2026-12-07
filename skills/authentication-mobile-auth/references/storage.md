# Secure token storage and backup exclusion

## When to load this reference

Load when you are choosing where a mobile app stores refresh tokens, access tokens or PKCE verifiers; when a legacy app uses `AsyncStorage`, `SharedPreferences`, `UserDefaults` or a file; when you must exclude secrets from iCloud or Google backup; or when a restore, passcode change or biometric enrolment invalidates stored keys.

## Asset storage map

| Asset | Where it belongs | Where it must never go |
|---|---|---|
| Refresh token | Keychain or Keystore-backed small secret store, narrowest accessibility, backup-excluded where possible | Preferences, files, SQLite, logs, crash metadata, analytics, clipboard |
| Access token | Memory for the active session; secure storage only if the app must survive process death without a refresh | URLs, notification payloads, shared app groups used by non-auth features |
| PKCE verifier and `state` | Memory for the duration of one attempt; secure storage only if a browser round trip can kill the process | Global singleton that survives across attempts, logs, deep-link parameters |
| ID token | Memory; persist only if a documented offline feature needs its claims | Long-lived storage used as the source of authorization |
| Provider password | Never held by the app | Any app storage, custom login form, crash report |
| Device or biometric unlock key | Keystore/Keychain with user-authentication or access-control flags | Derivable value such as a device ID, hard-coded constant, obfuscated string |
| Service or client secret | Does not belong in a public app | Binary, resources, remote config that ships the value |

A device identifier is not a secret. It can be read, spoofed or shared, and it does not prove possession.

## iOS Keychain

Use a Keychain item with an explicit accessibility class and an access group scoped to the app or intended extensions, with `kSecAttrSynchronizable` set deliberately.

| Accessibility class (examples; verify current SDK names) | Readable | Migrates in backup | Use |
|---|---|---|---|
| `WhenUnlocked` | Only while the device is unlocked | Yes, subject to backup encryption | Low-risk tokens that must survive restore |
| `AfterFirstUnlock` | After the first unlock following boot | Yes | Background refresh that must run while locked |
| `WhenUnlockedThisDeviceOnly` | Only while unlocked, never migrates | No | Refresh tokens on a single device |
| `AfterFirstUnlockThisDeviceOnly` | After first unlock, never migrates | No | Background refresh with device binding |
| `WhenPasscodeSetThisDeviceOnly` | Only with a passcode set, never migrates | No | High-value tokens that should disappear if the passcode is removed |

Add biometric or passcode access control only when the product needs a local gate. `biometryCurrentSet` invalidates the item when enrolment changes; `biometryAny` does not. Choose deliberately, handle the failure as a re-authentication event, and do not describe a local biometric prompt as server-side MFA.

## Android Keystore

Store a small number of secrets in a Keystore-backed encrypted store rather than inventing a file format:

| Mechanism | What it gives | What to verify |
|---|---|---|
| Android Keystore key + authenticated encryption | Key material is held by the Keystore, optionally hardware-backed | Key generation parameters, IV handling, associated data, API level support |
| Keystore key with user-authentication requirement | Unlock is bound to device credential or biometrics | Timeout, enrolment invalidation, behaviour when the credential is removed |
| Hardware-backed or StrongBox key | Stronger key isolation on supported devices | Availability is device-dependent; have a tested fallback, never a weaker silent one |
| `EncryptedSharedPreferences` or equivalent library | Convenience wrapper over Keystore-backed encryption | Maintenance status, version, backup behaviour and native implementation; do not assume it is current |

Keystore keys can be invalidated by lock-screen changes, biometric enrolment, factory reset, restore to another device or an OS upgrade. Catch the relevant exceptions, delete unusable ciphertext, clear the session and require sign-in. Do not fall back to plaintext when decryption fails.

## Cross-platform wrappers

React Native, Flutter and .NET MAUI wrappers are only as secure as their native implementation. Inspect the Keychain accessibility class or Keystore flags and whether they are configurable; whether a token ever reaches JavaScript-accessible storage, a file or a log; how key invalidation, biometric changes and restore are handled; backup and sync behaviour; and maintenance status and licence. A wrapper that encrypts with a key stored beside the ciphertext is not secure storage.

## Backup and device migration

| Platform | Default risk | Control |
|---|---|---|
| iOS app container | Files and preferences can be included in iCloud or encrypted local backup | Exclude token files, or keep tokens only in Keychain items marked `ThisDeviceOnly` |
| iOS Keychain | Items may migrate depending on accessibility class and backup type | Use a `ThisDeviceOnly` class for refresh tokens; require sign-in after restore |
| Android Auto Backup | Shared preferences, files and databases are included when backup is enabled | Set backup/extraction rules to exclude the auth store; verify on the target API level |
| Device-to-device migration | OS migration may copy app data, including encrypted stores whose keys do not travel | Treat restored ciphertext as invalid; require re-authentication |

Encryption alone is insufficient if the key travels with the ciphertext; backup exclusion ensures a copied blob is not a usable session.

## Migration from insecure storage

1. Inventory every key and file that currently holds a token or verifier, including framework caches and crash breadcrumbs.
2. Write new credentials to the secure store first, behind a version flag.
3. On the next successful refresh or sign-in, revoke the old token server-side, write the replacement securely, then delete the legacy value. If refresh is impossible, force one re-authentication rather than keeping the old token as a fallback.
4. Remove the old code path, add a test that fails if a token appears in the legacy location, and monitor re-login and refresh-failure rates during rollout.

A hard-coded, obfuscated or device-ID-derived key is not a secret. Reject that design and use platform secure storage.

## Local exposure outside storage

| Surface | Risk | Control |
|---|---|---|
| Logs, crash reports, analytics | Token or personal data leaves the device | Redact at the emitter; disable body logging on auth and payment paths |
| App-switcher snapshot | Sensitive screen captured when backgrounded | Cover or blur on background; clear the snapshot where the OS supports it |
| Screenshots and screen recording | Sensitive data captured by the user or malware | Block capture on sensitive screens where supported; do not claim it stops a compromised OS |
| Notifications | Token, message content or account identity exposed on the lock screen | Use generic content and fetch detail after unlock |
| Clipboard | Token copied by a convenience feature | Avoid copying tokens; clear or expire the clipboard where practical |
| Shared app group / extension | Extension reads the main app's secrets | Give extensions the narrowest shared item; separate access groups per purpose |

## Verification

- Inspect the app container, preferences, files, databases and logs on a test device; search for the token prefix and a known test value.
- Confirm the secure item exists with the expected accessibility or Keystore flags, and that a second item was not left behind.
- Back up, restore to a clean device, and confirm there is no usable session; then change the passcode or biometric enrolment and confirm the documented readable/locked behaviour.
- Upgrade the OS and app, run with logging and crash reporting enabled, and inspect what was emitted for an auth failure.

Record the platform, OS version, device model, app build and the exact storage location observed. Mark any check that could not run as `unverified`.

## Sources

- Apple, *Keychain Services* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/security/keychain-services
- Apple, *Restricting keychain item accessibility* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility
- Android, *Android Keystore system* (current documentation; checked 2026-12-07): https://developer.android.com/privacy-and-security/keystore
- Android, *Back up user data* and *Data extraction rules* (current documentation; checked 2026-12-07): https://developer.android.com/identity/data/autobackup
- OWASP, *Mobile Application Security Verification Standard (MASVS)* — storage and platform requirements, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASVS/
- OWASP, *Mobile Application Security Testing Guide (MASTG)* — local storage test techniques, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASTG/
