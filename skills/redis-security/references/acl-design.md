# ACL design

## When to load this reference

Load when creating or reviewing Redis ACL users, choosing key/channel patterns and command sets, migrating from `requirepass`, disabling the default user, writing an ACL file, or verifying that a workload is denied the keys and commands it must not use.

## ACL model

An ACL user has an on/off flag, passwords (SHA-256 hashes), key patterns with optional read/write permissions, channel patterns, allowed commands/categories and optional selectors. Rules are evaluated left to right. `ACL SETUSER` on an existing user applies rules incrementally; `reset` returns it to the new-user state.

The default user starts as `on nopass ~* &* +@all`, so every connection is authenticated as `default` with full access. A new named user starts `off` with no passwords, commands or keys, and since Redis 7.0 `resetchannels`. Inspect the effective user instead of assuming.

## Command syntax

```text
ACL SETUSER web on >PASSWORD ~cache:* +@read +@write -@dangerous
ACL GETUSER web
ACL LIST
ACL WHOAMI
ACL CAT
ACL CAT read
ACL DELUSER web
```

Useful rules:

| Rule | Effect |
|---|---|
| `on` / `off` | Allow or block new authentication; `off` does not terminate existing connections. |
| `>password` / `<password` | Add or remove a plaintext password; multiple passwords allow rotation. |
| `#hash` / `!hash` | Add or remove a SHA-256 hash; `ACL SAVE` writes hashes. |
| `nopass` / `resetpass` | Allow any password (dangerous) / remove all passwords. |
| `~pattern` | Allow keys matching the glob; `~*` is all keys. |
| `%R~`, `%W~`, `%RW~` | Read, write or read-write key permission (7.0+). |
| `resetkeys` / `allkeys` | Clear patterns / allow all. |
| `&pattern` / `allchannels` / `resetchannels` | Allow, allow all or clear channel patterns. |
| `+command` / `-command` | Allow or deny a command; `+command|subcommand` targets a subcommand. |
| `+@category` / `-@category` | Allow or deny a category. |
| `(rule list)` / `clearselectors` | Add a selector / remove all selectors (7.0+). |
| `reset` | Return to the restrictive new-user state. |

`ACL GENPASS` generates 256-bit passwords; prefer it to human-chosen secrets.

## Key permissions

`~cache:*` allows commands that name keys matching the pattern. `%R~catalog:*` allows only read operations on catalog keys; `%W~jobs:*` allows only writes. A command may need both permissions; `LPOP` reads a value and modifies the list.

```text
ACL SETUSER analytics on >PASSWORD %R~analytics:* +@read -@dangerous
ACL SETUSER web on >PASSWORD ~cache:* %R~catalog:* +@read +@write -@dangerous
```

Selectors give one user different permissions per namespace:

```text
ACL SETUSER mixed on >PASSWORD +@all ~app1:* (+@read ~app2:*)
```

The root rules allow full access to `app1:*`; the selector allows only reads on `app2:*`. Selectors cannot be edited in place; use `clearselectors`.

**Critical limitation:** key patterns restrict only commands that name keys. `FLUSHALL`, `FLUSHDB` and `SWAPDB` take no key arguments and are governed only by command rules. A user with `~tenant1:* +@all` can still flush every database; deny those commands explicitly.

## Channel permissions

`&notifications:*` allows matching channels for `PUBLISH`/`SUBSCRIBE`; `PSUBSCRIBE` requires a literal match between its pattern and the allowed patterns. Since Redis 7.0 new users default to `resetchannels`; `acl-pubsub-default` can restore `allchannels`. A cache user rarely needs Pub/Sub; deny it unless used.

## Command categories and subcommands

`ACL CAT` lists categories and `ACL CAT <name>` lists their commands: `read`, `write`, `keyspace`, `string`, `hash`, `list`, `set`, `sortedset`, `stream`, `pubsub`, `transaction`, `scripting`, `admin`, `dangerous`, `fast`, `slow`, `blocking`, `connection` and module categories.

`+@all` includes future module commands; every other category excludes modules, so `+@all -@dangerous` is unpredictable on a module-heavy server. Prefer an explicit allowlist. Subcommands can be allowed or blocked since 7.0:

```text
ACL SETUSER web ... -@dangerous +client|setinfo +client|setname
```

The legacy `+command|first-arg` form is deprecated. Do not build a security boundary on it.

## Workload recipes

Adapt key names and commands to the application; these are starting points, not copy-paste policies.

**Web cache writer:** `~cache:* %R~catalog:* +@read +@write -@dangerous -flushall -flushdb -swapdb -config -acl -eval -evalsha -fcall +client|setinfo +client|setname`.

**Read-only analytics:** `%R~analytics:* +@read -@dangerous -eval -evalsha -fcall +client|setinfo`.

**Queue worker:** `~jobs:* +xadd +xreadgroup +xack +xautoclaim +xpending +xclaim +xgroup +eval +evalsha +del +expire +client|setinfo`. Scope `jobs:*` so the worker cannot touch cache, sessions or locks. If it uses Functions, allow only the specific `FCALL` names and deny raw `EVAL` if possible.

**Sentinel and replica**

```text
ACL SETUSER sentinel-user on >PASSWORD resetchannels &__sentinel__:hello \
  +multi +slaveof +ping +exec +subscribe +config|rewrite +role +publish \
  +info +client|setname +client|kill +script|kill
ACL SETUSER replica-user on >PASSWORD +psync +replconf +ping
```

**Break-glass admin:** separate user, bastion-only, MFA at the network layer, audited. `+@all` is acceptable only here; never for an application.

## Default user and `requirepass`

`requirepass` sets a password for the default user and still authenticates as `default`. It is a single shared secret; use named users for attribution and least privilege.

To migrate: create named users and update clients to `AUTH <user> <password>`; verify with `ACL WHOAMI`/`ACL GETUSER`; run `ACL SETUSER default off`; then `CLIENT KILL USER default` if existing sessions must end. New connections then start unauthenticated until `AUTH` or `HELLO ... AUTH`.

## ACL file and persistence

Users can live in `redis.conf` or an external ACL file, not both.

```text
aclfile /etc/redis/users.acl
```

```text
ACL SAVE
ACL LOAD
```

`ACL SAVE` writes users (and password hashes) to the configured `aclfile`; `ACL LOAD` reloads it, keeping the old config if any user is invalid. `CONFIG REWRITE` does not save ACLs. Redis 8.8+ allows `#` comments, which are stripped on load and not persisted. Keep the file in version control and restrict permissions.

## Verification

```text
ACL WHOAMI
ACL GETUSER app:web
ACL DRYRUN app:web GET cache:42
ACL DRYRUN app:web SET session:42 value
ACL DRYRUN app:web FLUSHALL
ACL LOG 20
ACL LOG RESET
```

- `ACL DRYRUN` tests a command without executing it; the cheapest pre-deployment check.
- Positive test: every command the workload needs succeeds. Negative test: a read outside the pattern, a write to another namespace, a denied command and `FLUSHALL` all return `NOPERM`.
- `ACL LOG` records denied commands and auth failures with user, reason (`auth`, `command`, `key`, `channel`), context, object and client info; `acllog-max-len` bounds it.
- `ACL GETUSER` returns password hashes, not plaintext. Check before pasting output into an issue.

## Managed services

Some managed services expose ACL users and rules; others expose only a token or IAM auth and no key patterns. Fall back to separate instances, network segmentation, scoped tokens, proxy allowlists and provider audit logs. Do not assume `ACL SETUSER` or `ACL LOG` works; probe and read the provider docs.

## Failure patterns

| Failure | Symptom | Recovery |
|---|---|---|
| New user has no permissions | All commands `NOPERM` | `ACL GETUSER`; add required rules and retest the allow path. |
| `+@all` for an app | App can flush or reconfigure | Replace with an allowlist; deny keyless destructive commands. |
| Key pattern only | `FLUSHALL` still allowed | Explicitly deny `FLUSHALL`, `FLUSHDB`, `SWAPDB`. |
| Shared default user | No attribution; rotation breaks all clients | Create named users, migrate, disable `default`. |
| `off` expected to disconnect | Old connection keeps working | `CLIENT KILL USER <name>` after disabling. |
| ACL changes not saved | They vanish after restart | Use the ACL file and `ACL SAVE`, or persist config deliberately. |
| Over-broad channel pattern | Another tenant's events are readable | Scope `&` patterns; `resetchannels` by default. |

## Sources

- Redis, *ACL* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/
- Redis, *ACL SETUSER*, *ACL GETUSER*, *ACL DRYRUN*, *ACL LOG*, *ACL SAVE*, *ACL LOAD*, *ACL CAT*, *ACL GENPASS* and *CLIENT KILL* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis, *Redis security* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/
- Redis, *High availability with Redis Sentinel — ACL rules for Sentinel and replicas* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: `%R~`/`%W~`, selectors, `ACL DRYRUN` and subcommand rules are 7.0+; new-user `resetchannels` default is 7.0+; ACL file comments are 8.8+. Managed services may expose a different subset.
