# Secrets and rotation

## When to load this reference

Load when deciding where a Redis password, token, TLS key or replication credential lives, removing a credential from a URL or log, rotating a password without downtime, or containing a suspected credential leak.

## Secret classes

| Secret | Where used | Preferred storage |
|---|---|---|
| ACL password / `requirepass` | Client `AUTH` | Secret manager; hash in the ACL file; migrate off shared `requirepass`. |
| Replication / Sentinel auth | `masterauth`, `sentinel auth-pass` | Secret manager; dedicated users. |
| TLS private key and client cert | mTLS identity | Restricted file or secret store; never the repository. |
| Managed token / API key | Provider data or control plane | Provider IAM or secret manager; keep control-plane keys separate. |

## Injection

- Inject at runtime from the platform's secret store or a mounted file; do not bake secrets into images, build artifacts, test fixtures or repository config.
- Never put a password in a connection URL (`redis://:password@host`). URLs end up in logs, traces, shell history, crash reports and error messages. Pass the credential through the client's auth option or a secret reference.
- Restrict the Redis config and ACL file permissions to the Redis user. A world-readable `redis.conf` with `requirepass` or `masterauth` leaks the secret.
- Prefer an external ACL file with `#<sha256>` hashes over plaintext `>password` in `redis.conf`. `ACL SAVE` writes hashes.
- On managed services, use the provider's IAM/auth-token mechanism and private endpoint; a static password in an environment variable is the fallback, not the goal.
- Do not pass secrets on the command line (`redis-cli -a`); process listings and shell history expose them. Use `REDISCLI_AUTH` or an interactive prompt where supported, and still prefer TLS.

## Redaction

Secrets leak through paths that are easy to forget:

- application logs that print the connection options or an exception containing the URL;
- Redis `SLOWLOG` arguments, `MONITOR` output and client error strings;
- `ACL GETUSER` output (hashes, not plaintext, but still sensitive);
- crash dumps, heap dumps and container inspection;
- CI logs, test reports and issue trackers;
- tracing spans that capture request metadata.

Configure the client to redact auth options, keep `MONITOR` out of production, restrict `SLOWLOG` access, and scan the changed scope with the project's secret scanner before committing. If a secret is exposed, rotate it first; deleting the log line is not containment.

## Rotation with overlap

### ACL user password

Redis users can have multiple passwords, which makes zero-downtime rotation possible:

```text
ACL SETUSER app:web >NEW_PASSWORD
ACL GETUSER app:web
```

At this point both old and new passwords work. Update clients in batches, verify each one with `ACL WHOAMI`, then remove the old password:

```text
ACL SETUSER app:web <OLD_PASSWORD
ACL SAVE
```

`<password` removes a plaintext password; `!<hash>` removes a hash. If the old password was added as a hash, remove it with `!<hash>`. Confirm the old credential now fails and the new one succeeds. `ACL SAVE` requires `aclfile`.

### `requirepass` and the default user

`requirepass` is a single value. `CONFIG SET requirepass <new>` changes it for new authentication, but there is no built-in overlap unless you use the default user's multiple ACL passwords:

```text
ACL SETUSER default >NEW_PASSWORD
# update clients
ACL SETUSER default <OLD_PASSWORD
```

Existing authenticated connections are not re-authenticated by a password change. To force them, use `CLIENT KILL` with a scoped filter after the new credential is deployed. A better path is to migrate clients to named ACL users and disable the default user.

### Replication and Sentinel

- Create a dedicated replication user with `+psync +replconf +ping` and a dedicated Sentinel user with the documented command set.
- During rotation, add the new password to the user, update `masterauth` on replicas and `sentinel auth-pass`, verify replication, then remove the old password.
- `CONFIG SET masterauth` applies at runtime but must be followed by `CONFIG REWRITE` to survive restart, unless the platform manages the config.
- Rotate replicas and Sentinels in a controlled order; a mismatch causes a replication link failure, which can look like a network outage.

### TLS certificates

- Trust both old and new CA bundles during the overlap, deploy the new server certificate/key, update clients, then remove the old CA.
- Confirm whether the deployed Redis version reloads certificate files without a restart. If not, plan a rolling restart with a maintenance window.
- Revoke a compromised client certificate at the CA; changing a Redis password does not revoke it.
- Keep private keys out of the repository and restrict file permissions; back up the CA key separately with strong access control.

### Managed services

Provider rotation workflows differ: some issue a new auth token while the old one remains valid for a window; others require an application restart or a user update. Follow the provider's documented sequence, test in staging, and record the overlap window. IAM-based auth may rotate automatically; verify the client refreshes the token before expiry.

## Incident containment

1. **Isolate.** Remove the public route, restrict the security group, or take the endpoint private. Preserve the instance for evidence.
2. **Preserve.** Capture `ACL LOG`, `CLIENT LIST`, `SLOWLOG`, `INFO`, `CONFIG GET dir`, `MODULE LIST` and a dataset copy before destructive actions. Do not run `FLUSHALL`/`FLUSHDB` to clean up.
3. **Disable and disconnect.** `ACL SETUSER <user> off`, then `CLIENT KILL USER <user>`. Delete unknown users with `ACL DELUSER`. Existing connections are not closed by `off` alone.
4. **Rotate.** Replace ACL passwords, `requirepass`, replication/Sentinel credentials, provider tokens and any TLS client certificate that may be exposed. Update clients with overlap where possible.
5. **Check for persistence.** Inspect `CONFIG GET dir`/`dbfilename`, `MODULE LIST`, authorized keys, cron, systemd units and startup scripts. `CONFIG SET dir` plus `SAVE`, or `MODULE LOAD`, can write or execute on the host.
6. **Rebuild if trust is lost.** A compromised host may persist outside Redis. Rebuild from a known-good image and restore only verified data.
7. **Report.** Notify the incident owner, record the timeline, data accessed, containment evidence, credentials rotated and residual risk.

## Verification

| Check | Evidence |
|---|---|
| New credential works | Client authenticates and performs a normal operation. |
| Old credential fails | Old password returns `WRONGPASS`/`NOPERM`; old token is rejected. |
| Overlap bounded and replication survives | Window recorded; replica link and Sentinel monitoring remain healthy. |
| TLS chain rotates | New certificate verifies; old CA removed only after all clients update. |
| No secret in artifacts | Scanner finds locations only; logs and traces are clean. |
| ACL saved / incident path works | Restart preserves the change; disable + `CLIENT KILL USER` ends a test session. |

## Failure patterns

| Failure | Symptom | Recovery |
|---|---|---|
| Password in URL | Secret appears in logs, traces or shell history | Remove, rotate, purge, add redaction and a scanner. |
| Single shared password | Rotation breaks every service at once | Move to per-workload users with multiple passwords. |
| No overlap | Outage during rotation | Add new credential, deploy clients, then remove old. |
| `!`-prefixed old hash removed incorrectly | Old password still works or new one fails | Inspect `ACL GETUSER`; use `<password`/`!hash` correctly. |
| `off` without kill | Leaked session remains active | `CLIENT KILL USER <name>` after disabling. |
| Config not persisted | Credential reverts after restart | `ACL SAVE` or `CONFIG REWRITE`; verify after restart. |
| TLS key in repository | Private key compromised | Revoke, reissue, rotate, purge history and restrict access. |
| Flush during incident | Evidence destroyed | Never flush; isolate, copy and investigate. |

## Sources

- Redis, *ACL* — password rules, `ACL SAVE`/`LOAD`, `ACL GETUSER` (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/
- Redis, *Redis security* — trust model, `requirepass`, command restrictions (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/
- Redis, *TLS* — certificates, client authentication, replication and Sentinel (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/encryption/
- Redis, *ACL SETUSER*, *ACL SAVE*, *ACL LOAD*, *CLIENT KILL* and *CONFIG SET* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: multiple passwords and `ACL SAVE` are Redis 6+; `ACL DRYRUN` is 7.0+. Certificate reload and managed token rotation are version/provider specific; verify before promising zero downtime.
