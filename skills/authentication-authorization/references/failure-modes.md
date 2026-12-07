# Authorization failure modes and recovery

## When to load this reference

Load when an access bug is suspected or reported, when reviewing a change that touches guards, tenant filters, roles or shares, or when planning a policy migration. It maps the failure to a likely cause, a safe detection method and a recovery sequence. Use `models.md` for the model choice and `tenancy.md` for the data boundary.

## Failure catalogue

| Failure | How it shows up | Likely cause | Recovery |
|---|---|---|---|
| IDOR / missing object check | A caller changes an ID and reads or edits another record. | Route checks login only; resource fetched by client ID and never authorized. | Resolve the object, check ownership/membership, add a direct-ID denial test. |
| Tenant from the client | A body, query or header `tenantId` selects the data. | Tenant taken from the request instead of the authenticated membership. | Derive tenant server-side, verify membership, scope every query, add a tampering test. |
| UI-only enforcement | The hidden button still works when called directly. | Client-side condition treated as the control. | Add the server check; test the endpoint without the UI. |
| Implicit admin | A null tenant, missing role, empty list or failed lookup grants access. | Policy defaults to allow, or an exception is caught and ignored. | Deny by default; fail closed on error; test malformed and missing inputs. |
| Stale membership | A removed user keeps working until a token or cache expires. | Long-lived claims; decision cache without invalidation. | Re-evaluate membership or invalidate on change; state and test the bound. |
| Inheritance ambiguity | A parent role unexpectedly grants or denies a child resource. | Inheritance rule never written or implemented twice. | Write the parent/child matrix; test both directions; remove duplicate logic. |
| Bulk or export bypass | The list is filtered but the export or job is not. | A second query path was added without the policy. | Share one policy and query scope across all output paths; test parity. |
| Existence leakage | A forbidden object returns a different response from a missing one. | `403` for existing, `404` for missing, or counts reveal hidden rows. | Normalize responses where the product allows; test status and body. |
| Admin bypass without audit | Support or a superuser crosses tenants silently. | A shared admin account or an unlogged impersonation path. | Separate roles, JIT elevation, reason, expiry, consent and audit. |
| Role explosion | Hundreds of bespoke roles; nobody can review them. | Per-customer roles instead of composable permissions. | Consolidate to permissions or attributes; migrate and retire old roles. |
| Stale cached decision | A revoked role still works after the change. | Cache key lacks tenant, subject, resource or policy version. | Fix the key, invalidate on change, shorten the TTL, test a second node. |
| Policy drift | Staging denies, production allows, or the reverse. | Feature flags, database policies or role grants differ by environment. | Compare effective configuration; make policy part of the deploy artifact. |
| Service-account overreach | A background worker can read every tenant. | One shared superuser for all jobs. | Per-tenant scope or a scoped token; least-privilege database role. |
| GraphQL field leak | A nested field returns data the parent check would deny. | Only the query root was authorized. | Authorize each resolver/field; test nested and mutation paths. |
| Unsafe rollout | Enabling RLS or revoking a role breaks legitimate users. | No backfill, dual-run or rollback plan. | Stage, backfill, shadow-evaluate, canary, keep rollback. |

## Detection without causing harm

- Reproduce with a dedicated test tenant and test accounts. Never probe another customer's real data.
- Use the application's own test suite, a local copy, or a staging environment with synthetic records.
- Compare the SQL or query builder output for the same request under two tenants; look for a missing predicate.
- Inspect the effective database role and RLS flags, not only the migration file.
- Check the audit log for denied and allowed decisions around the suspected path.
- If a real cross-tenant exposure is suspected, stop collecting evidence from production, preserve logs, and follow the incident process. Do not paste personal data or secrets into a report.

## Recovery sequence for a live access bug

1. **Contain.** Disable the affected route, share link or admin path, or apply a narrow deny rule. Prefer a reversible control over a broad data change.
2. **Preserve evidence.** Retain relevant audit and access logs with access controls; record timestamps, actor IDs and affected object IDs without copying sensitive payloads.
3. **Assess scope.** Determine which tenants, objects and actions were reachable and whether writes occurred. Distinguish read exposure from modification.
4. **Fix the decision and the data path.** Add the missing object or tenant check, then fix every sibling path (export, job, resolver) that shares the flaw.
5. **Test the exact reproduction.** Add a regression test with the same cross-tenant identifiers and the same actor state.
6. **Notify and rotate.** Follow the organization's breach and privacy process; rotate credentials or shares that were exposed.
7. **Review the class.** Search for the same pattern elsewhere; one missing check usually has siblings.
8. **Record residual risk.** State what was not fixed, the owner and the date.

## Rollout safety

| Change | Safe sequence |
|---|---|
| Add a role or permission | Add the grant behind a flag, shadow-evaluate, then enforce; keep the old path until the matrix passes. |
| Remove a role or permission | Find all consumers, notify owners, dual-run with logging, then remove after the compatibility window. |
| Enable row-level security | Create policies, test the runtime role, backfill tenant keys, shadow-run, enable in staging, canary, then production with rollback. |
| Change tenant derivation | Support both derivations temporarily, log disagreements, migrate callers, then remove the old one. |
| Migrate an `is_admin` flag | Map the flag to explicit permissions, enforce both during the transition, then retire the flag with a tested rollback. |

Do not weaken a guard to make a test pass, and do not change production identity or membership data as an experiment. If the business rule is unknown, stop and name the owner who must decide.

## Sources

- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key*, https://cwe.mitre.org/data/definitions/639.html — accessed 2026-12-07.
- MITRE, *CWE-284: Improper Access Control*, https://cwe.mitre.org/data/definitions/284.html — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5*, AC-3, AC-6, AU-2 and AU-6, September 2020 — access enforcement, least privilege and audit review; accessed 2026-12-07.
- NIST, *SP 800-61 Rev. 2*, Computer Security Incident Handling Guide, August 2012 — containment and evidence handling; accessed 2026-12-07.
