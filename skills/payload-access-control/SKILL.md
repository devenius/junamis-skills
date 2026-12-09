---
name: payload-access-control
description: "Use when designing, reviewing or debugging authorization in a Payload CMS project: collection, global and field-level access functions, admin-panel access, auth strategies and API keys, multi-tenant isolation, and row-level enforcement through query constraints. Covers the Local API bypass, the Access operation, token and cookie trade-offs, and negative tests for cross-tenant and field-level leaks."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payload
  category: full-stack
  kind: capability
---

# Payload access control

## Purpose and activation

Own the policy layer of a Payload application: who may create, read, update or delete a document, which fields they may see or write, who may enter the admin panel, and how a tenant is derived and enforced. The deliverable is a small set of named access functions, shared by REST, GraphQL, Local API and admin, plus a test matrix that proves both the allow and the deny path.

Activate when:

- A collection, global or field needs an access rule beyond Payload's default `Boolean(user)`.
- A caller can change a document ID, tenant ID or relationship to reach another customer's data.
- Admin-panel visibility, role-based admin access or a separate admin user collection is being designed.
- API keys, cookies, JWT, custom strategies or session revocation are being chosen.
- A multi-tenant deployment must prevent cross-tenant reads and writes, including through the Local API.
- Access functions return query constraints and the resulting rows, counts or relationship population must be verified.
- Field-level data (salary, internal notes, PII) must be hidden from some authenticated users.
- An existing project has access rules but no negative tests, or `overrideAccess: true` is scattered through server code.

## When not to use

- **Content modeling, versions, drafts, localization or uploads.** Use `payload-content-modeling`; this skill consumes the fields it defines.
- **General authorization-model selection, tenancy design or policy testing.** Use `authentication-authorization`; this skill applies it to Payload's access API.
- **Identity protocols, password policy, MFA or OAuth/OIDC flows.** Use `authentication`, `authentication-credentials`, `authentication-sessions` and `authentication-oauth-oidc`.
- **Database schema, indexes, transactions or native row-level security.** Use `database`, `database-security` and `database-migrations`; Payload query constraints are not database RLS.
- **Plugin authoring or deployment.** Use `payload-plugins-deployment`.
- **A live breach or leaked document.** Use `reliability-incident-response` first, then this skill to close the hole.
- **UI affordances only.** Hiding a button is not access control; use `frontend` for the interface and this skill for the server check.

## Project discovery

Record evidence before writing rules. Read the config, not the admin screenshot.

| Area | Evidence to collect |
|---|---|
| Version and runtime | Installed `payload`, adapter packages, Next.js version, Node version, and whether the app is multi-tenant. |
| Collections and globals | Every slug, auth-enabled collection, upload collections, globals, versions/drafts/trash settings, and which are tenant-scoped. |
| Existing access | Default rules, explicit `access` keys, shared helpers, `overrideAccess` or `user` usage in Local API calls, and any `admin` access. |
| Auth surface | `admin.user`, enabled strategies (`cookies`, JWT, API keys, custom), `useSessions`, token expiry, cookie settings, and API-key fields. |
| Tenancy | Tenant collection, membership field on users, tenant selector, plugin config, and every collection that carries a tenant. |
| Field sensitivity | Fields holding PII, secrets, internal notes, pricing or role flags; their field-level access today. |
| Entry points | REST routes, GraphQL, Server Components using the Local API, custom endpoints, hooks, seeds, jobs and imports. |
| Consumers | Next.js front end, mobile app, integrations, admin users, and machine clients with API keys. |
| Existing tests | Access unit tests, cross-tenant fixtures, direct-ID tests, field-visibility tests, and known accepted gaps. |
| Acceptance | The matrix of subject × action × document × tenant that must pass, and the fields that must never appear in a response. |

### Version gates

Checked against Payload documentation on 2026-12-09; current npm release was `payload` 3.95.0. Payload 3.x is Next.js-native, so the admin, REST and GraphQL routes live inside the Next.js app.

| Area | Behavior to confirm for the installed version | Why it changes the design |
|---|---|---|
| Access API | `create`, `read`, `update`, `delete`; auth collections also expose `admin` and `unlock`; versions expose `readVersions`. | Confirm the property exists before relying on it. |
| Query constraints | Collection `read`, `update` and `delete` may return a `Where` query; field access returns a boolean only. | Field-level hiding cannot filter rows. |
| Local API | Access control is skipped by default (`overrideAccess: true`); pass `overrideAccess: false` and a `user` to enforce it. | Most bypasses hide here. |
| Access operation | On login, Payload evaluates access across collections and fields; `id`, `data`, `doc`, `siblingData` and `blockData` are `undefined`, and returned queries are not run. | Functions must handle missing arguments and deny when a query was assumed. |
| Sessions | `auth.useSessions` defaults to true; stateless JWT mode cannot revoke a token before expiry. | Choose revocation semantics deliberately. |
| API keys | `auth.useAPIKey`; header is `<collection-slug> API-Key <key>`; changing `PAYLOAD_SECRET` invalidates existing keys. | Plan rotation and least-privilege users. |
| Multi-tenant plugin | Adds a tenant field, filters the admin list, and rejects writes to a tenant the user does not belong to. | It is a helper, not a complete isolation proof. |

## Workflow

1. **Inventory decision points.** For every collection, global and field, list subject, action, document and tenant. Include paths that never render the admin: hooks, seeds, imports, jobs, custom endpoints and Server Components.
2. **Write the policy matrix before code.** Deny by default. Mark public reads explicitly. Get the product owner to confirm tenant and role rules instead of inferring them from current behavior.
3. **Choose one access shape.** Use named, typed functions in a shared module such as `access/`. Return `true`, `false` or a `Where` constraint deliberately. Keep tenant scope inside the same function as the role check.
4. **Derive tenant from trusted context.** Take it from the authenticated user's membership, not from a request body, query string or unverified header. A tenant ID in a URL is a lookup key that must be checked, not an authorization fact.
5. **Enforce the constraint in every read path.** Return `{ tenant: { in: user.tenants } }` (or the project's equivalent) from `read`, `update` and `delete`, and verify that the resulting list, `totalDocs`, relationship population and exports all agree.
6. **Layer field access for what rows cannot express.** Use `read` to omit a secret field and `update`/`create` to discard writes. Remember that field access is boolean-only and does not filter the document set.
7. **Configure admin access separately.** Set `admin.user` to the intended auth collection, use `access.admin` for role-based entry, and never treat admin access as equivalent to data access.
8. **Select and bound auth strategies.** Prefer HTTP-only cookies for the admin, short-lived tokens or API keys for integrations, and one dedicated least-privilege user per key. Define revocation, rotation and expiry before issuing credentials.
9. **Audit Local API calls.** Every server call must state `overrideAccess` and `user` explicitly. A call that passes a user but leaves `overrideAccess: true` still skips access; a call with no user bypasses checks entirely.
10. **Test the matrix and report gaps.** Cover owner, same-tenant peer, other tenant, revoked member, admin, API-key client and anonymous. Exercise REST, GraphQL and Local API, and assert absence of fields, not only status codes.

### Access function decision

| Need | Use | Do not use |
|---|---|---|
| Public can read published posts only | `read` returning `{ _status: { equals: 'published' } }` | A hook that strips drafts after fetching |
| User sees only their tenant | `read`/`update`/`delete` returning a tenant constraint | Admin list filter alone |
| Salary hidden from peers | Field `read` boolean | Collection access returning a query |
| Only admins enter the panel | Auth collection `admin` access | Hiding the admin link |
| Service integration with narrow rights | API-key user with a small role | A super-admin API key |
| One document per tenant | Multi-tenant plugin `isGlobal: true` plus own access | Assuming the plugin blocks every path |

### Auth strategies

| Strategy | Good for | Costs and limits |
|---|---|---|
| HTTP-only cookie | Admin panel and first-party browser sessions | CSRF and cookie settings must be handled; cross-site clients need another option. |
| JWT bearer | Short-lived server-to-server calls | Cannot be revoked before expiry unless sessions or a denylist are used. |
| API key | Long-lived third-party integrations | Non-expiring by default, independent of password, invalidated by a secret change; rotate deliberately. |
| Custom strategy | SSO, signature auth or a provider not covered | You own verification, replay protection and the user mapping. |

## Correctness, security and operations

**Correctness.** Access runs before the operation, so it sees the requested data, not the result. For `update` and `delete`, the `id` may be undefined in bulk or admin-list contexts; decide whether that means deny or a constrained query. A `Where` returned from `update` must constrain the same documents as `read`, or a user can update what they cannot see. `findByID` with a query constraint and a non-matching ID must look like not-found, not forbidden, when existence matters. Pagination totals, aggregates, relationship labels and version history must respect the same rule as the document body.

**Security.** Payload's default access requires a logged-in user, but an auth-enabled collection with `create` open to the public is a registration endpoint. Deny by default; fail closed when the user, tenant or role is missing. Treat `req.user` as trusted only because Payload authenticated it; never trust a user object supplied in a request body. Field access hides values in API responses but does not encrypt them at rest. API keys are bearer secrets: store them hashed by Payload, show them once, and keep them out of logs. Local API is the most common privilege boundary failure: `payload.find({ collection, overrideAccess: false, user })` enforces policy, while the default does not. Admin access is not a substitute for collection access, and collection access is not a substitute for database credentials.

**Operations.** Log denied decisions with a reason code, collection, operation and safe subject/tenant identifiers, not the full document. Alert on cross-tenant denials and on spikes. Access functions run on every request and on login for the Access operation, so keep them cheap: avoid per-document remote calls; use the `req` context or a batched lookup. When changing a rule, stage it, test both old and new clients, and keep a rollback. A multi-tenant migration that backfills tenant IDs must run with access deliberately bypassed in a controlled script, then be verified with access enabled. Version-dependent: argument shapes, plugin behavior and admin helpers change between 3.x releases; verify against the installed version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Local API bypass | A Server Component or seed reads every tenant's data | Pass `overrideAccess: false` and the real `user`; test with a foreign tenant. |
| Tenant from request | `?tenant=` selects the scope | Derive from membership; ignore client-supplied tenant for authorization. |
| List filtered, detail not | List hides rows but `findByID` returns them | Share one access function; add direct-ID tests. |
| Field leak in related docs | A hidden field appears through `depth` population or GraphQL | Apply field access consistently and test populated responses. |
| Admin access mistaken for data access | An editor enters `/admin` and reads everything | Keep `access.admin` and collection rules separate and both tested. |
| API key over-privilege | One key acts as a super-admin | Bind each key to a least-privilege user; rotate and revoke. |
| Unrevokable token | A removed user keeps working until expiry | Shorten expiry, use sessions, or add a denylist/version check. |
| Query-only access assumed at DB | Direct SQL or another service reads restricted rows | Treat it as application-level enforcement; add database RLS if the threat model requires it. |
| Access operation crash | Login fails because `id` or `data` was assumed present | Guard optional arguments and return a safe denial. |
| Public create left open | Anyone can register or submit privileged data | Restrict create; validate server-derived fields. |
| Stale membership | Removed tenant member still reads data | Re-check membership per request or bound cache lifetime. |
| Unbounded access query | Slow lists after complex `Where` | Add indexes to constrained fields; measure before optimizing. |

Recovery principle: reproduce with a foreign-tenant or lower-role subject, fix the shared access function rather than one endpoint, and add the failing case to the matrix. If the policy itself is unknown, stop and ask the owner; do not invent a rule.

## Verification and completion criteria

Record pass, fail or not run for each. Use a non-production database with fixtures for at least two tenants and three roles.

1. **Matrix:** for each changed collection, assert owner, same-tenant peer, other tenant, revoked member, admin and anonymous against create/read/update/delete.
2. **Direct-ID:** request a document ID from another tenant; assert no body, no field leak and a consistent 404/403 choice.
3. **Query enforcement:** inspect `totalDocs` and relationship population for a restricted list; they must not exceed visible rows. Remove the tenant filter in a test copy and assert the test fails.
4. **Field access:** read a restricted field via REST, GraphQL and a populated relation; it must be absent. Attempt to write it; the value must be unchanged and no error should imply success.
5. **Local API:** grep for every `payload.*` call; each must state `overrideAccess` and `user`. Add a test that runs with `overrideAccess: false` for a foreign tenant.
6. **Admin:** a non-admin cannot enter the panel; an editor sees only permitted collections; `access.admin` changes take effect on next login.
7. **API keys:** a key authenticates as its user, inherits the same access rules, is rejected after revocation, and fails after `PAYLOAD_SECRET` rotation.
8. **Auth strategies:** expired token rejected, logged-out cookie rejected, stateless JWT behavior matches the documented revocation policy.
9. **Multi-tenant write:** attempt to create or move a document into another tenant; assert rejection on create, update and autosave.
10. **Evidence:** save the commands, fixtures, responses and anything not exercised. Never claim an access test passed unless it ran.

Complete when every protected operation has one documented decision, tenant and role come from trusted context, field and row rules are both tested, Local API calls are explicit, admin and machine identities are bounded, and every residual gap has an owner.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `payload` | Project architecture or Next.js integration is unclear | Family context |
| `payload-content-modeling` | Fields, relations, versions or drafts shape the access rule | It owns the model |
| `payload-plugins-deployment` | The rule depends on a plugin, migration or deployment | It owns operations |
| `content-management` | Editorial roles, drafts and workflow span several concerns | It frames the content problem |
| `authentication-authorization` | The policy model, tenancy model or test matrix is being designed | Canonical authorization method |
| `authentication`, `authentication-sessions`, `authentication-oauth-oidc` | Credentials, cookies, tokens or SSO dominate | Identity mechanics |
| `security`, `security-secrets` | Trust boundaries, key storage or threat modeling dominate | Security review |
| `nextjs-backend`, `nextjs-authentication` | Access is enforced in a Next.js route, Server Action or Server Component | Next.js request mechanics |
| `database-security`, `database-migrations` | Native RLS, backfills or tenant indexes are needed | Storage mechanics |
| `testing-integration` | The access matrix needs a harness | Test implementation |
| `observability-logging` | Denials need audit or alerting | Telemetry |

## External recommendations

None. No Payload external skill is registered or bundled, and this capability does not require one. First-party fallback: this skill, `authentication-authorization`, and the Payload documentation listed below. Official plugins such as `@payloadcms/plugin-multi-tenant` are project dependencies to evaluate and pin, not recommendations.

## Sources

Checked 2026-12-09. `payload` npm latest was 3.95.0; an earlier research anchor recorded 3.94.2 on 2026-11-24, so re-check patch-level behavior.

- Payload, *Access Control* (overview): https://payloadcms.com/docs/access-control/overview
- Payload, *Collection Access Control*: https://payloadcms.com/docs/access-control/collections
- Payload, *Field-level Access Control*: https://payloadcms.com/docs/access-control/fields
- Payload, *Authentication Overview*: https://payloadcms.com/docs/authentication/overview
- Payload, *API Key Strategy*: https://payloadcms.com/docs/authentication/api-keys
- Payload, *Local API*: https://payloadcms.com/docs/local-api/overview
- Payload, *Querying your Documents*: https://payloadcms.com/docs/queries/overview
- Payload, *Multi-Tenant Plugin*: https://payloadcms.com/docs/plugins/multi-tenant
- Payload, *The Admin Panel*: https://payloadcms.com/docs/admin/overview
- npm registry, `payload` package metadata: https://registry.npmjs.org/payload/latest

Dated notes and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Access function semantics](references/access-control.md) | Writing collection, global or field rules; returning query constraints; handling the Access operation and bulk operations |
| [Auth, API keys and tenancy](references/authentication-and-tenancy.md) | Choosing strategies, issuing API keys, or designing and auditing multi-tenant isolation |
| [Failure modes](references/failure-modes.md) | Diagnosing a bypass, field leak, stale token, tenant escape or slow access query |
| [Sources](references/sources.md) | A claim depends on a version, URL or check date |
