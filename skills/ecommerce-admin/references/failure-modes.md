# Admin failure modes

## When to load this reference

Load when a staff action bypassed a rule, an audit record is missing, a bulk job changed the wrong rows, or support exposed data it should not. Collect request, audit and domain evidence before repairing.

## Permission and approval failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Hidden button bypassed | Authorization only in UI | Direct API request succeeds | Enforce in use case; add negative test |
| Support can refund anything | Over-broad role | Role and action matrix | Split role; revoke; review recent actions |
| Self-approved refund | Requester equals approver | Approval record | Add distinct-approver constraint; review money |
| Cross-tenant read | Scope not applied to query | Request and result | Scope query; add isolation test |
| Permission change not applied | Cached role | Session and role source | Invalidate on change; shorten cache |
| Standing super-admin | No review | Admin account list | Reduce, require MFA, review quarterly |
| Export without purpose | Missing export permission | Export log | Separate permission; require reason |

## Audit failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| No record of price change | Write bypassed the audited path | Change time versus audit | Fix forward; route writes through use case |
| Audit differs from state | Separate transaction | Commit order | Same transaction or outbox |
| Audit editable | App role has update rights | Grants on audit table | Append-only role; separate store |
| Missing actor | Service account used | Session and actor field | Require actor propagation |
| No before/after | Only action logged | Audit row | Add field-level diff, redacted |
| Audit unsearchable | No indexes | Query plan | Index actor, action, target, time |

## Bulk operation failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| More rows changed than previewed | Preview used a different filter | File, filter and count | Stop, export changed set, compensate |
| Duplicate rows on re-run | No natural key | Applied rows | Add key; deduplicate; reconcile |
| Job locked catalog | One huge transaction | Lock waits | Stop, batch, checkpoint |
| Partial success reported as success | Only aggregate count | Per-row report | Store per-row result; re-run failures |
| Spreadsheet formula executed | CSV not escaped | Imported cell values | Sanitize; re-import affected rows |
| Export leaked | Public link or over-broad rows | Access log and file | Revoke link, notify, narrow fields |

## Support tooling failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Impersonation silent | No banner or audit | Session and logs | Add banner, reason, time limit, audit |
| Refund computed in UI | Tool recomputes amount | Request versus order service | Read refundable from domain service |
| Password exposed | Support reads credential | Screen or log | Never display; rotate; review |
| Data copied to ticket | No guidance | Ticket content | Redact, train, restrict export |
| Resend spam | No rate limit | Send log | Throttle per type and window |

## Diagnostic order

1. Identify the actor, role, scope and session.
2. Read the audit and request logs for the action.
3. Compare the domain state before and after.
4. Determine whether money, stock or personal data moved.
5. Revoke access if needed, then repair through the domain use case.
6. Re-run the role matrix and the audit query.

Report `blocked` when the identity provider, audit store or production evidence is unavailable. Never claim a permission review, bulk rehearsal or audit verification passed unless it was run.

## Sources

- OWASP ASVS 5.0.0, accessed 2026-12-08.
- OWASP Authorization Cheat Sheet, accessed 2026-12-08.
- Shopify, Admin API access scopes and bulk operations, accessed 2026-12-08.
