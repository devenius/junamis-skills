# Testing and layer decisions

## When to load this reference

Load when building integration tests for a Redis OM app or when choosing between the OM, a plain client, Lua/Function and raw commands.

## Test pyramid for an OM app

| Level | What it proves | How |
|---|---|---|
| Unit | Business rules, mapping of inputs to repository calls | Mock the repository boundary |
| Integration | Query semantics, index behavior, serialization, TTL | Real Redis with the Query Engine |
| Contract / parity | Typed query equals raw query | Compare ids on a fixture |
| Failure | Timeout, reconnect, duplicate write, bad document | Fault injection |

A test that mocks `FT.SEARCH` proves nothing about whether the query matches. Keep the integration layer small but real.

## Testcontainers

Choose an image that includes the Query Engine and JSON:

- Redis 8+ is enough because Search and JSON are in core.
- Older setups need Redis Stack.

Node (illustrative, verify the module API):

```js
import { RedisContainer } from '@testcontainers/redis';

const container = await new RedisContainer('redis:8.12.2').start();
const client = createClient({ url: container.getConnectionUrl() });
```

Python:

```python
from testcontainers.redis import RedisContainer

with RedisContainer("redis:8.12.2") as redis:
    client = redis.get_client()
```

.NET and Java have their own Testcontainers modules. Pin the image tag; `latest` drifts.

Rules:

- Wait for readiness (`PING`), not a fixed sleep.
- Reuse one container per suite where supported; starting one per test is slow.
- Isolate with a unique prefix or a dedicated database; flush only your own keys.
- Seed a fixture and assert ids, order and aggregates, not just counts.
- Include a negative filter, a page boundary, a TTL, and one raw/typed parity check.
- Pin the Redis image and the client versions in the build.

## Fixture example

```python
expected = {"p:1", "p:3"}
assert {p.pk for p in Product.find((Product.category == "books") & (Product.price < 50)).all()} == expected
assert Product.find(Product.category == "books", Product.price >= 50).all() == []
assert Product.find(Product.status == "never-used").all() == []
```

Assert ids, not only counts, and always include an empty result.

## Layer decision worksheet

For each operation, fill one row:

| Operation | Need | OM? | Client? | Lua/Function? | Raw FT? | Reason |
|---|---|---|---|---|---|---|
| Create product | Entity CRUD | yes | | | | Mapping and index |
| Checkout decrement | Atomic multi-key | | | yes | | Invariant across keys |
| Product search page | Indexed read | yes | | | | Fluent query |
| Admin aggregation | Group/reduce | | | | yes | OM wrapper partial |
| Session cache | TTL key | | yes | | | Not an entity |
| Email queue | Stream/list | | yes | | | Queue semantics |
| Rate limit | Atomic counter | | | yes | | Server-side atomicity |

Decision rules:

- Entity with indexed reads → OM.
- Key, stream, queue, lock, cache → client.
- Invariant across keys or conditional write → Lua/Function.
- Query the OM cannot express → raw `FT.*`.
- Bulk load → pipeline or `--pipe`.

## OM vs Lua/Function

Use the OM when the work is "read or write an entity and query it". Use a Function or Lua when the work must be all-or-nothing across keys or must run where the data is. Do not implement a distributed lock or a counter increment with a repository read-modify-write; it races.

Redis Functions (Redis 7+) are persistent, replicated and AOF-persisted; `EVAL` scripts are ephemeral. Both block the server while running, so keep them short. In Cluster mode, keys must share a slot.

## OM vs plain client

Use the client when there is no entity, no index and no repository. A cache, a queue, a counter and a lock are not models. Adding an OM there adds serialization and an index you do not query.

## Reporting

Record: the decision per operation, the versions, the test evidence (which tests ran against a real server), and what was not verified. "We chose OM" without the boundary is an incomplete decision.
