# Sources

## When to load this reference

Load when checking which document supports an Authelia claim, recording review evidence, or deciding whether a statement is documented, observed in your deployment, or an assumption. Prefer the running version and its configuration.

## Check date

Checked **2026-12-09**. Authelia **4.39.28** was released **2026-09-17**; the get-started page links its configuration template at tag `v4.39.28`.

## Register

| Source | Supports |
|---|---|
| https://www.authelia.com/integration/prologue/get-started/ | HTTPS is mandatory even for testing; forward-auth apps need HTTPS/WSS; key config sections; `default_policy: deny` starter; production checklist; secrets outside config. |
| https://www.authelia.com/integration/proxies/forwarded-headers/ | `X-Forwarded-*` must come from trusted sources; `networks` uses `X-Forwarded-For`; forged values can skip a factor; Cloudflare appends. |
| https://www.authelia.com/integration/proxies/introduction/ | Required headers, authz endpoints, `200`/`401`/`302`/`303`/`403` responses, identity headers returned on success. |
| https://www.authelia.com/configuration/security/access-control/ | Criteria, sequential matching, policies, `bypass` limits, `networks` source. |
| https://www.authelia.com/overview/security/measures/ | Cookie attributes, adaptive delay (250 ms floor), rate limits, Argon2id, storage encryption/HMAC, non-root options, fail2ban example, SMTP TLS. |
| https://www.authelia.com/configuration/session/introduction/ | Session secret, cookie `domain`/`authelia_url`, `same_site`, expiry/inactivity, memory vs Redis. |
| https://www.authelia.com/configuration/storage/introduction/ | `encryption_key`, SQLite for lite, PostgreSQL for production, key separation. |
| https://www.authelia.com/integration/trusted-header-sso/introduction/ | `Remote-User`/`Remote-Groups`/`Remote-Name`/`Remote-Email`; internal-only headers; trust the proxy TCP source; static IP in Docker. |
| https://www.authelia.com/configuration/identity-providers/openid-connect/provider/ | OIDC provider is beta and certified; `hmac_secret`, `jwks`, `clients`, PKCE defaults, `authorization_policies`, lifespans. |
| https://www.authelia.com/integration/deployment/docker/ | Official images, `/config`, secret files, `PUID`/`PGID` vs `user:`. |

## Version statements used in this skill

- **Authelia 4.39.28 (2026-09-17)** is the newest version visible on the check date.
- **The OpenID Connect provider role is documented as beta**, despite OpenID certification. Re-check per release.
- **RBAC-like access control applies to proxy auth**, while OIDC authorization uses separate policies.
- **The access-control page's last update was 2026-09-25** in the fetched documentation, which is later than the release date of the version quoted; treat individual option pages as possibly newer than the running binary and validate against your version.

## How to use this register

A documented statement describes Authelia's behaviour, not your deployment. Re-check a version claim before quoting it as current. If your deployment disagrees with this register, the observed configuration wins and the disagreement is a finding.
