# Redis cache-aside with invalidation and stampede lock (L1-G)

A disposable Redis container exercises one shared scenario across four
first-party skills:

| Skill | What the fixture exercises |
|---|---|
| `redis` | Role of the instance is a cache, not a store: no persistence, a bounded `maxmemory`, `noeviction`, a TTL on every cached key, and a documented loss budget (everything is disposable). |
| `redis-caching` | Cache-aside fill, hit without an origin read, delete-after-commit invalidation, TTL as the staleness backstop, and a short rebuild lease. |
| `redis-atomicity` | `SET ... NX EX` as a single-command lock, exactly one winner under two contenders, compare-and-delete release (Lua) so a non-owner cannot delete the lock, and reacquire after release. |
| `backend-performance` | The request path is measured by Redis command statistics: it must not use `KEYS` or `SCAN`, which block the single command thread on a large keyspace. |

The manifest declares `redis` as its single catalog skill; the other three are
covered by the same scenario and documented here.

## Layout

```
compose.yaml   digest-pinned redis:8-alpine, no persistence, no host port,
               no host mount, no network, cap_drop ALL, no-new-privileges,
               memory/PID/CPU limits, healthcheck, fixed default project name overridden per run with -p
check.sh       starts the stack, runs the assertions, tears it down and
               asserts that no container, network or volume is left
README.md      this file
```

## Commands

From this directory, with Docker available:

```sh
sh check.sh
```

The manifest runs exactly that command. The script uses
`docker compose -p l1-redis-cache-<pid>-<epoch>` so concurrent runs cannot
share a project, and talks to the server with
`docker compose exec -T redis redis-cli` because nothing is published to the
host.

The image is present locally in this environment. On a host without it,
Docker pulls it, which is why the manifest declares `network: install-only`.

## Assertions

Every assertion prints `PASS` or `FAIL`; the script exits non-zero if any
failed. It checks:

1. The stack starts healthy; the container is non-root, read-only, has all
   capabilities dropped, `no-new-privileges`, bounded memory and PIDs, no host
   bind mount and no published port; `/data` is the only mount and is a
   container tmpfs.
2. `save` and `appendonly` are disabled, `maxmemory` is set with
   `noeviction`, and no persistence file exists.
3. A cache miss loads the origin and populates the cache with a bounded TTL;
   a hit does not consult the origin; after an origin update plus
   invalidation the next read is the new value with a bounded TTL.
4. Two contenders race on `SET lock NX EX`; exactly one wins; a non-owner's
   compare-and-delete release is refused and leaves the lock; the owner
   releases it and it can be reacquired.
5. The Query Engine index (`FT.CREATE`/`FT.SEARCH`) answers a TAG query and a
   TAG plus NUMERIC query; a hostile TAG value (`acme|evil`) returns every
   tenant when interpolated raw (control) and no document when escaped.
6. After `CONFIG RESETSTAT`, the simulated request path (cache read, lock
   acquire/release, index query) records no `KEYS` or `SCAN`, and does record
   `FT.SEARCH`.
7. `docker compose down -v` removes the container, network and volume, and the
   labels are queried afterwards to prove nothing leaked.

## Limits

- It is a simulated request path in shell, not an application: there is no
  client library, connection pool, timeout or retry policy.
- The lock is a best-effort lease. The fixture proves single-command
  acquisition and owner-only release, not fencing at the protected resource;
  a process pause longer than the lease can still produce two workers
  (`redis-atomicity` says so explicitly).
- The origin is a shell variable, so "commit then invalidate" ordering is
  implemented, not observed from outside.
- The TTL bound is checked on specific keys, not over the whole keyspace.
- `KEYS`/`SCAN` absence is checked with `INFO commandstats` for one request
  path; it is not a static analysis of a codebase.
- The Query Engine is loaded by the image entrypoint; the fixture does not
  test index tuning, vector search or aggregations.
- Single-node Redis only: no Sentinel, Cluster, replica, failover, eviction
  pressure or persistence/restore behaviour is exercised.
- Docker access means the run is `docker-shared`; the container is isolated,
  but the Docker daemon is not.
