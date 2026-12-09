---
name: self-hosting-file-access
description: "Deploy and secure Filestash as a self-hosted file gateway over S3, SFTP, SMB, WebDAV and similar storage: choose connectors, configure its authentication middleware, map per-user roots and read-only shares, scope storage credentials to least privilege, and close path-traversal and admin-console exposure. Use when giving people or agents browser access to files without handing them the storage account. Boundary: it owns the Filestash gateway, not the storage provider, the identity provider or the underlying filesystem."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: capability
---

# Self-hosting file access

Filestash is a web file manager and gateway: it authenticates a user, then presents one or more storage backends (S3, SFTP, SMB, WebDAV, FTP, local filesystem and more) through a browser. Its security is the composition of three things it calls the pillars — **storage** (where), **authentication** (who) and **authorisation** (can do what). Get any one wrong and the gateway becomes a way around the storage account's own controls.

Filestash publishes rolling `latest` images with no semantic-version stream, so pin by digest and treat every upgrade as a deliberate, reversible change.

## Purpose and activation

Outcome: a file gateway where every user lands in the root and with the rights you intend, storage credentials are scoped to that user, the admin console is not reachable by the wrong people, path traversal is denied, and the deployed image is pinned and rollback-able.

Activate for:

- "Give the team a web UI to our S3 bucket / SFTP server / SMB share / WebDAV."
- "Set up Filestash with SSO" or "per-user folders".
- "Users can see each other's files" or "someone escaped their folder".
- "Which storage credentials should the gateway use?"
- "Make a share read-only."
- "Pin or upgrade Filestash" or "the admin console is exposed".
- "Our file gateway is a path into internal storage; is it safe?"

This skill owns the Filestash service and its storage/identity wiring. It does not own the storage provider, the IdP, or the filesystem under a connector.

## When not to use

- **The task is choosing or migrating an object-storage provider.** Use `object-storage-providers`; this skill only consumes an endpoint.
- **The task is upload mechanics, lifecycle, signed delivery or CDN.** Use `object-storage-uploads`, `object-storage-lifecycle` or `object-storage-delivery`.
- **The task is OIDC/SAML/LDAP protocol design or the IdP itself.** Use `authentication-oauth-oidc`, `identity-providers-integration` or `authentication-sso-gateway`; Filestash is a relying party here.
- **The task is general authorization policy for an application.** Use `authentication-authorization`; this skill applies Filestash's own rules.
- **The container is OOM-killed, throttled or losing logs.** Use `docker-operations`.
- **The reverse proxy TLS and header policy is the question.** Use `reverse-proxy-security`; this skill states only what Filestash needs.
- **The task is secret storage for connector credentials.** Use `security-secrets`.
- **The task is a backup or restore of the storage itself.** Use `linux-storage` / `reliability-disaster-recovery`.

## Project discovery

Establish before configuring:

| Area | Evidence to collect |
|---|---|
| Version | Deployed image digest and tag; the project publishes rolling `latest`, so record the digest |
| Runtime | Static binary or Docker Compose; port; TLS termination; config location |
| Storage | Connector types, endpoints, buckets/shares, credentials, read/write intent |
| Identity | Auth plugin (OIDC, SAML, LDAP, htpasswd, local, proxy, URL, SQL…), attributes it returns |
| Mapping | `attribute_mapping`, `related_backend`, Go templates that build the per-user connection |
| Authorisation | Inline ACL, RBAC plugin, Cerbos/IAM, custom plugin; allow lists, chroot, read-only paths |
| Admin | Admin password, whether `/admin` is reachable, who has it, 2FA where available |
| Exposure | Bind address, proxy, TLS, public vs private |
| Data | What a misconfiguration could expose or delete; backups of storage and config |
| Constraints | Compliance, retention, multi-tenant separation, support contract |
| Acceptance | Per-user isolation test, traversal test, read-only test, exposure test |

## Workflow

1. **Define who may see what.** Write the matrix of user/group → storage root → operations (read, write, delete) before touching configuration. This matrix is the acceptance test.
2. **Pin the deployment.** Record the image digest and deploy that digest, not `latest`. Prefer the official Compose setup (`machines/filestash`) or the static binary. Keep configuration and the `filestash` volume off ephemeral storage.
3. **Terminate TLS before login.** The base build expects a reverse proxy; alternatively load certificates or use ACME. Never send credentials or file contents over plain HTTP.
4. **Close the bootstrap window.** Set the admin password at first run (or provide `ADMIN_PASSWORD` as a bcrypt hash), then confirm `/admin` is not anonymously reachable. Do not leave the setup screen available.
5. **Choose the authentication pattern.** *Passthrough* lets the storage layer authenticate (simple login page, credentials passed through). *Facade* authenticates at Filestash (htpasswd, local users, OIDC, SAML, LDAP, SQL…) and then maps identity to storage. Facade is the right default when you need per-user roots.
6. **Map identity to a root.** In `attribute_mapping`, select the backend label and build the connection from attributes using Go templates. Use a chroot-style root per user, not a shared root plus hope. Attributes can include `ENV_*` variables for secrets and `machine_id`.
7. **Scope the storage credential.** Each user's connection should use the narrowest credential that covers their root: a per-user key, a bucket-scoped role, or a read-only account. Never ship an account-wide admin key inside a template.
8. **Add authorisation on top.** Restrict the allowed operations (list, read, create, move, delete, write), add read-only folders, allow lists and chroot jails. For complex policy use the RBAC plugin or an external engine (Cerbos, IAM) rather than hand-rolling templates.
9. **Harden path construction.** Any user attribute interpolated into a path is an injection point. Canonicalise, reject `..` and absolute escapes, keep the chroot, and test with hostile usernames such as `../../etc` or a group name containing a slash.
10. **Verify with adversarial tests.** Log in as two users and confirm neither sees the other's root; attempt traversal; attempt a write where read-only is intended; request `/admin` anonymously; check the container user.
11. **Report.** Digest, connector, auth plugin, mapping, ACL, exposure, tests and unverified items.

### Decision points

- **Bare or preconfigured storage?** Bare shows a FileZilla-like login; preconfigured hides connection details and is required for per-user roots.
- **Passthrough or facade?** Passthrough for simple, single-credential access; facade when identity must drive the root or the rights.
- **Inline ACL or external engine?** Inline for a few rules; RBAC/Cerbos/IAM when roles or audits matter.
- **Read-only or read-write?** Default to read-only shares; grant write per path with a reason.
- **Digest or tag?** Digest. There is no stable version stream to pin to.

## Correctness, security and operations

**Correctness**

- The login page's storage fields and the `attribute_mapping` template must agree on the backend label; a mismatch silently lands the user elsewhere.
- Test the mapping with the real attributes your IdP returns, including missing and multi-valued ones.
- A template that concatenates a user attribute into a path produces a different root for every odd character unless it is normalised.
- Authorisation is evaluated per operation; a rule that hides a folder from listing does not necessarily deny a direct read of its path.

**Security**

- The gateway concentrates credentials: one compromise can reach every mapped storage. Segment users, scope keys, and keep the config file and `ENV_*` secrets protected.
- Path traversal is the signature risk of dynamic roots. Treat every attribute as attacker-controlled.
- The admin console can change connectors, identity and authorisation; expose it only to administrators, over TLS, behind strong auth.
- SMB/SFTP credentials and S3 keys are powerful; prefer read-only and per-root accounts.
- Proxy-header authentication (`X-Remote-User`) is only as trustworthy as the proxy that sets it; a directly reachable instance can be impersonated.
- URL authentication and signed links must verify a signature or JWT; an unsigned parameter is an open door.
- Do not run the console plugin with `sudo`; the project's own docs say never to use sudo in the console.

**Operations**

- Rolling `latest` means upgrades are unpinned. Record the digest, keep the previous one, and roll back by digest.
- Back up `config.json` and the data volume; a restored gateway with the wrong config maps users to the wrong storage.
- Rotate storage credentials and IdP client secrets like any other secret.
- Watch disk and logs; a file gateway can move a lot of data.
- Audit who has admin and review connector changes.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Shared root | Users see each other's files | Fix `attribute_mapping` to a per-user root; add chroot; re-test with two accounts |
| Path traversal | A crafted username or group escapes the root | Reject `..`, canonicalise, keep chroot, rotate any exposed credential, review logs |
| Over-broad key | One user can reach every bucket | Replace with scoped credentials; audit what was accessed |
| Admin console public | Anonymous setup or settings access | Set the password, restrict `/admin`, re-test anonymously |
| Proxy-header spoof | User impersonates another via `X-Remote-User` | Trust the header only from the proxy; block direct access |
| Read-only bypass | A "viewer" can delete or upload | Enforce operations in authorisation, not only in the UI; test direct requests |
| Unpinned upgrade | New behaviour or breakage with no rollback | Re-deploy the recorded digest; read changes; re-test isolation |
| Config loss | Connectors or mappings gone | Restore `config.json` from backup; verify mappings before opening access |
| TLS missing | Credentials and files in clear text | Terminate TLS at the proxy or in Filestash; redirect HTTP |
| Secret in template | Credential visible in config or logs | Move to `ENV_*` or a secret store; rotate it |

Never report a share as isolated because the UI looked right. Log in as two different users and try.

## Verification and completion criteria

- Image pinned by digest; the digest and previous digest are recorded.
- Admin password set and `/admin` refused anonymously from a second host.
- TLS terminates correctly and HTTP redirects.
- Two users with different mappings each land in the intended root and cannot list the other's.
- A traversal attempt (`..`, encoded, absolute) is denied and logged.
- Intended read-only paths reject create, move and delete, tested by direct request where possible.
- Storage credentials are scoped and read-only unless a written reason permits more.
- The container runs as a non-root user where the image supports it; no Docker socket is mounted.
- `config.json` and the data volume are backed up, and a restore was verified or marked untested.

Complete when the requester can answer from the record: who can reach which storage, with which operations, using which credentials, pinned to which digest, and what remains unverified. Do not claim a check passed unless it ran.

## Related first-party skills

- `self-hosting` — family entry point for exposure, authentication and data policy around the gateway.
- `object-storage-providers` / `object-storage-uploads` / `object-storage-lifecycle` / `object-storage-delivery` — the storage side of a connector.
- `self-hosted-object-storage` — when the backend is an on-premises S3-compatible store.
- `authentication-sso-gateway` / `authentication-oauth-oidc` / `identity-providers-integration` / `authentication-sessions` — the identity side.
- `authentication-authorization` / `security-secure-design` / `security-web-security` — authorization models and web exposure.
- `reverse-proxy`, `reverse-proxy-security` — TLS and trusted headers.
- `docker-operations` / `docker-security` — runtime and isolation.
- `security-secrets` / `security-privacy` — credential handling and file-data policy.
- `linux-storage` / `reliability-disaster-recovery` — backups.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

## External recommendations

None. No external Filestash skill is registered in `catalog/external-skills.yaml`. The vendor's own documentation is the authority; treat third-party plugin bundles, themes and install scripts as untrusted code and review them before loading.

## Sources

Primary sources checked 2026-12-09. Exact URLs, versions and per-claim mapping are in [sources](references/sources.md).

- Filestash, rolling `latest` image with no semantic-version release stream; official documentation for install, configuration, storage, authentication and authorisation.
- Connector list includes FTP, SFTP, WebDAV, SMB, NFS, local filesystem, S3, Azure Blob, Google Cloud Storage, Backblaze, Storj, Dropbox, Google Drive and others.

Version-dependent note: with no stable version stream, behaviour can change under the same tag. Record and pin the digest, and re-check the vendor docs after every upgrade. No Filestash instance was run while authoring this skill.

## Reference map

| File | Load when |
|---|---|
| [Filestash authentication](references/filestash-auth.md) | You are choosing an auth plugin, a passthrough or facade pattern, or mapping identity to a root. |
| [Connectors](references/connectors.md) | You are wiring S3, SFTP, SMB, WebDAV or another backend and scoping its credentials. |
| [Isolation](references/isolation.md) | You are designing per-user roots, read-only shares, authorisation rules and traversal defenses. |
| [Failure modes](references/failure-modes.md) | A share leaked, a user escaped a root, or the gateway is exposed or broken. |
| [Sources](references/sources.md) | You need the exact URL, version and check date behind a claim. |
