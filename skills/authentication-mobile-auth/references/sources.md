# Mobile authentication sources and version register

## When to load this reference

Load when a mobile authentication claim depends on an OS, framework, auth-library, provider or SDK version; when you need the source behind a redirect, storage, backup or biometric behaviour; or when recording what was inspected before recommending a change.

## Discovery commands

```bash
# Framework and auth-library versions
rg -n '"(expo|react-native|@react-native|react-native-keychain|expo-secure-store|flutter_secure_storage|msal|appauth|firebase|@capacitor)' package.json pubspec.yaml '*.csproj' 2>/dev/null

# Token storage candidates
rg -n "AsyncStorage|SharedPreferences|UserDefaults|EncryptedSharedPreferences|Keychain|Keystore|SecureStorage|secure-store|localStorage" . --glob '!node_modules' 2>/dev/null

# Redirect and link configuration
rg -n "CFBundleURLSchemes|associated-domains|intent-filter|android:scheme|android:host|autoVerify|assetlinks|apple-app-site-association" . --glob '!node_modules' 2>/dev/null

# Backup and export settings
rg -n "allowBackup|fullBackupContent|dataExtractionRules|UIApplicationExitsOnSuspend|isExcludedFromBackup" . --glob '!node_modules' 2>/dev/null

# Logging and analytics of auth material
rg -n "Authorization|Bearer|refresh_token|access_token|id_token|console\.log|NSLog|Log\.d|Crashlytics" . --glob '!node_modules' 2>/dev/null
```

Inspect generated native projects and entitlements, not only shared JavaScript or Dart code. A plugin can add a manifest entry, a backup rule or a Keychain group that is invisible in the app source. Read the lockfile or resolved dependency graph for the version actually built.

## Version register

| Component | Verify | Why it changes the advice |
|---|---|---|
| iOS minimum version | Deployment target and tested OS versions | Keychain accessibility, universal-link handling, screenshot and biometric APIs vary |
| Android minimum API | `minSdk`, `targetSdk` and tested API levels | Keystore features, app-link verification, backup and extraction rules vary |
| Cross-platform framework | React Native, Flutter, .NET MAUI or native; version | Plugin APIs and native storage behaviour differ by major |
| Auth library or SDK | Name, version, flow support, storage behaviour, maintenance status | Some libraries default to `WebView`, plain storage or non-rotating refresh |
| Identity provider | Provider, tenant, plan, supported grants and rotation features | Issuer metadata, PAR, DPoP and refresh policy differ by tenant and plan |
| Keychain/Keystore wrapper | Version, native implementation, accessibility/Keystore flags | A wrapper can silently choose a weaker class or a backup-included location |
| Push and biometric stack | APNs/FCM, local authentication APIs, OS version | Approval payload and biometric invalidation behaviour are platform-specific |

Record each version and the date inspected. Do not present a library default as a platform guarantee.

## Source register

| Source | Supports | Limit |
|---|---|---|
| RFC 8252, *OAuth 2.0 for Native Apps* | External user agent, redirect types, native app requirements | Protocol guidance; not a storage or OS API reference |
| RFC 7636, PKCE | Verifier, challenge, `S256`, interception limits | Does not make a custom scheme trustworthy or protect a stolen verifier |
| RFC 9700, OAuth 2.0 Security BCP | Current security guidance, refresh rotation, replay | General OAuth; provider implementation may lag |
| RFC 9207, Issuer Identification | Binding an authorization response to the expected issuer | Only when the provider supports and returns `iss` |
| OWASP MASVS | Verification requirements for storage, auth, network and platform | An assessment baseline, not a code recipe |
| OWASP MASTG | Test techniques for storage, interception and local auth | Techniques vary by OS version; use only on authorized devices |
| Apple Keychain and universal-link documentation | Accessibility classes, access groups, associated domains | Current SDK behaviour can change; confirm the deployment target |
| Android Keystore and app-link documentation | Key generation, hardware backing, verification, backup | Behaviour varies by API level and device vendor |
| W3C WebAuthn | Platform authenticator and user-verification concepts | Browser/platform support varies; passkeys are not a drop-in mobile session |

## Facts and limits

- PKCE protects the code exchange; it does not authenticate the app to the user and does not prevent every custom-scheme interception.
- A redirect URI is not a secret. Exact matching reduces open-redirect risk but does not make a shared scheme private.
- An embedded `WebView` gives the app access to the provider's credential entry. A trusted SDK that isolates the browser surface is different from an app-rendered login form.
- Keychain accessibility is a readability and migration decision, not a substitute for server-side revocation.
- Android Keystore keys can be invalidated by lock-screen or biometric changes. The app must handle invalidation, not assume permanent readability.
- Backup exclusion reduces restore-based leakage; it does not protect a token copied from a running, compromised device.
- Biometrics are local user presence or verification. They are not a server-verified factor and do not survive a compromised OS.
- A device identifier is a risk signal, not an authenticator.
- Refresh rotation without single-flight causes false reuse detection. Single-flight without atomic persistence can still resurrect an old token after a crash.
- An offline cache is not an authorization decision. Bound it in time and re-check sensitive actions on reconnect.
- Root or jailbreak detection is a signal. It is bypassable and must not be the only control protecting a token.

## Citation format

Use the page title, the version or publication date, the access date and the canonical URL:

```text
Source, "Page title" (version or date; checked YYYY-MM-DD): https://...
```

Mark drafts and previews as such. Mark provider- or OS-version-dependent advice explicitly. Do not invent a default value, an API name or a version number. If the installed version is unknown, write `unverified` and name what is needed.

## What to record in the report

- Platform, framework, auth library, provider and the versions inspected.
- The chosen flow, user agent and exact registered redirect URIs.
- Storage location per token, accessibility/Keystore flags and backup behaviour.
- Access, refresh, idle and absolute lifetimes, rotation and reuse-detection policy.
- Revocation and logout behaviour, including cross-device and lost-device paths.
- Biometric gate scope, fallback and enrolment-change behaviour.
- Tests run on each platform and OS version, with observed results.
- Limitations, compensating controls and residual risk accepted by the owner.
- Sources checked, with dates, and claims that remain unverified.

## Sources

- IETF RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- IETF RFC 7636, *Proof Key for Code Exchange by OAuth Public Clients*, September 2015 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc7636
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 9207, *OAuth 2.0 Authorization Server Issuer Identification*, March 2022 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9207
- OWASP, *Mobile Application Security Verification Standard (MASVS)*, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASVS/
- OWASP, *Mobile Application Security Testing Guide (MASTG)*, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASTG/
- Apple, *Keychain Services* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/security/keychain-services
- Apple, *Supporting universal links in your app* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/xcode/supporting-universal-links-in-your-app
- Android, *Android Keystore system* (current documentation; checked 2026-12-07): https://developer.android.com/privacy-and-security/keystore
- Android, *App Links* (current documentation; checked 2026-12-07): https://developer.android.com/training/app-links
- Android, *Back up user data* (current documentation; checked 2026-12-07): https://developer.android.com/identity/data/autobackup
- W3C, *Web Authentication Level 3* (status and platform support vary; checked 2026-12-07): https://www.w3.org/TR/webauthn-3/
