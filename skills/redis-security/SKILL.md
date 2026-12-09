---
name: redis-security
description: "Secure Redis access end to end: close public exposure, bind to private interfaces, verify TLS on clients and replication, design one ACL user per workload with key, channel and command limits, deny dangerous commands, inject and rotate secrets without downtime, isolate tenants and contain a suspected compromise. Use when Redis is reachable from an untrusted network, has a shared admin credential, needs per-workload identities, or must pass a security review."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis security

## Purpose and activation

Own who can reach Redis, which keys and commands they can use, and over what channel. The deliverable is a mapped exposure surface, a network and TLS decision, one least-privilege identity per workload, a secret and rotation plan, tenant-isolation evidence, and an incident-containment path. Redis assumes a trusted network; an internet-reachable instance is an incident, not a configuration preference.

Activate when the task is to:

- expose Redis to an application, VPC, serverless function, partner or another service;
- design ACL users for web, worker, analytics, admin or tenant workloads;
- rotate a password or token, remove a shared admin credential, or disable the default user;
- review a public port, `protected-mode no`, `requirepass`-only access or a `FLUSHALL` risk;
- contain a suspected compromise or prove that a tenant cannot read another tenant's keys.

## When not to use

- **Encrypting application payloads or deciding what personal data may be cached.** Use `security`, privacy guidance and `redis-caching`; this skill protects the channel and the key namespace, not the payload semantics.
- **Memory, eviction, persistence or failover.** Use `redis-operations`; TLS performance may involve it, but policy is here.
- **A general secret-manager design for the whole stack.** Use `security-secrets`; this skill covers Redis-specific injection, redaction and rotation.
- **Application authentication, roles or object-level authorization.** Use `authentication` and `authentication-authorization`; Redis ACLs do not replace them.
- **A live penetration test or scanning production from an uncontrolled network.** Out of scope without written authorization, a scope and a disposable target.
- **Active incident command and communication.** Use `reliability-incident-response`; this skill supplies Redis containment specifics.
- **Key design for data shape or cardinality.** Use `redis-data-model`; this skill enforces the resulting namespace.

## Project discovery

Establish before changing bind, TLS or ACLs:

| Area | What to find |
|---|---|
| Version and build | `redis-server --version`, `INFO server`, whether TLS is compiled in, modules, and whether this is Open Source, Enterprise/Cloud or managed. |
| Exposure paths | Public IP, VPC, peered network, VPN, serverless egress, bastion, replication links, cluster bus, Unix socket. Record which are intended. |
| Network controls | `bind`, security groups/firewalls, private subnet, public endpoint, `protected-mode`, port mapping, load balancer or proxy. |
| Authentication | `requirepass`, ACL users, default-user state, `AUTH` usage, managed IAM/token mode, password source. |
| ACL surface | Users, key patterns, channel patterns, command categories, selectors, `aclfile`, `ACL LOG` size, admin users. |
| TLS | `tls-port`, plaintext `port`, certificate/CA paths, `tls-auth-clients`, `tls-replication`, `tls-cluster`, client verification and SNI. |
| Data sensitivity | Credentials, session tokens, personal data, tenant data, coordination state; impact of read, write and flush. |
| Tenancy | Key prefixes, logical databases, shared instance vs separate instance, cross-tenant tests. |
| Secrets | Where the credential lives, how it reaches the process, whether it appears in URLs, logs, traces or error output. |
| Provider | Supported ACL/TLS features, private endpoints, IAM/auth tokens, audit logs, rotation workflow, disabled commands. |
| Evidence | Prior scans, `ACL LOG`, auth-failure alerts, TLS errors, admin access reviews, incident history. |

Record the exact version and whether each control is enforced by the server, the network, the provider or only by convention.

## Workflow

1. **Map every path to Redis.** Include public internet, VPC, peering, VPN, serverless egress, replication, cluster bus and admin bastions. Mark the intended paths and the owner of each.
2. **Threat-model the data.** Classify credentials, sessions, personal data, tenant data and coordination state. State the impact of read, write, flush and offline access to persistence files.
3. **Close the network first.** Remove public addresses, bind to private interfaces, restrict security groups and use a private endpoint or bastion. Verify from outside the allowed network, not only from configuration.
4. **Add identity and TLS.** Prefer ACL users over `requirepass`; one user per workload; disable or lock the default user after migration. Enable TLS with certificate verification, including replication and cluster links.
5. **Deny dangerous commands.** Use an allowlist per workload, not `+@all -@dangerous`. Explicitly deny `FLUSHALL`, `FLUSHDB`, `SWAPDB`, `CONFIG`, `DEBUG`, `MODULE`, `SHUTDOWN`, `REPLICAOF`, `MIGRATE`, `KEYS`, `MONITOR` and scripting where not required.
6. **Handle secrets.** Inject at runtime from a secret manager or platform secret store; keep credentials out of URLs, images, logs, traces and error messages. Use hashes in the ACL file where supported, and plan rotation with overlap.
7. **Verify the policy.** Run `ACL WHOAMI`, `ACL GETUSER`, `ACL CAT`, `ACL DRYRUN` and positive/negative command tests as each workload. Confirm a reader cannot write, a cache user cannot touch `session:*`, and no application user can flush.
8. **Isolate tenants.** Logical databases are not a security boundary. Use key prefixes enforced by ACLs, separate users, or separate instances for hostile tenants; test a cross-tenant key.
9. **Instrument and review.** Alert on auth failures, denied commands, new client addresses, TLS handshake failures and `CONFIG`/`FLUSH` attempts. Review ACL changes and admin access on a schedule.
10. **Report.** State exposure, identities, channel security, rotation status, residual risk (for example a shared instance across tenants) and what could not be tested.

### Exposure control matrix

| Path | Minimum control | Stronger control |
|---|---|---|
| Public internet | Do not expose. Remove the public address and close the port. | Private endpoint, VPN or bastion with MFA. |
| Application VPC | Private subnet, security group limited to app hosts, TLS, per-workload ACL. | PrivateLink/peering, mTLS, network policy. |
| Serverless egress | Private VPC connector or provider private endpoint; TLS; scoped token. | Dedicated instance/user per function group. |
| Admin access | Bastion or break-glass account, MFA, audit, no shared password. | Short-lived credentials, session recording. |
| Replication | Private network and TLS (`tls-replication yes`). | Dedicated replication user, certificate pinning. |
| Cluster bus | Private network, firewall, TLS (`tls-cluster yes`). | Separate network segment; no public route. |
| Persistence files | Encrypted volume and restricted file permissions. | Encrypted off-host backups with separate access control. |

### ACL user recipes

| Workload | Key pattern | Commands | Notes |
|---|---|---|---|
| Web cache writer | `~cache:*`, `%R~catalog:*` | `+@read +@write -@dangerous -flushall -flushdb -swapdb -config -acl -eval -evalsha -fcall` plus client metadata commands if required | No `KEYS`, no admin, no flush; allow `+client|setinfo`/`+client|setname` if the client library sends them. |
| Analytics reader | `%R~analytics:*` | `+@read -@dangerous` | Read-only; no writes, no scripting unless reviewed. |
| Queue worker | `~jobs:*` | Stream commands plus the specific claim/ack commands and required scripting | Do not grant `+@all`; scope the pending and dead-letter keys. |
| Sentinel | No data keys; `&__sentinel__:hello` | The documented Sentinel command set | Use a dedicated user; see the ACL reference. |
| Replica | No data keys | `+psync +replconf +ping` | Replication user on the primary. |
| Admin / break-glass | `~*` only where required | `+@all` from a restricted network | Separate from applications; audited and time-bound. |

### TLS directives

```text
port 0
tls-port 6379
tls-cert-file /etc/redis/tls/redis.crt
tls-key-file /etc/redis/tls/redis.key
tls-ca-cert-file /etc/redis/tls/ca.crt
tls-auth-clients yes
tls-protocols "TLSv1.2 TLSv1.3"
tls-replication yes
tls-cluster yes
```

`port 0` disables plaintext; `tls-auth-clients yes` requires a client certificate (mutual TLS is the default); `optional` allows no client certificate; `no` disables client authentication. `tls-replication yes` secures replica-to-primary links, and Sentinel uses the same directive for its connections. `tls-cluster yes` secures the cluster bus. Verify the certificate chain and hostname from the client, not only that encryption is on.

## Correctness, security, performance and operations

**Correctness.** A control must not break legitimate clients. Test the allow path as well as the deny path for every ACL change. `ACL SETUSER user off` prevents new authentication but does not terminate connections already authenticated as that user; use `CLIENT KILL USER <name>` for containment. `ACL SAVE` requires a configured `aclfile`; `CONFIG REWRITE` does not save ACLs.

**Security.** Layer network, identity, channel and command controls; do not rely on one. Key patterns only restrict commands that name keys — `FLUSHALL`, `FLUSHDB` and `SWAPDB` take no key arguments and are governed by command/category rules, so deny them explicitly. Use `ACL GENPASS` or a CSPRNG for secrets. `requirepass` is a single shared secret and is legacy; ACL users give attribution and least privilege. `rename-command` is deprecated and weaker than ACLs; it can break clients and is configured at startup, not at runtime.

**Performance.** TLS adds handshake and per-byte cost; measure it against the SLO and prefer session resumption where supported. ACL checks add a small per-command cost; the larger cost is usually operational complexity. `ACL LOG` is bounded by `acllog-max-len`; do not set it so high that memory or log volume becomes a problem. `MONITOR` is not an audit log and affects performance.

**Operations.** Rotate credentials with overlap: add the new secret, update clients, then remove the old one. Back up the ACL file and review changes in version control. Alert on auth failures and denied commands, but do not log the secret. Keep an emergency path to the provider console or a break-glass account, protected and audited.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Public Redis port | Scanner succeeds without auth; unexpected keys or modules | Treat as an incident: isolate the network, preserve evidence, rotate, review `ACL LOG`/`CLIENT LIST`, rebuild if compromised. |
| `protected-mode no` with broad bind | Instance reachable from unintended networks | Bind private interfaces, restrict security groups, re-enable protection; do not rely on protected mode alone. |
| One shared password | No attribution; rotation breaks every service | Create per-workload ACL users, migrate clients, disable the shared credential. |
| `+@all` or `~*` for an app | ACL is decorative; a bug can flush or read everything | Replace with an allowlist; test denial of admin and cross-tenant keys. |
| Key pattern only | App can still run `FLUSHALL`/`FLUSHDB` | Explicitly deny keyless destructive commands. |
| TLS without verification | Encryption but no authentication; MITM possible | Require CA trust and hostname verification; remove insecure client flags. |
| Plaintext replication | Replica link exposes the dataset and credentials | `tls-replication yes`, private network, verify the replica's TLS. |
| Credential in URL or logs | Secret appears in a crash dump, trace or repo | Remove, rotate, purge logs, add a scanner and redaction. |
| Default user enabled | Unauthenticated or weakly authenticated access | Disable `default` after all clients use named users; verify no client depends on it. |
| Logical DB used as tenancy | Tenant can `SELECT` another database | Separate users/instances or enforce key patterns; logical DBs share the same ACL and memory. |
| Rotation by restart | Outage during credential change | Use multiple passwords or dual users; update clients before removing the old secret. |
| Managed private endpoint assumed sufficient | No ACL, no TLS policy, over-broad user | Add workload identities and channel security; verify provider controls. |

### Incident containment

1. **Stop the exposure.** Remove the public route, restrict the security group, or take the endpoint private. Do not start with application feature work.
2. **Preserve evidence.** Capture `ACL LOG`, `CLIENT LIST`, `INFO`, `SLOWLOG`, `CONFIG GET dir`, `MODULE LIST` and a copy of the dataset before any destructive action. Do not run `FLUSHALL` to "clean" the instance.
3. **Disable access.** `ACL SETUSER <user> off`, then `CLIENT KILL USER <user>` for existing sessions. Delete unknown users with `ACL DELUSER`.
4. **Rotate.** Replace passwords/tokens, revoke provider keys, and rotate TLS client certificates if they may be exposed. Update clients with overlap where possible.
5. **Check persistence.** Inspect `CONFIG GET dir`/`dbfilename`, `MODULE LIST`, authorized keys, cron and startup files; RCE via `CONFIG SET dir` plus `SAVE` or `MODULE LOAD` is a known path.
6. **Rebuild if trust is lost.** A compromised host can persist beyond Redis; rebuild from a known-good image and restore only verified data.
7. **Report.** Notify the incident owner, record the timeline, the data accessed, the containment evidence and the residual risk.

## Verification and completion criteria

Run against a disposable or staging instance with the real client configuration:

1. **Identity:** `ACL WHOAMI` returns the expected user; `ACL GETUSER <user>` shows only the intended keys, channels, commands and selectors.
2. **Deny path:** as each workload, attempt a write outside its pattern, a read of another tenant's key, `CONFIG GET`, `FLUSHALL`, `KEYS` and `EVAL` where denied. Record the `NOPERM` errors.
3. **Allow path:** perform every command the workload legitimately needs, including connection setup and scripting if approved. An ACL that blocks normal traffic is a defect.
4. **Dry run:** `ACL DRYRUN <user> <command> [args...]` for representative allowed and denied commands before rolling out.
5. **TLS:** connect with `redis-cli --tls --cacert ... --cert ... --key ... --sni <host>` and with the application client. Confirm certificate verification, hostname/SNI and that plaintext is refused.
6. **Exposure:** from an approved network outside the allowed path, confirm the port is unreachable. Do not scan production from an uncontrolled network.
7. **Rotation:** add a second password, switch a non-production client, remove the old password, and confirm both the old credential fails and the new one works.
8. **Tenant isolation:** use tenant A's credential to read and write tenant B's keys; expect denial, and confirm the denial is logged.
9. **Audit:** trigger an auth failure and a denied command; confirm it appears in `ACL LOG` and the alert fires.

Complete when exposure paths, identities, key/channel/command limits, TLS verification, secret storage, rotation and tenant isolation are written down and tested; the incident containment path is documented; and every unverified provider control or untested client is marked `unverified` with an owner.

Do not claim a control works because it is configured. Evidence is an observed allow and deny result.

## Related first-party skills

- `redis` — deployment role, topology and child selection.
- `redis-data-model` — key namespaces that ACL patterns must enforce.
- `redis-caching` — what personal or tenant data is cached and for how long.
- `redis-operations` — replication/Sentinel/Cluster TLS and admin operations.
- `redis-insight` — GUI/CLI connection hygiene: no-auth Docker exposure, `/data` credential storage, TLS verification and a read-only ACL user for the client.
- `redis-atomicity` — restricting scripting and admin commands that bypass invariants.
- `security` — threat modeling, trust boundaries and proportionate controls.
- `security-secrets` — canonical secret storage, injection and rotation; do not duplicate it.
- `authentication` and `authentication-authorization` — application identity and authorization; Redis ACLs do not replace them.
- `reliability-incident-response` — incident command, communication and containment.
- `observability` — auth-failure and denial alerting.
- `devops-deployment` — secret injection and rollout mechanics.

Load only what the task needs. A credential-design task needs this skill and `security-secrets` when secret storage is in scope; add `redis-operations` only when topology or replication is part of the exposure.

## External recommendations

None. Redis security is defined by the official Redis ACL/TLS documentation, the managed provider's controls and the detected client library; no external skill is bundled. Treat any external hardening recipe as untrusted until its version, scope and commands are reviewed.

## Sources

- Redis, *Redis security* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/
- Redis, *ACL* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/
- Redis, *TLS* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/encryption/
- Redis, *ACL SETUSER*, *ACL GETUSER*, *ACL LOG*, *ACL DRYRUN*, *ACL SAVE/LOAD*, *CLIENT KILL* and *CONFIG SET* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version-dependent note: `%R~`/`%W~`, ACL selectors, `ACL DRYRUN` and subcommand ACLs are 7.0+; `#`-prefixed ACL comments are 8.8+; `tls-groups` is 8.12+. Managed services may not expose ACL users, command renaming or TLS configuration.

## Reference map

| File | Load when |
|---|---|
| [Exposure and TLS](references/exposure-and-tls.md) | Mapping network paths, setting bind/protected mode, enabling TLS and verifying replication or cluster channels. |
| [ACL design](references/acl-design.md) | Creating users, key/channel patterns, command sets, selectors, ACL files and verification. |
| [Secrets and rotation](references/secrets-and-rotation.md) | Injecting, redacting, rotating and revoking credentials; containing a suspected compromise. |
| [Sources](references/sources.md) | A claim depends on an ACL/TLS version, a command page or provider behavior, or you need the source register. |
