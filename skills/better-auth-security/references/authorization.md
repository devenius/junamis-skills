# Authorization, organization roles and API keys

## When to load this reference

Load when Better Auth organization, team, admin or API-key roles exist and the application must decide what a user or key may do. This file maps library roles to application enforcement; it does not define the product's permission matrix.

## The rule

Authentication answers who the subject is. Authorization answers whether this subject may perform this action on this resource in this tenant. A valid Better Auth session, organization membership or API key is input to the decision, never the decision.

```
decide(subject, action, resource, tenant, context) -> allow | deny(reason)
```

The function must deny on a missing subject, missing resource, missing tenant, unknown action, failed membership lookup or stale policy.

## Organization and team roles

Better Auth's organization plugin ships owner, admin and member roles with permissions; teams can add a second grouping. The default names are a starting point, not the product's policy.

| Question | Evidence | Failure if assumed |
|---|---|---|
| Who can create an organization? | `allowUserToCreateOrganization` and product entitlement. | Any user creates unlimited tenants. |
| Who can invite? | Role permission plus invitation policy. | A member invites an external attacker. |
| Who can change roles? | Server check on the actor and target. | Privilege escalation to owner. |
| Can the last owner leave? | Explicit transfer or block. | Orphaned tenant. |
| Is the active organization client-selected? | Session field vs request body. | Cross-tenant access. |
| Are invitations verified? | `requireEmailVerificationOnInvitation` and ID entropy. | Invitation ID leak joins the wrong user. |
| Do teams narrow access? | Team membership check on each resource. | Organization-wide access where team scope was intended. |

Implementation rules:

1. Resolve the organization from the authenticated membership, not from a request header, body or query parameter.
2. If the UI lets a user switch organizations, treat the selection as a request to use a tenant and verify membership server-side before issuing any data.
3. Put the tenant ID into every query, join, aggregate, cache key, job payload and export.
4. Re-evaluate permissions when membership or role changes; invalidate role-keyed caches.
5. Invitations are action-capable links. Do not expose invitation IDs to members who should not be able to accept them.
6. Do not let a client-side role check be the only check. It is a UI affordance.

## Admin plugin

The admin plugin adds user management, bans, session revocation, role changes, password setting and impersonation. Its default `admin` role is powerful.

- Define who is an admin through a small, reviewed list or a custom access-control role. Avoid `adminUserIds` as a long-lived production mechanism.
- Separate support from admin. A support role should not be able to grant roles, set passwords or impersonate owners.
- Banning revokes sessions according to the plugin; verify the behavior for the installed version and test that a banned user cannot continue with an existing cookie.
- Impersonation defaults to a one-hour session. Require a reason, show a persistent banner, prohibit silent cross-tenant reads, and emit an audit event with actor, target and scope.
- Role changes and impersonation are privileged events: notify the affected user where policy allows and retain evidence.
- Test that an admin from tenant A cannot impersonate or modify a user in tenant B unless the product explicitly grants that power.

## API keys

The api-key plugin can scope keys to a user or an organization and supports permissions, expiry, remaining counts, refill and per-key rate limits. The key value is returned when created and is not returned by the get/list APIs; treat it as a one-time secret.

| Control | Requirement |
|---|---|
| Scope | Explicit permissions; no implicit admin. |
| Expiry | Required for external or long-lived integrations; shorter for high privilege. |
| Rate limit | Per key, with a sensible burst; do not rely only on an edge limit. |
| Ownership | User or organization; verify the key's owner matches the resource tenant. |
| Verification | Server-side `verifyApiKey` with the required permissions. |
| Storage | Never log the key; store only a hash if implementing custom storage. |
| Rotation | Create, deploy, verify, revoke old, prove denial. |
| Audit | Key ID, owner, action, result; never the key value. |

A key must not be a substitute for user authorization. If a key acts for an organization, the endpoint still checks that the target resource belongs to that organization and that the key's permission covers the action.

## Mapping table

Write this down before changing code. One row per protected action.

| Action | Resource | Tenant source | Roles/relations allowed | Deny behavior | Test |
|---|---|---|---|---|---|
| `invoice:read` | Invoice | Membership | owner, admin, billing | 404 for other tenant | Direct ID from tenant B |
| `member:invite` | Organization | Membership | owner, admin | 403 | Member attempts invite |
| `key:create` | Organization | Membership | owner | 403 | Admin attempts key create |
| `user:impersonate` | User | Admin scope | support-admin with reason | 403 | Cross-tenant target |

## Caching and propagation

- Key cached decisions by subject, action, resource, tenant and policy version.
- Invalidate on role change, membership removal, ownership transfer and tenant switch.
- Bound the TTL and state the maximum stale window.
- Test on a second replica or process, not only in the request that made the change.

## Test matrix

For each changed action, assert:

1. Owner allowed.
2. Same-tenant peer allowed or denied exactly as specified.
3. Other-tenant user denied.
4. Removed member denied within the stated bound.
5. Admin allowed only within the documented scope.
6. Anonymous request denied.
7. Direct API call, export, background job and admin path use the same decision.
8. API key outside permission, tenant or expiry denied.

## Sources

- Better Auth, *Organization*, https://www.better-auth.com/docs/plugins/organization — roles, invitations, active organization, hooks; accessed 2026-12-08.
- Better Auth, *Admin*, https://www.better-auth.com/docs/plugins/admin — roles, permissions, impersonation, bans; accessed 2026-12-08.
- Better Auth, *API Key*, https://www.better-auth.com/docs/plugins/api-key — permissions, expiry, rate limits, organization-owned keys; accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-08.
