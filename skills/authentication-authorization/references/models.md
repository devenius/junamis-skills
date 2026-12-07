# Authorization policy models

## When to load this reference

Load when you must choose between role-, attribute- and relationship-based authorization, define the inputs to a decision, design permission identifiers, or explain why a hybrid is needed. It assumes identity is already established; the subject, its claims and its sessions are owned by `authentication` and its siblings.

## The four inputs

Every decision takes the same shape, whatever the model: `decide(subject, action, resource, context) -> allow | deny + reason`.

| Input | Questions to answer | Common mistake |
|---|---|---|
| Subject | User, service, group, role membership, tenant membership, assurance level. Is the subject re-read from a trusted store or trusted from a token? | Treating a role string from the client as fact. |
| Action | What operation is being attempted: read, create, update, delete, approve, export, share, impersonate. | Mapping one permission to a whole controller while some methods are stronger. |
| Resource | Type and instance: tenant, project, document, invoice, field. Is the instance resolved before the check? | Authorizing the route and never the row. |
| Context | Tenant, region, time, IP, data classification, request purpose, step-up state. Which values are trustworthy and current? | Taking region or tenant from the request body. |

Two outcomes are not enough in a real API: distinguish **unauthenticated** (`401`), **authenticated but forbidden** (`403`), **deliberately hidden** (`404`) and **not applicable** (the action does not exist for this resource). The contract should also return a reason code for audit and tests.

## Model comparison

| Model | Strongest fit | Operational cost | Failure modes |
|---|---|---|---|
| RBAC | Stable job functions; a small, reviewable role catalog. | Role and grant administration, access reviews, role versioning. | Role explosion; missing role treated as admin; roles that mix unrelated duties. |
| ABAC | Rules driven by attributes: region, clearance, time, classification, risk score, ownership metadata. | Attribute pipeline, policy authoring, explainability, test coverage. | Untrusted attributes; unreviewable policy; stale attributes; hard-to-explain denies. |
| ReBAC | Sharing, nesting, teams and graph traversal, e.g. folder → document → comment. | Relationship store, tuple lifecycle, consistency, traversal cost. | Orphaned tuples; unspecified inheritance; expensive deep checks. |
| Hybrid | A role layer for coarse access plus attributes or relationships for specific rules. | Two models to keep coherent and test together. | Disagreement about which model is authoritative. |

### Selection rules

1. Start with RBAC plus tenant scope and ownership. Most applications do not need more.
2. Add ABAC only for a condition that changes independently of the role (region, time, clearance, risk). Keep the attribute source server-side and versioned.
3. Add ReBAC only when access follows a relationship graph that roles cannot express without duplication (sharing a subtree, guest access to one document).
4. Use a hybrid when a stable role grants the baseline and a relationship or attribute narrows it. Keep **one** decision contract; the models are inputs, not separate authorities.
5. Do not adopt a policy engine for a single rule. A policy language adds a parser, a deployment path, an evaluation cache and a new failure mode.
6. Record the rejected simpler option and why it was insufficient. That note is what makes the model reviewable later.

## Permission design

| Rule | Good practice | Why |
|---|---|---|
| Naming | Stable `resource:action` or `domain.resource.action`, e.g. `invoice:read`, `project.member:invite`. | Readable in code, logs and access reviews; survives UI changes. |
| Granularity | Separate read, write, approve, export, share and administer when they carry different risk. | A single `manage` permission hides privilege. |
| Default | Deny. Unknown action, missing role, null tenant or failed lookup denies. | Fail closed; no implicit superuser. |
| Least privilege | Grant the smallest set that performs the job; prefer additive grants. | Limits blast radius and review scope. |
| Separation of duties | Encode constraints such as requester ≠ approver. | Prevents a single compromised account from completing a sensitive flow. |
| Wildcards | Avoid `*`, `admin` or `all` in persisted grants; expand explicitly. | Wildcards silently acquire new permissions when the catalog grows. |
| Versioning | Version the role-to-permission map; review and roll back like code. | Policy changes are production changes. |
| Provider roles | Map external groups or roles to local permissions. | The provider does not own your business policy. |

## Ownership and relationships

- Store ownership as an explicit, indexed reference (`owner_id`, `tenant_id`) and check it on the resolved row.
- Model membership separately from the user record: `(subject, tenant, role, status, expires_at)` is easier to revoke than a flag on the user.
- For hierarchical resources, write the inheritance rule down: does a project role grant every document, or only documents without an explicit share? Test parent → child and child → parent.
- A share link is a grant: give it an expiry, a scope (read or write), a revocation path and an audit record. Do not let it bypass tenant policy.
- Transferring ownership is a two-sided operation: add the new owner, verify the old owner's residual access, then remove it. Test the window between steps.
- Guest access should be the narrowest relationship, not a low-privilege role that also sees unrelated tenant data.

## The decision contract

Keep one function or service per resource family with a stable signature. Inside it:

1. Validate that subject, action and resource are present and well formed; otherwise deny.
2. Resolve the tenant from the authenticated membership, not from the resource payload alone.
3. Resolve relationships and attributes from trusted stores; do not accept client-supplied values.
4. Evaluate policy in a deterministic order and return allow only on an explicit grant.
5. Return a reason code and policy version for audit and tests, never sensitive attributes.
6. Batch or cache only with the same inputs and a policy version in the key.

For list operations, decide between **filter** (return only permitted rows) and **reject** (deny the whole request). Whichever you choose, apply it to totals, facets and exports, not only the page. For bulk writes, authorize every item before mutating any; a partial success that leaks which IDs exist is a finding.

## Caching decisions

| Concern | Rule |
|---|---|
| Key | Tenant + subject + action + resource + policy version. |
| Invalidation | On role, membership, ownership, share or policy change; otherwise a stated short TTL. |
| Negative results | Cache denies only with the same invalidation guarantees; a stale deny is a support issue, a stale allow is a breach. |
| Per-row cost | Prefer a set-based query or a precomputed relation; do not call the policy service once per field. |
| Correctness | Measure only after the matrix passes; a cache is not a substitute for a missing check. |

## Sources

- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — living document, accessed 2026-12-07.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- NIST, *SP 800-162, Guide to Attribute Based Access Control (ABAC) Definition and Considerations*, January 2014 — accessed 2026-12-07.
- NIST, *SP 800-207, Zero Trust Architecture*, August 2020 — policy decision and enforcement points; accessed 2026-12-07.
- OpenFGA, *Concepts*, https://openfga.dev/docs/concepts — relationship-based authorization; version-dependent, accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key*, https://cwe.mitre.org/data/definitions/639.html — accessed 2026-12-07.
