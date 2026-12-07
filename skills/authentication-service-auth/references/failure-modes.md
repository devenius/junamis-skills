# Service authentication failure modes

## When to load this reference

Load when a non-human credential may be shared, leaked, over-scoped or replayed; when a callee accepts a token it should reject; when rotation breaks consumers; or when a service can reach another tenant's data with its own broad identity.

## Diagnostic table

| Failure | Likely symptom | How to confirm | Recovery |
|---|---|---|---|
| Static shared key | One key for every service and environment; a leak affects everything | Search config, CI variables and manifests for the same value; compare key IDs in audit logs | Split by consumer and environment, issue short-lived credentials, rotate with overlap |
| Key in a URL or log | Secret appears in proxy, CDN, referrer, trace or exception | Search request logs and error payloads for the known prefix; inspect the client URL construction | Move to an `Authorization` header, redact at the emitter, revoke the exposed key |
| Unhashed key storage | A database read or backup yields usable keys | Inspect the schema and a sample row; confirm no plaintext column | Store a strong hash, rotate existing keys, restrict database access |
| No audience check | A token for one service works on another | Mint a token for service A and call service B | Add exact `aud` validation at every callee; restrict issued audiences |
| No scope check | A read-only caller can write, or a partner can administer | Call an out-of-scope operation with a narrow key | Enforce scopes at the handler, not only the gateway; deny by default |
| Network trust | A pod, VPC address or `X-Internal` header is accepted as identity | Call directly with a forged header and from an internal address | Require a real principal and callee-side authorization; remove header trust |
| Wildcard production scope | One key can reach every tenant and action | Enumerate effective permissions for issued keys | Narrow grants, remove `*`, record time-bounded exceptions |
| No revocation | A leaked key remains valid until expiry or forever | Revoke a test key and replay it | Add immediate revocation, cache invalidation and a rejection test |
| Rotation without overlap | Deploying a new key breaks live integrations | Rotate a staging key and observe consumer errors | Use key IDs, dual acceptance and a cut-over checklist |
| Replay | A captured signed request is accepted twice | Resend the exact request after success | Enforce timestamp, nonce, replay cache and body digest |
| Confused deputy | A service reaches a resource the original user cannot | Supply another tenant's resource ID through the service | Authorize the original subject and tenant; scope delegation explicitly |
| Secret in error or trace | Credential appears in an exception, span or audit event | Trigger an auth failure with a synthetic key and read the telemetry | Redact at the emitter, treat the value as exposed, rotate |
| Metadata or token theft | A workload obtains an identity that is not its own | Request credentials from a different pod, path or SSRF vector | Restrict metadata and network access, narrow trust policy, shorten lifetime |
| Unsafe testing | A production key or admin endpoint is used in a test | Inspect the test environment and account | Stop, rotate if exposed, use sandbox credentials and synthetic tenants |

## Triage order

1. **Contain.** Revoke the exposed credential or certificate first. Changing code does not invalidate a copied secret.
2. **Scope the exposure.** Determine which credential was exposed, for how long, from where, and what it could reach. Read audit logs for its key ID or client ID; do not guess.
3. **Rotate dependents.** If the credential could read another secret, rotate that too. Follow the dependency graph, not only the first key.
4. **Fix the path.** Remove the URL/log/plaintext/header-trust path that exposed or accepted it. Add the callee-side check that should have stopped it.
5. **Verify.** Replay the old credential and confirm rejection. Re-run the wrong-audience, cross-tenant and forged-header tests.
6. **Monitor.** Watch authentication failures, scope denials, per-key volume and unusual geography after the change.

## Test recipes

### Leaked-key replay

Create a synthetic key with a narrow scope, use it successfully, revoke it, then replay the exact request. Expect rejection on the next call, including through any gateway or sidecar cache. Record the propagation delay.

### Wrong audience

Mint a token for service A with the same issuer and signing key, then call service B. Expect a `401` or `403` with no resource data. Repeat with an audience list that includes B only as a secondary value; the callee must not accept it unless that is the documented contract.

### Scope escalation

Start with a read-only credential and attempt a write, an admin operation and a cross-tenant read. Expect denial for each. Then call the service directly, bypassing the gateway, and repeat; the handler must enforce the same decision.

### Network-trust bypass

Send `X-Internal: true`, `X-Forwarded-For` with an internal address and a spoofed service header directly to the service. Expect denial. Confirm the proxy strips client-supplied identity headers before adding its own.

### Rotation overlap

Issue credential B while A is active. Confirm both work during the overlap, that telemetry shows B in use, then retire A. Replay A and expect rejection. Repeat for a certificate or signing key, including JWKS cache behaviour.

### Replay window

Capture a signed request. Resend it unchanged inside the window: the nonce cache must reject it. Resend after the window: the timestamp check must reject it. Modify the body or a covered header and confirm the digest or signature fails.

### Confused deputy

As a service with broad internal access, request a resource belonging to another tenant by changing the ID. Expect denial based on the original subject and tenant, not on the service's own grant. Confirm the audit event names both the subject and the actor.

### Storage and telemetry scan

Inspect the credential table for plaintext, scan logs and traces for the test secret, and confirm that error responses do not reveal whether a key or client exists.

## Reporting

Report the caller, credential type, issuer, audience, scopes, environment, the exact reproduction and the observed result. State what was revoked, what was rotated and what remains unverified. A control that has not been tested directly against the service, bypassing the gateway, is not proven.

## Sources

- IETF RFC 6749, *The OAuth 2.0 Authorization Framework*, October 2012 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6749
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF RFC 9449, *OAuth 2.0 Demonstrating Proof of Possession (DPoP)*, September 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9449
- IETF RFC 9421, *HTTP Message Signatures*, February 2024 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9421
- OWASP, *API Security Top 10*, 2023 edition — broken object and function-level authorization (checked 2026-12-07): https://owasp.org/API-Security/
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/207/final
- SPIFFE, *SPIFFE Overview* (current documentation; checked 2026-12-07): https://spiffe.io/docs/latest/
