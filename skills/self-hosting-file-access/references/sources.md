# Filestash sources

## Check date

All sources were checked on **2026-12-09**. Filestash has no semantic-version release stream; the deployed artifact is a rolling `latest` image or the static binary, so the source of truth is the vendor documentation plus the recorded image digest. No Filestash instance was run while authoring this skill.

## Version and distribution

| Item | Value | Source |
|---|---|---|
| Version stream | Rolling `latest`; no semver release | <https://www.filestash.app/docs/install-and-upgrade/> |
| Docker image | `machines/filestash:latest` (pin by digest) | <https://www.filestash.app/docs/install-and-upgrade/> |
| Binary | ~13 MB static binary, `filestash_linux_$(uname -m).bin` | same |
| Default port | `8334` | same |
| Minimum footprint | ~1 core / 128 MB (binary); Compose is heavier for thumbnails/transcoding | same |
| Source repository | <https://github.com/mickael-kerjean/filestash> | project |
| Support | Community and commercial support options | <https://www.filestash.app/docs/support/> |

There is no released version number to cite. Do not invent one; record the image digest.

## Official documentation

| Topic | URL | What it supports |
|---|---|---|
| Install and upgrade | <https://www.filestash.app/docs/install-and-upgrade/> | Binary/Compose, port 8334, admin password and `ADMIN_PASSWORD`, TLS options, upgrade by pulling `latest` |
| Configuration | <https://www.filestash.app/docs/guide/configuration.html> | `config.json`, `connections`, `middleware`, settings, adapters |
| Storage | <https://www.filestash.app/docs/guide/storage.html> | Connector list, the `IBackend` interface, bare vs preconfigured storage, virtual filesystem |
| Authentication | <https://www.filestash.app/docs/guide/authentication.html> | Passthrough vs facade, auth plugins, attributes, `ENV_*`, template functions |
| Authorisation | <https://www.filestash.app/docs/guide/authorization.html> | Operations, inline ACL, RBAC, Cerbos/IAM delegation, custom plugins, chroot, allow lists |
| Plugins | <https://www.filestash.app/docs/plugin/> | Authentication/configuration/authorisation plugin inventory |
| OIDC | <https://www.filestash.app/setup-oidc.html> | OIDC setup (plus Azure and Keycloak walkthroughs) |
| SAML | <https://www.filestash.app/setup-saml.html> | SAML setup |
| LDAP | <https://www.filestash.app/setup-ldap.html> | LDAP setup |
| TLS | <https://www.filestash.app/ssl-setup.html> | Reverse proxy, direct certificates, ACME |
| API and gateways | <https://www.filestash.app/docs/api/> | API and SFTP/MCP gateways |

## Related repository skills

- `skills/object-storage-providers/SKILL.md` — the storage side of an S3 connector.
- `skills/observability/SKILL.md` and `skills/docker-operations/SKILL.md` — the boundaries this skill defers to.

## Version-dependent notes

- With rolling `latest`, documented behaviour can change without a version bump. Record the digest and re-read the docs after each upgrade.
- The connector set depends on the build; check `/about` for the `plg_backend*` entries present in the running instance.
- The plugin inventory and authorisation engines are extensible and change over time; confirm the plugin exists in your build before designing around it.
- Treat third-party plugin bundles, themes and install scripts as untrusted code.
