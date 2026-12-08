# Sources

All sources accessed 2026-12-08. Platform APIs and store policy change; the installed SDK and current policy pages decide what applies.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| Keychain accessibility controls when an item is readable and whether it migrates in a backup; `ThisDeviceOnly` items do not migrate to a new device | Apple, *Restricting keychain item accessibility*, https://developer.apple.com/documentation/security/keychain_services/keychain_items/restricting_keychain_item_accessibility and *kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly*, https://developer.apple.com/documentation/Security/kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly | 2026-12-08 |
| `AfterFirstUnlock` items are readable after the first post-reboot unlock until restart; `WhenPasscodeSetThisDeviceOnly` is deleted if the passcode is removed | Apple, *kSecAttrAccessible* family, https://developer.apple.com/documentation/security/ksecattraccessible | 2026-12-08 |
| Privacy manifest records collected data types, required-reason APIs and tracking; SDKs on Apple's list must ship their own manifest | Apple, *Privacy manifest files*, https://developer.apple.com/documentation/bundleresources/privacy-manifest-files and *Third-party SDK requirements*, https://developer.apple.com/support/third-party-SDK-requirements/ | 2026-12-08 |
| Android Keystore stores non-exportable keys and can require user authentication; StrongBox is available on some devices | Android Developers, *Android Keystore system*, https://developer.android.com/privacy-and-security/keystore | 2026-12-08 |
| Runtime permissions are requested at use time and can be revoked in Settings | Android Developers, *Request runtime permissions*, https://developer.android.com/training/permissions/requesting | 2026-12-08 |
| Play data safety declares collection/sharing, security and deletion | Google Play Help, https://support.google.com/googleplay/android-developer/answer/10787469 | 2026-12-08 |
| Expo SecureStore wraps platform secure storage; read the installed version's limits | Expo, https://docs.expo.dev/versions/latest/sdk/securestore/ | 2026-12-08 |
| Google Play requires new apps/updates to target Android 16 (API 36) since 2026-08-31 | Play Console Help, https://support.google.com/googleplay/android-developer/answer/11926878 | 2026-12-08 |
| Apple requires the iOS 27 SDK from April 2027; current uploads use Xcode 26 / iOS 26 SDK | Apple, https://developer.apple.com/app-store/submitting/ | 2026-12-08 |
| React Native 0.88.x is the active stable line | React Native, https://reactnative.dev/releases/overview | 2026-12-08 |

## Pages consulted

- https://developer.apple.com/documentation/security/keychain_services
- https://developer.apple.com/documentation/security/keychain_services/keychain_items/restricting_keychain_item_accessibility
- https://developer.apple.com/documentation/security/ksecattraccessible
- https://developer.apple.com/documentation/Security/kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
- https://developer.apple.com/documentation/bundleresources/privacy-manifest-files
- https://developer.apple.com/support/third-party-SDK-requirements/
- https://developer.android.com/privacy-and-security/keystore
- https://developer.android.com/training/permissions/requesting
- https://source.android.com/docs/security/features/biometric
- https://support.google.com/googleplay/android-developer/answer/10787469
- https://docs.expo.dev/versions/latest/sdk/securestore/
- https://support.google.com/googleplay/android-developer/answer/11926878

## Cautions

- Keychain and Keystore behavior varies by OS version and device (StrongBox, biometric class). Verify on the target devices.
- Apple's required-reason API list and SDK list are reviewed and can change; regenerate the privacy report before submitting.
- Play data-safety policy and target-API requirements change yearly.
- A library's README is not a substitute for reading its installed version's behavior.
- Do not cite a page as reviewed without opening and dating it.
