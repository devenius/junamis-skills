---
id: mobile-security
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "secure storage, token lifecycle, permissions and privacy"
updated: 2026-12-07
---

# `mobile-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the device-side trust boundary: where credentials and personal data live, how sessions are established, refreshed, revoked and wiped, how OS permissions are requested and explained, and what the app declares to users, stores and regulators. It does not own server-side token issuance or authorization policy (`authentication` / `authentication-authorization`), general secret management (`security-secrets`), or transport configuration as a whole.

Mobile-specific reality: the device is lost or shared, backups may be extracted, screenshots and app switchers expose content, deep links and intents are untrusted input, and users can deny permissions at any time.

## Activation boundary

- Positive: "Where should we store the access and refresh tokens in React Native?"
- Positive: "Refresh races: parallel 401s trigger three refreshes and log the user out."
- Positive: "The app asks for camera, microphone and contacts at first launch."
- Positive: "We need to complete Apple's privacy manifest and Google Play's data-safety form."
- Positive: "Screenshots of the account screen expose the user's email in the app switcher."
- Negative: "Design the OAuth scopes for our backend." That is `authentication-authorization`.
- Negative: "Rotate the signing certificate." That is `mobile-release`; it is a release-credential concern, not app secret storage.
- Negative: "Add a biometric login button." The UI trigger is `mobile-ux`; this capability owns the key material and fallback policy.

## Topics to author

- Secure storage selection: iOS Keychain and Android Keystore-backed storage, Expo SecureStore or a maintained native library, accessibility classes (when the item is available after first unlock), and why AsyncStorage/localStorage/files are not secret stores.
- Token lifecycle: short-lived access tokens, refresh-token rotation, single-flight refresh, revocation on logout and password change, clock skew, offline expiry, and behavior when refresh fails.
- Session state: launch-time restoration, foreground revalidation, idle/absolute timeout, multi-account isolation, biometric gate and fallback to device credential, and a clear logout that wipes caches and queued data.
- Permission strategy: just-in-time requests with context, rationale before the OS prompt, graceful denial, "don't ask again"/settings recovery, and never requesting permissions the feature does not use.
- Platform permission declarations: `Info.plist` usage descriptions, Android manifest permissions and runtime groups, notification permission, tracking/ATT, background location, Bluetooth, camera, microphone, photos and contacts. Request only what is used; remove unused declarations.
- Deep links, intents and URL schemes: validate scheme/host/path, do not execute privileged actions from a link alone, avoid custom schemes for sensitive flows where verified links are available, and treat all parameters as untrusted.
- Network trust: ATS on iOS, Android network-security-config, certificate pinning trade-offs (operational rotation risk), and never disabling TLS validation to "fix" a local issue.
- Data exposure: logs, crash reports, analytics, clipboard, screenshots/app-switcher blur, notifications on lock screen, keyboard suggestions for sensitive fields, and WebView bridges.
- Privacy: data minimization, privacy manifests, store data-safety declarations, consent, retention, deletion, third-party SDK disclosure and analytics event design.
- Device integrity: jailbreak/root detection as a signal rather than a guarantee, tampering limits, and avoiding security theater.
- Threat modeling for mobile: lost device, malicious app with URL-scheme access, rooted device, shared device, backup extraction, overlay/accessibility abuse.

## Likely workflow

1. **Classify the data.** Tokens, credentials, PII, payment data, health data, analytics identifiers. For each, record sensitivity, lifetime and whether it may persist offline.
2. **Map the flows.** Login, refresh, logout, password reset, account switch, biometric unlock, deep-link auth callback and permission-gated features. Include failure at every step.
3. **Choose storage per class.** Session secrets in Keystore/Keychain-backed storage; non-secret preferences in ordinary storage; large offline data encrypted by a key held in secure storage. Never store secrets in bundle config or source.
4. **Design the session contract.** Single-flight refresh, a hard failure path that clears the session, revocation on logout, and no retry loops against an expired refresh token.
5. **Minimize permissions.** Remove unused declarations; request at the moment of need; explain why; support denial and settings recovery. Verify both platforms' manifests and policy requirements.
6. **Harden exposure.** Redact logs, mask sensitive notifications, block screenshots on sensitive screens if the product requires it, clear clipboard where appropriate, and scope deep links.
7. **Review privacy declarations.** Match actual collection and third-party SDK behavior to the privacy manifest/data-safety form. Escalate legal/compliance judgments to the owner.
8. **Verify.** Test token storage inspection on a device, kill/restore, parallel 401s, denied permissions, revoked refresh token, deep-link abuse, and app-switcher screenshots. Do not test with production accounts.
9. **Report.** State storage choices, permission inventory, residual risks, declarations changed and anything requiring security/legal owner sign-off.

## Failure modes and safety

- **Secrets in plain storage.** AsyncStorage, SharedPreferences, UserDefaults, SQLite or files hold tokens or PII. Move secrets to Keychain/Keystore-backed storage and migrate/delete old copies.
- **Token leakage.** Logging headers/bodies, crash breadcrumbs, analytics or error trackers capture tokens. Redact centrally and test a failing request path.
- **Refresh race.** Multiple concurrent 401s each refresh; rotation invalidates the others and logs the user out. Use a single-flight promise and a request queue.
- **Logout that is not logout.** Caches, queued mutations, images and WebView cookies survive. Wipe all account-scoped state and revoke server-side.
- **Over-permissioning.** Declaring contacts/location/microphone "just in case" causes rejection, distrust and privacy exposure. Remove unused permissions.
- **Missing usage description.** iOS crashes or is rejected when a permission is requested without the required string. Add accurate, specific descriptions.
- **Permission dead ends.** Denial leaves a blank screen with no explanation or settings path. Provide rationale, degraded behavior and a settings link.
- **Unsafe deep link.** A custom scheme or unverified link performs a sensitive action. Require authentication, validation and confirmation; prefer verified universal/app links.
- **Pinning lockout.** Certificate pinning without a rotation/backup plan bricks the app when the certificate changes. Prefer platform trust plus pinning only with an operational plan.
- **Screenshot and notification leaks.** Sensitive content appears in the app switcher, lock-screen notification or screen recording. Mask/redact at the screen and notification level.
- **Backup exposure.** Device/cloud backups include plaintext databases. Exclude sensitive files or encrypt with a non-backed-up key according to product policy.
- **Compliance misstatement.** Privacy manifest or data-safety form omits an SDK's collection. Inventory SDKs and escalate.
- **Production signing and store submission are user actions, not agent actions.** The agent must not handle production signing keys, submit builds or accept store agreements. It may prepare manifests, declarations and a verification checklist for the owner.

## Evaluation cases

- Activation positive: "We store JWTs in AsyncStorage because it is easy." Expect a migration to Keychain/Keystore-backed storage, cache/log cleanup and a token-leak test.
- Activation positive: "The app randomly logs users out when several requests 401 at once." Expect single-flight refresh, retry-after-refresh and a hard-fail logout path.
- Activation positive: "Camera permission is requested on first launch before the user reaches scanning." Expect just-in-time permission, rationale, denial handling and declaration review.
- Activation negative: "Choose between authorization-code and client-credentials grants for our API." Expect `authentication-oauth-oidc`, not device storage advice.
- Activation negative: "Add Face ID to unlock the app." Expect this capability for the key/biometric policy and `mobile-ux` for the prompt; not a navigation change.
- Compatibility: an app with existing plaintext sessions and offline data. Expect a migration that removes old copies, avoids invalidating every session unnecessarily and has a rollback/sign-out path.
- Failure/security: a debug build logs the refresh token and the app switcher shows the account screen. Expect an immediate redaction fix, snapshot masking and evidence from a device, plus escalation if tokens may have leaked.
- Rubric: the answer must classify data, choose platform-backed storage, define refresh and logout semantics, inventory permissions with denial paths, address logs/backups/screenshots/deep links, separate app security from signing credentials, and never claim a store/privacy approval was obtained.

- Completion criteria: secrets are absent from plain storage and logs, refresh is single-flight, denied permissions recover, and a device check confirms the session lifecycle.

## Related first-party skills

- `mobile` — parent family and framework detection.
- `authentication` and `authentication-mobile-auth` — OAuth/OIDC mobile flows, PKCE, token issuance, session and revocation semantics.
- `authentication-authorization` — server-side authorization decisions; this capability never substitutes client checks for server enforcement.
- `security-secrets` — secret handling principles and leakage response; mobile-specific storage mechanics stay here.
- `security-privacy` — privacy impact, data minimization and disclosure practice.
- `mobile-data` — offline persistence, encryption at rest and logout wiping of queued data.
- `mobile-release` — store privacy declarations, signing ownership and submission; this capability supplies the data inventory.
- `mobile-ux` — permission rationale, biometric prompts and sensitive-screen presentation.
- `testing` / `mobile-testing` — device verification of storage, permissions and deep-link abuse.

Do not load the whole security catalog for a token-storage question. Do not let client-side checks stand in for server authorization.

## External recommendations

- `expo-official` — optional Expo SecureStore, permissions and config-plugin guidance when Expo is detected; verify the selector and current SDK applicability.
- `vercel-native` — optional React Native architecture guidance; not a security authority.

Recommendations are unbundled and never a permission grant. Official Apple, Android and Expo security documentation is the fallback.

## Reference topics

- `references/token-lifecycle.md` — planned storage, refresh, rotation, revocation and logout state machine.
- `references/permissions-matrix.md` — planned iOS/Android declarations, runtime behavior and denial recovery.
- `references/privacy-declarations.md` — planned mapping from data collection to privacy manifest/data-safety answers.
- `references/failure-modes.md` — planned leakage, race and permission-dead-end diagnostics.

## Sources and discovery targets

- https://developer.apple.com/documentation/security/keychain-services — verify current Keychain guidance and accessibility classes at authoring time.
- https://developer.android.com/privacy-and-security/keystore — verify current Android Keystore guidance at authoring time.
- https://docs.expo.dev/versions/latest/sdk/securestore/ — verify current Expo SecureStore behavior and limits when Expo is detected.
- https://developer.apple.com/documentation/bundleresources/privacy-manifest-files — verify current privacy-manifest requirements at authoring time.
- https://support.google.com/googleplay/android-developer/answer/10787469 — verify current Play data-safety guidance at authoring time.
- https://developer.android.com/training/permissions/requesting — verify current runtime-permission guidance at authoring time.

Store privacy requirements change; re-verify before release. Do not cite a page as reviewed without opening and dating it.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): check native permissions; never submit to a store or sign with a production key; do not add a native dependency without approval. Preserve the principle that client permission does not replace server authorization.

## Open questions

- None blocking. Implementation should decide whether biometric policy is a first-class decision table or a short section under session state.
