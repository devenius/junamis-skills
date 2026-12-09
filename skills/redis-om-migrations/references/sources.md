# Migration sources and version notes

## When to load this reference

Load when a migration claim depends on a CLI flag, a method name, a server command or a version that changed.

## Verified facts (checked 2026-12-09)

| Fact | Value checked | Source |
|---|---|---|
| Redis Open Source | 8.12.2, 2026-12-08; Query Engine in core | GitHub releases |
| Python OM | 1.2.0, 2026-10-01; has `om migrate` and `om migrate-data` | PyPI, docs |
| Python migration concepts | Index schema snapshots, drop/create, data transforms, status, dry-run, dependencies | redis-om-python migrations docs |
| .NET OM | 1.3.0; `IsIndexCurrent`; `CreateIndex`; limited migration support | NuGet, repo README |
| Node OM | 0.4.7; `repository.createIndex()` | npm, repo |
| Spring OM | 2.0.10; index management through Spring Data bootstrap | Maven Central, docs |
| Drop semantics | `FT.DROPINDEX` keeps documents; `DD` deletes them | Redis Search docs |
| Aliases | `FT.ALIASADD`, `FT.ALIASUPDATE`, `FT.ALIASDEL` | Redis Search docs |

## Version gates

| Version | Behavior | Guard |
|---|---|---|
| Redis < 8 | Search may be a module | Confirm the Query Engine |
| Python OM 1.x | Migration CLI | Read `--help` for the installed version |
| .NET OM 1.3 | Index currency only | Plan application-level backfills |
| Node OM 0.4.x | Schema compare on old client | Test before relying on it |
| Spring OM 2.0.x | Bootstrap index creation | Guard in production |

## Discovery commands

```bash
redis-cli FT._LIST
redis-cli FT.INFO <index>
redis-cli FT.ALIASLIST 2>/dev/null || true
python -m om --help
python -m om migrate --help
python -m om migrate-data --help
dotnet list package | grep -i -E 'Redis.OM|StackExchange'
```

## Claims to avoid

- "Dropping the index loses the data." Only `DD` deletes documents.
- "The migration is reversible." Prove it per change.
- "The backfill is safe to rerun." Only if it is idempotent.
- "Writers can keep running." Only with dual-write or version checks.
- "IsIndexCurrent true means queries are correct." It means the schema matches, not that data is valid.
- "The OM migration tool handles data too." Only Python's data CLI does, and it still needs review.

## Sources

- Redis OM Python migrations documentation — https://redis.github.io/redis-om-python/migrations/
- Redis OM Python 1.2.0 on PyPI — https://pypi.org/project/redis-om/1.2.0/
- Redis OM .NET repository and README — https://github.com/redis/redis-om-dotnet
- Redis OM Node repository — https://github.com/redis/redis-om-node
- Redis OM Spring documentation — https://redis.github.io/redis-om-spring/
- Redis Query Engine index commands — https://redis.io/docs/latest/develop/ai/search-and-query/
- Redis 8.12.2 release — https://github.com/redis/redis/releases/tag/8.12.2

All sources accessed 2026-12-09.
