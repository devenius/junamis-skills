# Sources and version register

## When to load this reference

Load when a security claim depends on an ACL/TLS feature, a Redis version, a command page or a managed-provider control, or when you need the source register for a review or incident report.

## Version gates used by this skill

| Capability | Minimum version | Consequence if absent |
|---|---|---|
| ACL users, `AUTH <user> <pass>`, key patterns | 6.0 | Only `requirepass`; no per-workload identity. |
| Pub/Sub channel ACLs, `XAUTOCLAIM` | 6.2 | Channels cannot be scoped per user. |
| `%R~`/`%W~` key permissions, ACL selectors, `ACL DRYRUN`, subcommand rules | 7.0 | Coarser key/command control; no dry run. |
| ACL file `#` comments | 8.8 | Comments stripped; keep the register outside the file. |
| `tls-groups` | 8.12 | Use the OpenSSL default group list. |
| `ACL LOAD`/`ACL SAVE` | 6.0 | Users must live in `redis.conf`; `CONFIG REWRITE` only. |

Redis 8.12.1 was the latest stable release on 2026-12-04. The installed server may be older, and a managed service may expose a different subset.

## Discovery commands

```text
INFO server
ACL LIST
ACL WHOAMI
ACL GETUSER <user>
ACL CAT
ACL LOG 20
CONFIG GET bind
CONFIG GET protected-mode
CONFIG GET port
CONFIG GET tls-port
CONFIG GET tls-auth-clients
CONFIG GET tls-replication
CONFIG GET tls-cluster
```

`CONFIG GET` may be disabled. `ACL LIST` shows the effective rules, including defaults, and is more useful than reading the config file alone. `ACL GETUSER` shows hashes, commands, keys, channels and selectors.

## Claims that need a version or provider check

| Claim | Check before saying it |
|---|---|
| "The instance is private" | Observed route/firewall, not only `bind`; verify from outside the allowed network. |
| "TLS is enforced" | `port 0`, `tls-port`, client verification, CA and hostname/SNI. |
| "The user is read-only" | `ACL GETUSER` and `ACL DRYRUN` for a write and for `FLUSHALL`. |
| "The default user is disabled" | `ACL LIST` shows `default off`; existing sessions were killed if required. |
| "Key patterns isolate tenants" | Keyless commands (`FLUSHALL`, `FLUSHDB`, `SWAPDB`) are separately denied. |
| "The ACL file is authoritative" | `aclfile` is configured; `ACL SAVE`/`ACL LOAD` work; config users are not mixed in. |
| "Rotation is zero downtime" | Overlap tested with the real client; old and new credentials both work during the window. |
| "The managed service supports ACLs" | Provider docs and a live `ACL WHOAMI`/`ACL GETUSER`. |

## Evidence standard

For a security review or incident, record:

1. the exposure path and how it was tested from outside;
2. the identity, `ACL GETUSER` output and the allowed/denied command matrix;
3. the TLS configuration and the observed certificate chain/hostname;
4. the secret source, rotation window and confirmation that the old credential fails;
5. the tenant-isolation test and the denial evidence;
6. what was not tested and the residual risk owner.

A screenshot of a config file is not evidence that a control is enforced. An observed allow and deny is.

## Sources

| Source | URL | Supports | Checked |
|---|---|---|---|
| Redis, *Redis security* | https://redis.io/docs/latest/operate/oss_and_stack/management/security/ | Trusted-network model, bind, protected mode, `requirepass`, TLS, command restriction | 2026-12-07 |
| Redis, *ACL* | https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/ | Users, rules, key/channel patterns, categories, selectors, ACL file, Sentinel/replica rules | 2026-12-07 |
| Redis, *TLS* | https://redis.io/docs/latest/operate/oss_and_stack/management/security/encryption/ | `tls-port`, certificates, mTLS, replication, cluster, Sentinel, `tls-groups` | 2026-12-07 |
| Redis, *ACL SETUSER*, *ACL GETUSER*, *ACL LOG*, *ACL DRYRUN*, *ACL SAVE/LOAD*, *CLIENT KILL* and *CONFIG SET* | https://redis.io/docs/latest/commands/ | Exact syntax, return values, `since` gates | 2026-12-07 |
| Redis, *High availability with Redis Sentinel* | https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ | Sentinel ACL requirements and TLS behavior | 2026-12-07 |
| Redis releases, 8.12.1 | https://github.com/redis/redis/releases/tag/8.12.1 | Latest stable, release date 2026-12-04, TLS fix | 2026-12-07 |

Version note: documentation is a living target and may describe a newer release than the installed server. The command's `since` value, a live `ACL GETUSER` and the provider's security documentation take precedence.
