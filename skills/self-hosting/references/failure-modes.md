# Failure modes

Load when a self-hosted service is exposed, down, full, unrestorable or broken by an update.

## Symptom to first evidence

| Symptom | First evidence | Likely layer |
|---|---|---|
| Login page reachable from the internet | Firewall/NAT, `ss -ltnp`, proxy config | Exposure |
| Everyone on the VPN has admin | Auth config, absence of app authorization | Authentication |
| Login loop or wrong client IP | `X-Forwarded-Proto`/`Host`/`For` at the app, cookie `Secure` flag | Proxy trust |
| Container restarts repeatedly | Exit code, logs, OOM state, disk | Service or host |
| Disk fills | `df`, `df -i`, largest directories, log growth | Data or logs |
| Restore fails | Backup contents, key/secret, version mismatch | Backup |
| Update broke the app | Changelog, DB migration, new image digest | Update |
| Certificate expired | Expiry date, ACME logs | Edge |
| Slow or unresponsive | Host load, memory, IO, connection count | Host or dependency |

## Exposure incident

1. Remove the exposure first: firewall to loopback or the private interface. Availability of the service is secondary to stopping access.
2. Preserve evidence: proxy and auth logs, container logs, login records.
3. Determine what was reachable and with which credentials. Rotate every secret the service could read.
4. Patch or reconfigure, then re-verify from an untrusted host.
5. Write down how it happened; most re-exposure comes from a config template or a forgotten port.

## Identity bypass

If a private network or a trusted header was the only control:

- Add application-layer authentication and authorization.
- Strip and re-set headers at the edge; trust only known proxy addresses.
- Review access logs for the window during which bypass was possible.
- Rotate credentials that the bypass could have exposed.

## Data loss

- Stop the service before it writes more.
- Do not "repair" a database in place without a copy.
- Restore into a scratch target first, validate, then plan the production restore with the owner.
- If the encryption key is lost, the encrypted data is unrecoverable; say so rather than attempting guesswork.

## Update regression

- Keep the old image and snapshot until the new state is proven.
- If the database migrated, restoring the old image alone may be inconsistent; restore the snapshot too.
- Record the failing version and the evidence for the next attempt.

## Reporting

State what is known, what is assumed and what could not be checked. Name the missing access or decision. Never describe an unrun restore, a firewall rule you did not read back, or a login test you did not perform as verified.
