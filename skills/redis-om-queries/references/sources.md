# Query sources and version notes

## When to load this reference

Load when a query claim depends on an operator name, a client reply shape, a vector option or a version that changed.

## Verified facts (checked 2026-12-09)

| Fact | Value checked | Source |
|---|---|---|
| Redis Open Source | 8.12.2, 2026-12-08; Query Engine in core | GitHub releases |
| Query capabilities | Hash/JSON indexes, TEXT/TAG/NUMERIC/GEO/VECTOR, aggregation, KNN | Redis Search docs |
| Python OM | 1.2.0; Django-like expressions; redis-py 8.1 map replies supported, 8.0.0 excluded | PyPI, release notes |
| Python OM dependency | redisvl >= 0.27.0 for vector helpers | PyPI metadata |
| .NET OM | 1.3.0; LINQ, aggregation API, `Raw(...)`; RESP3 map parsing fixed | NuGet, releases |
| Spring OM | 2.0.10; repositories, `EntityStream`, vector annotations | Maven Central, docs |
| Node OM | 0.4.7; fluent `.where().equals()`, `.return.page()` | npm, repo |
| Pagination primitive | `LIMIT offset count` under OM page methods | Redis Search docs |

## Version gates

| Version | Behavior | Guard |
|---|---|---|
| Redis < 8 | Search may be a module | Confirm the Query Engine before using OM queries |
| Redis 7.x+ | Dialect 2+ recommended for vectors | Pass the dialect explicitly |
| Python OM 1.2 | redis-py 8 map-shaped replies | Pin redis-py, exclude 8.0.0 |
| .NET OM 1.3 | RESP3 map parsing fixes | Re-test custom parsing |
| Node OM 0.4.x | Older node-redis | Do not copy node-redis 6 examples |
| Spring OM 2.0.x | Spring Boot 4.0.x | Match the Boot version |

## Discovery commands

```bash
redis-cli FT._LIST
redis-cli FT.INFO <index>
redis-cli FT.EXPLAIN <index> '<query>'
redis-cli FT.PROFILE <index> SEARCH QUERY '<query>'
redis-cli SLOWLOG GET 10
pip show redis-om redis redisvl
node -p "require('redis-om/package.json').version"
```

## Claims to avoid

- "Fluent equality is always exact." It depends on the index field type.
- "Pagination is cheap." Deep offsets scan.
- "KNN returns the true nearest neighbors." It is approximate unless the algorithm says otherwise; recall depends on parameters.
- "The OM covers all aggregation reducers." It does not.
- "The raw query is safe because it is internal." User values still need escaping.
- "Sorting works without a sortable field." It does not.

## Sources

- Redis Query Engine documentation — https://redis.io/docs/latest/develop/ai/search-and-query/
- Redis aggregation and vector search docs — https://redis.io/docs/latest/develop/ai/search-and-query/
- Redis OM Python docs and release notes — https://redis.github.io/redis-om-python/, https://github.com/redis/redis-om-python/releases
- Redis OM Python 1.2.0 on PyPI — https://pypi.org/project/redis-om/1.2.0/
- Redis OM .NET repository and 1.3.0 release — https://github.com/redis/redis-om-dotnet
- Redis OM Spring documentation and 2.0.10 release — https://redis.github.io/redis-om-spring/
- Redis OM Node repository — https://github.com/redis/redis-om-node
- Redis 8.12.2 release — https://github.com/redis/redis/releases/tag/8.12.2

All sources accessed 2026-12-09.
