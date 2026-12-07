# Authorization policy testing

## When to load this reference

Load when building or reviewing the test matrix for an authorization change, when an endpoint needs object-level and cross-tenant coverage, or when bulk, export, GraphQL, background and stale-membership paths are not covered by the existing tests. Use it after the policy model and tenant derivation are defined.

## The minimum matrix

For every changed action, test each actor against each relevant resource state. Not every cell applies, but record why a cell is omitted.

| Actor | Resource in own tenant | Resource in another tenant | Revoked or expired grant | Deleted or transferred object |
|---|---|---|---|---|
| Owner | Allow | Deny / not found | Deny | Deny / not found |
| Same-tenant peer with the role | Per policy | Deny / not found | Deny | Deny / not found |
| Same-tenant peer without the role | Deny | Deny | Deny | Deny |
| Different tenant | Deny | Deny | Deny | Deny |
| Admin or support | Per documented path | Only via the audited path | Deny or re-elevate | Per policy |
| Service account | Per scope and audience | Per scope and tenant | Deny after revocation | Deny |
| Anonymous | `401` | `401` | `401` | `401` |

Use real identifiers, not only route templates. A direct request with another tenant's object ID is the test that catches the common IDOR.

## Test layers

| Layer | What it proves | What it cannot prove |
|---|---|---|
| Policy unit tests | The decision table returns the expected result for each input and reason code. | That the route or query actually calls the policy. |
| Integration tests | The route, service and data layer apply the policy and scope the query. | That a different client, export or job uses the same path. |
| End-to-end tests | A real caller with real cookies or tokens receives the intended status and body. | Every role and edge case, unless the matrix is parameterized. |
| Database tests | RLS or a scoped view rejects a query that omits the tenant. | That the application connects with the intended role. |
| Contract or snapshot tests | The error shape and status do not drift. | The underlying authorization logic. |

Prefer a table-driven policy test for the combinatorial matrix and a small number of high-value end-to-end tests for the wiring. Do not duplicate the entire matrix at every layer.

## Required cases per changed endpoint

1. Allowed owner or authorized role succeeds with the expected body and side effect.
2. Same-tenant peer with insufficient role is denied.
3. Different tenant is denied, including when the object ID is valid for the other tenant.
4. Anonymous request is `401`, not a redirect that hides the API behaviour.
5. Missing, deleted or transferred object follows the documented `403`/`404` policy.
6. Revoked membership or role is denied within the stated cache bound.
7. Bulk request with one forbidden item is rejected before any mutation, or is filtered consistently with the documented contract.
8. Export, report or download returns the same visible set as the screen.
9. GraphQL field or nested resolver does not expose a field the caller cannot read.
10. Background job, queue consumer or webhook applies the same policy and tenant scope.
11. Admin or support path is denied to ordinary users and audited when used.
12. Error responses do not reveal whether a hidden object exists.

## Fixtures and test data

- Create at least two tenants with deliberately colliding values: the same project slug, invoice number and user email local part. This catches global uniqueness assumptions and cross-tenant cache collisions.
- Give each tenant an owner, a privileged member, an ordinary member and a revoked member. A single "admin" and "user" fixture hides most role bugs.
- Use opaque identifiers in tests so a test cannot pass by guessing a sequential ID.
- Freeze time for expiry and elevation tests; assert the boundary, not only "after".
- Record the actor, tenant, resource and expected reason code in the fixture so a failure names the cell of the matrix.
- For relationship models, include a shared resource, a nested child, an orphaned relation and a relation that was revoked.

## Assertions that catch real bugs

| Assertion | Why it matters |
|---|---|
| Status and body match the documented `401`/`403`/`404` policy. | Status drift is an observable contract change and can leak existence. |
| No forbidden field or row appears anywhere in the payload, including nested objects and aggregates. | Field-level leaks survive a correct top-level check. |
| No write, audit or notification occurs on a denied request. | A denied request that still mutates is worse than a missing check. |
| The denied response does not include the hidden object's name, count or owner. | Existence and metadata leakage are common. |
| The allowed request records an audit event with actor, tenant and reason. | Proves the decision is observable, not only enforced. |
| A second tenant using the same URL and ID gets a different result. | Catches shared cache keys and global query scopes. |
| Removing the tenant filter or policy call fails a test. | Proves the test actually exercises the isolation. |

## Bulk, export and asynchronous paths

These paths are where authorization most often diverges from the screen:

- **Bulk writes:** authorize the full set, then mutate in one transaction or with an explicit partial-result contract. Do not stop at the first allowed item.
- **Bulk reads:** filter the result set and the total; do not run an unfiltered `COUNT(*)` for pagination.
- **Exports and reports:** generate with the requesting subject's policy and tenant scope; never reuse a service superuser because the job runs in the background.
- **Queue consumers:** re-check the actor's current membership and the resource's tenant at consumption time; a queued action does not preserve authorization forever.
- **Webhooks:** verify the event signature, resolve the tenant from the record, and do not trust a tenant field in the payload.
- **Scheduled jobs:** run per tenant with an explicit scope, or run a global scan that only aggregates permitted data; log the scope.
- **GraphQL:** authorize each resolver or field that can be reached independently; a parent check does not protect a nested field or a mutation.

## Stale membership and cache tests

1. Grant a role, confirm access.
2. Revoke the role or remove the membership.
3. Immediately request the protected action again; assert denial within the documented bound.
4. Repeat against a second application replica or cache node.
5. Change ownership or share scope and repeat.
6. Restore the grant and confirm access returns without a deploy.

If the product allows a cache TTL, state it and test at the boundary. "Eventually" without a number is not a verification.

## Reporting

Record the matrix, the layer that covers each cell, the fixtures, the command or CI job, and the result. Mark cells that were not exercised and why. A green suite that only covers the happy path is not authorization evidence.

## Sources

- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — testing and least privilege; accessed 2026-12-07.
- OWASP, *Web Security Testing Guide 4.2*, authorization testing, https://owasp.org/www-project-web-security-testing-guide/ — accessed 2026-12-07.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key*, https://cwe.mitre.org/data/definitions/639.html — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5*, AC-3, AC-6 and AU-2 control families, September 2020 — access enforcement, least privilege and audit; accessed 2026-12-07.
