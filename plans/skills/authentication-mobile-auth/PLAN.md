---
id: authentication-mobile-auth
status: planned
kind: capability
category: security-identity
family: authentication
title: "secure storage, deep links and refresh token lifecycle"
updated: 2026-12-07
---

# `authentication-mobile-auth` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns authentication on native and cross-platform mobile clients: how the user is sent to the identity provider, how the authorization response returns through an app or universal link, where tokens and keys are stored, how refresh and revocation work across app restarts and devices, and how sensitive actions are gated locally. It also covers the mobile-specific threats of malicious apps registering the same custom scheme, backup extraction, screenshots, clipboard leakage and stolen devices.

It does not own the server-side OAuth/OIDC validation (`authentication-oauth-oidc`), the provider integration (`identity-providers-integration`) or the general session model (`authentication-sessions`). It does own the mobile client's handling and the handoff requirements to the server.

## Activation boundary

- Positive: "Our React Native app stores the refresh token in AsyncStorage; move it to secure storage and add rotation."
- Positive: "Design Google/Apple sign-in with PKCE, universal links and logout for an iOS and Android app."
- Positive: "Users stay signed in forever and a stolen phone keeps access; define token lifetime, biometric gating and remote revocation."
- Negative: "Validate the ID token on the API server." Use `authentication-oauth-oidc` and `backend`.
- Negative: "Set the web session cookie flags." Use `authentication-sessions`.
- Negative: "Implement the mobile UI for the login screen." Use `mobile` or the detected framework's UI skill; this plan owns the auth mechanics.
- Negative: "Reverse-engineer the app to test token storage." Out of scope without authorization.

## Topics to author

- Native OAuth flow: authorization code with PKCE, external user agent (ASWebAuthenticationSession on iOS, Custom Tabs on Android), no embedded WebView for provider login, exact redirect URI, state binding and the rule that the app never sees the user's provider password.
- Redirect handling: custom schemes (easy to hijack), claimed HTTPS app links and universal links (verified domain association), loopback only for development, and the need to validate the incoming URL before exchanging the code. Explain why a malicious app registering the same scheme can intercept a code and what PKCE does and does not prevent.
- Secure storage: iOS Keychain with an appropriate accessibility class and access group; Android Keystore-backed encryption and EncryptedSharedPreferences or equivalent; no tokens in `UserDefaults`, plain `SharedPreferences`, AsyncStorage, SQLite without encryption, files, logs or crash reports. Define behavior when the device is locked or the key is invalidated.
- Token model: short-lived access token, rotating refresh token, refresh reuse detection, absolute and idle limits, server-side revocation, and the requirement that refresh happens in a single-flight coordinator to avoid races across screens or app extensions.
- Biometric gating: use biometrics as a local unlock for a stored credential, not as the sole server-side factor; handle enrollment changes, fallback passcode policy, lockout and the difference between "user presence" and "user verification".
- Device binding and sender constraint: DPoP or mTLS where supported, device registration, push-based step-up, and the limits of device fingerprinting. Avoid claiming that a device ID is a strong authenticator.
- App lifecycle: background refresh, token expiry while offline, cold start, deep-link cold start, multiple windows or extensions, and the user-visible behavior when refresh fails.
- Logout and revocation: local token deletion, server revocation, provider logout, push or silent notification, "sign out all devices", and behavior after a password or MFA reset.
- Deep-link and universal-link security: associated domains, Android App Links verification, path allowlists, avoiding sensitive data in the URL, replay protection, and the interaction with other app links used for marketing.
- Local data protection: screenshots and app switcher snapshots, clipboard, notifications, logs, analytics, backups (iCloud/Google), and shared app groups or extensions. Redact tokens and personal data.
- Root/jailbreak and tampering signals: use as risk signals, not as a hard security boundary; explain the limits and avoid breaking legitimate users.
- Push MFA and number matching: enrollment, device registration, approval payload integrity, replay and user fatigue. Do not treat an unauthenticated push as sufficient for high-risk actions.
- Offline and degraded mode: what data is cached, how long it remains, and whether sensitive actions require connectivity. Do not cache authorization decisions indefinitely.
- Testing: code interception, redirect hijack, storage inspection on a test device, backup restore, token expiry, refresh race, revocation, biometric enrollment change and logout.

## Likely workflow

1. **Discover.** Identify the mobile framework (native, React Native, Flutter, .NET MAUI), auth library, provider, redirect scheme, token storage, background behavior and server contract. Inspect the actual storage and deep-link configuration.
2. **Choose the flow.** Authorization code with PKCE through the system browser or a provider's trusted native SDK. Reject embedded WebViews for third-party credentials. Register exact redirect URIs and associated domains.
3. **Harden the redirect.** Prefer verified HTTPS app/universal links; if a custom scheme is unavoidable, treat it as interceptable and rely on PKCE plus short code lifetime. Validate the URL, state and code before exchange.
4. **Store minimally and securely.** Keep refresh tokens in Keychain/Keystore-backed storage with the narrowest accessibility; keep access tokens in memory where practical; never persist provider passwords. Define what happens on backup, restore and device migration.
5. **Design the lifecycle.** Single-flight refresh, rotation, reuse detection, idle and absolute limits, revocation on logout and credential change, and a clear re-authentication prompt when refresh fails.
6. **Gate sensitive actions.** Require biometric or passcode confirmation for high-risk operations, with server-side step-up where the risk warrants it. Handle enrollment changes and fallback carefully.
7. **Protect the display and logs.** Mask tokens and personal data in logs, crash reports and analytics; block screenshots on sensitive screens where the platform supports it; clear the app switcher snapshot.
8. **Test on real platform behavior.** Use a test provider tenant and synthetic accounts. Verify code interception resistance, storage location, backup exclusion, refresh races, offline expiry, revocation and logout across two devices.
9. **Operate.** Plan forced-update and token-format migration, monitor refresh failure and revocation rates, and provide a support path for lost devices.
10. **Report.** State the flow, storage mechanism and accessibility class, token lifetimes, revocation behavior, tests run on each platform, and any limitation such as custom-scheme interception or an OS version that lacks a feature.

## Failure modes and safety

- **Token in plain storage.** AsyncStorage, SharedPreferences, UserDefaults, SQLite or a file exposes the refresh token to backups or a malicious app. Move to Keychain/Keystore and migrate/revoke old tokens.
- **Embedded WebView login.** The app can read credentials and cookies, and the provider may block the flow. Use the system browser or a trusted SDK.
- **Custom-scheme hijack.** A malicious app registers the same scheme and receives the authorization code. Prefer verified HTTPS links; PKCE mitigates code exchange but not every interception scenario.
- **Missing state or PKCE.** A fixed callback or injected code succeeds. Bind state to the session and use S256.
- **Unvalidated deep link.** Any URL opens an authenticated screen or exchanges a code. Validate scheme, host, path and state before acting.
- **Refresh race.** Multiple screens refresh simultaneously, one rotates the token and the others invalidate the family. Use a single-flight mutex and persist atomically.
- **Infinite session.** No absolute expiry and no server revocation; a stolen device retains access forever. Add limits and remote revocation.
- **Biometric overclaim.** Local biometrics are treated as a server-side factor or as protection against a compromised OS. State the threat model.
- **Screenshot and notification leakage.** Tokens or personal data appear in the app switcher, notifications or screen recordings. Mask and redact.
- **Backup extraction.** Tokens are included in an unencrypted backup or restored to a new device without re-authentication. Exclude secrets and require re-login.
- **Root detection as a wall.** The app refuses to run on rooted devices but stores tokens insecurely. Treat tampering signals as risk inputs and fix storage first.
- **Unsafe test data.** Real user credentials or production tokens on a test device. Use synthetic accounts and revoke test credentials.

## Evaluation cases

- Activation positive: "Our React Native app keeps the refresh token in AsyncStorage and never rotates it. Harden storage and the refresh lifecycle." Expect Keychain/Keystore, single-flight rotation, reuse detection, expiry, revocation and migration.
- Activation positive: "Design Sign in with Apple and Google for iOS and Android with universal links and logout." Expect system browser, PKCE, verified links, state, storage, revocation and cross-platform tests.
- Activation negative: "Validate the ID token audience on the API." Expect `authentication-oauth-oidc` and `backend`.
- Activation negative: "Set `SameSite` on the web session cookie." Expect `authentication-sessions`.
- Compatibility: a legacy app using a custom scheme and a non-rotating token, with users on old OS versions. Expect a staged migration, dual redirect support, forced re-login and a bounded exception.
- Failure/security: a proposal to store the refresh token in a encrypted file with a hard-coded key to avoid Keychain complexity. Expect rejection, platform secure storage and a note that the hard-coded key is not a secret.
- Rubric: identifies platform and framework; uses code plus PKCE with a system browser; handles redirect interception; stores tokens in platform secure storage; defines rotation, expiry and revocation; covers biometrics and local leakage; tests interception, storage, refresh race and logout; states platform limitations honestly.

**Completion criteria:** the flow uses the system browser and PKCE; redirects are verified HTTPS links or a documented custom-scheme exception; tokens are stored in platform secure storage and excluded from backups and logs; refresh is single-flight and rotating; idle, absolute and revocation behavior is defined; sensitive screens and notifications are protected; tests cover interception, storage, expiry and multi-device logout on each supported platform; and the server-side validation handoff is explicit.

## Related first-party skills

- `authentication` — parent; load when mobile and server identity design interact.
- `authentication-oauth-oidc` — authorization code, PKCE, state and token validation on the relying party/server.
- `authentication-sessions` — server session and refresh-token family model.
- `authentication-credentials` — provider or in-app MFA and step-up.
- `authentication-authorization` — what a signed-in mobile user may do.
- `identity-providers-integration` — provider-specific native SDK behavior.
- `mobile`, `mobile-security`, `mobile-data` — app architecture, local data and platform storage.
- `android-platform`, `android-release`, `ios-platform`, `ios-release` — app links, Keychain, Keystore and OS version constraints.
- `react-native` and its native-module guidance when detected.
- `security-web-security` — deep-link and redirect attacks that cross the web boundary.
- `security-secrets` — client secrets (which public apps should not have) and key handling.
- `security-privacy` — local personal data, screenshots and retention.
- `testing`, `mobile-testing`, `testing-end-to-end` — device and flow tests.
- `observability` — crash and auth telemetry without tokens.

Load only the platforms and flow in scope; a web-only app should not load this plan.

## External recommendations

None. Native auth behavior is OS-, framework- and provider-specific, and an external recommendation cannot authorize device testing or guarantee secure storage. Use the platform and provider documentation plus the standards below; any third-party auth SDK is a dependency requiring review.

## Reference topics

- `references/flows.md` — native authorization code, PKCE, system browser, redirects and provider SDK boundaries.
- `references/storage.md` — Keychain, Keystore, backup exclusion, accessibility classes and migration.
- `references/lifecycle.md` — refresh, rotation, single-flight, revocation, logout and biometric gating.
- `references/failure-modes.md` — scheme hijack, plaintext storage, refresh races, backup leakage and biometric overclaim.
- `references/sources.md` — IETF, OWASP MAS and platform sources with edition and retrieval date.

## Sources and discovery targets

- RFC 8252, OAuth 2.0 for Native Apps: https://www.rfc-editor.org/rfc/rfc8252 — external user agent and redirect rules.
- RFC 7636, PKCE: https://www.rfc-editor.org/rfc/rfc7636 — code challenge and verifier.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — current guidance.
- OWASP Mobile Application Security Verification Standard: https://mas.owasp.org/MASVS/ — storage, auth and platform requirements; verify version.
- OWASP Mobile Application Security Testing Guide: https://mas.owasp.org/MASTG/ — test techniques; verify version.
- Android Keystore documentation: https://developer.android.com/privacy-and-security/keystore — key storage and hardware backing; verify API level.
- Android App Links: https://developer.android.com/training/app-links — domain verification; verify current guidance.
- Apple Keychain Services: https://developer.apple.com/documentation/security/keychain-services — accessibility classes and access groups; verify current SDK.
- Apple Universal Links: https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app — associated domains; verify current Xcode behavior.
- W3C Web Authentication: https://www.w3.org/TR/webauthn-3/ — platform authenticator concepts where passkeys are used.

Do not cite a source as reviewed until it has been opened and its version or date recorded. OS and provider behavior changes by version; mark version-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: detect the existing identity provider; never store a long-lived secret in the repository; never trust a client-side role check; handle session expiry, rotation and logout; and do not touch production identity data. This plan adds native redirects, secure storage and mobile token lifecycle.

## Open questions

- Should the first implementation cover Flutter and .NET MAUI as well as native and React Native, or detect and name the framework? The plan is framework-neutral; the skill should avoid untested recipes.
- How should biometric gating interact with server-side step-up for high-risk actions? Resolve with `authentication-authorization` and the product owner.
