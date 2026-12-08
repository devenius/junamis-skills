# Trust boundary: authentication, authorization, tenancy

Load this when deciding who may call a route and which record they may touch.

## Three separate questions

| Question | Mechanism | Failure if conflated |
|---|---|---|
| Who is calling? | Authentication middleware sets a principal | Anonymous access, or a "logged in" flag trusted everywhere |
| May they perform this action? | Authorization policy (role, permission, scope) | Privilege escalation |
| May they touch this record? | Tenant/ownership scoping at lookup | IDOR: a valid user reads another tenant's data |

A valid session proves only the first. Most real breaches are the third.

## Placement

Preferred order for a protected router:

1. parse and limit the body;
2. authenticate (`requireAuth`);
3. validate params/query (enough to identify the resource);
4. load the resource scoped to the principal;
5. authorize the action on that resource;
6. handler side effects.

Loading before authorizing lets you return 404 for resources the caller may not see, avoiding existence leaks. Returning 403 is also acceptable if existence is not sensitive; choose deliberately and be consistent.

## Resource scoping

```js
// unsafe: the ID decides the tenant
const invoice = await invoices.findById(req.params.id);

// safe: the principal's tenant decides the scope
const invoice = await invoices.findOne({
  where: { id: req.params.id, tenantId: req.user.tenantId },
});
if (!invoice) return res.status(404).json({ error: { code: 'not_found' } });
```

Never take `tenantId`, `role`, `userId` or `isAdmin` from `req.body`, `req.query` or an unsigned header for authorization. If an admin may act across tenants, model that as an explicit policy with its own check and audit.

## Middleware vs handler

- Use middleware for checks common to a router (authenticated, role required).
- Use handler-level checks when the decision depends on the loaded record.
- Do not duplicate the same check in both layers without a reason; duplication drifts.
- Attach a typed principal (`req.user`) in one place and treat it as read-only downstream.

## Minimal test set

- No credentials → 401.
- Valid credentials, wrong role → 403.
- Valid credentials, other tenant's ID → 404/403 and no data.
- Valid credentials, own resource → 200.
- Tampered/expired token → 401.
- Role or tenant supplied in the body is ignored.

Cross-domain owners: `authentication-authorization` for policy models, `database-security` for row-level enforcement, `authentication-sessions` for session semantics.
