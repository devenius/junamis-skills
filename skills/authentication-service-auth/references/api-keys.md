# API key design and lifecycle

## When to load this reference

Load when you are issuing API keys to partners, internal tools or legacy callers; when keys are stored unhashed, shared across environments or sent in query strings; or when you need a rotation, revocation and offboarding procedure with verification.

## Key anatomy

| Part | Purpose | Example shape | Rule |
|---|---|---|---|
| Prefix | Makes the credential recognizable to scanners and support | A short fixed product prefix | Not a secret; never used for authorization alone |
| Public key ID | Lookup and audit identifier | Random or structured, unique per key | Safe to log; must not be guessable into another key |
| Secret portion | The actual credential | At least 128 bits from a cryptographic random source | Shown once, stored only as a hash |
| Scope | What the key may do | Explicit permissions plus tenant and environment | No wildcard in production |
| Metadata | Owner, purpose, created, expires, last used | Server-side record | Never embeds personal data or secrets |

Do not encode the tenant or scope in the secret in a way that the client can tamper with. Keep authorization server-side and bind the key record to the tenant; a key that carries a signed tenant claim is a token, not a simple API key, and needs the corresponding validation.

## Generation and storage

- Generate the secret with the platform's cryptographic random source, not a UUID library used for identifiers or a timestamp plus counter.
- Give each key its own record. Store the public ID, a strong hash of the secret, scope, tenant, environment, owner, creation, expiry, last-used time and revocation state.
- For a high-entropy random key, SHA-256 or HMAC-SHA-256 with a server-side pepper is appropriate. A memory-hard password hash is unnecessary and can be too slow per request; it does not fix a low-entropy key.
- Look up by the public ID, then compare the supplied secret with the stored hash in constant time. Do not scan every row comparing hashes.
- Keep the pepper or HMAC key in the secret manager, separate from the database. Rotating the pepper requires re-hashing keys or a dual-read migration.
- Store only a truncated, non-reversible fingerprint if support needs to identify a key. Never store the plaintext "for display".

| Anti-pattern | Why it fails | Replacement |
|---|---|---|
| Plaintext key column | A database read, backup or replica exposes usable credentials | Hash only, show once at creation |
| Reversible encryption with a key in the same database | The ciphertext and key travel together | Hashed storage; secret manager for the pepper |
| One key for all tenants | A partner reaches another tenant's data | Tenant-bound key and resource-level checks |
| Key with `*` scope | One leak administers the estate | Explicit scopes, time-bounded exception |
| Key in a URL or webhook query | Logs, proxies, referrers and browser history capture it | `Authorization` header over TLS |
| Key embedded in a mobile app | Extractable from the binary | Public client flow with PKCE; no secret |

## Scope and authorization

Scopes describe capabilities, not identity. The principal is the key record; the scope says what that principal may attempt. Enforce both at the callee:

1. Authenticate the key and load its tenant, environment and scope.
2. Resolve the target resource and its tenant from trusted server state.
3. Deny if the key's tenant does not own the resource, even when the scope matches.
4. Deny write operations to a read-only key and administrative operations to a non-admin key.
5. Record the scope decision and the resource in the audit event.

Use separate scopes for read and write, and separate keys for production and non-production. A partner that only reads invoices should not hold a key that can create payments. If the product needs fine-grained resource access, a scope string is not enough; use `authentication-authorization` for the object-level model.

## Display and transport

- Show the secret exactly once at creation, in a response that is not cached and not logged. Provide a copy action, then make it irretrievable.
- Never email, chat or include the key in a support ticket. If a user loses it, issue a replacement and revoke the old key.
- Require TLS. Do not accept keys in query strings, path segments, cookies shared with browsers or custom headers that proxies commonly log.
- Redact `Authorization`, `X-Api-Key` and equivalent headers at the earliest logging layer. A gateway that logs the header before redaction defeats the control.
- Return a generic `401` for a missing or invalid key and a separate `403` only when the caller is authenticated but lacks scope. Do not reveal whether a key ID exists.

## Lifecycle

| Stage | Action | Evidence |
|---|---|---|
| Request | Owner, purpose, tenant, environment and requested scope recorded | Ticket or approval record |
| Issue | Secret generated, shown once, hash stored, expiry set | Creation audit event |
| Distribute | Delivered through the approved channel, never in source or chat | Delivery record without the secret |
| Use | Last-used time, source and operation class updated | Per-key telemetry |
| Review | Owner confirms need and scope before expiry | Access review record |
| Rotate | New key issued, overlap, consumer cut-over, old key retired | Rotation log and rejection test |
| Revoke | Immediate state change, cache invalidation, dependent rotation | Revocation event and failed replay |
| Offboard | All keys for the partner or employee revoked; access removed | Offboarding checklist |

Set a maximum lifetime by policy. A key with no expiry is an indefinite grant; if the product requires one, record the exception and review it. Unused keys should expire automatically rather than wait for someone to notice.

## Rotation without outage

1. Create the replacement key with the same scope and tenant, and a new public ID.
2. Deliver it to the consumer through the secure channel; do not revoke the old key yet.
3. Confirm the consumer is using the new key from telemetry. If the consumer cannot report the key ID, use a short dual-accept window and watch authentication counts.
4. Mark the old key retiring and set a cut-over date. Keep both valid only for the documented window.
5. Revoke the old key. Verify that a request with it fails and that the new key still succeeds.
6. Remove the old key record or retain a revoked tombstone for audit, depending on policy.

Emergency rotation for a leak is different: revoke first, then issue and distribute, accepting a short outage if the consumer cannot reload quickly. Record the incident, inspect usage during the exposure window, and rotate any dependent credential that could have been read.

## Revocation and verification

Revocation must affect the next request, not the next cache refresh. If keys are cached at a gateway or sidecar, publish revocation through a short-TTL cache or a push channel and measure the propagation delay. A revoked key that still works for an hour is an open window.

Verification checklist:

- Create a test key, call the API, revoke it, call again and assert rejection.
- Restart the gateway or clear its cache and confirm the key was not resurrected from a local store.
- Check that the revoked key cannot be used on a different route, tenant or environment.
- Confirm the audit event names the principal and key ID, not the secret.
- Confirm the response does not distinguish "unknown key" from "revoked key" to an unauthenticated caller.

## Partner and multi-tenant lifecycle

Give each partner one key per environment and, where the contract requires it, per tenant. Apply per-key and per-tenant quotas so one partner cannot exhaust capacity. On offboarding, revoke keys, remove webhook endpoints, expire cached tokens and confirm that old requests fail. Keep a key inventory with owner, tenant, scope, creation, expiry and last use; review it on a schedule and before contract renewal.

Do not let a partner key cross tenants by supplying another tenant's ID. The key's tenant plus the resource's tenant must both be checked. A partner that needs to act for multiple tenants should have distinct keys or an explicit, auditable delegation model.

## Sources

- IETF RFC 6750, *The OAuth 2.0 Authorization Framework: Bearer Token Usage*, October 2012 — credential transport and error behaviour (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc6750
- IETF RFC 9700, *Best Current Practice for OAuth 2.0 Security*, January 2025 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- NIST SP 800-57 Part 1 Rev. 5, *Recommendation for Key Management*, May 2020 — key lifecycle and cryptoperiods (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final
- OWASP, *API Security Top 10*, 2023 edition — broken object and function-level authorization (checked 2026-12-07): https://owasp.org/API-Security/
- OWASP Cheat Sheet Series, *Secrets Management* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
