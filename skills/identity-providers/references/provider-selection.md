# Provider selection

## When to load this reference

Load when the provider is not yet chosen, when a plan or region may not support a required feature, or when the decision must be written down for review. Selection is requirement-driven; it is not a brand ranking.

## Requirement sheet

Write this before looking at a provider's marketing page. Mark each requirement as mandatory, preferred or out of scope.

| Category | Requirement | Evidence needed |
|---|---|---|
| Identity methods | Password, social, enterprise SSO, passkeys, MFA, phone, anonymous | Current docs and the actual plan |
| Client types | Browser, server, native, CLI, machine | SDK support for the detected framework |
| Tenancy | Organizations, tenants, invitations, roles, per-tenant branding | Current docs and console behavior |
| Token model | JWT/opaque, signing keys, custom claims, audience, lifetime | Docs plus a test token inspection |
| Session | Provider-hosted or app-owned, refresh, global logout, cookie domain | Docs and an observed session |
| Revocation | Per-session, per-user, tenant-wide, latency | Docs and a test |
| Provisioning | Webhooks, SCIM, directory sync, bulk import/export | Docs; verify event list |
| Migration | User export, hash export/import, MFA portability, ID preservation | Docs and a dry run |
| Compliance | Residency, retention, subprocessors, audit export, deletion | Contract and current trust page |
| Operations | Status, support, rate limits, incident history, SLA | Current public evidence |
| Cost | Required plan, MAU model, add-ons | Current pricing page |
| Exit | Export format, credential portability, contract term | Contract and docs |

If a requirement has no evidence, it is unknown, not "supported".

## Comparison matrix

| Dimension | Clerk | Auth0 | Firebase Auth | Supabase Auth |
|---|---|---|---|---|
| Primary model | Frontend API plus backend API; session tokens and JWT templates | Tenant domain; applications versus APIs; audience and scopes | Project ID; ID tokens, custom claims, session cookies, tenants | Postgres-backed Auth; JWTs; RLS integration |
| Organizations | Organizations with roles/permissions | Organizations with connections and RBAC | Multi-tenancy via tenants; groups/claims vary | Organizations are application-defined; RLS and tables |
| Custom claims | JWT templates and metadata; verify the current model | Actions and custom claims; audience/scope | Custom claims, 1000-byte limit, reserved names | `auth.jwt()` and a custom access token hook |
| Session | Provider session token; app may also keep one | Provider SSO session; app session is separate | Client session plus optional server session cookie (5 minutes to 2 weeks) | Provider JWT plus SSR cookie handling |
| Webhooks | Svix-signed webhooks (`svix-id`, `svix-timestamp`, `svix-signature`) | Event/log streaming and Actions; verify what the plan provides | Blocking functions and event handlers; no generic signed user webhook assumed | Auth hooks; HTTP hooks use Standard Webhooks headers |
| Secret exposure risk | Secret key, webhook secret | Management API credentials, client secrets | Service account / Admin SDK credentials | Secret key (`sb_secret_...`) bypasses RLS |
| Export/import | CLI migration from supported sources; hash support varies by source | Bulk import jobs with hash formats; export via job/API | `auth:export` / `auth:import` with hash parameters | Import tooling; Firebase hash support documented |

The matrix is a starting point, not a guarantee. Verify each cell in the current provider documentation and the selected plan before relying on it. Provider features and key models change.

## Questions that decide the choice

1. **Does the product need enterprise SSO and SCIM on day one, or later?** A later requirement can force a migration.
2. **Who must be able to revoke a session, and how fast?** Provider-hosted sessions can have different revocation semantics from application sessions.
3. **Is multi-tenancy provider-native or application-defined?** If the provider's organization model does not match the product's tenant model, expect mapping work.
4. **Must users keep passwords and MFA factors?** Hash and factor portability decide the migration cost and whether a reset is needed.
5. **Where may identity data live?** Residency can eliminate a provider or a region regardless of features.
6. **What is the exit format?** If users, hashes or audit logs cannot be exported, the lock-in is part of the price.
7. **Can the team operate the integration?** SDK maturity, upgrade cadence and debugging tools matter more than a feature checklist.
8. **What is the failure mode?** A provider outage should not become an authorization bypass or a total data outage.

## Decision record

```text
Decision:
Date and owner:
Requirements (mandatory / preferred):
Options considered:
Verified evidence (doc URLs and dates):
Unknowns and assumptions:
Cost and contract impact:
Residency and retention:
Migration and exit:
Residual risk:
Review date:
```

Do not write "best" without criteria. Do not claim a provider supports a feature because a competitor's comparison page says so.

## Anti-patterns

- Choosing by brand, popularity or a single demo.
- Assuming a free or lower tier includes SSO, SCIM, audit retention or custom domains.
- Ignoring the token and session model until after the UI is built.
- Treating provider organizations as a drop-in match for application tenants.
- Deferring export and deletion until after launch.
- Selecting a provider whose SDK does not support the detected framework version.
- Comparing list prices without the required plan and MAU estimate.

## Sources

- Clerk, *Documentation*, https://clerk.com/docs — accessed 2026-12-08.
- Auth0, *Documentation*, https://auth0.com/docs — accessed 2026-12-08.
- Firebase, *Authentication*, https://firebase.google.com/docs/auth — accessed 2026-12-08.
- Supabase, *Auth*, https://supabase.com/docs/guides/auth — accessed 2026-12-08.
- Supabase, *API keys*, https://supabase.com/docs/guides/api/api-keys — key model and legacy deprecation; accessed 2026-12-08.
- OWASP, *ASVS*, https://owasp.org/www-project-application-security-verification-standard/ — authentication requirements; accessed 2026-12-08.
