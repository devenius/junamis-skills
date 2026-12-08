# Failure modes and recovery

## When to load this reference

Load when an identity integration is leaking a key, accepting a token it should not, merging the wrong users, or depending on webhooks that may be forged or lost.

## Secret exposure

| Signal | Containment | Durable fix |
|---|---|---|
| Service-role or management key in a client bundle | Rotate immediately; review provider audit logs for use; redeploy without the value. | Server-only environment, build scan, least-privilege key. |
| Secret in Git history or a CI log | Rotate first; preserve non-secret evidence; clean artifacts later. | Secret manager, push protection, masked CI output. |
| Webhook secret in the client | Rotate; disable the endpoint until redeployed. | Verify signatures server-side only. |
| Shared key across environments | Rotate per environment; separate tenants. | One credential per environment and consumer. |
| Over-broad management token | Narrow or replace; review actions performed. | Scoped token, short TTL, separate automation identity. |

Never print the value, test it against a live service, or paste it into a ticket. Revocation comes before repository cleanup.

## Token trust

| Signal | Containment | Durable fix |
|---|---|---|
| App decodes a JWT and reads `role` | Reject unverified tokens; audit access during the exposure. | Provider verifier or pinned JWKS plus algorithm allowlist. |
| Staging token accepted in production | Pin issuer and audience; rotate keys if needed. | Separate tenants and exact validation. |
| Audience not checked | A token for another API is accepted. | Verify `aud` for this API and `azp` when multiple audiences exist. |
| Revoked user still has access | Shorten token lifetime or add a local revocation check. | Revocation-aware session strategy. |
| Unknown `kid` causes an outage | Refresh JWKS with rate limiting. | Cached JWKS and a bounded refresh on unknown key. |
| Claims trusted without expiry | Expired token works. | Validate `exp`, `nbf`, `iat` and clock skew. |

## Identity and tenancy

| Signal | Containment | Durable fix |
|---|---|---|
| Cross-tenant read by changing an ID | Add the resource check; assess logs. | Tenant from verified membership on every query. |
| Duplicate users for one person | Stop automatic merges; review. | Stable subject plus explicit merge. |
| Wrong accounts merged by email | Freeze linking; separate data; notify. | No merge on unverified email. |
| Deleted provider user still active locally | Disable local access; reconcile. | Deletion propagation plus reconciliation. |
| Late webhook recreates a deleted user | Add a tombstone check. | Timestamp comparison and soft delete. |
| Role claim becomes application admin | Remove the mapping; audit actions. | Local role mapping and deny-by-default. |

## Webhooks

| Signal | Containment | Durable fix |
|---|---|---|
| Unsigned endpoint creates users | Disable the endpoint; audit created accounts. | Signature and timestamp verification. |
| Replay creates duplicates | Deduplicate by event ID. | Idempotent handler and event store. |
| Out-of-order updates overwrite newer data | Compare object timestamps. | Version or timestamp guard. |
| Missed events leave stale access | Run reconciliation; revoke stale sessions. | Periodic comparison and alerts on drift. |
| Handler times out and provider retries | Acknowledge quickly; queue work. | Async processing with idempotency. |
| Webhook secret rotation breaks delivery | Accept old and new during overlap. | Dual-secret window and denial check. |

## Session and logout

| Signal | Containment | Durable fix |
|---|---|---|
| Logout only clears the cookie | Revoke provider and local session. | One session owner plus explicit logout propagation. |
| Two refresh loops sign users out | Disable one refresh path. | Single owner and a defined refresh contract. |
| Provider outage logs everyone out | Cache verification within policy; document degraded mode. | Bounded cache and fail-closed decision. |
| Cookie shared across subdomains | Narrow the domain; revoke sessions. | Host-only cookie unless every subdomain is trusted. |

## Plan and exit

| Signal | Containment | Durable fix |
|---|---|---|
| Required SSO not in the plan | Escalate before launch; do not silently drop the requirement. | Verify plan features in the contract. |
| Export lacks hashes or factors | Plan re-enrollment or resets. | Negotiate export and test it before launch. |
| Audit retention shorter than policy | Export events to owned storage. | Log streaming plus retention design. |
| Region not available | Re-scope or change provider. | Residency requirement in the decision record. |

## Incident order

1. Stop the exposure: revoke the key, disable the endpoint, or turn off the weak path.
2. Preserve evidence: provider audit logs, request IDs, event IDs, timestamps.
3. Determine scope: identities, tenants, sessions, keys and exported data.
4. Rotate dependent secrets and invalidate sessions where theft or forgery is plausible.
5. Reconcile local state with the provider before restoring writes.
6. Notify the owner and affected parties per policy.
7. Add the regression test and record residual risk.

## Sources

- Clerk, *Webhooks overview*, https://clerk.com/docs/webhooks/overview — signature, replay and ordering; accessed 2026-12-08.
- Supabase, *Auth Hooks*, https://supabase.com/docs/guides/auth/auth-hooks — Standard Webhooks, retries and limits; accessed 2026-12-08.
- Firebase, *Manage session cookies*, https://firebase.google.com/docs/auth/admin/manage-cookies — revocation checks; accessed 2026-12-08.
- OWASP, *Webhook Security Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
