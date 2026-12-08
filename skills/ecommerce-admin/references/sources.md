# Admin sources and version notes

## When to load this reference

Load when an admin claim depends on a platform's staff permissions, access scopes, bulk API, impersonation behavior or audit capabilities. Confirm the installed platform and identity provider first.

## Verified anchors

Checked 2026-12-08.

| Source | What it establishes | Caution |
|---|---|---|
| Shopify Admin API access scopes | App versus staff permissions, scope names | Scopes differ from staff roles |
| Shopify bulk operations | Asynchronous bulk query and mutation jobs | Limits and query shape are versioned |
| OWASP ASVS 5.0.0 | Access control, logging and data protection requirements | A baseline, not a commerce policy |
| OWASP Authorization Cheat Sheet | Server-side enforcement and deny-by-default | General guidance |
| NIST SP 800-53 Rev. 5 | AC and AU control families | Control selection depends on context |
| Platform staff-permission documentation | Role names and granularity | Changes by plan and version |

## Version discovery

- Read the platform's admin API version and the app's granted scopes.
- Read the identity provider's role and group model.
- Confirm whether permissions are platform-native or application-owned.
- Confirm whether impersonation exists and how it is audited.
- Confirm bulk API limits, async behavior and per-row idempotency.

## Behaviors not to assume

Do not assume that a platform role maps one-to-one to an application action, that hiding a UI control prevents an API call, that audit logs are immutable, or that a bulk job is transactional. Verify each against the installed system.

## Dated source register

| Date accessed | Source | Use |
|---|---|---|
| 2026-12-08 | https://shopify.dev/docs/api/usage/access-scopes | Access scope model |
| 2026-12-08 | https://shopify.dev/docs/api/usage/bulk-operations | Bulk job behavior |
| 2026-12-08 | https://owasp.org/www-project-application-security-verification-standard/ | Access control and logging baseline |
| 2026-12-08 | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html | Authorization guidance |
| 2026-12-08 | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | Audit and access control families |

## Sources

- Shopify, access scopes and bulk operations, accessed 2026-12-08.
- OWASP ASVS 5.0.0 and Authorization Cheat Sheet, accessed 2026-12-08.
- NIST SP 800-53 Rev. 5, accessed 2026-12-08.
