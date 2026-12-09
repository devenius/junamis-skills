# Sources and version register

## When to load this reference

Load when a claim depends on an engine version, a module, a licence or a release date, or when you need the URL behind a statement in the skill or its references.

All sources were checked on **2026-12-09** unless a row says otherwise. Versions are a snapshot and drift; the installed release always wins.

## Primary sources (verified in this pass)

| Source | URL | Version / fact supported | Checked |
|---|---|---|---|
| Valkey, *Releases and versioning* | https://valkey.io/topics/releases/ | 9.2 line; 3-year maintenance plus 5-year security support; fork lineage and RDB versioning contracts | 2026-12-09 |
| Valkey latest release (GitHub API) | https://api.github.com/repos/valkey-io/valkey/releases/latest | 9.2.2 published 2026-12-09; security fixes in the 9.2 line | 2026-12-09 |
| Valkey, *Valkey JSON* | https://valkey.io/topics/valkey-json | JSON is a separate official module, for Valkey 8.0+; command and ACL surface | 2026-12-09 |
| Valkey Search, *COMPATIBILITY.md* | https://github.com/valkey-io/valkey-search/blob/main/COMPATIBILITY.md | Compatibility targets: 1.3 to Redis 8, 1.2 to RediSearch 2; index persistence is not interchangeable; stricter ACL keyspace enforcement | 2026-12-09 |
| Dragonfly latest release (GitHub API) | https://api.github.com/repos/dragonflydb/dragonfly/releases/latest | v2.1 published 2026-11-04; licence change to DSAL; search and AOF changes | 2026-12-09 |
| Dragonfly, *License* | https://www.dragonflydb.io/docs/about/license | DSAL from v2.1, source-available not open source; production free up to 100 aggregate vCPUs; BSL-1.1 before | 2026-12-09 |
| KeyDB latest release (GitHub API) | https://api.github.com/repos/Snapchat/KeyDB/releases/latest | 6.3.4 published 2023-10-30 | 2026-12-09 |
| KeyDB repository | https://github.com/Snapchat/KeyDB | BSD-3-Clause licence metadata; no release since 2023 | 2026-12-09 |
| Garnet latest release (GitHub API) | https://api.github.com/repos/microsoft/garnet/releases/latest | v2.2.15 published 2026-12-08 | 2026-12-09 |
| Garnet repository | https://github.com/microsoft/garnet | MIT licence; Redis-protocol compatible .NET server | 2026-12-09 |
| Redis latest release (GitHub API) | https://api.github.com/repos/redis/redis/releases/latest | 8.12.2 published 2026-12-08 | 2026-12-09 |
| Redis, *Licenses* | https://redis.io/legal/licenses | Redis 8+ tri-licensed RSALv2 / SSPLv1 / AGPLv3; earlier lines differ | 2026-12-09 |
| Redis 8.0 release notes | https://github.com/redis/redis/releases/tag/8.0.0 | Search, JSON, time series, probabilistic structures and vector sets as core from Redis 8 | 2026-12-09 |
| Redis, *Modules lifecycle* | https://redis.io/docs/latest/operate/oss_and_stack/stack-with-enterprise/modules-lifecycle/ | Module versions lock-step with the server from Redis 8 | 2026-12-09 |

## Secondary sources (cross-check before teaching as fact)

These informed the compatibility and persistence discussion in the R1 research pass. They are analyses, not upstream statements; re-test against the exact engine and module versions.

| Source | URL | Used for |
|---|---|---|
| Layerbase, *Redis vs Valkey* | https://cloud.layerbase.com/blog/redis-vs-valkey | RDB format interchange between Redis 7.4+ and Valkey |
| Ajay K, *Redis vs Valkey 2026* | https://www.ajayk.sh/blog/redis-vs-valkey-2026 | RDB format interchange; migration observations |
| KiviDB, *Redis alternatives* | https://kividb.io/redis-alternatives | Module-gap statements for forks |
| JusDB, *Migrate Redis Stack to Valkey* | https://www.jusdb.com/blog/migrate-redis-stack-to-valkey-bundle | Migration experience with module bundles |

## Claims that need a version or provider check

| Claim | Check before saying it |
|---|---|
| "The fork supports this module" | `MODULE LIST` on the installed candidate plus the module's own compatibility document |
| "This RDB restores" | Restore a production-shaped snapshot into the exact candidate version and compare key counts by type |
| "The licence is open source" | Read the licence file for the exact version; DSAL and SSPL are not OSI-approved |
| "Performance is equal or better" | Measure the real workload; vendor benchmarks are not evidence |
| "The engine is maintained" | Check the release feed and security policy, not stars or commit metadata |

## Version note

Release metadata changes daily: Valkey 9.2.2 was published on the check date and could be superseded immediately. Repository `pushed_at` timestamps are not release evidence. Quote a version with its date and source, and prefer a live probe of the deployed server.
