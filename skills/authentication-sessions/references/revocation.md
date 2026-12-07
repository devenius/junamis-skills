# Revocation, device lists and refresh-token families

## When to load this reference

Load when designing single-session or bulk logout, "sign out everywhere", admin or tenant revocation, a user-visible device list, or refresh-token rotation with reuse detection. It assumes the lifetime model in `lifecycle.md` and the cookie mechanics in `cookies.md`.

## Revocation scopes

| Scope | Trigger | Data change | Propagation |
|---|---|---|---|
| Single session | User logs out one device; admin ends one session. | Mark the session revoked or delete it and bump its version. | Shared store or short cache TTL. |
| All sessions for a subject | Password/MFA reset, suspected compromise, "sign out everywhere". | Revoke every session record for the subject, or bump a per-subject version. | Store, caches and token verifiers. |
| All sessions for a tenant | Tenant suspension, employee offboarding, incident. | Revoke sessions whose tenant membership matches. | Shared store plus membership cache invalidation. |
| Refresh family | Refresh reuse detected or a device is untrusted. | Revoke all tokens in the lineage. | Authorization server and every token verifier. |
| Admin or support session | Elevation expiry, break-glass close. | Revoke the elevated session or drop the elevation marker. | Admin plane and audit. |
| Provider session | User logs out of the IdP or is disabled there. | RP-initiated logout or back-channel notification. | Provider and relying party. |

Revocation must be **idempotent and auditable**. A repeated revoke request should succeed without revealing whether the session existed.

## Propagation mechanisms

| Mechanism | Latency | Trade-off |
|---|---|---|
| Shared session store read on every request | Immediate (subject to cache). | Store availability becomes an authentication dependency; fail closed. |
| Session version / epoch per subject | Immediate to the cache TTL. | Cheap; requires a version check in the token or lookup. |
| Denylist of revoked IDs | Immediate. | Grows without bound; needs cleanup and a shared read. |
| Short cache TTL in front of the store | Bounded by the TTL. | Simple; state the maximum stale window. |
| Token expiry only | Up to the token lifetime. | No real revocation; acceptable only for low-risk, short-lived access. |

Choose based on topology, not fashion. If the app runs several replicas, a local in-memory session map is not a shared store. If a CDN or edge caches a session decision, its TTL is part of the revocation latency. Test on a second node, not only the node that handled the revoke.

## Session records

A useful record is small and queryable:

| Field | Purpose |
|---|---|
| `session_id` (hashed or random) | Primary lookup key; never log the raw value. |
| `subject_id` | Owner of the session. |
| `tenant_id` (if applicable) | Enables tenant-wide revocation. |
| `issued_at`, `idle_deadline`, `absolute_deadline` | Expiry evaluation and cleanup. |
| `revoked_at`, `revoke_reason` | Terminal state and audit. |
| `version` / `epoch` | Cheap invalidation on privilege change. |
| `device_label`, `last_seen_at` | User-visible device list; minimize other metadata. |
| `client_id`, `refresh_family_id` | Bind tokens to a client and lineage. |

Index the lookup key, the subject, the tenant and the expiry. Cleanup deletes expired and old revoked records in bounded batches; keep an audit record if retention requires it.

## Device lists

- Show a stable, human-meaningful label (browser/platform, approximate location only if the product needs it) and a last-seen time.
- Mark the current device and provide a revoke action for the others.
- Do not expose raw IP addresses or full user-agent strings in the UI or API by default; minimize and set retention.
- A device list is a user-facing view of sessions, not a new source of authority. Revoking from the list uses the same revocation path.
- Test that revoking a device invalidates its refresh family, not only its access token.

## Refresh-token families

A family is the lineage of tokens issued from one initial authentication. Rotation creates a child; reuse of a consumed parent is evidence of theft or a broken client.

### Rotation algorithm

1. Authenticate the client and validate the presented refresh token hash.
2. If the token is unknown or expired, deny.
3. If the token is already consumed:
   - revoke the entire family;
   - record a reuse event with client and device context, without the token;
   - deny and require reauthentication.
4. If valid and unused, mark it consumed atomically, issue a new token in the same family, and return it.
5. Store only a hash of each token and the family linkage.
6. Apply the client binding and audience checks the platform supports.
7. Propagate family revocation to every verifier.

The consume-and-issue step must be atomic. Two concurrent refreshes with the same token must not both succeed; one wins and the other is treated as reuse or as a retry according to the contract.

### Grace windows

A short grace window can cover a lost response or a crash before the client persists the new token. If used:

- allow only the immediate successor, not arbitrary reuse;
- make the window short and measured;
- record both the original and the successor;
- still alert on repeated use;
- never let the old token work for the rest of its lifetime.

A grace window is a compatibility compromise, not a substitute for correct client storage. Document it and test the concurrent-refresh case.

## Logout propagation

| Layer | Action |
|---|---|
| Application cookie | Delete with the same name, `Path`, `Domain`, `Secure` and prefix used to set it. |
| Application store | Revoke the session record or bump the subject version. |
| Refresh family | Revoke the family if the client uses rotating tokens. |
| Other devices | Revoke all sessions where "sign out everywhere" was chosen. |
| Identity provider | Attempt RP-initiated logout; accept back-channel logout if the provider supports it. |
| Caches and replicas | Invalidate or wait out the stated TTL; verify on a second node. |
| Audit | Record actor, subject, scope, reason and outcome; never the token. |

A provider logout that only clears the provider cookie leaves the local session alive. A local logout that only clears the cookie leaves the server session alive. Do both, in the right order, and define what happens if one leg fails.

## Tests

- Revoke one session; the current device is denied on the next request, another device remains valid.
- Revoke all sessions; every device is denied within the stated bound.
- Revoke a tenant's sessions; a user with a session in another tenant is unaffected.
- Reuse a consumed refresh token; the family is revoked and a reuse event is recorded.
- Send two concurrent refreshes; exactly one successor is accepted or the contract's retry behaviour holds.
- Revoke from a second replica; the first replica denies within the bound.
- Delete a cookie at the wrong path; confirm the original still works and fix the deletion scope.
- Simulate a provider logout without local revocation; confirm the gap and close it.

## Sources

- OWASP, *Session Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — logout and renewal; accessed 2026-12-07.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025 — refresh rotation and reuse detection; accessed 2026-12-07.
- IETF, *RFC 7009, OAuth 2.0 Token Revocation*, August 2013 — revocation endpoint semantics; accessed 2026-12-07.
- IETF, *RFC 6749, The OAuth 2.0 Authorization Framework*, October 2012, and *RFC 6750, Bearer Token Usage*, October 2012 — token and revocation context; accessed 2026-12-07.
- OpenID Foundation, *OpenID Connect RP-Initiated Logout 1.0*, https://openid.net/specs/openid-connect-rpinitiated-1_0.html — accessed 2026-12-07.
- NIST, *SP 800-63B-4*, July 2025 — session termination and reauthentication; accessed 2026-12-07.
