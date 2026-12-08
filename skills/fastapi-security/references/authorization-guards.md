# Authorization guards

## When to load this reference

Load when placing scope, role, ownership or tenant checks in a FastAPI service, deciding between `401`, `403` and `404`, building a reusable guard, or designing the route matrix that proves deny-by-default. The policy model itself — RBAC, ABAC, ReBAC, membership and delegation — belongs to `authentication-authorization`.

## Decision order

1. **Authenticate.** Resolve a principal from a verified credential. Missing or invalid credentials stop at `401`.
2. **Resolve the resource.** Load the object by its identifier, including the tenant predicate. Do not authorize an identifier alone.
3. **Authorize the action.** Compare subject, action, resource, tenant and context against policy. Deny by default.
4. **Filter the output.** Serialize only the fields the role may see; a hidden field is not authorization.
5. **Audit.** Log the decision, reason code and policy version with safe identifiers.

Each step has one owner. A handler that repeats a scope check while its sibling forgets is the normal failure; centralize the decision and test every route.

## Guard shape

```python
from typing import Annotated
from fastapi import Depends, HTTPException, status

async def require_admin(
    principal: Annotated[Principal, Depends(get_principal)],
) -> Principal:
    if "admin:write" not in principal.scopes:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
            headers={"WWW-Authenticate": 'Bearer error="insufficient_scope", scope="admin:write"'},
        )
    return principal

AdminPrincipal = Annotated[Principal, Depends(require_admin)]
```

For OAuth scopes declared on the route, use `Security(dep, scopes=["admin:write"])` and compare `SecurityScopes.scopes` inside `dep`. `Security` documents the requirement; the comparison enforces it.

## Placement

| Layer | Appropriate check | Inappropriate check |
|---|---|---|
| App dependency | Authentication, request identity, global deny gate | Resource ownership |
| Router dependency | Area-level role or scope, tenant resolution | Per-object decisions |
| Route dependency | Operation-specific permission | Business invariants |
| Service method | Ownership, membership, relationship, state transition | HTTP status formatting |
| Data query | Tenant/owner predicate, row policy | Post-fetch Python filtering |
| Response model | Field allow-list per role | Deciding whether the caller may act |

Enforce in depth: a route guard plus a service check plus a tenant-scoped query. The redundancy is intentional; each layer protects against a different mistake.

## Object-level authorization

- Fetch with the tenant or owner predicate in the query, not after loading.
- Compare the resolved object's owner, membership or relationship to the principal.
- A path ID is not permission. A body-supplied `tenant_id` is not permission. A header is not permission unless a trusted gateway sets it and the service verifies that trust.
- For lists, filter rows and totals with the same predicate; an aggregate that includes hidden rows leaks their existence.
- For bulk operations, authorize the whole set before the first write; partial success is a data-integrity problem.
- Exports, background jobs, webhooks and GraphQL-style field resolvers need the same decision as the screen.

## Status semantics

| Situation | Status | Body |
|---|---|---|
| No credentials | 401 | `WWW-Authenticate`, safe message |
| Invalid or expired credentials | 401 | `error="invalid_token"` where useful |
| Authenticated, insufficient scope/role | 403 | Stable code, required scope if safe |
| Object exists but caller may not know | 404 | Same shape as a missing object |
| Object exists and concealment is not required | 403 | Do not reveal restricted fields in the body |
| Tenant mismatch | 404 | Prefer concealment over confirming the tenant |

Pick one convention per resource and apply it everywhere. Mixing `403` and `404` by endpoint teaches an attacker which IDs exist.

## Tenant derivation

Trusted sources, in order:

1. A verified claim that the issuer controls (`tenant_id`, `org_id`) plus a server-side membership check.
2. A server-side mapping from subject to active tenant.
3. A route parameter only after verifying membership.

Never trust a tenant from a request body, query parameter, cookie or unverified header. Put the tenant in every query, join, aggregate, cache key and background-job payload. A cached decision key must include tenant, subject, action, resource and policy version.

## Route matrix

For every changed route, test:

| Caller | Expected |
|---|---|
| Anonymous | 401 |
| Authenticated, wrong scope/role | 403 or concealed 404 |
| Owner or member | Allowed |
| Same tenant, different owner (when policy allows) | As specified |
| Different tenant | Denied, no existence leak |
| Revoked membership | Denied within the stated cache bound |
| Admin or support | As specified, audited |
| Service account | Only the granted operations |

Add direct-object tests with IDs from another tenant, a deleted object and a transferred object. Add a list/export parity test: the exported set must equal the visible set.

## Caching and revocation

- Cache only a decision, never the whole authorization model, unless the model is versioned.
- Key by subject, action, resource, tenant and policy version.
- Invalidate on role, membership, ownership or policy change; otherwise state the maximum staleness and test it.
- Prefer short token TTLs and a token version over a large denylist.
- A revoked user must lose access within a stated bound; "eventually" is not a contract.

## Anti-patterns

| Anti-pattern | Consequence | Correction |
|---|---|---|
| `is_admin` flag in the token only | Stale elevation, no audit | Server-side role lookup plus short TTL |
| Authorization in the handler | Sibling routes drift | Reusable dependency and service check |
| Trusting `tenant_id` from the body | Cross-tenant read/write | Derive from claims and membership |
| Filtering after fetch | Timing and count leakage | Predicate in the query |
| UI-only hiding | Direct API call bypasses it | Server check and direct-call test |
| Missing role treated as admin | Privilege escalation | Deny by default, fail closed |
| Wildcard permission | Unreviewable blast radius | Stable, narrow permission IDs |

## Checklist

- [ ] Every entry point has an authentication and authorization decision.
- [ ] Guards are declared at a deliberate level and tested per route.
- [ ] The object is resolved before it is authorized.
- [ ] Tenant comes from trusted context and appears in every query and cache key.
- [ ] 401/403/404 conventions are consistent.
- [ ] List totals, exports, jobs and resolvers use the same policy.
- [ ] Admin and support paths are bounded and audited.
- [ ] Revocation bound is stated and tested.

## Sources

- FastAPI, *OAuth2 scopes* — `Security`, `SecurityScopes`, dependency enforcement. https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
- FastAPI, *Dependencies* — reusable guards and sub-dependencies. https://fastapi.tiangolo.com/tutorial/dependencies/ — accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *API Security Top 10 — 2023*, API1 BOLA and API5 BFLA. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-08.
- OWASP, *ASVS 5.0.0*, published 2025-05-30, access-control requirements. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.
- NIST, *SP 800-162, Guide to ABAC*, January 2014; *SP 800-207, Zero Trust Architecture*, August 2020. https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
