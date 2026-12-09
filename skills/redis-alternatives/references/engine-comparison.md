# Engine comparison: Valkey, Dragonfly, KeyDB, Garnet

## When to load this reference

Load when you must choose between Redis-protocol engines, defend a choice, or explain why one is disqualified. It records licence, maintenance and deployment model. It does not prove that a specific application will work; use [compatibility boundaries](compatibility-boundaries.md) for that.

## Verified snapshot (checked 2026-12-09)

Versions are a snapshot and drift. Always discover the installed version first; never quote these as what the project runs.

| Engine | Latest verified | Released | Licence | Maintenance signal | Model |
|---|---|---|---|---|---|
| Valkey | 9.2.2 | 2026-12-09 | BSD-3-Clause | Active; 9.2 maintenance to 2029, security to 2031 | Fork of Redis OSS (7.2-era), primarily single-threaded command execution |
| Dragonfly | v2.1 | 2026-11-04 | DSAL (source-available) from v2.1; BSL-1.1 before | Active, commercial-backed | Multi-threaded, Redis and Memcached APIs |
| KeyDB | 6.3.4 | 2023-10-30 | BSD-3-Clause | Stalled; no release since 2023 | Multi-threaded Redis fork, active replication, FLASH/RocksDB |
| Garnet | 2.2.15 | 2026-12-08 | MIT | Active, Microsoft Research | Redis-protocol compatible, .NET, own storage |
| Redis (reference) | 8.12.2 | 2026-12-08 | RSALv2 / SSPLv1 / AGPLv3 | Active, commercial-backed | The reference implementation |

Redis 8.12.2 is the current Open Source release. Redis 8 made Search, JSON, time series, probabilistic structures and vector sets integral parts of the server; earlier lines split them into modules. Valkey and the other forks descend from different points and do not inherit that packaging.

## How to read the table

- **Licence is not a synonym for open source.** Dragonfly's DSAL is source-available: code may be used and modified, but offering it as a database product is restricted and production use is capped by vCPU count. Valkey, KeyDB and Garnet are OSI-approved licences; Redis is tri-licensed and AGPLv3 carries network-copyleft obligations. This is a legal question for the project.
- **"Active" means releases and security response, not feature parity.** A project can be active and still lack a module your application needs.
- **A fork's parent version matters.** Features added to Redis after the fork point are absent unless separately backported or implemented.
- **Managed availability is separate.** An engine may be excellent self-hosted and unavailable from your cloud provider, or available only through a managed product with different limits.

## Selection guidance

| Situation | Reasonable starting point | Why |
|---|---|---|
| Need a permissively licensed drop-in for core Redis use | Valkey | BSD-3, active, protocol-compatible lineage; verify modules separately |
| Need maximum throughput per node and accept a source-available licence | Dragonfly | Multi-threaded; read the DSAL limits before deploying |
| Existing KeyDB deployment | Plan an exit | No release since 2023; security exposure grows |
| .NET shop wanting an MIT-licensed Redis-protocol server | Garnet | MIT and active; verify every command and module used |
| Need Redis 8 Search/JSON/time-series as one integrated product | Redis | Those features are in core; licence obligations apply |
| Need Search/JSON on a fork | Valkey with the relevant modules, or evaluate per feature | Modules are separate and versioned |

## What this reference does not decide

- It does not certify command or module parity. That requires running the workload.
- It does not resolve licence obligations. Record the exact licence file and involve the project owner.
- It does not rank performance. Vendor benchmarks are not evidence for your dataset; measure it.

## Sources

See [sources](sources.md) for the release, licence and repository URLs behind this table.
