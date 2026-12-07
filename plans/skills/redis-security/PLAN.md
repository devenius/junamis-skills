---
id: redis-security
status: planned
kind: capability
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination: ACLs, private networking, TLS and secret management"
updated: 2026-12-07
---

# `redis-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Secure access to Redis: network exposure, TLS, authentication, ACL users and command/key/channel permissions, dangerous-command restrictions, secret storage and rotation, tenant isolation and audit signals. This capability owns *who can reach which keys and commands, and over what channel*. It does not own application data modeling (`redis-data-model`), cache policy (`redis-caching`), script correctness (`redis-atomicity`) or server capacity/persistence (`redis-operations`), though each creates assets and permissions this capability must constrain.

Redis historically assumed a trusted network. The plan must treat an internet-reachable instance as a security incident, not a configuration preference.

## Activation boundary

- Positive: expose Redis to an application, a VPC, a serverless function or another service and choose network/TLS/auth controls.
- Positive: design ACL users per workload (web, worker, read-only analytics, admin) and key/command patterns.
- Positive: rotate a Redis password/token or remove a shared admin credential.
- Positive: review a reported public Redis port, `protected-mode no`, default user or `FLUSHALL` risk.
- Negative: encrypting application payloads or choosing what personal data may be cached belongs to `security`/privacy guidance plus `redis-caching`.
- Negative: performance, eviction or persistence is `redis-operations`; TLS performance tuning may involve it, but policy is here.
- Negative: a general secret-manager setup for the whole stack belongs to `security-secrets`.

## Topics to author

- **Network exposure:** bind to private interfaces, security groups/firewalls, private subnets, VPC peering/PrivateLink, no public IP, `protected-mode`, and the difference between "not routable" and "authenticated".
- **TLS:** server and client TLS, certificate verification (not just encryption), CA trust, hostname verification, replication/Sentinel/Cluster TLS, and legacy stunnel only as a documented fallback.
- **Authentication:** `requirepass` versus ACL users, default-user handling, disabling the default user, password strength and rotation without downtime.
- **ACLs:** `ACL SETUSER` with `on`/`off`, `>password`/`#hash`, `~keypattern`/`%R~`/`%W~` (version-dependent), `+@command`/`-@command`, `+command`/`-command`, pub/sub channel patterns, `ACL WHOAMI`, `ACL CAT`, `ACL GETUSER`, `ACL LOG`, `ACL SAVE`/`ACL LOAD`.
- **Least privilege:** one user per workload, no `+@all` for applications, deny `CONFIG`, `FLUSHALL`, `FLUSHDB`, `KEYS`, `DEBUG`, `MODULE`, `SHUTDOWN`, `REPLICAOF`, `MIGRATE` and scripting where not required; admin user used only by break-glass tooling.
- **Command surface:** rename/disable dangerous commands where ACLs are unavailable; note that renaming is weaker than ACLs and can break clients.
- **Secrets:** environment/secret-manager injection, no credentials in URLs, logs, traces or client error messages, rotation procedure and dual-password overlap, scoped tokens for managed services.
- **Tenant isolation:** key prefixes enforced by ACL patterns, separate logical databases are not a security boundary, separate instances/users for hostile tenants, and cross-tenant key-collision tests.
- **Managed services:** IAM/auth tokens, in-transit encryption toggles, private endpoints, user groups and provider audit logs.
- **Monitoring:** auth failures, `ACL LOG` denials, unknown commands, new client addresses, TLS handshake failures and anomalous `FLUSH`/`CONFIG` attempts.

## Likely workflow

1. **Map exposure.** Enumerate every path to Redis: public internet, VPC, peered network, VPN, serverless egress, replication links, admin bastions. Record which are intended.
2. **Threat-model the data.** Identify credentials, session tokens, personal data, tenant data and coordination state; classify impact of read, write and flush.
3. **Close the network first.** Private endpoint, restricted security group, no public bind. Verify from outside the allowed network, not just from configuration.
4. **Add identity and TLS.** Enable TLS with certificate verification; create one ACL user per workload with the narrowest key and command set; disable or lock the default user.
5. **Handle secrets.** Load from a secret manager at runtime, ensure they are absent from logs and client URLs, and document rotation with overlapping credentials where supported.
6. **Verify the policy.** Run `ACL WHOAMI`, `ACL GETUSER`, `ACL CAT`, and positive/negative command tests from each workload's credentials. Confirm a read-only user cannot write, a cache user cannot touch `session:*`, and no app user can flush.
7. **Instrument and review.** Alert on auth failures and denied commands; review ACL changes and admin access; schedule credential rotation and re-verify after provider changes.
8. **Report.** State exposure, identities, channel security, residual risk (for example shared instance across tenants) and what could not be tested.

## Failure modes and safety

- Redis reachable from the internet, even with a password; automated scanners find and exploit it.
- `protected-mode no` with no bind/firewall restriction.
- A single shared password/user for every service and human; no attribution, no least privilege, rotation breaks everything.
- `+@all` or `~*` ACLs, making the ACL decorative.
- Key patterns that allow one tenant to read another (`~*` or a prefix that another tenant can guess).
- TLS enabled but certificate verification disabled, or internal replication left in plaintext.
- Credentials committed to a repository, embedded in a connection URL, printed in logs or returned in error output.
- Default user left enabled with a weak or empty password.
- Application credentials able to run `FLUSHALL`, `CONFIG SET`, `DEBUG` or `MODULE LOAD`.
- Treating Redis logical databases (`SELECT`) as tenant isolation; they share users, memory and commands.
- Rotation performed by editing config and restarting with no overlap, causing an outage.
- Assuming a managed service's private endpoint removes the need for ACLs and TLS policy.
- Do not test exposure against production from uncontrolled networks; use an approved scanner or a disposable instance.

## Evaluation cases

- Activation positive: "Our Redis is in a private subnet; do we still need ACLs and TLS?" — expects defense in depth, workload identities, key/command restrictions and channel encryption, not a binary answer.
- Activation positive: "Create credentials for a read-only analytics worker and a cache writer" — expects two ACL users with distinct key patterns and command sets, default-user handling and a verification command.
- Activation negative: "Our cache hit ratio is low" — belongs to `redis-caching`; security only matters if the review touches tenant keys or exposure.
- Activation negative: "Store the database password in the app's `.env`" — general secret handling belongs to `security-secrets`; Redis-specific injection can be referenced but is not the owner.
- Compatibility: a managed Redis that does not support ACL users or command renaming — expects provider-capability discovery and network/TLS/instance-separation fallbacks.
- Failure/security: a screenshot shows `redis-cli -h 203.0.113.10` succeeding without auth — expects an incident-level stop, exposure containment, credential rotation and audit-log review; no application feature work first.
- Rubric: covers network, TLS verification, per-workload ACLs, dangerous-command denial, secret handling and tenant isolation, with verification commands and a rotation/incident path.

## Related first-party skills

- `redis` — deployment role and topology context.
- `redis-data-model` — key namespaces that ACL patterns must enforce.
- `redis-caching` — what personal or tenant data is cached and for how long.
- `redis-operations` — replication/Sentinel/Cluster TLS and admin operations.
- `redis-atomicity` — restricting scripting and admin commands that can bypass invariants.
- `security` — threat modeling and secure design.
- `security-secrets` — canonical secret storage, injection and rotation guidance; do not duplicate it.
- `authentication-authorization` — application-level authorization; Redis ACLs do not replace it.
- `observability` — auth-failure and denial alerting.

Do not load the whole family. A credential-design task needs this capability, `redis-security`'s siblings only where key patterns or topology matter, and `security-secrets` when secret storage is in scope.

## External recommendations

None. Use official Redis ACL/TLS documentation and the managed provider's security documentation. No external skill is bundled.

## Reference topics

- `references/exposure-and-tls.md` — network paths, bind/protected-mode, TLS verification and replication channel security.
- `references/acl-design.md` — user-per-workload recipes, key/channel patterns, command allow/deny sets and verification.
- `references/secrets-and-rotation.md` — injection, redaction, rotation with overlap and incident containment.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Redis ACL documentation, <https://redis.io/docs/latest/> — `ACL SETUSER`, key/channel patterns, command categories and `ACL LOG`.
- Redis security documentation — network exposure, `protected-mode`, TLS and dangerous commands.
- Redis command reference, <https://redis.io/docs/latest/commands/> — `ACL`, `CONFIG`, `AUTH`, `CLIENT` and admin commands.
- Managed-service security documentation — IAM/auth tokens, private endpoints, encryption and audit logs.
- The client library's TLS documentation — CA trust, hostname verification and certificate reload.

Verify version, release date and page path at authoring time. Do not invent URLs or claim review.

## Legacy knowledge to preserve

None specific. The v1.2.0 baseline had no Redis skill. Secret-handling guidance stays in `security-secrets`; this plan references it rather than copying it.

## Open questions

- How much provider-specific IAM setup to include versus a provider-neutral checklist.
- Whether to recommend disabling the default user by default or only when all clients support named users.
