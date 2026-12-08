# Permissions and audit

## When to load this reference

Load when defining staff roles, action scopes, refund approval thresholds, impersonation policy or an audit schema. Load it before adding an admin endpoint that changes money, stock or orders.

## Permission model

| Dimension | Values | Example |
|---|---|---|
| Action | read, create, update, delete, approve, export | `order.refund.approve` |
| Resource | order, product, price, inventory, customer, export | `order` |
| Scope | tenant, store, location, market, amount band | `store:eu` |
| Actor | staff, service account, support, admin | `support_lead` |
| Condition | amount, currency, state, ownership | `refund <= 100 EUR` |

Evaluate all dimensions. "Admin" is not a substitute for a scope, and a role name alone is not a permission check.

## Role design rules

- Start from the jobs staff perform, then group the minimum actions.
- Separate support, warehouse, merchandising, finance and platform administration.
- Keep a small number of super-admin accounts, require MFA and review them regularly.
- Scope warehouse roles to locations and finance roles to entities or currencies.
- Grant export separately from read; export is a data-movement permission.
- Make permission changes themselves audited and approved.

## Separation of duties

| Action | Requester | Approver |
|---|---|---|
| Refund above threshold | Support or finance | A different finance actor |
| Manual price override | Merchandiser | Merchandising lead |
| Stock adjustment above tolerance | Warehouse | Operations lead |
| Order cancellation after capture | Support | Finance or operations |
| Customer data export | Support or analyst | Privacy role |
| Permission grant | Admin | Security or another admin |

Store the approval as a record: action, target, amount, requester, approver, reason, timestamp. A chat approval is not a control unless captured in the system.

## Audit record

| Field | Rule |
|---|---|
| Event ID | Unique and immutable |
| Actor | Staff ID, role and session |
| Tenant / scope | The exact scope used |
| Action | Stable action code |
| Target | Type and ID |
| Before / after | Changed fields, redacted for secrets and card data |
| Reason | Code plus optional note |
| Approval | Reference to the approval record |
| Timestamp | UTC, with source clock |
| Correlation | Request or trace ID |
| Result | Success, denied or failed |

Write the audit row in the same transaction as the domain change, or through a transactional outbox when the audit store is separate. An audit written after a commit can be lost.

## Audit storage

- Append-only: no update or delete permission for application roles.
- Separate retention from operational data; keep what disputes and tax require.
- Restrict reading to security and compliance roles.
- Index by actor, action, target and time.
- Export to immutable storage or a SIEM for long retention.
- Test restore and query before an incident.

## Impersonation

Require an explicit staff action, a reason, a consent or policy basis, a time limit, read-only default, a visible banner and a full audit record. Never allow impersonation to perform refunds or permission changes by default.

## Sources

- OWASP ASVS 5.0.0, access control and logging, accessed 2026-12-08.
- OWASP Authorization Cheat Sheet, accessed 2026-12-08.
- NIST SP 800-53 Rev. 5, AC and AU families, accessed 2026-12-08.
- Shopify, Admin API access scopes, accessed 2026-12-08.
