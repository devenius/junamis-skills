---
name: ecommerce-admin
description: "Use when building or reviewing commerce back-office workflows: staff roles and permissions, order and catalog management, refund and override approvals, bulk operations, audit trails, impersonation and support tooling. Covers least privilege, separation of duties, idempotent and bounded bulk jobs, safe destructive actions, redaction and the evidence an operator needs to act without bypassing domain rules."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: capability
---

# Ecommerce admin

## Purpose and activation

Deliver a back office in which staff can do their job quickly, every privileged action is authorized and attributable, bulk changes are bounded and reversible, and support tooling cannot be used to bypass the financial and inventory invariants owned by the domain.

Activate when:

- staff roles or permissions need to be defined or reviewed;
- an admin action changes orders, prices, stock, refunds or shipments;
- bulk edits, imports or exports touch live commerce data;
- support needs to look up a customer, order or payment safely;
- an operator needs to override a state or amount;
- an audit trail, approval flow or separation of duties is missing;
- impersonation or "act as customer" is requested.

The task belongs here when the question is **who may do what in the back office, and how is it proven**. It does not belong here when the question is the domain calculation itself.

## When not to use

| Concern | Use instead |
|---|---|
| Order state, capture, refund and reconciliation logic | `ecommerce-orders` |
| Catalog model, price records and publication | `ecommerce-catalog` |
| Cart pricing and reservation | `ecommerce-cart` |
| Allocation, shipping and returns | `ecommerce-fulfillment` |
| Authentication protocol, sessions and MFA | `authentication-*` |
| Authorization policy design across the application | `authentication-authorization` |
| Secret storage and rotation | `security-secrets` |
| Data protection, retention and privacy law | `security` and the project's legal policy |
| Admin frontend components and accessibility | `frontend-*` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Platform | Commerce platform admin, custom back office or both; name it and its version. |
| Identity | Staff login, SSO, MFA, session lifetime, role source and directory sync. |
| Roles | Existing roles, permission granularity, tenant and store scope, super-admin existence. |
| Sensitive actions | Refund, discount, price change, stock adjustment, order cancel, address change, impersonation. |
| Approvals | Which actions need a second approver, thresholds and escalation. |
| Audit | What is logged today, where, retention, immutability and who can read it. |
| Bulk tooling | Import, export, mass update, CSV, API scripts and their safeguards. |
| Support tools | Order lookup, customer view, payment references, resend email, reset password. |
| Data | PII fields, payment data, access logging and redaction rules. |
| Acceptance | The role matrix, audit query and bulk rehearsal that prove completion. |

Version gate: admin permissions, impersonation behavior and bulk APIs differ by platform and version. A Shopify staff permission, a custom RBAC table and a marketplace role do not share names or scope. Read the pinned version.

## Workflow

1. **Map the jobs, then the roles.** List the tasks staff actually perform, the data each needs, and the harm each can cause. Derive roles from jobs, not from org titles.
2. **Define permissions at the action and scope level.** Separate read, create, update, delete, approve and export. Scope by tenant, store, location and amount. Default deny.
3. **Enforce server-side.** The admin UI hides actions for usability; the API and use case enforce authorization. A hidden button is not a control.
4. **Separate duties for money and stock.** A refund, manual price override, stock adjustment or order cancellation above a threshold needs a second approver or a distinct role.
5. **Make every privileged action attributable.** Record actor, role, tenant, target, before and after values, reason, approval reference, timestamp, IP or session and correlation ID.
6. **Design bulk operations as jobs.** Validate the file, preview affected rows, bound batch size, checkpoint progress, make each row idempotent, and produce a per-row result.
7. **Make destructive actions reversible or gated.** Prefer archive to delete. Require typed confirmation, a reason and a backup or export for irreversible actions.
8. **Design support tooling read-first.** Give support the minimum view needed, redact payment data, and make impersonation explicit, time-bounded and audited.
9. **Rehearse on a copy.** Run the role matrix, a bulk import and a refund approval against non-production data. Record who could do what.
10. **Verify the audit trail.** Query one action end to end: who, what, before, after, why and approval. Confirm an operator cannot edit or delete the record.

### Permission matrix shape

| Action | Scope | Default role | Approval |
|---|---|---|---|
| View order | Tenant, store | Support | None |
| View payment reference | Tenant | Support, finance | Logged |
| Refund up to threshold | Tenant, currency | Support lead | None |
| Refund above threshold | Tenant, currency | Finance | Second approver |
| Change price | Store, market | Merchandiser | Review for bulk |
| Adjust stock | Location | Warehouse lead | Reason required |
| Cancel unfulfilled order | Store | Support lead | Reason required |
| Delete product | Store | Admin | Archive preferred |
| Export customer data | Tenant | Privacy role | Logged, bounded |
| Impersonate customer | Tenant | Support lead | Time-bounded, audited |

Adapt names to the project. The important part is that each row has a scope, a default, and an approval rule.

### Bulk operation rules

| Rule | Safe default |
|---|---|
| Input | Validated file with a bounded row count and a schema |
| Preview | Show affected count and a sample before applying |
| Execution | Background job, batched, checkpointed, resumable |
| Idempotency | Per-row key or natural key; re-run does not duplicate |
| Failure | Per-row result; continue or stop per policy |
| Rollback | Keep before values or a compensating job; do not promise a transaction |
| Approval | High-impact bulk changes need review before execution |
| Notification | Tell affected staff or customers only after success |

Financial invariants for admin: an admin action may not create money or stock; it may only request a domain transition that revalidates its own invariant. Refunds still obey `refunded <= captured`; stock adjustments still produce a movement; price overrides still produce an effective-dated price; no single actor can both request and approve a high-value refund.

## Correctness, security, performance and operations

### Correctness

- The back office calls the same domain use cases as the storefront; it does not write tables directly.
- Every override records the previous value and the reason, and is visible to the next operator.
- Bulk jobs are idempotent per row and report rejected rows, not only a success count.
- A permission change takes effect on the next request, not only at next login, where the platform allows it.
- Deleted or archived records remain resolvable for audit and order history.
- Approval state is stored, not inferred from a chat message.

### Security

- Default deny; grant the smallest role and scope. Review super-admin accounts and remove standing access.
- Require MFA for staff, especially for refunds, exports and impersonation.
- Never expose card data, full payment payloads or secrets in the admin. Show provider references and masked values.
- Redact PII in logs and exports; encrypt exports at rest and expire download links.
- Impersonation is explicit, consented where required, time-bounded, read-only by default and always audited.
- Protect against CSRF and session fixation in the admin, and set strict cookies and content security policy.
- Rate-limit sensitive actions and alert on anomalous refund, export or permission-change volume.

### Performance and operations

- Index audit queries by actor, target, action and time; an audit table without indexes is unusable in an incident.
- Bulk jobs run off the request path with bounded concurrency; they must not lock catalog or order tables for long periods.
- Paginate and cap exports; stream large files rather than building them in memory.
- Keep admin reads on replicas where staleness is acceptable; route approval and write checks to the primary.
- Monitor failed approvals, bulk job failures, permission changes and refund anomalies.
- Version-dependent advice: staff roles, permission names, impersonation and bulk APIs vary by platform and version. Verify them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| UI-only authorization | Direct API call bypasses a hidden button | Enforce in the use case; add a negative API test |
| Over-broad role | Support can refund or export everything | Split roles; remove standing access; review logs |
| Self-approval | Same actor requests and approves a refund | Require a distinct approver; add a constraint |
| Bulk job partial failure | Some rows changed, count says success | Per-row results; compensating job; re-run idempotently |
| Unbounded export | Admin downloads the whole customer table | Cap rows, require purpose, expire the link, log it |
| Audit gap | No record of who changed a price | Route writes through the audited use case; backfill is impossible, so fix forward |
| Editable audit | Operator deletes a log row | Append-only store, restricted role, separate retention |
| Impersonation misuse | Support reads any customer silently | Consent, scope, time limit, banner and audit |
| Destructive delete | Product or order history lost | Archive by default; require export and typed confirmation |
| Stale admin view | Operator acts on an old order state | Version check; reject stale transitions |

Recovery: revoke the session or role, preserve audit and request logs, determine what changed and whether money or stock moved, repair through the domain use case, then re-run the role matrix. Report `blocked` when the identity provider, audit store or production access needed for verification is unavailable. Never claim a permission review or bulk rehearsal passed unless it ran.

## Verification and completion criteria

- **Role matrix:** for each role and action, assert allowed or denied at the API, not only in the UI.
- **Scope:** a user from tenant A or store A cannot read or change tenant B or store B data.
- **Approval:** a high-value refund cannot be completed by one actor; the approval reference is stored and audited.
- **Audit:** one price change, one refund and one stock adjustment each produce actor, before, after, reason and timestamp.
- **Bulk:** preview count matches applied count; a re-run does not duplicate; rejected rows are listed.
- **Export:** row cap, purpose, redaction and link expiry are enforced and logged.
- **Impersonation:** time-bounded, explicit, read-only by default and audited.
- **Evidence:** record platform and identity versions, test accounts, commands and observed results. Do not use production customer data.

Complete when permissions are enforced server-side and scoped, high-impact actions require separation of duties, every privileged action is auditable and append-only, and bulk operations are bounded, idempotent and rehearsed.

## Related first-party skills

Load only what the task needs. `payments` is planned; use the first-party fallback and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `ecommerce` | The task spans several commerce capabilities | Family entry point |
| `ecommerce-orders` | Refunds, overrides and order state are involved | Money and order invariants |
| `ecommerce-catalog` | Price, product and publication management | Catalog model |
| `ecommerce-cart` | Promotion and cart behavior is affected | Cart pricing |
| `ecommerce-fulfillment` | Stock, shipment and return actions | Inventory and logistics |
| `authentication-authorization` | Role and policy model design | Authorization policy |
| `authentication-sessions` | Staff session, MFA and revocation | Session mechanics |
| `security` | PII, export, impersonation and abuse controls | Security review |
| `security-secrets` | Secret and credential handling | Secret lifecycle |
| `software-engineering` | Destructive-action approval and safe operations | Shared safety rules |
| `observability` | Audit search, alerting and anomaly signals | Telemetry |

## External recommendations

None. Back-office authorization and audit are first-party; the commerce platform and identity provider are integration boundaries documented by their own references.

## Sources

- Shopify, *Admin API access scopes* and staff permissions, accessed 2026-12-08: https://shopify.dev/docs/api/usage/access-scopes
- Shopify, *Bulk operations*, accessed 2026-12-08: https://shopify.dev/docs/api/usage/bulk-operations
- OWASP ASVS 5.0.0, access control and logging chapters, accessed 2026-12-08: https://owasp.org/www-project-application-security-verification-standard/
- OWASP, *Authorization Cheat Sheet*, accessed 2026-12-08: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- NIST SP 800-53 Rev. 5, AC and AU control families, accessed 2026-12-08: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html

## Reference map

| File | Load when |
|---|---|
| [Permissions and audit](references/permissions-and-audit.md) | Designing roles, scopes, approval and append-only audit |
| [Bulk operations](references/bulk-operations.md) | Building imports, mass edits, exports and their safeguards |
| [Support tooling](references/support-tooling.md) | Order lookup, impersonation, resend and safe customer support |
| [Failure modes](references/failure-modes.md) | A permission, audit or bulk defect needs a cause and recovery |
| [Sources](references/sources.md) | Confirming a platform permission or bulk API detail |
