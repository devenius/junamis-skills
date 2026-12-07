# Identity model

## When to load this reference

Load when defining subject types, the canonical user ID, identifier normalization, account states, tenant membership, provider mapping or account-linking rules.

## 1. Subject types

| Subject | Acts through | Identity proof | Typical failure |
|---|---|---|---|
| Customer | Browser or native app | Password, passkey, social/OIDC login | Account takeover, enumeration, weak recovery |
| Employee or operator | SSO, admin console | Enterprise IdP, MFA, device policy | Stale role, shared account, orphaned access |
| Partner | Invitation or federated login | Scoped account plus tenant membership | Cross-tenant access |
| Service | API, queue, scheduled job | Workload identity, client credentials, mTLS, signed request | Static shared key, confused deputy |
| Device | Telemetry or command channel | Enrolment secret, certificate, device attestation | Cloned credential, no revocation |
| Background job | Internal worker | Service identity plus job envelope | Implicit trust from network location |

Name every type before designing a login page. A system with only a "user" table usually hides a service account, an admin path or a tenant boundary that later becomes an incident.

## 2. Canonical ID rules

- Issue an opaque internal ID (UUID or equivalent) and key all application data on it.
- Store provider identifiers in a separate link table keyed by `(provider, issuer, subject)`, not as the primary key.
- Never use email, phone or username as the primary key. They change, are recycled and are not unique across providers.
- Keep the provider subject immutable per issuer. If the provider reuses subjects, treat it as a new identity and require re-linking.
- Make the internal ID non-guessable if it appears in URLs or logs; otherwise prefer a separate public identifier.
- Record which ID is exposed to clients and which stays internal.

| Candidate key | Use as canonical ID? | Reason |
|---|---|---|
| Internal UUID | Yes | Stable, opaque, independent of providers |
| Email address | No | Reassignable, case/Unicode variants, aliases |
| Username | No | Reusable and often mutable |
| Provider `sub` | No, but store it | Unique only within an issuer and can change policy |
| Phone number | No | Recycled by carriers |
| Tenant + email | No | Still mutable; use membership row instead |

## 3. Identifier normalization

| Identifier | Normalize | Preserve | Uniqueness rule |
|---|---|---|---|
| Email | Trim, lowercase domain and local part per policy, Unicode normalize | Original for display and mail | Unique per verified address, not per raw string |
| Phone | Strip formatting, convert to E.164 | Original for display | Unique per verified number |
| Username | Case-fold per documented policy, restrict confusables | Display form | Unique under the same folding |
| Provider subject | No transformation | Exact string | Unique per `(issuer, subject)` |
| Organization ID | No transformation | Exact string | Unique per provider or local tenant |

Do not silently merge accounts that normalize to the same value. Define whether the system treats `User@Example.com` and `user@example.com` as the same identifier and apply it consistently at registration, login, invitation and recovery.

## 4. Account states

| State | Can authenticate? | Can access data? | Allowed transitions |
|---|---|---|---|
| Invited | No, until invitation accepted | No | Pending verification, expired, revoked |
| Pending verification | Limited or no | No | Active, expired, deleted |
| Active | Yes | Per policy and tenant | Locked, suspended, deletion-requested |
| Locked | No until unlock or timeout | No | Active, suspended, deleted |
| Suspended | No | No, except appeal/support path | Active, deleted |
| Deletion-requested | No new sessions | Read-only grace window if policy allows | Deleted, restored by support |
| Deleted | No | No | Re-created as a new identity unless policy says otherwise |

Rules:

- Store the state explicitly; do not infer it from a boolean plus a timestamp.
- Define who can move each edge: the user, an admin, support, an automated fraud control or a scheduled job.
- Treat migration between states as a transaction with an audit event.
- Decide whether deletion is immediate, soft-deleted or delayed, and what happens to the email/phone for re-registration.
- Do not let an old session keep working after suspension or deletion; revoke it in the same transition.

## 5. Tenant membership

| Field | Meaning | Rule |
|---|---|---|
| `tenant_id` | Organization or workspace | Immutable internal ID |
| `user_id` | Canonical subject | Foreign key to the user |
| `role` | Role within the tenant | Never a global role unless explicitly modelled |
| `status` | Invited, active, suspended, removed | Checked on every request, not only at login |
| `source` | Local, IdP group, SCIM, invitation | Record provenance for reconciliation |
| `valid_from` / `valid_to` | Time-bound membership | Expired membership denies access |

- Treat membership as the authorization input for tenant-scoped resources, not a provider claim.
- Re-check membership on the server for every request; a token issued before removal may still be valid.
- Support multiple memberships per user only if the product has an explicit active-tenant selection.
- Never derive tenant access from an email domain alone; verify domain ownership or invitation.
- Define cross-tenant invitation: who may invite, what is disclosed before acceptance and how to revoke.

## 6. Provider mapping and linking

| Scenario | Rule |
|---|---|
| First login from a new provider | Require a verified identifier or an authenticated session before linking |
| Same verified email at two providers | Offer explicit linking; do not link silently |
| Unverified email matches an existing account | Do not link; require proof of ownership |
| Provider subject changes | Treat as a new identity unless the provider documents stable subjects |
| Provider account deleted | Revoke the link, keep the local account per deletion policy |
| Multiple links | Allow several providers per local account with one canonical ID |

A provider claim such as `email_verified`, `role` or `org_id` is untrusted until signature, issuer, audience and freshness are validated. Map it to local policy; never use it directly as the local role or tenant.

## 7. Identity-contract checklist

- [ ] Every subject type has a canonical ID and an owner.
- [ ] Provider links are separate from local identity and keyed by issuer and subject.
- [ ] Identifier normalization and uniqueness are written down and tested.
- [ ] Account states and transitions are explicit, including deletion and re-creation.
- [ ] Tenant membership has a status, source and validity window.
- [ ] Linking rules require verified proof and never use an unverified email.
- [ ] The contract names which claims are trusted from the provider and which are mapped locally.
- [ ] A schema or migration change is reviewed with the data owner before rollout.

## Sources

- NIST, *SP 800-63A-4, Identity Proofing and Enrollment* (July 2025; identity proofing and enrollment; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63a.html
- NIST, *SP 800-63B-4, Authentication and Lifecycle Management* (July 2025; authenticator and lifecycle requirements; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63b.html
- OWASP, *Authentication Cheat Sheet* (account and identifier guidance; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *Authorization Cheat Sheet* (tenant and object-level access; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OpenID Foundation, *OpenID Connect Core 1.0 incorporating errata set 2* (subject and claim semantics; accessed 2026-12-07): https://openid.net/specs/openid-connect-core-1_0.html
