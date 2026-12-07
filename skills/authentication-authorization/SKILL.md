---
name: authentication-authorization
description: "Design and enforce authorization after identity is established: choose RBAC, ABAC, ReBAC or a hybrid, derive tenant and ownership from trusted context, perform object-level checks with deny-by-default, and test admin, export, bulk and stale-membership paths. Use when roles, permissions, tenant isolation, sharing, delegation or an IDOR-style access bug must be fixed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authorization and tenancy

## Purpose and activation

Own the policy decision that follows authentication: **may this subject perform this action on this resource, in this tenant, under these conditions?** The deliverable is a small, reviewable policy model, one authoritative decision function, enforcement at the route and data boundary, explicit admin and delegation rules, and a test matrix that proves both the allow and the deny path.

Activate this skill when:

- roles and permissions are being designed for an application with organizations, projects, documents or guest access;
- a caller can change a tenant, organization or object identifier and reach another customer's data;
- ABAC attributes (region, clearance, time, classification) or relationship sharing must constrain access;
- an endpoint checks login but not ownership, or authorizes a list but not its export, job or resolver;
- admin, support, impersonation, break-glass or delegated service access needs a bounded design;
- a role or membership change must take effect within a stated time, including across cached decisions;
- an existing `is_admin` flag or client-side menu is the only access control.

## When not to use

- **Establishing identity, credentials, MFA, sessions or token protocols.** Use `authentication`, `authentication-credentials`, `authentication-sessions` and `authentication-oauth-oidc`; this skill consumes the resulting subject and claims.
- **Writing the SQL query, index or migration for the membership table.** Use `database`, `backend-data-access` or `database-performance` (planned); this skill defines the access rule the query must enforce.
- **Hiding a control in the UI.** Client-side hiding is not authorization. Use this skill for the server check and `frontend` for the affordance.
- **Deciding whether a risk is acceptable or assigning finding severity.** Use `security` and `security-auditing`.
- **Inventing business policy.** The product owner defines who may do what; this skill makes the rule explicit, consistent and testable.
- **Building a general policy engine for one rule.** Start with the simplest model that expresses the rule; a policy language is a reviewed dependency.
- **Live penetration testing or attack traffic.** Use `security-auditing` with written authorization and an isolated environment.

## Project discovery

Record evidence before naming roles or changing guards. Ask for what cannot be inspected and state assumptions.

| Area | Evidence to collect |
|---|---|
| Identity and subject | Authentication mechanism, subject ID, groups, roles, claims, assurance level, service accounts and how each is trusted. |
| Entry points | HTTP routes, GraphQL resolvers, RPC methods, queue consumers, cron jobs, webhooks, exports, admin tools and CLI commands. |
| Resource resolution | How each object is fetched, whether the identifier comes from the path, body, query, header or token, and which queries include a tenant filter. |
| Tenancy | Tenant model, membership store, tenant selection path, shared parent domains, and whether the database supports row-level security and which version. |
| Current policy | Role and permission catalog, flags, superuser paths, ownership columns, sharing links, delegation and the documented default. |
| Data layer | ORM or query builder, raw SQL, connection pooling, replica reads, cache layers and any global query scope that can be bypassed. |
| Admin and support | Separate admin roles, impersonation, elevation approval, break-glass, audit trail and who can grant access. |
| Existing tests | Policy unit tests, cross-tenant fixtures, direct-object tests, bulk/export tests and known accepted gaps. |
| Constraints | Legacy clients, compatibility window, latency budget, product owner and security owner for the policy matrix. |

## Workflow

1. **Inventory every decision point.** Map subject, action, resource and tenant for each entry point. Include the paths that do not pass through the UI: exports, jobs, webhooks, GraphQL fields, admin scripts and internal service calls.
2. **Write the policy matrix before code.** For each role or relationship, list allowed actions per resource and tenant. Mark the default as deny. Get the product owner to confirm the business rules; never infer them from existing behaviour.
3. **Choose the simplest model that fits.** Use the table below. Start with roles plus tenant scope and ownership; add attributes or relationships only for rules that cannot be expressed simply. Record why the extra model is needed.
4. **Define one decision contract.** Implement `decide(subject, action, resource, context)` per resource type or one policy service. It returns allow or deny with a reason code. Missing subject, resource, tenant or policy must deny, not throw into an allow path.
5. **Enforce in depth.** Call the decision from the route or controller guard, again in the service method that performs the operation, and scope the data query by tenant and relationship. Add database row-level policy where the store supports it and verify it is enabled for the application role.
6. **Resolve the object before authorizing it.** Fetch the resource, then check ownership, membership or relationship. Do not authorize a route from an identifier supplied by the client. Choose `403` or `404` consistently so a forbidden object does not disclose its existence.
7. **Derive tenant from trusted context.** Take the tenant from the authenticated membership or a server-side mapping, not from a request body, query parameter or unverified header. Put the tenant in every query, join, aggregate, cache key and background-job payload.
8. **Bound admin and delegation.** Use separate roles, just-in-time elevation with expiry, consent and audit for impersonation, and scoped service accounts. A support path must not silently bypass tenant policy.
9. **Test the matrix.** For every changed action, test the owner, a same-tenant peer, a different tenant, a revoked member, an admin and an unauthenticated caller. Include hierarchy, bulk, export, GraphQL and background paths.
10. **Verify the deployed policy.** Confirm the effective configuration, feature flags, database policies and cache invalidation in staging or production-like infrastructure. Report residual gaps and who owns them.

### Model selection

| Model | Choose when | Operational cost | Typical failure |
|---|---|---|---|
| RBAC | Job functions are stable and permissions map cleanly to roles. | Role catalog, grants, review and versioning. | Role explosion; a missing role treated as admin. |
| ABAC | Access depends on attributes such as region, clearance, time, classification or risk. | Attribute sources, policy evaluation, testing and explainability. | Untrusted client attributes; policy that cannot be reviewed. |
| ReBAC | Sharing, nested resources or graph relationships dominate (documents, folders, teams). | Relationship store, tuple writes, consistency and query cost. | Orphaned tuples; inheritance that was never specified. |
| Hybrid | A small role layer plus attributes or relationships for specific rules. | Two models to keep coherent and test together. | Two sources of truth that disagree. |

Decision rules: one rule does not justify a policy platform; a stable job function belongs in a role; a per-resource relationship belongs in a relationship check; a condition that changes independently of the role belongs in an attribute. Keep one decision contract even when the inputs come from several models.

### Permission design

- Use stable, reviewable identifiers such as `invoice:read`, `invoice:approve` or `project.member:invite`; avoid wildcards and customer-specific role names.
- Grant least privilege and separate duties (for example, the requester cannot approve their own expense).
- Make deny the default. A missing role, unknown action, null tenant or failed lookup denies.
- Version the role-to-permission mapping so a policy change can be reviewed, rolled back and tested.
- Treat provider roles and groups as untrusted input: map them to local policy; do not pass them through as authorization.

## Correctness, security and operations

**Correctness.** Test the allow and deny path for every rule, including ownership transfer, parent-child inheritance and aggregate views. A list endpoint that filters rows must not report a total that includes rows the caller cannot see. A bulk operation must authorize the whole set, not only the first item. An export must use the same policy as the screen. Distinguish unauthenticated (`401`), authenticated-but-forbidden (`403`) and deliberately hidden (`404`) outcomes.

**Security.** Enforce deny-by-default and fail closed when policy data is missing or stale. Never trust a tenant, role, owner or attribute supplied by the client. Check the resolved object, not only the route. Avoid implicit admin from a null tenant, an empty role list or a policy lookup error. Keep authorization decisions and denied attempts in an audit log without recording secrets or unnecessary personal data. A client-side check is a usability aid, never the boundary.

**Performance.** Per-row authorization can become an N+1 query or a policy call per field. Batch or precompute decisions where the store allows, but keep the decision tied to the same subject, resource and policy version. Cache only with a key that includes tenant, subject, action, resource and policy version; invalidate on role, membership or ownership change. Correctness outranks micro-optimization.

**Operability.** Make policy changes deployable, observable and reversible. Log the decision reason, policy version and safe identifiers; alert on denied-access spikes and cross-tenant attempts. Stage row-level-security or role migrations with backfill and rollback. Record any legacy endpoint that still uses the old model and give it an owner and a removal date.

**Version-dependent advice.** Row-level-security syntax and bypass behaviour, ORM global scopes, GraphQL field resolution and identity-provider claim shapes vary by product and version. Confirm the deployed database, ORM and provider versions before recommending a mechanism.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing object-level check | A valid session can read another user's record by changing an ID. | Resolve the object, check ownership or membership, add a direct-ID denial test. |
| Tenant from the client | A body or query parameter selects the tenant and the server trusts it. | Derive tenant from authenticated membership, verify the resource belongs to it, scope every query. |
| UI-only enforcement | The API accepts the action even though the button is hidden. | Add the server check and a test that calls the endpoint directly. |
| Implicit admin | A missing role, null tenant or lookup failure grants access. | Deny by default and fail closed; add tests for missing and malformed policy inputs. |
| Stale membership | A removed user keeps access through a token, cache or long-lived session. | Re-evaluate membership or invalidate on change; state the cache bound. |
| Inheritance ambiguity | A parent role is assumed to grant child access without an explicit rule. | Write the inheritance matrix and test both directions. |
| Bulk or export bypass | A list is filtered but the export, job or resolver is not. | Share one policy function across every output path and test parity. |
| Existence leakage | Forbidden and missing objects return different responses. | Normalize to `404` where the product allows; avoid counts that reveal hidden rows. |
| Admin bypass without audit | Support or a superuser flag crosses tenants silently. | Require justification, expiry, consent and an audit trail. |
| Role explosion | Every customer gets a bespoke role and review becomes impossible. | Use composable permissions or attributes and keep the role set small. |
| Stale cached decision | A revoked role still works until the cache expires. | Include policy version and tenant in the key; invalidate on change or shorten the TTL. |
| Destructive rollout | Enabling row-level security or revoking a role breaks production. | Stage, backfill, dual-run, test and keep a rollback path. |

If a policy question cannot be answered from trusted data, stop and report the missing owner or model. Do not invent a business rule or weaken an existing guard to make a test pass.

## Verification and completion criteria

- **Matrix tests:** for each changed action, assert owner allowed, same-tenant peer as specified, other tenant denied, revoked member denied, admin as specified and anonymous denied.
- **Direct-object tests:** use an identifier from another tenant and from a deleted or transferred object; assert no data and no existence leak.
- **Query-scope tests:** remove the tenant filter in a test copy and assert zero rows, or assert that the database policy rejects the query for the application role.
- **Bulk and export tests:** compare the visible set with the exported set and with the background-job result.
- **Stale-membership tests:** revoke a role or membership and assert the bound on cached decisions; test on a second replica if one exists.
- **Admin tests:** assert elevation expires, impersonation is consented and audited, and support cannot cross tenants without the documented path.
- **Deployment evidence:** read the effective configuration and database policy state; a code review alone does not prove row-level security is enabled.

Complete when every protected action has a documented decision, tenant and ownership come from trusted context, queries and policies are scoped and tested, admin and delegation paths are bounded and audited, cached decisions have a stated invalidation bound, and residual legacy gaps have an owner.

## Related first-party skills

- `authentication` — parent; load when the identity model and the policy model are designed together.
- `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-service-auth` — establish the subject and claims this skill evaluates.
- `security` — deny-by-default, isolation and failure behaviour; `security-secure-design` (planned) for architecture-level abuse cases.
- `security-auditing` — independent review, severity and retest of authorization findings.
- `backend`, `backend-business-logic`, `backend-data-access`, `backend-http-api` — where the policy call and resource resolution live.
- `database` — schema, tenant keys and query mechanics; `database-security` (planned), `database-modeling` (planned) and `database-transactions` (planned) for row-level policy and transactional membership changes.
- `api-design`, `api-design-rest`, `api-design-graphql` — identifiers, error semantics, field-level access and resolver behaviour.
- `frontend` — UI affordances only; never the enforcement boundary.
- `testing` (planned), `testing-integration` (planned), `testing-end-to-end` (planned) — the authorization test matrix.
- `observability` (planned), `observability-logging` (planned) — decision audit and denied-access alerting; `security-privacy` (planned) for retention.

## External recommendations

None for this capability. Authorization models are product- and data-specific; an external policy engine cannot define the business rules or accept the risk. Use the detected framework and database capabilities plus the primary sources below. If the parent `authentication` skill selected Supabase as the platform, follow its conditional `supabase-platform` recommendation and re-check the current licence and scope; it does not replace the policy design. Any policy engine is a reviewed dependency with its own version and failure behaviour.

## Sources

- OWASP, *Authorization Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30, access control chapter — accessed 2026-12-07.
- NIST, *SP 800-162, Guide to Attribute Based Access Control (ABAC) Definition and Considerations*, January 2014 — accessed 2026-12-07.
- NIST, *SP 800-207, Zero Trust Architecture*, August 2020 — policy decision and enforcement points; accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5, Security and Privacy Controls*, AC family, September 2020 (with updates) — accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key* and *CWE-284: Improper Access Control*, current entries — accessed 2026-12-07.
- OpenFGA, *Documentation*, https://openfga.dev/docs — relationship-based concepts, version-dependent; accessed 2026-12-07.
- PostgreSQL, *Row Security Policies*, https://www.postgresql.org/docs/current/ddl-rowsecurity.html — confirm the deployed major version; accessed 2026-12-07.

Standards are reference targets for this revision; confirm the current edition and the deployed product version before quoting a control as authoritative.

## Reference map

| File | Load when |
|---|---|
| [Policy models](references/models.md) | Choosing RBAC, ABAC, ReBAC or a hybrid, designing permissions, or defining the decision contract |
| [Tenancy and isolation](references/tenancy.md) | Deriving tenant, scoping queries, enabling row-level policy, handling cross-tenant admin paths and cache keys |
| [Policy testing](references/testing.md) | Building the allowed/denied matrix, object-level, bulk, export, GraphQL and stale-membership tests |
| [Failure modes](references/failure-modes.md) | Diagnosing IDOR, implicit admin, inheritance ambiguity, existence leakage or an unsafe policy rollout |
| [Sources and version notes](references/sources.md) | Confirming which OWASP, NIST, CWE, OpenFGA or database source supports a claim and recording review evidence |
