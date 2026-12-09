# Sources

## When to load this reference

Load when checking which document supports a claim, recording review evidence, or deciding whether a statement is documented, observed on a host, or an assumption. Prefer the installed version and the running configuration over any register entry.

## Check date

All entries below were checked on **2026-12-09** against the official documentation. Versions are the newest visible on that date; a host may run something older.

## Version anchors

| Product | Version | Release date | Source |
|---|---|---|---|
| Portainer CE / BE | 2.45.4 LTS | 2026-11-19 | https://docs.portainer.io/start/requirements-and-prerequisites |
| Authelia | 4.39.28 | 2026-09-17 | https://www.authelia.com/integration/prologue/get-started/ (config template tagged `v4.39.28`) |
| Docker Engine | living documentation | n/a | https://docs.docker.com/engine/ |

## Portainer register

| Source | Supports |
|---|---|
| https://docs.portainer.io/start/install-ce/server/docker/linux | Install methods, `9443` HTTPS UI, `8000` edge tunnel, `docker.sock` mount, SELinux `--privileged` note, setup token. |
| https://docs.portainer.io/start/requirements-and-prerequisites | Supported versions, `portainer_data:/data`, Git-clone growth, SSD guidance, ports `9443`/`8000`/`9001`. |
| https://docs.portainer.io/advanced/security | Shared-responsibility model; RBAC limits Portainer users, not Docker's power; hardening list. |
| https://docs.portainer.io/advanced/reverse-proxy | Secure-cookie scheme detection, CSRF `Origin`/`Host`, `$http_host`, `--trusted-origins`, `--trusted-proxies`, CSP. |
| https://docs.portainer.io/advanced/access-control | Resource access control and `io.portainer.accesscontrol.*` labels. |
| https://docs.portainer.io/advanced/docker-roles-and-permissions | Role matrix; RBAC is Business Edition only; per-environment security settings. |
| https://docs.portainer.io/faqs/getting-started/which-is-more-secure-the-agent-or-the-edge-agent | Agent listens, Edge Agent dials out; Edge usually reduces exposed surface. |
| https://docs.portainer.io/advanced/edge-agent | Edge polling, join token, tunnel on `8000`, mTLS notes. |
| https://docs.portainer.io/advanced/mtls | mTLS is Business Edition; CA/server/client certificates. |
| https://docs.portainer.io/advanced/cli | Flags: `--http-disabled`, `--trusted-origins`, `--trusted-proxies`, `--no-setup-token`, `--setup-token`, `--admin-password*`, `--no-csp`. |
| https://docs.portainer.io/faqs/installing/setup-token | Setup token exists to stop a fresh instance being claimed by someone else. |
| https://github.com/portainer/portainer | zlib licence; CE is described as for homelabs and non-production use. |

## Authelia register

| Source | Supports |
|---|---|
| https://www.authelia.com/integration/prologue/get-started/ | HTTPS is mandatory even for testing; protected apps need HTTPS/WSS; config sections; `default_policy: deny`; production checklist. |
| https://www.authelia.com/integration/proxies/forwarded-headers/ | `X-Forwarded-*` must come only from trusted proxies; forged values can skip an access-control factor; Cloudflare appends. |
| https://www.authelia.com/integration/proxies/introduction/ | Required headers, authz endpoints, `200`/`401`/`302`/`303`/`403` responses. |
| https://www.authelia.com/configuration/security/access-control/ | Rule criteria, sequential matching, `deny`/`bypass`/`one_factor`/`two_factor`, networks uses first `X-Forwarded-For` value. |
| https://www.authelia.com/overview/security/measures/ | Cookie attributes, adaptive delay, rate limits, Argon2id, storage encryption/HMAC, non-root options, fail2ban. |
| https://www.authelia.com/configuration/session/introduction/ | Session secret, cookies `domain`/`authelia_url`, memory vs Redis, expiry/inactivity. |
| https://www.authelia.com/configuration/storage/introduction/ | `encryption_key`, SQLite for lite, PostgreSQL for production; key must not sit with the database. |
| https://www.authelia.com/integration/trusted-header-sso/introduction/ | `Remote-User`/`Remote-Groups`/`Remote-Name`/`Remote-Email`; headers are internal; trust the proxy's TCP source. |
| https://www.authelia.com/configuration/identity-providers/openid-connect/provider/ | OIDC provider is beta-but-certified; `hmac_secret`, `jwks`, `clients`, PKCE defaults, lifespans. |
| https://www.authelia.com/integration/deployment/docker/ | Official images, `/config`, secrets files, `PUID`/`PGID` vs `user:`. |

## Docker register

| Source | Supports |
|---|---|
| https://docs.docker.com/engine/security/protect-access/ | Anyone with daemon/keys can give any instruction to the daemon, "giving them root access to the machine". |
| https://docs.docker.com/engine/security/rootless/ | Rootless daemon and containers run in a user namespace without root. |

## How to use this register

- A documented statement describes the product's documented behaviour, not your deployment.
- A version claim is dated; re-check before quoting it as current.
- If a host, proxy or registry disagrees with this register, the observed configuration wins, and the disagreement is a finding.
