# Mobile authentication failure modes

## When to load this reference

Load when a mobile sign-in flow is broken, a token may have leaked, a refresh race is revoking sessions, a restore or biometric change logs users out unexpectedly, or you need a reproducible test for an interception, storage or offline scenario.

## Diagnostic table

| Failure | Likely symptom | How to confirm | Recovery |
|---|---|---|---|
| Token in plain storage | Refresh token readable in a backup, file listing or preferences dump | Search the app container and backup for the token prefix and a synthetic value | Move to Keychain/Keystore, revoke migrated tokens, delete the old copy, add a regression test |
| Hard-coded encryption key | "Encrypted" file decrypts with a key found in the binary or source | Inspect the key source and try decryption from a second install | Reject the design; use platform secure storage; rotate anything protected by the old key |
| Embedded `WebView` | App can read the provider password or session cookie; provider blocks or challenges the flow | Trace the login surface and its JavaScript bridge | Replace with system browser or trusted SDK; re-register redirects |
| Custom-scheme hijack | Another app receives the code; user sees an unexpected account or error | On a test device, register a competing handler and open the callback | Prefer verified HTTPS links; keep PKCE, state and exact path checks; shorten code lifetime; migrate |
| Missing `state` | Injected callback or account-switching attack succeeds | Send a callback with an absent or wrong state and observe the exchange | Generate per attempt, compare, reject mismatch, discard after use |
| Predictable or reused PKCE verifier | A second client can complete the exchange | Inspect verifier generation and reuse across attempts | Use a cryptographic random verifier per attempt, `S256`, single use |
| Unvalidated deep link | Any URL opens an authenticated screen or starts an exchange | Open unrelated paths and hosts; observe navigation and network calls | Allowlist scheme, host and path; require pending state and single-use semantics |
| Refresh race | Users are randomly signed out; reuse-detection alerts spike | Fire concurrent requests after expiry; inspect refresh count and family revocation | Single-flight coordinator, atomic persistence, one retry per caller, cross-process coordination |
| Reuse detection misfire | Legitimate clients are revoked after a crash or extension refresh | Compare stored token version with server rotation log | Add a short grace window or idempotent rotation where the server supports it; fix persistence order |
| Infinite session | No re-login after months; a stolen device keeps access | Inspect idle/absolute limits and revocation API | Add limits, server revocation, device list and sign-out-all |
| Logout is local only | Old refresh token still works after sign-out | Revoke locally, then replay the token at the token endpoint | Add server revocation; delete local secrets; record the event |
| Backup restore resurrects a session | New device has access without sign-in | Restore a backup to a clean test device and call the API | Exclude secrets from backup, invalidate on restore, require re-auth |
| Biometric change bypass | Old biometric enrolment still unlocks the stored credential | Add or remove enrolment on a test device, then unlock | Bind the key to the current set or clear it on change; fail closed |
| Biometric overclaim | Local unlock described as MFA or as protection from malware | Read the design and the server checks | Correct the claim; add server step-up for high-risk actions |
| Screenshot or notification leak | Token or personal data visible in the app switcher or on the lock screen | Background the app on a sensitive screen; trigger a notification | Mask the screen, clear snapshots, redact notification content |
| Offline authorization cache | Revoked user still sees protected data after reconnect | Revoke server-side while offline, reconnect and observe | Bound cache lifetime, re-check on reconnect, require connectivity for sensitive actions |
| Stale deep-link replay | The same callback URL is accepted twice | Replay the exact URL after a successful exchange | Single-use state, exchange-once guard, reject already-consumed attempts |

## Triage order

1. **Contain.** If a refresh token or code may be exposed, revoke the session family server-side before changing the client. A client fix does not invalidate a copied token.
2. **Preserve evidence.** Record the token location, app build, OS version and the path that exposed it. Do not paste a real token into a report; use a synthetic value or a redacted prefix.
3. **Fix the client path.** Remove the legacy store, add secure storage and reject the old flow. If the flow itself is unsafe (embedded `WebView`, unvalidated link), disable it rather than adding checks around it.
4. **Migrate.** Force re-authentication for affected users, or rotate on next refresh and revoke the old family. Do not silently copy a legacy token into the new store without a revocation plan.
5. **Verify.** Re-run the reproduction and a negative test that the old path now fails.
6. **Monitor.** Watch refresh failure, reuse detection, sign-in success and revocation counts after release.

## Test recipes

### Redirect interception

On a test device you own, install a second app that claims the custom scheme and logs the received URL. Start sign-in from the real app. Confirm the code is either not delivered to the attacker or cannot be exchanged without the verifier. Repeat with a malformed path, wrong host and replayed state. Do not test against another person's device or account.

### Storage inspection

Create a synthetic account, sign in, then inspect the app container, preferences, databases and logs for the known token value. Confirm the token appears only in the intended secure item. Repeat after an app upgrade and a reboot.

### Backup and restore

Back up the test device, restore to a clean device, install the app and attempt an API call without signing in. Confirm the old session is unusable or requires re-authentication. Inspect the backup manifest or extraction rules to confirm the intended exclusion, not just the observed outcome.

### Refresh race

Set the access token to expire, then issue several concurrent API calls from different screens or a test harness. Assert one refresh request, one rotation, no reuse-detection revocation and every caller either succeeds after the refresh or fails with the same terminal state. Repeat with the app backgrounded and with an extension or second process if the platform supports one.

### Offline expiry

Start with an expired access token and no network. Confirm the app shows only the permitted cached view, does not claim a protected action succeeded and does not display stale authorization indefinitely. Restore the network and confirm a single refresh.

### Revocation and logout

Revoke the session server-side, then trigger a refresh. Confirm the client clears state and prompts sign-in. Repeat for user logout, "sign out all devices", password change and MFA reset. For each, replay the old refresh token at the token endpoint and confirm rejection.

### Biometric change

Enrol a new biometric or remove the device passcode on a test device. Attempt the gated action. Confirm the stored credential is invalidated or re-authentication is required, that the fallback matches the documented policy and that no plaintext bypass exists.

### Deep-link fuzzing

Open the callback route with missing, duplicated, reordered and unexpected parameters; with a different path, host and scheme; with an already-used state; and with an error response. Confirm none of them exchanges a code, opens an authenticated screen or crashes into a bypass.

## Reporting

Report platform, OS version, device model, app build, provider tenant, the exact reproduction and the observed result. State whether the token was exposed, what was revoked and what remains unverified. A fix untested on each supported platform is a hypothesis, not completion.

## Sources

- IETF RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 — redirect and user-agent threats (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- IETF RFC 7636, *Proof Key for Code Exchange by OAuth Public Clients*, September 2015 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc7636
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- OWASP, *Mobile Application Security Testing Guide (MASTG)* — interception, storage and authentication tests, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASTG/
- OWASP, *Mobile Application Security Verification Standard (MASVS)*, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASVS/
- Apple, *Keychain Services* (current SDK documentation; checked 2026-12-07): https://developer.apple.com/documentation/security/keychain-services
- Android, *Android Keystore system* (current documentation; checked 2026-12-07): https://developer.android.com/privacy-and-security/keystore
