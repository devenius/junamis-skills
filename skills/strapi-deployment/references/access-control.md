# Access control

## When to load this reference

Load when defining who can use the Strapi admin, how external clients authenticate, whether SSO applies, or when you must distinguish Community from Enterprise features.

## Five separate systems

| System | Governs | Configured in |
|---|---|---|
| Admin RBAC | Admin users and roles | Settings > Administration panel roles, `config/admin` |
| API tokens | Content API (REST and GraphQL) | Settings > API Tokens, `config/admin` salt |
| Admin tokens | Admin panel APIs programmatically | Settings > Admin tokens |
| Users & Permissions | End users of the content API (auth, roles) | Users & Permissions plugin |
| SSO | Admin login through an identity provider | `config/admin` `auth.providers` |

They are not interchangeable. A content API token is rejected on admin routes, and an admin token is rejected on content API routes.

## Admin RBAC

RBAC is available by default in the Community Edition. Three admin roles ship by default:

- **Author** — create and manage their own content.
- **Editor** — create and publish any content.
- **Super Admin** — all features and settings; the first admin gets it.

Rules:

- Grant the minimum permission per content type, field, locale and plugin.
- A non-Super Admin can only grant permissions they already hold; this prevents silent privilege escalation.
- Conditions and field-level permissions are part of the grant; test them.
- Review roles after adding a plugin or content type; new permissions default to off.
- Protect the Super Admin account. MFA is not built into the default admin login; SSO or a fronting access service provides it.

## API tokens

API tokens authenticate external clients to the Content API.

| Setting | Values |
|---|---|
| Type | Read-only, Full access, Custom |
| Duration | 7 days, 30 days, 90 days, Unlimited |

- Read-only tokens can only run `find` and `findOne`, including Media Library folder queries.
- Custom tokens grant per-endpoint permissions; prefer them over Full access.
- Tokens are generated from `API_TOKEN_SALT`; changing the salt invalidates all tokens.
- Without `admin.secrets.encryptionKey`, a token is shown only once. With it, tokens are viewable later, which increases the impact of admin compromise.
- Store tokens in a secrets manager, rotate them, and never ship them to a browser.

## Admin tokens

Admin tokens are for automation that calls admin APIs (for example, a content sync job). They carry admin-level power; scope the automation's role, keep the token server-side, and rotate it like any other credential.

## SSO and the Enterprise boundary

SSO is a paid feature: it requires the CMS Enterprise plan, or the SSO add-on with the CMS Growth plan. It is disabled by default. The Community Edition is MIT; Enterprise code lives under `ee/` with a separate license, and Enterprise plugins are distributed from the Strapi package registry.

Configuration:

- Providers live in `config/admin` under `auth.providers` as an array of `{ uid, displayName, createStrategy, icon }`.
- The callback URL is `/admin/connect/<provider_uid>`; register it with the identity provider.
- `auth.domain` sets a shared cookie domain when the admin is on a subdomain.
- `auth.url` must match the deployed admin URL if the admin is hosted separately.
- Auto-registration and the default role are set in the admin SSO settings.
- Local-authentication lockout can be set per role. Do not include Super Admin, or you can lock yourself out; if it happens, temporarily disable SSO to regain local login.
- Admin and backend on entirely unrelated domains are not supported with SSO.

Provider logos may not display until their host is allowed in the security middleware CSP.

## Least-privilege checklist

- [ ] Admin roles are named, documented and minimal.
- [ ] Every admin user has the smallest role that works; dormant accounts are removed.
- [ ] API tokens are Custom or Read-only, short-lived where possible, and owned.
- [ ] Admin tokens are used only by server-side automation.
- [ ] Secrets are in a manager, not the repository.
- [ ] SSO (if licensed) has a tested fallback for a local Super Admin.
- [ ] Token and secret rotation has an owner and a procedure.

## Version notes

Checked 2026-12-09 against the Strapi 5 feature documentation. Plan names and which feature sits behind which plan are commercial facts that change; confirm the current edition boundary before relying on it, and do not treat this as licensing advice.
