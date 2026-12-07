---
name: authentication-mobile-auth
description: "Secure authentication on native and cross-platform mobile clients: choose native authorization code with PKCE through the system browser, harden custom-scheme and universal-link redirects, store tokens in Keychain or Keystore, exclude backups, implement single-flight refresh with rotation and revocation, and gate sensitive actions. Use when a mobile app keeps tokens in AsyncStorage or SharedPreferences, needs provider sign-in and logout, or must survive device loss, restore, offline expiry and biometric changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authentication for mobile clients

## Purpose and activation

Deliver a mobile sign-in path whose trust boundaries are explicit: the app sends the user to the provider through the system browser, receives the authorization response on a redirect it can verify, exchanges the code with PKCE, stores the smallest set of credentials in platform secure storage, and refreshes or revokes them without racing. The output is a flow decision, a redirect and storage map, a token lifecycle state machine, a leakage inventory and platform tests.

Activate when:

- A mobile app keeps a refresh or access token in `AsyncStorage`, `SharedPreferences`, `UserDefaults`, a file, SQLite or a log.
- You must design Google, Apple or enterprise sign-in for iOS and Android, including logout and account switching.
- Users remain signed in indefinitely, or a lost or stolen device retains access with no revocation path.
- A custom scheme, universal link or app link returns an authorization code, and you need to decide whether it is safe.
- Tokens survive app restarts but the app has no single-flight refresh, rotation or reuse detection.
- A sensitive screen needs biometric or passcode gating, and you must state what that gate does and does not protect.
- You must define offline behaviour, backup exclusion, screenshot protection, or a migration from legacy storage.

The question belongs here when the problem is **how the mobile client obtains, stores, refreshes, revokes and locally protects credentials**. Server-side code, token and redirect-URI validation, the provider integration itself and web session policy are owned elsewhere.

## When not to use

- **Validating an ID token, access token, issuer, audience or JWKS on the API server.** Use `authentication-oauth-oidc`; this skill defines only the handoff requirements.
- **Web session cookies, `SameSite`, server session stores or browser refresh families.** Use `authentication-sessions`.
- **Password hashing, reset tokens, TOTP/WebAuthn enrolment or account recovery policy.** Use `authentication-credentials`.
- **What a signed-in user may do, tenant derivation and object-level checks.** Use `authentication-authorization`.
- **Provider-specific native SDK setup, console configuration or tenant branding.** Use `identity-providers-integration` (planned) and the provider documentation; this skill owns the boundary and the app-side contract.
- **The login screen's visual design, navigation or form components.** Use `mobile` (planned) or the detected UI framework skill; this skill owns auth mechanics only.
- **Release signing, store submission or OS migration mechanics.** Use `ios-release` (planned), `android-release` (planned) or `devops-deployment`.
- **Reverse-engineering an app, extracting another person's tokens, or penetration testing without written authorization.** Out of scope. Testing is limited to apps, accounts and devices you own or are authorized to use.

## Project discovery

Record evidence before choosing a flow or storage location.

| Area | What to find |
|---|---|
| Platform and framework | Native iOS/Android, React Native, Flutter or .NET MAUI; language, framework and auth-library versions; minimum OS versions still supported. |
| Provider and library | Identity provider, tenant, app/client registration, scopes, whether a trusted native SDK is offered. |
| Current flow | Embedded `WebView`, system browser, provider SDK, custom scheme, universal link, loopback; the exact registered redirect URIs. |
| Current storage | Every place a token, code verifier or provider credential is written; Keychain/Keystore use; accessibility class; backup and migration behaviour. |
| Token model | Access and refresh lifetimes, rotation, reuse detection, idle and absolute limits, revocation API, whether the server supports refresh-token families. |
| App lifecycle | Cold start, background refresh, extensions, multiple windows, offline use, push handling and forced-update mechanism. |
| Local exposure | Logs, crash reports, analytics, notifications, clipboard, screenshots, app-switcher snapshots, shared app groups and backups. |
| Device and session policy | Biometric use, passcode fallback, device registration, remote logout, "sign out all devices", password/MFA reset behaviour. |
| Acceptance | The platforms and OS versions that must pass, the interception and backup tests, and who accepts residual risk. |

Inspect the actual redirect registration, storage calls, entitlements and manifest/plist values. A design document that disagrees with the shipped app is not evidence.

## Workflow

1. **Inventory the current path.** Trace sign-in from tap to authenticated API call. Record every location a token or verifier is stored and every URL that can open an authenticated screen.
2. **Choose the flow.** Use authorization code with PKCE through the system browser or a provider's trusted native SDK. Reject embedded `WebView` login for third-party credentials because the app can read the password and session cookies.
3. **Register exact redirects.** Prefer a verified HTTPS universal link or Android app link. If only a custom scheme is possible, treat it as interceptable and document the exception. Development loopback redirects never ship.
4. **Bind the request.** Generate a high-entropy `state` and PKCE verifier per attempt, keep them in memory or secure storage, use `S256`, and discard them after one exchange. Never reuse a verifier or accept a response without a matching state.
5. **Validate before exchange.** Check scheme, host, path, state, error parameter and issuer where the provider returns one. Exchange the code once, over TLS, with the exact redirect URI used in the request.
6. **Store minimally.** Keep refresh tokens in Keychain or Keystore-backed storage with the narrowest accessibility; keep access tokens in memory where practical. Never persist provider passwords or client secrets in a public app.
7. **Design the lifecycle.** Issue short-lived access tokens and rotating refresh tokens, refresh through one coordinator, detect reuse, enforce idle and absolute limits, and revoke server-side on logout, credential change or suspected compromise.
8. **Gate sensitive actions.** Require local biometric or passcode confirmation for high-risk operations, with server-side step-up where the risk warrants it. Treat biometrics as local user presence, not as a server-verified factor.
9. **Reduce local leakage.** Redact tokens in logs, crash reports and analytics; block screenshots on sensitive screens where supported; clear app-switcher snapshots; avoid tokens in notifications and clipboard.
10. **Test on each platform.** Cover interception, storage location, backup/restore, refresh races, offline expiry, revocation, biometric enrolment change and logout across two devices. Then plan migration, forced update and monitoring.

### Flow selection

| Situation | Preferred flow | Reject or constrain |
|---|---|---|
| Third-party provider sign-in | Authorization code + PKCE in `ASWebAuthenticationSession` (iOS) or Custom Tabs (Android) | Embedded `WebView`, app-owned password form |
| Provider offers a reviewed native SDK | SDK that uses the system browser or an equivalent isolated flow | SDK that collects the provider password inside the app |
| First-party login on a trusted device | Authorization code + PKCE against your own authorization server | ROPC/password grant, implicit flow |
| TV, CLI or device without a browser | Device authorization grant with user code | Copying a refresh token between devices |
| Legacy custom scheme only | PKCE, exact path validation, short code lifetime, staged migration to HTTPS links | Silent acceptance of any inbound URL |

### Redirect hardening

| Redirect type | Property | Residual risk and control |
|---|---|---|
| Universal link / app link | Verified domain association, HTTPS, OS routes only the claimed host/path | Misconfigured association or a path shared with marketing; keep an exact path allowlist |
| Custom scheme | Any app may register it | Another app can receive the code; PKCE protects exchange, not every interception or phishing case; migrate |
| Loopback | Development only | Any local process can listen; never enable in production builds |
| Provider-hosted callback | Provider controls the first hop | Still validate state and the returned issuer; do not trust an app-supplied success flag |

### Token storage

| Platform | Acceptable location | Conditions |
|---|---|---|
| iOS | Keychain item with an accessibility class such as `WhenUnlockedThisDeviceOnly` | Choose the class deliberately; decide whether the item may migrate in a backup; restrict access groups |
| Android | Keystore-backed key encrypting a small secret store, or an equivalent hardware-backed mechanism | Confirm behaviour on the minimum API level; handle key invalidation and user-authentication requirements |
| React Native / Flutter / .NET MAUI | The platform Keychain/Keystore through a reviewed plugin | Audit the plugin's native implementation, backup rules and error handling; do not assume a JavaScript API is secure |
| Any platform | In-memory access token | Lost on process death; acceptable when refresh is reliable |

Never store tokens in `AsyncStorage`, plain `SharedPreferences`, `UserDefaults`, unencrypted SQLite, files, environment variables, logs or crash metadata.

### Refresh coordination

- Hold one in-flight refresh promise per app process; every caller awaits the same result. Persist the rotated token atomically before releasing waiters.
- Treat a reuse-detection response as a terminal session event: clear local state, stop retrying and prompt re-authentication.
- On a transient network failure, keep the old token only if the server has not rotated it; do not replay a refresh whose outcome is unknown without a defined recovery.
- Refresh on startup only when the access token is expired or about to expire; do not block first paint on a network refresh when cached read-only data is safe.
- When refresh fails permanently, clear credentials and route to sign-in with a user-visible reason; never leave the app in a half-authenticated state.

## Correctness, security, performance and operability

- **Correctness.** Bind `state` and the PKCE verifier to one attempt, compare redirects exactly, and make the callback handler idempotent so a repeated deep link cannot exchange twice. Use the server's clock and a small skew allowance for expiry. A logout that clears only memory leaves a usable refresh token behind.
- **Security.** PKCE with `S256` is mandatory for public clients; there is no client secret in a shipped app. A custom scheme is not a secret and neither is a device identifier. Tokens must not appear in URLs, logs, analytics or crash reports. Biometric gating protects against casual access to an unlocked device, not against a compromised OS or a determined attacker with the device.
- **Storage.** Use platform secure storage, the narrowest accessibility, backup exclusion where the platform allows it, and a migration that revokes tokens copied from legacy storage. On key invalidation (lock change, biometric enrolment, restore), require re-authentication rather than silently failing.
- **Performance.** Keychain/Keystore reads and biometric prompts are not free; do not call them per request. Refresh off the critical path where possible, coalesce concurrent callers, and avoid waking the app solely to refresh. Measure cold-start time with and without a valid session.
- **Operability.** Emit metrics for sign-in success, refresh failure class, revocation and forced re-login, but never attach tokens or personal data. Provide a support path for lost devices and a forced-update path for a broken flow. Version-dependent advice: browser APIs, Keychain accessibility constants, Android backup rules, biometric APIs and provider SDK behaviour vary by OS and library version. Verify the minimum supported versions before naming a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Token in plain storage | Refresh token readable in a backup, file listing or another app's sandbox escape | Move to Keychain/Keystore, revoke migrated tokens, delete the old copy, add a storage regression test |
| Embedded `WebView` login | App can read the password; provider blocks the flow or requires extra verification | Replace with the system browser or a trusted SDK; re-register the redirect |
| Custom-scheme hijack | A malicious app receives the authorization code | Prefer verified HTTPS links; keep PKCE, exact path and state checks; shorten code lifetime; migrate |
| Missing or fixed `state`/PKCE | Injected callback or code substitution succeeds | Generate per attempt, bind to the session, use `S256`, reject mismatches |
| Unvalidated deep link | Any URL opens an authenticated screen or triggers an exchange | Validate scheme, host, path, state and single-use semantics before acting |
| Refresh race | One screen rotates, another replays the old token and the family is revoked | Single-flight coordinator, atomic persistence, one retry policy |
| Infinite session | No absolute expiry or remote revocation; a stolen device keeps access | Add idle and absolute limits, server revocation, device list and "sign out all devices" |
| Biometric overclaim | Local unlock described as MFA or as protection from a compromised OS | State the threat model; add server-side step-up for high-risk actions |
| Backup leakage | Tokens restored onto a new device without re-authentication | Exclude secrets from backup where possible; require re-login after restore |
| Screenshot/notification leak | Token or personal data visible in the app switcher, notification or recording | Mask sensitive screens, clear snapshots, redact notification content |
| Stale offline authorization | Cached role or entitlement still grants access after revocation | Bound cache lifetime, re-check on reconnect, require connectivity for sensitive actions |
| Root detection as a wall | App refuses rooted devices but stores tokens insecurely | Fix storage and server controls first; use tamper signals as risk input, not a boundary |

When a platform cannot meet a control, record the limitation, the compensating control and the residual risk. Do not claim a control exists because a library exposes an option.

## Verification and completion criteria

Test on physical devices and a non-production provider tenant with synthetic accounts:

1. **Flow:** complete sign-in through the system browser; confirm the app never renders a provider password field. Repeat with the provider app installed and absent.
2. **Redirect interception:** on a test device you own, register a competing handler for the custom scheme or open the callback URL from another process; confirm code exchange still requires the verifier and that a mismatched state is rejected.
3. **Storage inspection:** verify the refresh token is absent from app preferences, files, logs and crash metadata, and present only in the expected secure-storage item.
4. **Backup and restore:** back up, restore to a clean test device and confirm the old token is unusable or requires re-authentication; inspect the backup manifest or extraction rules.
5. **Refresh race:** fire several concurrent API calls after expiry; confirm one refresh, one rotation, no reuse-detection revocation and no lost waiters.
6. **Offline expiry:** start offline with an expired access token; confirm the app degrades safely and does not display protected cached data indefinitely.
7. **Revocation:** revoke the session server-side; confirm the next refresh fails, local state clears and the user is prompted to sign in. Repeat with two devices and "sign out all devices".
8. **Biometrics:** change enrolment or remove the passcode on a test device; confirm the stored credential is invalidated or re-authentication is required, and that fallback policy matches the product decision.
9. **Leakage:** background the app on a sensitive screen, trigger a notification and inspect logs and analytics for tokens or personal data.

Record device model, OS version, app build, provider tenant, test performed and observed result. Mark anything not run as `unverified`.

Complete when the flow uses the system browser and PKCE; redirects are verified HTTPS links or a documented custom-scheme exception; tokens live in platform secure storage and are excluded from backups and logs; refresh is single-flight and rotating; idle, absolute and revocation behaviour is defined; sensitive screens and notifications are protected; and interception, storage, expiry, restore and multi-device logout have been tested on every supported platform.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `authentication` | Mobile and server identity design interact, or you must choose among auth capabilities | Family context; this skill owns the mobile client. |
| `authentication-oauth-oidc` | Authorization code, PKCE, state, redirect-URI registration or token validation on the server is in scope | This skill consumes the protocol; the sibling owns server-side validation. |
| `authentication-sessions` | The server refresh-token family, idle/absolute limits, device list or revocation model is open | This skill implements the client half. |
| `authentication-credentials` | In-app MFA, step-up, recovery or password policy is the question | This skill gates locally; credentials owns factors and recovery. |
| `authentication-authorization` | Post-login permissions, tenant checks or sensitive-action policy must be decided | This skill does not grant server-side authority. |
| `backend-http-api` | The API's error envelope, status mapping or token-endpoint HTTP behaviour must change | This skill names the client contract. |
| `security` | You need a threat model, risk acceptance or cross-boundary control decision | This skill supplies mobile-specific mechanics. |
| `security-secrets` (planned) | Client secrets, key handling or leak response is the main issue | Public mobile apps should not hold a client secret. |
| `security-privacy` (planned) | Local personal data, screenshots, notification content or retention is in scope | Privacy owns the data lifecycle. |
| `mobile`, `mobile-security`, `mobile-data` (planned) | App architecture, local data or platform hardening dominates | This skill stays on authentication. |
| `ios-platform`, `android-platform` (planned) | Keychain, Keystore, app links, backup rules or OS version constraints need platform depth | This skill sets the requirement; the platform skill implements it. |
| `react-native` (planned) | The detected framework is React Native and native modules or storage plugins are involved | This skill is framework-neutral. |
| `testing`, `mobile-testing`, `testing-end-to-end` (planned) | A device lab or end-to-end strategy must be built | This skill names the auth scenarios. |

Load only the platform and flow in scope. A web-only application should not load this skill.

## External recommendations

None for this capability. Native authentication depends on the OS, framework, provider and app configuration, and an external skill cannot authorize device testing or guarantee secure storage. Any third-party auth SDK or storage plugin is a dependency that needs licence, maintenance and native-code review. Use the platform and provider documentation plus the sources below; defer to the `authentication` family recommendation only when the family itself is in scope.

## Sources

- IETF RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 — external user agent and redirect rules (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- IETF RFC 7636, *Proof Key for Code Exchange by OAuth Public Clients*, September 2015 — verifier, `S256` challenge (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc7636
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 — current OAuth security guidance (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- OWASP, *Mobile Application Security Verification Standard (MASVS)* and *Mobile Application Security Testing Guide (MASTG)*, current editions at access (checked 2026-12-07): https://mas.owasp.org/MASVS/ and https://mas.owasp.org/MASTG/
- Apple, *Keychain Services* and *Supporting universal links in your app* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/security/keychain-services and https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app
- Android, *Android Keystore system* and *App Links* (current documentation; checked 2026-12-07): https://developer.android.com/privacy-and-security/keystore and https://developer.android.com/training/app-links
- W3C, *Web Authentication: An API for accessing Public Key Credentials Level 3* (status and browser support vary; checked 2026-12-07): https://www.w3.org/TR/webauthn-3/

OS behaviour, browser APIs and provider SDKs change by version. Confirm the minimum supported OS and the installed library version before treating a default as a guarantee.

## Reference map

| File | Load when |
|---|---|
| [Native flows and redirects](references/flows.md) | Choosing the user agent, building the PKCE request, or hardening a scheme, universal link or app link. |
| [Secure storage and backup](references/storage.md) | Selecting Keychain/Keystore options, excluding backups, migrating legacy storage or handling key invalidation. |
| [Token lifecycle and revocation](references/lifecycle.md) | Designing refresh, rotation, single-flight, expiry, logout, remote revocation, biometric gating or sender constraint. |
| [Failure modes](references/failure-modes.md) | Diagnosing interception, storage leaks, refresh races, backup restore, biometric changes or offline sessions. |
| [Sources and version register](references/sources.md) | A claim depends on an OS, framework, library or provider version, or you need the citation register. |
