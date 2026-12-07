# Secret failure modes

## When to load this reference

Load when a credential has leaked, a rotation failed, a key is shared or too broad, or cleanup risks destroying evidence. It prioritises containment over explanation and separates what was verified from what is still assumed.

## Diagnostic table

| Failure | Tell-tale evidence | Recovery | Prevention |
|---|---|---|---|
| Secret in client bundle | Key referenced in a client component, public build variable or source map | Treat as disclosed, revoke and rotate, move the call server-side, rebuild and purge artifacts | Build-time check for server-only names and patterns |
| Secret in Git history | Value in an old commit, fork, cache or release asset | Revoke first, rotate, then coordinate history and cache cleanup | Pre-commit and push protection; no values in examples |
| Environment variable as storage | `.env` on disk, process list, crash dump, shell history | Move to a manager, rotate exposed values, restrict local access | Workload identity and runtime fetch |
| Shared long-lived key | One key for services or environments | Split by consumer and environment, shorten TTL, rotate with overlap | Per-consumer, per-environment credentials |
| Rotation without overlap | Live sessions or requests fail instantly | Key set with `kid`, dual validation, cache refresh, then retire | Rehearsed rotation runbook |
| Old credential still works | "Rotated" but authentication succeeds | Revoke at the provider, find the missed consumer, rotate again | Denial test as part of completion |
| Redaction only in the viewer | Value present in raw store or export | Redact at the emitter, purge affected stores, re-test | Canary test across emitters |
| Scanner leaks the value | CI log or finding shows the match | Mask output, restrict access, rotate anything printed | Value-free finding format |
| Over-broad break-glass | Emergency admin becomes permanent | Time-box, require justification, alert, review | Named approver and expiry |
| Destroyed evidence | Logs deleted during cleanup | Preserve access logs and metadata before cleanup | Incident evidence checklist |
| Unsafe fixtures | Real credentials in tests or examples | Replace with placeholders, rotate the real value | Ephemeral test credentials |
| Store unavailable at boot | New instances fail or fall back | Document caching, retry, fail-closed behavior | Availability design and alerting |

## Live leak protocol

1. **Do not repeat the value.** Do not paste it into a ticket, chat, prompt, command, scanner or test. If it already appeared, say where it appeared, not what it was.
2. **Identify the type and capability.** API key, signing key, database password, session secret, private key; what it can reach and from where.
3. **Revoke immediately.** Disable or delete at the provider. If the provider has a staged revoke, complete it.
4. **Rotate dependents.** Anything that trusts the old value: sessions, tokens, webhook signatures, wrapped keys, downstream services.
5. **Check for misuse.** Review access logs for the credential identity, source addresses, regions and times. Export the evidence before cleanup.
6. **Preserve non-secret evidence.** Commit SHA, path, rule, timestamps, request IDs, affected identity and a fingerprint if policy allows.
7. **Notify the owner.** Include the location, type, actions taken and the remaining production step they must perform.
8. **Clean later.** Remove from source, artifacts, caches and history through a coordinated change after revocation.
9. **Record residual exposure.** Forks, clones, build caches and third-party logs may retain the value; state the window.

If the leaked value is a private key or a root credential, assume the capability is already usable and escalate. Do not "test" whether it still works against production.

## History exposure

Deleting a file does not delete history, forks, pull-request refs, caches or release assets.

- Revoke and rotate first. History hygiene is secondary and can be disruptive.
- Identify every location: commits, branches, tags, forks, CI caches, artifact stores, package registries, documentation, tickets and chat.
- Coordinate a history rewrite with the repository owner, because it changes commit SHAs and breaks clones and open pull requests.
- Force-push and tag changes require explicit authorization; do not perform them as part of an unreviewed cleanup.
- After the rewrite, ask collaborators to re-clone and invalidate caches; a stale clone can reintroduce the value.
- Prefer not to rely on history cleanup for safety. The rotated credential is the control.

## Client and artifact leaks

- A server key imported into a shared module can be bundled even if the UI never calls it. Check the built artifact, not only the import graph.
- Framework public prefixes (for example a `NEXT_PUBLIC_`-style convention) make a value readable by every visitor; the exact prefix depends on the framework and version.
- Source maps, error reports, mobile binaries and desktop packages can contain strings from the build.
- Container layers retain deleted files; rebuild from a clean context rather than deleting a layer.
- A key in a mobile app is not secret from the device owner; use a backend proxy and attestation where needed.

## Incident evidence

- Preserve access logs, authentication events, provider audit trails, deployment records and relevant configuration.
- Record the value's identity, not the value: key ID, role, principal, fingerprint.
- Keep a timeline of revoke, rotate, deploy, verify and deny.
- Do not vacuum logs or delete the secret store's audit history during cleanup.
- Restrict incident evidence to the responders; it may contain personal data or infrastructure detail.

## Destructive cleanup

- Do not delete the only copy of a secret store, key version or audit log without confirming what depends on it.
- Do not disable a key version that is still needed to decrypt archived data; plan re-encryption or retain it under restricted access with a documented reason.
- Do not rewrite history, rotate shared infrastructure or change production IAM as part of a cleanup without explicit authorization and a rollback path.
- Stop and ask when scope is unclear. A cautious incomplete rotation is recoverable; an over-broad deletion is not.

## Sources

- OWASP, *Secrets Management Cheat Sheet*, living page — leakage detection and response. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet*, living page — evidence and sensitive-data handling. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- NIST, *SP 800-57 Part 1 Rev. 5*, 2020-05-04 — compromise and revocation. https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-07.
- NIST, *SP 800-218*, 2022-02-03 — secure development and credential protection. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-07.
- GitHub, *Secret scanning and push protection*, living — alert handling and bypass. https://docs.github.com/en/code-security/secret-scanning — accessed 2026-12-07.
- AWS, *Secrets Manager documentation*, living — revocation and rotation behavior. https://docs.aws.amazon.com/secretsmanager/ — accessed 2026-12-07.
