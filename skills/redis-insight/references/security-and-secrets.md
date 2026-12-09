# Security and secrets

## When to load this reference

Load when exposing Redis Insight, choosing an ACL user, configuring TLS, restricting administration, or handling the `/data` volume, the encryption key and backups.

## Threat model in one table

| Exposure | Who can act | Mitigation |
|---|---|---|
| Public port with no proxy | Anyone on the internet | Never publish; bind private; add an authenticating TLS proxy. |
| Shared internal port | Any colleague or compromised host | Proxy auth, network policy, restricted admin, least-privilege ACL. |
| Leaked `/data` volume or backup | Whoever holds it | Encrypt with `RI_ENCRYPTION_KEY`; rotate on exposure. |
| Leaked encryption key | Whoever holds it, with the volume | Separate custody; rotate all stored credentials. |
| Over-privileged Redis user | Insight, or anyone using it | Named ACL user with bounded commands and key patterns. |
| Disabled TLS verification | On-path attacker | Verify certificates; document any exception. |

## No-auth Docker exposure

The Docker image has no built-in login or user management. Every person who can reach the port can use the saved connections and their stored passwords. The safe patterns are:

1. **Local only:** bind `127.0.0.1` and use it for one developer.
2. **Team behind a proxy:** private network, authenticated TLS reverse proxy, restricted admin mode, least-privilege ACL, encrypted volume.

A firewall is not authentication. A VPN is better, but it still means every VPN user shares the stored credentials.

## Redis ACL for Insight

Create a dedicated user rather than using `default`:

```text
ACL SETUSER insight on >password ~allowed:* +@read +@search +info +ping +client|list
ACL WHOAMI
ACL LIST
```

- Grant only the commands the investigation needs. `INFO` is required by Insight.
- Restrict key patterns to the tenant or namespace under investigation.
- Use a read-only user for production browsing, and a separate, deliberate admin connection for maintenance.
- Remember the GUI can run anything the user can; the ACL is the real boundary. See `redis-security`.

## TLS

Two independent hops:

1. **Client to Insight UI:** terminate at a proxy or use `RI_SERVER_TLS_KEY`/`RI_SERVER_TLS_CERT`. These variables encrypt but do not authenticate.
2. **Insight to Redis:** per-connection TLS with a CA and optional client certificate/key.

In insight 3.10, enabling "Verify TLS Certificate" also checks that the certificate matches the host or IP you connect to. Connecting by IP to a certificate issued for a hostname fails. Fix by using the hostname, setting the TLS server name, or deliberately setting `RI_TLS_SKIP_HOSTNAME_VERIFICATION=true` with a written reason. Turning verification off to "make it work" is a security regression, not a fix.

## Restricted administration

`RI_DATABASE_MANAGEMENT=false` disables adding, editing and deleting connections. On a shared instance this prevents a user from repointing Insight at another database using their own credentials. It does not restrict what an existing connection can run; the ACL does that.

## `/data` and secret handling

The `/data` SQLite store contains saved database passwords, TLS material metadata and Workbench history. It is a credential store.

- Encrypt it with `RI_ENCRYPTION_KEY` supplied from a secret manager.
- Restrict filesystem and volume permissions to the service account.
- Never commit connection exports, screenshots of credentials or the volume to Git.
- Back it up only deliberately, and store the backup with the same classification as the key.
- Losing the key means the data cannot be decrypted; treat that as data loss, not a bug.
- On decommission, revoke stored credentials and destroy the volume, not only the container.

## Logging and telemetry

- Lower `RI_LOG_LEVEL` in production; command text and connection details can appear in logs.
- Logs in `/data/logs` inherit the volume's sensitivity.
- Telemetry is opt-in; leave it off unless the organization has approved it.
- Profiler and Slow Log output can contain personal data. Scrub before sharing.

## Production-safe checklist

- [ ] UI reachable only from the intended network.
- [ ] Authentication at a proxy, or local-only use.
- [ ] TLS to the UI and to Redis, with verification on.
- [ ] Named least-privilege ACL user; `INFO` allowed.
- [ ] `RI_DATABASE_MANAGEMENT=false` on shared instances.
- [ ] `/data` encrypted, permissioned and backed up as a secret.
- [ ] Encryption key in a secret manager, recoverable.
- [ ] Version pinned; upgrade and teardown documented.
- [ ] Users know the unauthenticated API and the memory-analysis cap.
- [ ] Every stored credential can be rotated.

## Incident response

If exposure is suspected: stop the container, preserve logs, rotate every Redis password and TLS key reachable from the stored connections, revoke the ACL users, replace the encryption key, and only then redeploy behind the fixed exposure. Deleting the container without rotating the credentials leaves them valid.
