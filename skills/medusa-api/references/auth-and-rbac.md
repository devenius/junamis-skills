# Authentication and RBAC

## When to load this reference

Load when protecting a route, choosing an actor type or auth method, reading the authenticated actor, or configuring roles and permissions. Verified 2026-12-09.

## Default protection

These prefixes are protected automatically:

| Prefix | Who may access |
|---|---|
| `/admin` | Authenticated admin users |
| `/store/customers/me` | Authenticated customers |

A custom route under a protected prefix is protected too. You can opt out by exporting `AUTHENTICATE = false`, but that removes access to `auth_context` and should be rare.

## The authenticate middleware

```ts
authenticate("user", ["session", "bearer", "api-key"])
authenticate("customer", ["session", "bearer"])
authenticate(["user", "customer"], ["session", "bearer"])
```

Parameters:

1. **Actor type**: `user` for admin users, `customer` for customers, a custom actor type, an array, or `*` for all.
2. **Auth methods**: `session`, `bearer`, and `api-key` (admin only).
3. **Options**:
   - `allowUnauthenticated` (default `false`): attach an actor when credentials are valid, but let requests without credentials through. Invalid credentials are also let through, so add a check if you need to reject them.
   - `allowUnregistered` (default `false`): accept a registration token.
   - `requireMfa` (default `true` for authenticated routes since v2.20.0): require a completed MFA challenge, optionally with `{ maxAgeSeconds }`.

Middleware cannot override core authentication; replicate the route if you must change it.

## Reading the actor

Use `AuthenticatedMedusaRequest`:

```ts
const actorId = req.auth_context?.actor_id
```

`auth_context` is `undefined` when no actor is authenticated. Do not treat a missing `auth_context` as proof that no credentials were sent when `allowUnauthenticated` is enabled.

## Authentication vs authorization

Authentication identifies the caller. Authorization decides whether that caller may perform the operation on that resource. Both are required:

- Customer routes: filter by `actor_id` and verify ownership.
- Admin routes: check permissions, especially for destructive or money-moving actions.

## RBAC

RBAC is provided by an enterprise-licensed module.

- **Policy**: `resource:operation`, such as `order:read`, `product:*` or `*:*`.
- **Role**: a named group of policies.
- **Assignment**: grants a role to a reference such as a user or invite, optionally scoped.
- **Resolution**: a request succeeds if the actor has a matching policy; otherwise 403. Field-level filtering may remove relations the actor cannot read.
- **API-key actor type**: a secret key acts with the roles of the admin user who created it by default.
- **Without the module**: Medusa enforces no admin access control, so every admin user can do everything.

Medusa creates a Super Admin role with `*:*` and protects it from deletion or removal from the last holder. Custom policies can be defined for custom resources. Caching of policies is cleared when RBAC data changes through the module's APIs; raw SQL changes are not.

## Design rules

- Never disable authentication to make a client work.
- Never rely on a hidden UI control as authorization.
- Grant the narrowest policy, not `*:*`, to ordinary roles.
- Treat `workflow_execution:update` and similar powerful policies as sensitive.
- Keep secrets and API keys out of source and logs.
- Do not assume RBAC is installed; check the project and license.

## Checklist

- [ ] The actor type and allowed methods match the caller.
- [ ] Authentication is enforced on every non-public path.
- [ ] Authorization checks ownership or policy at the resource.
- [ ] MFA behavior is deliberate.
- [ ] RBAC availability is verified, not assumed.
- [ ] Tests prove 401 for anonymous and 403 for unauthorized.
