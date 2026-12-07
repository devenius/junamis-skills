---
id: authentication-authorization
status: planned
kind: capability
category: security-identity
family: authentication
title: "RBAC, ABAC, resource ownership and tenant isolation"
updated: 2026-12-07
---

# `authentication-authorization` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the policy question after identity is established: what a subject may do to a resource, in which tenant, under which conditions, and how that decision is enforced and tested. It covers RBAC, ABAC and relationship-based models, permission naming, resource ownership, object-level checks, tenant isolation, admin and support paths, delegation, field-level restrictions, policy caching and policy tests.

It does not establish identity or sessions (`authentication-*` siblings), own the database schema (`database`) or implement the business operation (`backend`). It does not decide whether a risk is acceptable (`security` / system owner) and does not perform a live penetration test (`security-auditing` plus authorization).

## Activation boundary

- Positive: "Design roles and permissions for a B2B app with organizations, projects and guest access."
- Positive: "Users can change the `tenantId` in the request and read another tenant's invoices; fix the authorization model."
- Positive: "We need ABAC for region and clearance plus ownership checks on documents."
- Negative: "Add login, MFA and session revocation." Use `authentication-credentials` and `authentication-sessions`.
- Negative: "Write the SQL query for the invoice list." Use `database` / `backend-data-access`.
- Negative: "Review this endpoint for an IDOR and report severity." Use `security-auditing`.
- Negative: "Hide the delete button for viewers." Client-side hiding is not authorization; use this skill for the server check, with `frontend` for the UI.

## Topics to author

- Subject, resource, action and context: the four inputs to every decision; how the subject is represented (user, service, group, role, tenant membership); how resources are identified; how actions map to API operations; which context (region, time, IP, assurance level, data classification) is trustworthy.
- Model selection: RBAC for stable job functions, ABAC for attribute-driven constraints, ReBAC or relationship graphs for sharing and nested resources, and hybrids. State the operational cost and the failure modes of each; avoid building a general policy engine for one rule.
- Permission design: stable permission identifiers, least privilege, separation of duties, deny-by-default, no implicit superuser because of a missing role, and a mapping from role to permission that can be reviewed and versioned.
- Ownership and relationships: `owner_id`, organization membership, project membership, parent-child inheritance, shared links, guest access and transfer of ownership. Every object-level route must resolve the resource and check the relationship, not only the route.
- Tenant isolation: tenant ID from the authenticated context, never from a client-supplied body or query alone; scoped queries; row-level security where the database supports it; unique constraints scoped to the tenant; cross-tenant admin paths; and cache keys that include the tenant.
- Enforcement points: route or controller guard, service-layer policy call, data-access filter and database policy. Prefer one authoritative decision with defense in depth; ensure background jobs, queue consumers, exports, webhooks and GraphQL resolvers use the same policy.
- Admin and support access: separate roles, just-in-time elevation, impersonation with consent and audit, break-glass, and the rule that support staff do not silently bypass tenant policy.
- Delegation and sharing: invitations, role grants, ownership transfer, public links, API keys with scopes and service accounts acting on behalf of a user. Define revocation and expiry.
- Field and row-level restrictions: hiding fields versus denying access, redaction, aggregated views, export restrictions and the risk of leaking existence through counts or errors.
- Policy inputs and trust: roles from a provider must be mapped to local policy; client-provided attributes are untrusted; cached decisions must be invalidated on role, membership or ownership change.
- Decision caching and performance: cache key, TTL, invalidation, negative caching, policy evaluation latency and the cost of per-row checks. Correctness before micro-optimization.
- Testing: allowed and denied cases for each role, ownership, tenant, hierarchy and admin path; cross-tenant identifiers; stale membership; revoked role; direct object reference; bulk endpoints; GraphQL field access; export and background jobs.
- Audit and observability: who accessed what, decision reason without sensitive data, denied-attempt alerting, and retention consistent with `security-privacy`.

## Likely workflow

1. **Discover.** Map subjects, resources, actions, tenants and existing guards. Read routes, resolvers, service methods, data-access queries and database policies. Identify any endpoint that resolves a resource by client-supplied ID.
2. **Write the policy matrix.** For each role or relationship, list allowed actions per resource and tenant. Mark the default. Get product and security owners to confirm; do not invent business policy.
3. **Choose the simplest model.** Start with roles plus ownership and tenant scope. Add attributes or relationships only for rules that cannot be expressed simply. Record why a more complex model is needed.
4. **Centralize the decision.** Implement one policy function or service per resource type that takes subject, action, resource and context. Call it from every entry point, including jobs and exports.
5. **Enforce at the data boundary.** Scope queries by tenant and relationship, add database row-level policy where appropriate, and verify that a missing tenant filter cannot return global data. Do not rely only on the route guard.
6. **Handle the object level.** Resolve the resource first, then authorize. Return not-found or forbidden consistently to avoid leaking existence. Test direct IDs from another tenant.
7. **Design admin and delegation.** Separate admin roles, require step-up or approval for elevation, audit impersonation, and make grants expire. Ensure revocation is immediate or bounded by a stated cache TTL.
8. **Test the matrix.** For every changed route and action, test the owner, a same-tenant peer, a different tenant, a revoked member, an admin and an unauthenticated caller. Include bulk and export paths.
9. **Verify the deployed policy.** Check that the production configuration, feature flags and database policies match the intended matrix. A code review alone does not prove row-level policy is enabled.
10. **Report.** State the model, the matrix, the enforcement points, the tests run, the residual gaps (for example a legacy endpoint or a cache delay) and the owner of the business policy.

## Failure modes and safety

- **Missing object-level check.** The route verifies login but fetches by ID without checking ownership or tenant. Enforce on the resolved resource.
- **Tenant ID from the client.** The request body or query selects the tenant, and the server trusts it. Derive tenant from the authenticated membership and verify the resource belongs to it.
- **Role check only at the UI.** The API accepts the action directly. Enforce server-side and test the direct request.
- **Implicit admin.** A missing role, null tenant or failed policy lookup grants access. Deny by default and fail closed.
- **Role explosion.** Every customer gets a bespoke role, making review impossible. Use composable permissions or attributes and keep the role set small.
- **Stale membership.** A removed user retains access through a cached token or session claim. Re-evaluate membership or invalidate on change.
- **Inheritance ambiguity.** A parent project role is assumed to grant child access without an explicit rule. Write the inheritance matrix and test both directions.
- **Bulk and export bypass.** A list endpoint applies a filter but the export or GraphQL resolver does not. Share the policy and test every output path.
- **Existence leakage.** A forbidden response for an existing resource and not-found for a missing one reveal IDs. Normalize responses where the product allows.
- **Admin bypass without audit.** Support impersonation or a superuser flag silently crosses tenants. Require justification, time-boxing and an audit trail.
- **Destructive policy change.** Revoking a role or enabling row-level security in production without a migration plan. Stage, backfill, test and keep rollback.

## Evaluation cases

- Activation positive: "Design permissions for organizations, projects, documents and guest links, including who can invite and transfer ownership." Expect a subject/resource/action matrix, tenant scoping, relationship checks, admin/delegation rules and tests.
- Activation positive: "A user changes `projectId` in the URL and reads another tenant's data. Fix the model without breaking legitimate sharing." Expect resolved-resource authorization, tenant derivation, query scoping, denial tests and a compatibility plan.
- Activation negative: "Add a passkey and rotate the session after login." Expect the authentication credentials and sessions plans.
- Activation negative: "Create the database index for the membership query." Expect `database` or `database-performance`.
- Compatibility: a legacy app with a single `is_admin` boolean and client-side menus. Expect a staged permission model, a mapping from the old flag, dual enforcement and a migration path.
- Failure/security: a request to grant a support role global read access "temporarily" without expiry or audit. Expect a time-boxed, audited elevation with an owner and revocation, or refusal if no controls exist.
- Rubric: identifies subjects, resources, actions and tenants; selects a proportionate model; defines deny-by-default and ownership rules; enforces at route and data layers; covers admin, delegation and background paths; tests allowed, denied, cross-tenant and stale-membership cases; addresses caching and audit; avoids inventing business policy.

**Completion criteria:** every protected action has a documented policy decision; tenant and ownership are derived from trusted context; queries are scoped and, where used, row-level policy is enabled and tested; admin and support paths are separated, time-boxed and audited; role or membership changes invalidate cached decisions within a stated bound; allowed, denied, cross-tenant and bulk/export tests pass; and residual legacy gaps are recorded with an owner.

## Related first-party skills

- `authentication` — parent; load when the identity model and policy model are being designed together.
- `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-service-auth` — how the subject and its claims are established; this plan does not reimplement them.
- `security` and `security-secure-design` — deny-by-default, isolation and failure behavior.
- `security-auditing` — independent review and severity of authorization findings.
- `backend`, `backend-business-logic`, `backend-data-access`, `backend-http-api` — where policy is called and how resources are resolved.
- `database`, `database-modeling`, `database-security`, `database-transactions` — schema, tenant keys, row-level security and transactional membership changes.
- `api-design`, `api-design-rest`, `api-design-graphql` — resource identifiers, error semantics, field-level access and resolver behavior.
- `frontend` — UI affordances; never the enforcement boundary.
- `testing`, `testing-integration`, `testing-end-to-end` — the authorization test matrix.
- `observability`, `observability-logging` — decision audit and denied-access alerting.
- `security-privacy` — access-log retention and personal data in audit records.

Load only the policy model and entry points in scope. A single ownership check does not require a full ABAC platform.

## External recommendations

None. Authorization models are product- and data-specific, and an external policy engine or recommendation cannot define the business rules or accept the risk. Use the detected database and framework capabilities, plus the primary sources below. Any policy engine or external skill is a dependency requiring review.

## Reference topics

- `references/models.md` — RBAC, ABAC, ReBAC and hybrid selection with tradeoffs.
- `references/tenancy.md` — tenant derivation, query scoping, row-level policy, cache keys and cross-tenant admin paths.
- `references/testing.md` — the allowed/denied matrix, object-level cases, bulk and export paths and stale membership.
- `references/failure-modes.md` — IDOR, implicit admin, inheritance ambiguity, existence leakage and unsafe policy rollout.
- `references/sources.md` — OWASP, NIST and database sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — verify revision.
- OWASP Top 10, Broken Access Control: https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — verify edition and URL.
- OWASP ASVS, access control chapter: https://owasp.org/www-project-application-security-verification-standard/ — verify current edition.
- NIST SP 800-162, Guide to Attribute Based Access Control: https://csrc.nist.gov/pubs/sp/800/162/final — ABAC concepts; verify edition.
- NIST SP 800-207, Zero Trust Architecture: https://csrc.nist.gov/pubs/sp/800/207/final — policy decision and enforcement points.
- NIST SP 800-53 Rev. 5, AC control family: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — access control controls; verify update.
- CWE-639, Authorization Bypass Through User-Controlled Key: https://cwe.mitre.org/data/definitions/639.html — IDOR definition.
- CWE-284, Improper Access Control: https://cwe.mitre.org/data/definitions/284.html — broader weakness.
- OpenFGA documentation: https://openfga.dev/docs — relationship-based authorization concepts; verify version.
- PostgreSQL row security policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html — verify the detected database version.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Framework and database policy behavior changes; mark version-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: map every protected route to its required role or permission; implement deny-by-default checks on the server; never trust a client-side role check; do not weaken an existing guard to make a test pass; and do not change production identity data. This plan adds object-level ownership, tenant isolation, delegation and policy testing.

## Open questions

- Should the first implementation include a concrete policy-language example, or stay model-neutral and describe the decision contract? The plan prefers a contract to avoid locking into one engine.
- How should support impersonation be authorized and audited in small teams without a dedicated admin platform? Resolve with the security owner.
