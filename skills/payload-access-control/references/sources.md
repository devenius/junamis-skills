# Sources and version notes

Check date: **2026-12-09**. Payload is a fast-moving 3.x line; re-verify patch-level behavior before implementation.

## Verified version facts

| Fact | Value | Evidence |
|---|---|---|
| Current `payload` npm release | **3.95.0** | npm registry metadata, https://registry.npmjs.org/payload/latest |
| Earlier research anchor | 3.94.2, released 2026-11-24 | Recorded during upstream research; superseded by the npm registry check |
| License | MIT | npm metadata `license: MIT`; https://github.com/payloadcms/payload/blob/main/LICENSE.md |
| Runtime | Node, TypeScript, Next.js-native | npm metadata `engines` and Payload docs |
| Documented major line | Payload 3.x | https://payloadcms.com/docs |

The 3.94.2 anchor and the 3.95.0 registry value differ because patch releases landed between research and authoring. Neither value is a guarantee for a project; read the installed `package.json` and lockfile.

## Primary sources used

All accessed 2026-12-09.

| Topic | Source |
|---|---|
| Access control overview, defaults, Access operation, locale-specific access | https://payloadcms.com/docs/access-control/overview |
| Collection access, operation arguments, query returns, admin/unlock/readVersions | https://payloadcms.com/docs/access-control/collections |
| Field-level access and its boolean-only limitation | https://payloadcms.com/docs/access-control/fields |
| Authentication options, strategies, password hashing notes | https://payloadcms.com/docs/authentication/overview |
| API keys, header format, reveal, secret rotation | https://payloadcms.com/docs/authentication/api-keys |
| Local API defaults, `overrideAccess`, `user`, transactions | https://payloadcms.com/docs/local-api/overview |
| Query language and operators | https://payloadcms.com/docs/queries/overview |
| Multi-tenant plugin behavior and write enforcement | https://payloadcms.com/docs/plugins/multi-tenant |
| Admin panel, `admin.user`, RBAC, routes | https://payloadcms.com/docs/admin/overview |
| Transactions and `req` propagation | https://payloadcms.com/docs/database/transactions |

## Version-dependent claims

These may change between 3.x releases and must be confirmed against the installed version:

- exact access-function argument shapes and supported query returns;
- Local API defaults and option names;
- auth options such as `useSessions`, API-key reveal and password iteration defaults;
- multi-tenant plugin options and tenant write-enforcement details;
- admin Access-operation behavior for `id`, `data`, `doc` and query returns.

## Explicit non-claims

- No Payload project, access matrix or evaluation case was executed for this skill.
- No claim is made about database-level row security; Payload access is application-level enforcement unless the project adds native RLS.
- No claim is made that the multi-tenant plugin alone isolates tenants.
- License statements are engineering facts, not legal advice.

## Review cadence

Payload moves weekly. Re-check access and auth sources when the installed minor changes, before a security review, and at least every 90 days for the access-control surface.
