---
name: mobile-security
description: "Harden the device-side trust boundary of a mobile app: classify data, store secrets in Keychain/Keystore-backed storage, design access/refresh token lifecycle with single-flight refresh and revocation, wipe state on logout, request permissions just in time with rationale and denial recovery, validate deep links and intents, handle certificate trust and pinning trade-offs, mask screenshots and notifications, and complete privacy manifests and data-safety declarations. Use for token storage, refresh races, over-permissioning, WebView bridges, jailbreak/root signals or PII exposure. Does not own server authorization or signing credentials."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile security

On mobile the device is the trust boundary: it can be lost, shared, rooted, backed up or inspected, and every deep link or intent is untrusted input. This skill decides where credentials and personal data live, how a session is created, refreshed, revoked and wiped, which permissions are requested and why, and what the app declares to users, stores and regulators.

It does not own server-side token issuance or authorization policy (`authentication`, `authentication-authorization`), general secret management (`security-secrets`), or signing credentials (`mobile-release`). Client checks never replace server authorization.

## Purpose and activation

Activate when the task is to:

- choose where to store access/refresh tokens or other secrets on device;
- fix a refresh race, a logout that does not log out, or a session that survives a password change;
- design a permission strategy or fix an over-permissioned app;
- validate deep links, app links, intents or a WebView bridge;
- decide certificate handling or whether to pin;
- mask sensitive screens, notifications, clipboard or logs;
- complete an Apple privacy manifest or a Play data-safety form;
- threat-model a lost/shared/rooted device.

Outcome: a data classification, a storage choice per class, a session contract, a permission inventory with denial paths, declaration changes and residual risks that need an owner's sign-off.

## When not to use

- The task is OAuth scopes or server-side authorization: use `authentication-authorization` (and `authentication-oauth-oidc` for grants).
- The task is rotating a signing certificate or uploading a build: use `mobile-release`.
- The task is only the biometric prompt's visual design: use `mobile-ux`; this skill owns the key material and fallback policy.
- The task is offline conflict resolution or encryption of a local database as a data feature: use `mobile-data`; this skill decides what must be encrypted and with which key.
- The task is general secret handling in a repository or CI: use `security-secrets`.
- The task is a WebView's rendering or performance: use the relevant UI skill; this skill covers the bridge and content trust.

## Project discovery

| Area | Evidence |
|---|---|
| Framework and version | React Native/Expo (`package.json`, `app.json`), Flutter (`pubspec.yaml`), native iOS/Android. Storage and permission APIs differ by version. |
| Existing secret storage | Search for `AsyncStorage`, `SharedPreferences`, `UserDefaults`, SQLite, plain files, `expo-secure-store`, Keychain/Keystore libraries. |
| Token model | Access/refresh lifetimes, rotation, revocation endpoint, multi-account, biometric gate. Read the auth client and interceptors. |
| Permissions declared | `Info.plist` usage strings, `AndroidManifest.xml`, runtime requests, and which features actually use each. |
| Deep links | URL schemes, universal/app links, associated domains, intent filters, and what each route can do. |
| Network | ATS settings, Android network-security-config, pinning, WebView origins. |
| Data inventory | What is collected, by the app and by each SDK, and where it goes. Needed for manifests. |
| Logging/analytics | Crash reporting, analytics, log levels, what is captured on a failing request. |
| Compliance | Region, regulated data (health, payment, children), retention and deletion policy, owner for legal sign-off. |
| Acceptance | The device scenarios that must pass and the declarations that must match the binary. |

If the data classes or the current storage cannot be established, stop before recommending storage.

## Workflow

1. **Classify the data.** Tokens, credentials, PII, payment data, health data, analytics identifiers. For each record sensitivity, lifetime and whether it may persist offline.
2. **Map the flows.** Login, refresh, logout, password reset, account switch, biometric unlock, deep-link auth callback, permission-gated features. Include failure at every step.
3. **Choose storage per class.** Session secrets in Keystore/Keychain-backed storage; non-secret preferences in ordinary storage; large offline data encrypted with a key held in secure storage. Never in bundle config or source.
4. **Design the session contract.** Single-flight refresh, a hard-failure path that clears the session, revocation on logout, no retry loop against an expired refresh token.
5. **Minimize permissions.** Remove unused declarations, request at the moment of need, explain why, support denial and settings recovery. Verify both platforms' manifests and policy requirements.
6. **Harden exposure.** Redact logs, mask sensitive notifications, block screenshots on sensitive screens if the product requires it, clear the clipboard where appropriate, and scope deep links.
7. **Review privacy declarations.** Match actual collection and each SDK's behavior to the privacy manifest and data-safety form. Escalate legal judgments to the owner.
8. **Verify on a device.** Inspect storage, kill/restore, fire parallel 401s, deny permissions, revoke the refresh token, abuse a deep link, and check the app switcher. Do not use production accounts.
9. **Report.** State storage choices, permission inventory, residual risks, declarations changed, and what needs security/legal sign-off. Never claim a privacy approval was obtained.

### Threat model

Name the adversary before choosing a control. Each row pairs a realistic threat with the control that actually helps and the ones that only look like help.

| Threat | Realistic control | Weak or misleading control |
|---|---|---|
| Lost or stolen unlocked device | Strict Keychain accessibility, biometric-gated key, short token lifetime, server revocation | Hiding the token in obfuscated code |
| Shared device / multi-account | Per-account isolation, wipe on switch, clear caches | A PIN screen without clearing stored data |
| Malicious app claiming a URL scheme | Verified universal/app links, auth + confirmation for privileged actions | Validating only the scheme name |
| Rooted/jailbroken device | Signal only; rely on server-side authorization and short-lived tokens | Treating root detection as a guarantee |
| Backup extraction | `ThisDeviceOnly` Keychain items, backup exclusion, encryption with a non-backed-up key | Plain SQLite in the app sandbox |
| Network interception | Platform trust, correct ATS/network-security-config, optional pinning with rotation plan | Disabling TLS validation |
| Overlay / accessibility abuse | Don't trust input for security decisions; confirm sensitive actions | Assuming the system UI cannot be imitated |
| Malicious WebView content | Trusted origins only, minimal bridge, validate arguments | Exposing native secrets to JS |

Client controls raise cost; they never replace server enforcement.

## Correctness, security and operations

- **Platform-backed storage.** iOS Keychain and Android Keystore-backed storage (for example `expo-secure-store` or a maintained library). Choose the accessibility class deliberately: `AfterFirstUnlock` is readable while the device is locked after a reboot-unlock, so it is for background needs, not refresh tokens that should require an unlock. `WhenUnlockedThisDeviceOnly` is stricter and excluded from backup migration.
- **Plain storage is not a secret store.** `AsyncStorage`, `SharedPreferences`, `UserDefaults`, SQLite and files are readable on a rooted/jailbroken device or from a backup. Migrate and delete old copies.
- **Single-flight refresh.** Parallel 401s must share one refresh promise and queue their retries. A rotated refresh token invalidates the others and logs the user out.
- **Logout is a wipe.** Clear tokens, caches, queued mutations, images and WebView cookies, and revoke server-side. Account-scoped state must not survive.
- **Permission dead ends.** Rationale before the OS prompt, degraded behavior on denial, and a path to Settings on "don't ask again".
- **Deep links are untrusted.** Validate scheme/host/path, require authentication, confirm before privileged actions, and prefer verified universal/app links over custom schemes for sensitive flows.
- **Certificate trust.** Keep platform trust by default. Pinning adds real protection against a network attacker but creates a rotation/lockout risk; adopt it only with a backup pin and an operational rotation plan, and never disable TLS validation.
- **Exposure surfaces.** Logs, crash breadcrumbs, analytics, clipboard, app-switcher snapshots, lock-screen notifications, keyboard suggestions for sensitive fields, and WebView bridges.
- **Backups.** Exclude sensitive files or encrypt with a key that is not backed up, per product policy.
- **Device integrity signals.** Jailbreak/root detection is a signal, not a guarantee; avoid security theater and don't treat it as authorization.
- **Privacy declarations.** Each SDK declares its own collection; the app's form must match the aggregate. Apple rejects invalid manifests; Play rejects mismatched data-safety answers.

## Failure modes and recovery

- **Secrets in plain storage.** Recovery: migrate to Keychain/Keystore-backed storage, delete the old values, clear logs and caches.
- **Token leakage in logs/crash reports.** Recovery: redact centrally, purge artifacts, rotate the token, and check analytics for the same fields.
- **Refresh stampede.** Recovery: one shared refresh, a queue for pending requests, and a single retry after success.
- **Logout that is not logout.** Recovery: audit all account-scoped storage and cookies, wipe, revoke.
- **Over-permissioning / missing usage string.** iOS can crash or reject when a permission is requested without its string. Recovery: remove unused permissions and add accurate descriptions.
- **Unsafe deep link.** Recovery: require auth and confirmation, validate route parameters, prefer verified links.
- **Pinning lockout.** Recovery plan: backup pin, remote config to disable pins if the app supports it, forward fix. Prevention: rotation plan first.
- **Screenshot/notification leak.** Recovery: add masking, clear the app switcher snapshot, redact notifications.
- **Mismatched declaration.** Recovery: inventory SDKs, correct the manifest/data-safety form, re-submit.
- **Blocked verification.** If no device is available, state which scenarios are unverified; do not claim them tested.

## Verification and completion criteria

- Inspect on-device storage to confirm no token/PII in plain storage.
- Kill and restore the app; check the session restores only as intended.
- Fire several concurrent 401s and verify one refresh, then success, then a hard-fail logout when refresh fails.
- Deny each permission, then recover via Settings; check the degraded UI.
- Revoke the refresh token server-side and confirm the app logs out rather than loops.
- Open malformed, expired and unauthorized deep links.
- Check the app switcher, a lock-screen notification and a screen recording on a sensitive screen.
- Cross-check the privacy manifest/data-safety answers against the SDK inventory.
- Report residual risks and any item that needs security/legal sign-off.

Completion test: secrets are absent from plain storage and logs, refresh is single-flight, denied permissions recover, and a device check confirms the session lifecycle. Never claim a store or privacy approval was obtained.

## Related first-party skills

- `mobile` - parent family and framework detection.
- `authentication`, `authentication-mobile-auth` - OAuth/OIDC mobile flows, PKCE, token issuance, session and revocation semantics.
- `authentication-authorization` - server-side authorization; never substitute client checks.
- `security-secrets` - secret handling principles and leakage response.
- `security-privacy` - privacy impact, minimization and disclosure practice.
- `mobile-data` - offline persistence, encryption at rest and logout wiping of queued data.
- `mobile-release` - store privacy declarations, signing ownership and submission; this skill supplies the inventory.
- `mobile-ux` - permission rationale, biometric prompts and sensitive-screen presentation.
- `mobile-testing` - device verification of storage, permissions and deep-link abuse.
- `android`, `ios` - platform manifest, entitlement and Keychain/Keystore mechanics.

Do not load the whole security catalog for a token-storage question. Never let client-side checks stand in for server authorization.

## External recommendations

- `expo-official` - optional Expo SecureStore, permissions and config-plugin guidance when Expo is detected; verify the selector and current SDK applicability.
- `vercel-native` - optional React Native architecture guidance; not a security authority.

Recommendations are unbundled and never a permission grant. Official Apple, Android and Expo security documentation is the fallback.

## Sources

- Apple, *Keychain Services* and *Restricting keychain item accessibility*, https://developer.apple.com/documentation/security/keychain_services and https://developer.apple.com/documentation/security/keychain_services/keychain_items/restricting_keychain_item_accessibility, checked 2026-12-08.
- Apple, *Privacy manifest files*, https://developer.apple.com/documentation/bundleresources/privacy-manifest-files, checked 2026-12-08.
- Android Developers, *Android Keystore system*, https://developer.android.com/privacy-and-security/keystore, checked 2026-12-08.
- Android Developers, *Request runtime permissions*, https://developer.android.com/training/permissions/requesting, checked 2026-12-08.
- Google Play Help, *Data safety*, https://support.google.com/googleplay/android-developer/answer/10787469, checked 2026-12-08.
- Expo, *SecureStore*, https://docs.expo.dev/versions/latest/sdk/securestore/, checked 2026-12-08.

Store privacy requirements change; re-verify before release. See `references/sources.md`.

## Reference map

- `references/token-lifecycle.md` - load for storage choice, refresh/rotation, revocation and logout state.
- `references/permissions-and-privacy.md` - load for permission strategy, platform declarations and privacy manifests.
- `references/data-exposure-and-links.md` - load for logs, screenshots, deep links, WebView and pinning.
- `references/sources.md` - load when a claim depends on a platform API, accessibility class or policy.
