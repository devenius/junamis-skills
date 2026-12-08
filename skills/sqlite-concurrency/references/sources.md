# SQLite concurrency sources

## When to load this reference

Load when recording evidence for a locking or durability review, checking whether a WAL or `synchronous` claim is documented, or writing the source section of a report.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLite home page](https://sqlite.org/) | Current release | 3.55.0, released 2026-12-07 | 2026-12-08 |
| [SQLite release history](https://sqlite.org/changes.html) | Feature floors and fixes | Prior stable 3.54.1 (2026-10-16) | 2026-12-08 |
| [Write-Ahead Logging](https://sqlite.org/wal.html) | WAL mechanics, checkpoint modes, persistence, network limits, `SQLITE_BUSY` in WAL, WAL-reset bug | Page updated 2026-08-25 | 2026-12-08 |
| [Transaction](https://sqlite.org/lang_transaction.html) | Read versus write transactions, `DEFERRED`/`IMMEDIATE`/`EXCLUSIVE`, `SQLITE_BUSY` on upgrade and `COMMIT`, savepoints | Page updated 2026-02-18 | 2026-12-08 |
| [Appropriate Uses For SQLite](https://sqlite.org/whentouse.html) | Single-writer limit, high-concurrency alternative, network caveat | Page updated 2025-05-31 | 2026-12-08 |

## Version statements used in this skill

- **Latest release checked: 3.55.0 (2026-12-07).** Confirm the installed library with `sqlite_version()`.
- **WAL exists since 3.7.0 (2010-07-21).**
- **The WAL-reset corruption bug existed from 3.7.0 through 3.51.2 and was fixed in 3.51.3 (2026-03-13).** It requires two or more connections writing or checkpointing at the same instant; upgrading is still recommended.
- **Read-only WAL databases can be opened since 3.22.0 (2018-01-22)** under the conditions documented upstream (existing `-shm`/`-wal`, writable directory, or `immutable`).
- **WAL requires shared memory and therefore a single host.** It does not work over network filesystems.
- **`synchronous=NORMAL` under WAL trades durability for speed**: recent commits may be lost on power loss, but the database should not be corrupted.
- **The default journal mode is `DELETE`**, and only WAL persists across reopen.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "WAL is active" | `PRAGMA journal_mode` returns `wal` |
| "The busy timeout is set" | `PRAGMA busy_timeout` on the same connection |
| "No lock errors under load" | A concurrent harness with the real driver and file |
| "The durability guarantee holds" | A crash/power-loss test, or an explicit statement that it is documented but unverified |
| "The WAL is bounded" | A measured WAL size over a representative workload with a checkpoint policy |
| "The filesystem supports locking" | A two-process lock test on that mount |

## How to use sources

1. Cite the exact page and version, not "the SQLite docs".
2. Record the access date.
3. Separate documented, observed and assumed facts.
4. Prefer the installed version's behavior over the current documentation when they differ.
5. Never report a benchmark, lock test or crash test that was not run.
