# Token lifecycle, revocation and biometric gating

## When to load this reference

Load when you are defining access and refresh lifetimes, implementing single-flight refresh with rotation and reuse detection, handling expiry while offline, designing logout and "sign out all devices", or deciding how biometrics and device binding gate sensitive actions.

## Token model

| Token | Lifetime | Storage | Authority |
|---|---|---|---|
| Access token | Short, minutes to an hour; set by the authorization server | Memory preferred | API server validates signature, issuer, audience, scope and expiry |
| Refresh token | Longer, but bounded by idle and absolute limits; rotated on use | Keychain/Keystore, device-bound where possible | Authorization server only; never sent to a resource API |
| ID token | Session-length; consumed at sign-in | Memory, or secure storage if an offline feature needs claims | Client or server validates it once; not an API credential |

The app presents credentials; the server enforces audience, scope, tenant and object-level access on every request.

## Single-flight refresh

Multiple screens, background tasks and extensions can discover an expired token at once. Without coordination, two refreshes race: the first rotates, the second presents the old token, and reuse detection revokes the family.

1. Keep one in-memory refresh promise per app process, keyed by session.
2. The first caller refreshes; every other caller awaits the same promise, then retries its original request once.
3. Persist the new refresh token atomically before resolving waiters. If persistence fails, treat the session as unusable rather than keeping a token only in memory.
4. Release the promise in a `finally` path so a rejected refresh does not deadlock later callers.
5. For extensions or multiple processes, use shared coordination or a server-side grace window; an in-memory mutex does not cross process boundaries.
6. Serialize across app launches with a persisted lock or compare-and-swap on the stored token. A crash between rotation and persistence must not resurrect the old token.
7. On permanent failure, clear credentials once, cancel waiters and route to sign-in. Do not loop.

### Refresh outcome handling

| Outcome | Meaning | Client action |
|---|---|---|
| New access and refresh token | Rotation succeeded | Persist atomically, resolve waiters, retry each original request once |
| `invalid_grant` / reuse detected | Token expired, revoked or replayed | Clear local session, stop retries, prompt sign-in, record a security event |
| `401` or a scope/client error | Credential or registration rejected | Treat as terminal unless the server documents a transient cause; alert on configuration errors |
| `429` or `5xx` | Transient server or rate limit | Back off with jitter inside a bounded budget; keep a still-valid session |
| Network timeout | Outcome unknown | Do not mint a second refresh; use a defined offline state and retry the same request idempotently after reconnect |

## Expiry and session limits

- **Access-token expiry** is enforced by the resource server, not the client clock. Refresh before expiry with a small skew allowance.
- **Idle timeout** ends a session after a period without user activity. Background sync is not user activity.
- **Absolute timeout** ends a session after a fixed period regardless of activity, capping the value of a stolen refresh token.
- **Re-authentication** is required after the absolute limit, a password change, MFA reset, account recovery or server revocation.
- An offline app may show cached read-only data within a documented window, but must not extend authorization indefinitely. Sensitive actions need connectivity and a fresh check.

## Logout and revocation

| Event | Local action | Server action | Provider action |
|---|---|---|---|
| User signs out | Delete tokens, verifier and cached personal data; cancel refresh | Revoke the refresh token or session family; record the event | Optional RP-initiated logout where supported |
| Sign out all devices | Clear this device after confirmation | Revoke all refresh families for the subject | Only where the product requires it |
| Password or MFA reset | Force re-authentication | Revoke refresh tokens and step-up state; notify the owner | Provider may already have ended its session |
| Device lost or stolen | Remote-wipe signal clears secrets on next contact | Revoke device registration and sessions; require re-enrolment | Optional provider session revocation |
| Suspected token theft | Stop refresh, clear state | Revoke the family, inspect reuse and audit logs | Notify the account owner |
| Account suspension or deletion | Remove local state after server confirmation | Deny refresh immediately; retain only legally required records | Provider action per policy |

Revocation must be effective at the authorization server, not only in the app. A logout that deletes local files but leaves the refresh token valid does not protect a stolen device; provide a lost-device path and verify the old token is rejected.

## Biometric gating

Biometrics are a local unlock for a credential the app already holds. They are not a server-side factor, not proof of identity to the API, and not protection against a compromised OS or a modified app.

| Concept | Meaning on mobile | Design consequence |
|---|---|---|
| User presence | A human interacted with the device | Suitable for a local confirmation prompt, not server trust |
| User verification | The device matched a biometric or passcode to an enrolled user | Stronger locally, still device-local; server step-up is separate |
| Enrolment change | A new fingerprint or face was added | Invalidate the bound key or require re-authentication; bind to the current set where available |
| Passcode fallback | Device credential instead of biometrics | Decide explicitly; a no-fallback policy must still handle "biometrics unavailable" without a plaintext bypass |
| Lockout or server step-up | Too many failures, or a high-risk action | Fail the local gate closed; require server re-authentication for money movement, admin actions and similar |

Gate the action, not the whole app: a prompt before revealing payment details or changing a credential is meaningful, while a launch prompt adds friction without protecting a stolen unlocked device. Local biometrics deter casual access; server re-authentication and revocation address device theft and replay.

## Sender constraint and device binding

| Mechanism | What it binds | Limits |
|---|---|---|
| DPoP | Access token to a client-held key per request | Requires authorization-server and resource-server support; key should be hardware-backed where possible |
| Device registration | Session to a registered device record | A device ID alone is weak; pair it with a key, attestation or risk signals |
| Push step-up | Approval tied to a registered device and an exact transaction | Integrity-protect the payload and bind it to the action; user fatigue and replay are real |

A device fingerprint is a spoofable risk signal, not an authenticator, and is unstable across OS upgrades and reinstalls.

## App lifecycle

| Situation | Behaviour to define |
|---|---|
| Cold start, valid refresh | Restore the session, refresh only if the access token is expired, render safe cached data while refreshing |
| Cold start from a deep link | Validate the link and pending attempt before an authenticated screen; do not skip sign-in |
| Background refresh | Use allowed background time; coalesce; tolerate denial; never block visible work on it |
| Offline expiry | Keep bounded read-only cache; queue no sensitive write without a server check |
| Forced update / token migration | Reject old formats with a clear upgrade message; keep dual acceptance only for a bounded window, then revoke the old family |

## Push MFA and number matching

Enrol a device through an authenticated session, bind the approval key to it, and sign the payload over the transaction details the user sees. Show the action, amount or target; a bare "Approve?" trains users to tap. Enforce short expiry, a nonce, replay protection and prompt rate limits. Number matching reduces blind approval but does not replace server-side authorization.

## Sources

- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 — rotation, replay and revocation (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 8252, *OAuth 2.0 for Native Apps*, October 2017 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- IETF RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9449
- IETF RFC 8705, *OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens*, February 2020 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc8705
- OWASP, *Mobile Application Security Verification Standard (MASVS)* — authentication and network requirements, current edition at access (checked 2026-12-07): https://mas.owasp.org/MASVS/
- W3C, *Web Authentication Level 3* — status and platform support vary; checked 2026-12-07: https://www.w3.org/TR/webauthn-3/
