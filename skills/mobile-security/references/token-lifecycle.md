# Token lifecycle

## When to load this reference

Load for choosing where to store tokens, fixing refresh races, designing revocation, or auditing logout.

## 1. Classify before storing

| Data | Typical lifetime | Where it belongs |
|---|---|---|
| Access token | Minutes | Memory first; Keychain/Keystore if it must survive background |
| Refresh token | Days-weeks | Keychain/Keystore-backed, strict accessibility, never plain storage |
| Biometric-gated key | Until invalidated | Keystore/Keychain with user-presence access control |
| Non-secret preferences | Long | Ordinary storage (`AsyncStorage`, `UserDefaults`, `SharedPreferences`) |
| Offline PII / database | Product-defined | Encrypted with a key held in secure storage |
| API secrets for third parties | N/A | Never in the app bundle; a mobile binary is not a secret store |

`AsyncStorage`, `SharedPreferences`, `UserDefaults`, SQLite and files are readable on a rooted/jailbroken device and often in backups. They are not secret stores.

## 2. Platform-backed storage

**iOS Keychain.** Set `kSecAttrAccessible` deliberately:

- `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` - strictest practical for foreground secrets; not migrated in backups.
- `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` - readable while locked after the first unlock since boot; needed for background work. Apple documents that items with this attribute do not migrate to a new device.
- `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` - unavailable if no passcode; deleted if the passcode is removed.

Choose the most restrictive option that meets the app's needs (Apple's guidance). Prefer `ThisDeviceOnly` for tokens so a restored backup does not carry them to another device.

**Android Keystore.** Keys live in a container and are non-exportable; you can require user authentication for key use. StrongBox is available on some devices (`FEATURE_STRONGBOX_KEYSTORE`) and gives stronger isolation, but not every device supports every algorithm. Use `BiometricPrompt` for the user-presence step and the Keystore to gate the cryptographic operation.

**Cross-platform wrappers.** Libraries such as `expo-secure-store` use the platform stores. Read the installed version's limits (value size, accessibility options, web fallback) before relying on them.

## 3. Session contract

State these explicitly and implement them:

1. **Access token** short-lived; attached to requests.
2. **Refresh token** long-lived, rotated on each use if the server supports rotation.
3. **Single-flight refresh:** the first 401 starts a refresh; concurrent 401s await the same promise; on success all queued requests retry once.
4. **Hard failure:** if refresh fails (expired/revoked), clear the session and route to login. Never loop.
5. **Revocation:** logout, password change and account deletion call the server to revoke, not just delete local tokens.
6. **Clock skew:** use server time or a tolerance for expiry checks.
7. **Offline expiry:** decide whether the app works offline past token expiry (read-only cache) or requires re-login.
8. **Multi-account:** isolate tokens and caches per account; switching must not leak one account's data into another.

## 4. Logout is a wipe

Audit every account-scoped store:

- tokens and refresh state
- HTTP/image caches
- queued or pending mutations
- database rows tied to the user
- WebView cookies and storage
- in-memory singletons and navigation state

Then revoke server-side. A logout that leaves a cached token or queued request is not a logout.

## 5. Biometric gate

- The prompt is UI; the security comes from a Keystore/Keychain key that requires user presence.
- Define the fallback: device credential, password, or no access.
- Invalidate keys when biometrics are re-enrolled if that fits the risk (Android supports configuring this).
- Do not treat "biometric succeeded" as authorization on the server; it only unlocks local material.

## 6. Verification

- Dump/inspect on-device storage on a test device: no tokens in plain files.
- Fire N concurrent requests with an expired access token: exactly one refresh, then success.
- Revoke the refresh token server-side: the app logs out once, no retry storm.
- Kill and restore: the session restores only per the contract.
- Logout: re-open the app and confirm no cached account data remains.
- Use test accounts only; never production credentials.
