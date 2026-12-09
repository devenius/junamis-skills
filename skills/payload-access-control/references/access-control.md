# Access function semantics

Load when writing or reviewing the rules themselves. Verified against the Payload 3.x documentation on 2026-12-09.

## Where access is evaluated

Payload evaluates access before an operation completes, per operation, across:

- **Collections** - `create`, `read`, `update`, `delete`; auth collections add `admin` and `unlock`; version-enabled collections add `readVersions`.
- **Globals** - `read` and `update`.
- **Fields** - `create`, `read` and `update` on a field config.

The same functions serve REST, GraphQL, the Local API when access is enabled, and the admin panel. That is the point: one rule, every surface. A rule written only for the REST client leaves GraphQL and server-side reads uncovered.

## Return values

Collection access may return:

- `true` - allow the operation;
- `false` - deny;
- a `Where` query - allow only documents matching it (supported for collection `read`, `update` and `delete`).

Field access returns a boolean only. It cannot filter the document set.

A query return is an authorization constraint, not a convenience filter. It is merged with the caller's own query, so it must be complete on its own: if it only says `{ status: { equals: 'published' } }`, it grants published rows to every caller, including anonymous ones. Combine the business condition with the subject condition:

```ts
const tenantScope = (user) =>
  user?.tenants?.length
    ? { tenant: { in: user.tenants.map((t) => t.tenant) } }
    : { id: { equals: '__none__' } }
```

The exact membership shape belongs to the project's users collection; read it before copying this.

## Argument shapes

Collection functions receive `req` (with `user`) and, depending on operation, `id` and `data`:

| Operation | Extra arguments | Notes |
|---|---|---|
| `create` | `data` | Validate or derive server-owned fields; do not trust `data` for role or tenant. |
| `read` | `id` for `findByID` | `id` is absent for `find`; returning a query is the only way to restrict a list. |
| `update` | `id`, `data` | `id` can be absent for bulk update-by-query. `data` is the requested change, not the stored document. |
| `delete` | `id`, `data` | `data` matters for trash-enabled collections: `data.deletedAt` distinguishes soft from permanent delete. |
| `admin` | none | Panel entry for the auth collection only. |
| `unlock` | none | Locked users after failed logins. |
| `readVersions` | none | A returned query applies to the versions collection, not the original. |

Field functions receive `req`, `data`, `siblingData`, and for read/update `id` and `doc`.

## The Access operation

At login, Payload calls every access function at the top level to build the permissions object the admin uses to render collections and fields. In this pass:

- `id`, `data`, `siblingData`, `blockData` and `doc` are `undefined`;
- a returned `Where` query is not executed, and access is treated as denied.

Write functions that tolerate missing arguments:

```ts
update: ({ req: { user }, id, data }) => {
  if (!user) return false
  if (user.roles?.includes('admin')) return true
  if (!id) return { tenant: { in: memberTenants(user) } }
  return { id: { equals: id }, tenant: { in: memberTenants(user) } }
}
```

Never assume `doc` exists; a crash here can break login for a role rather than merely hide a button.

## Admin access versus data access

`access.admin` controls whether a user of that auth collection may enter the panel. It does not widen collection rules. A common design has separate collections:

- `admins` - `admin: { user: 'admins' }`, full or role-based panel access;
- `customers` - auth enabled but not the admin collection, used by the storefront.

Within an admin collection, a `roles` field plus `access.admin` gives editor, reviewer and super-admin tiers. Test each tier against the panel and against the API separately.

## Local API

The Local API is the largest bypass risk. Access is skipped by default, equivalent to `overrideAccess: true`. To enforce it:

```ts
await payload.find({
  collection: 'orders',
  overrideAccess: false,
  user,
  where: { status: { equals: 'open' } },
})
```

Rules to review in code:

- `overrideAccess` omitted - access is skipped;
- `user` passed but `overrideAccess` still true - access is skipped;
- `overrideAccess: false` with no user - the default rules see no user and should deny, but a permissive rule could allow;
- a server helper that loads a document by ID and then checks ownership in JavaScript - prefer the access function so every caller shares it.

Seeds, imports and migrations legitimately bypass access. Keep them in scripts with a narrow purpose and never expose them as request-driven endpoints.

## Bulk and indirect paths

- `update` and `delete` by query must apply the same constraint as `read`.
- Counts and aggregates must not reveal rows the caller cannot read.
- Relationship population and GraphQL resolvers must honor field access on the related document.
- Versions and drafts: a user who can read the current document may or may not be allowed to read its history; decide explicitly with `readVersions`.
- Upload collections: file delivery may bypass the document access rule depending on where files are served. Check the storage and route configuration.

## Review checklist

- [ ] Every collection/global has an explicit rule or a documented reason to accept the default.
- [ ] Anonymous access is deliberate and minimal.
- [ ] Query returns include the subject scope, not just a business filter.
- [ ] `id`/`doc`/`data` are guarded for the Access operation.
- [ ] Local API calls state `overrideAccess` and `user`.
- [ ] Field rules cover sensitive fields and are tested through populated relations.
- [ ] Admin access and data access are independently tested.
- [ ] A foreign-tenant fixture proves denial on list, detail, update and delete.
