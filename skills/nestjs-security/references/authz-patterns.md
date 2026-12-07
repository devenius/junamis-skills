# NestJS authentication, authorization and tenancy patterns

## When to load this reference

Load when deciding whether a rule belongs on the route, in a policy object or next to the record load; when implementing deny-by-default guards; when deriving tenant scope; or when a valid token still allows reading another tenant's data. It assumes the policy model is supplied by `authentication-authorization` and implements it in Nest.

## 1. Separate the three questions

| Question | Name | Nest evidence | Failure if conflated |
|---|---|---|---|
| Who is calling? | Authentication | Verified token/session → typed principal | Treating a token as permission. |
| May this principal do this? | Authorization | Role, permission, policy ability or attribute check | Hiding a button instead of enforcing on the server. |
| Which data scope applies? | Tenancy | Tenant/owner predicate in the query or record check | A route guard passes while the query returns every tenant's rows. |

A principal is a value: `{ id, roles, permissions, tenantId? }`. Do not let handlers trust `tenantId` from the body, query or an unsigned header. Derive it from the verified principal, the loaded resource, or a server-side membership lookup.

## 2. Placement matrix

| Rule | Place | Reason |
|---|---|---|
| Token/session verification, principal attachment | Authentication guard or middleware | Runs before route decisions; one implementation per transport. |
| Route requires a role/permission | Guard with metadata | Cheap, declarative, applies before the handler. |
| Actor may act on this record | Service next to the load, or a policy call with the loaded record | The guard does not have the record; loading twice is wasteful and changes 404/403 ordering. |
| Query returns only visible rows | Repository/service filter | Filtering after load breaks pagination, counts and exports. |
| Field-level visibility | Response DTO/schema per role | A guard cannot shape the body. |
| Admin bypass | Policy `before()` hook or explicit ability | Must not accidentally skip rules that bind admins too. |
| Audit decision | Guard/interceptor for allow/deny, service for domain events | Filters see only failures. |

## 3. Deny by default

```ts
export const Public = Reflector.createDecorator<true>();
export const RequirePermission = Reflector.createDecorator<string>();

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride(Public, targets)) return true;

    const required = this.reflector.getAllAndOverride(RequirePermission, targets);
    const user = principalFrom(context);
    if (!user) throw new UnauthorizedException();
    if (!required) throw new ForbiddenException('NO_RULE');
    if (!user.permissions.has(required)) throw new ForbiddenException('DENIED');
    return true;
  }
}
```

Register it with `APP_GUARD` after the authentication guard. A route with neither `@Public()` nor a permission is closed. At startup, log or fail on handlers that have no rule so a migration cannot silently leave routes open.

If the project installs `@nestjs/authorization`, its documented `@Policy()`/`@Can()` model already denies by default, registers a global guard and reports missing checks. Verify the package major and the global guard order before adopting it; do not run two competing global authorization guards.

## 4. Route versus resource checks

```ts
@Get(':id')
@RequirePermission('order:read')
async findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Principal) {
  const order = await this.orders.findScoped(id, user.tenantId); // tenant filter in the query
  if (!order) throw new NotFoundException();
  if (order.ownerId !== user.id && !user.permissions.has('order:read:any')) {
    throw new ForbiddenException('NOT_OWNER');
  }
  return toOrderResponse(order);
}
```

- Load with the tenant predicate in the query, not after loading. `findScoped` returning `null` gives a consistent `404` that does not confirm another tenant's record.
- Check ownership after the load only when the query cannot express the rule. Do not return the record before the check.
- A guard that loads the record runs before validation, cannot use the parsed id, and makes the handler load it again. Prefer the service unless the rule depends only on route parameters.
- A policy object centralizes abilities and is testable without HTTP. It must receive the principal and, for record rules, the loaded resource.

## 5. Tenancy rules

| Tenant source | Safe when | Risk |
|---|---|---|
| Claim in a verified token | The claim is signed and refreshed on membership change | Stale claim after removal; token lifetime bounds exposure. |
| Membership table lookup per request | Membership can change immediately | Extra query per request; cache with a short TTL and invalidation. |
| Resource ownership (`ownerId`) | The resource has a single owner | Shared/team resources need a membership table instead. |
| Host/subdomain | The host is validated and mapped server-side | Host-header spoofing; never trust an unvalidated `Host`. |
| Body/query `tenantId` | Never for authorization | Caller switches tenant at will. |

Enforce tenant scope on reads, writes, deletes, aggregates, counts, exports and bulk operations. A list endpoint that filters rows but returns an unfiltered `total` still leaks volume and existence.

## 6. Status semantics

| Situation | Status | Notes |
|---|---|---|
| No credentials, malformed or expired token | `401` | `WWW-Authenticate`; same body for unknown account and bad password. |
| Authenticated, rule denies, existence not secret | `403` | Stable code such as `NOT_OWNER` or `DENIED`. |
| Authenticated, rule denies, existence secret | `404` | Use one convention per resource class and test it. |
| Record absent | `404` | Same body as the hidden case. |
| Validation failed before authorization | `400`/`422` | Do not leak authorization state through validation order. |

Avoid returning `403` for a missing token: clients interpret it as "retry with another account" instead of "authenticate". Avoid returning `401` for an authenticated user who lacks permission; it causes logout loops.

## 7. Lists, bulk and admin paths

- Filter in the query with the tenant/owner predicate; paginate the filtered set; count the filtered set.
- Apply the same rule to `/export`, `/search`, CSV/PDF jobs and background workers. An export often bypasses the list handler.
- Bulk endpoints must authorize each item or reject the whole batch; partial success needs a per-item result that does not reveal other tenants' existence.
- Admin routes need their own explicit permission; "admin" is not a substitute for tenant scope when admins are scoped to an organization.
- Do not trust a client-supplied `ids` array to be within scope; re-check or filter it.
- Cache keys for authorization decisions must include principal, tenant, resource and policy version.

## 8. Stale roles and revocation

A signed token can outlive a role change. Decide the maximum acceptable staleness and implement one of: short access-token lifetime plus refresh, a per-request membership/role lookup, a token version/`jti` denylist, or a server-side session store. Document the choice and test that a removed role loses access within the stated window. Do not claim immediate revocation when only the token expiry enforces it.

## 9. Testing matrix

| Case | Setup | Expected |
|---|---|---|
| No token | Omit `Authorization` | `401`, no handler side effect |
| Invalid signature | Tamper with the token | `401` |
| Expired token | Issue with a past `exp` | `401` |
| Wrong role | Valid token, missing permission | `403` |
| Wrong tenant | Valid token, other tenant's id | `403` or `404` per convention |
| Missing record | Valid token, random id | `404` |
| Owner | Valid token, own record | Success with only allowed fields |
| List scope | Two tenants with rows | Only own rows and own count |
| Removed role | Revoke, then retry within the window | Denied by the documented mechanism |
| Bulk/export | Mixed-tenant ids | Rejected or filtered, no foreign data |

Run these through the real guard and filter, not by calling the service directly. Assert the response code and the database side effect.

## Sources

- NestJS, *Guards* and *Authorization* (policy classes, `@Can`, deny-by-default, `before()`) — https://docs.nestjs.com/guards, https://docs.nestjs.com/security/authorization — accessed 2026-12-07.
- NestJS, *Authentication* — https://docs.nestjs.com/security/authentication — accessed 2026-12-07.
- OWASP, *Authorization Cheat Sheet*; *API Security Top 10*, 2023 edition (API1:2023, API5:2023) — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- RFC 6750, *Bearer Token Usage*, October 2012; RFC 7519, *JWT*, May 2015 — accessed 2026-12-07.
