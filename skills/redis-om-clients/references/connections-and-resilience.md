# Connections and resilience

## When to load this reference

Load when configuring the client under Redis OM, diagnosing pool or timeout problems, or designing reconnect and shutdown behavior.

Option names differ by client and major. Verify against the installed library; the shapes below are illustrative.

## Timeout ladder

```
pool acquisition  <  command timeout  <  caller (HTTP/job) timeout  <  job deadline
     500 ms               2 s                     5 s                    30 s
```

If any layer is longer than the one above it, a late failure is wasted work and the caller gives up first. Record the values in the service configuration.

## Python (redis-py under redis-om)

```python
import redis
from redis_om import get_redis_connection, HashModel

client = redis.Redis(
    host=..., port=..., username=..., password=...,
    ssl=True, ssl_ca_certs="/path/ca.pem",
    socket_connect_timeout=1.0,
    socket_timeout=2.0,
    health_check_interval=30,
    max_connections=50,
    retry_on_timeout=False,      # decide deliberately
)

class Product(HashModel):
    name: str
    class Meta:
        database = client          # one shared client
```

- Share the client; `Meta.database` is the pool owner.
- `retry_on_timeout` retries a timed-out command. That is unsafe for non-idempotent writes.
- Async uses `redis.asyncio.Redis`; do not mix sync and async clients.
- Close on shutdown (`client.close()` / `aclose()`).

## Node.js (node-redis under redis-om 0.4.7)

```js
import { createClient } from 'redis';

const client = createClient({
  url: process.env.REDIS_URL,
  socket: {
    connectTimeout: 1000,
    reconnectStrategy: (retries) => Math.min(retries * 50, 2000),
  },
  commandsQueueMaxLength: 1000,   // bounded offline queue
  disableOfflineQueue: false,
});

client.on('error', (e) => log.error({ e }, 'redis'));
await client.connect();
const repo = new Repository(schema, client);
```

- Node OM pins node-redis 4.x; option names from node-redis 6 may not exist.
- Bound the offline queue; otherwise the app hangs while disconnected.
- One client per process; close with `client.quit()`.

## .NET (StackExchange.Redis under Redis.OM)

```csharp
var options = ConfigurationOptions.Parse(connectionString);
options.AbortOnConnectFail = false;
options.ConnectTimeout = 1000;
options.SyncTimeout = 2000;
options.ConnectRetry = 3;
options.ReconnectRetryPolicy = new ExponentialRetry(500);

var multiplexer = await ConnectionMultiplexer.ConnectAsync(options);
services.AddSingleton<IConnectionMultiplexer>(multiplexer);
services.AddSingleton(new RedisConnectionProvider(multiplexer));
```

- The multiplexer is thread-safe and long-lived; register it as a singleton.
- `AbortOnConnectFail = true` fails fast at startup; choose based on whether the service can start without Redis.
- `SyncTimeout` applies to synchronous calls; use async APIs.
- Entra ID / token auth is supported through the connection configuration; refresh tokens as required.
- Dispose on shutdown.

## Spring (Lettuce or Jedis under Spring Data Redis)

```yaml
spring:
  data:
    redis:
      host: ...
      port: 6379
      ssl:
        enabled: true
      timeout: 2s
      lettuce:
        pool:
          max-active: 50
          max-wait: 500ms
```

- The connection factory owns pooling; Redis OM Spring does not.
- Set `max-wait` below the command timeout.
- Lettuce shares a connection by default; blocking commands need a dedicated connection.

## Retry policy

| Operation | Retry? | How |
|---|---|---|
| Connect / handshake | Yes | Bounded backoff with jitter. |
| Idempotent read | Yes | Same command, bounded attempts. |
| Idempotent write (set, upsert by stable key) | Cautiously | Safe if the operation is truly idempotent. |
| Non-idempotent write (increment, push, create) | No blind retry | Idempotency key or read-back check. |
| Atomic script/Function | Depends | Make the function idempotent or check state. |
| Query timeout | Usually no | Slow query will stay slow; fix the query or index. |

## Failover behavior

- Know whether the client queues commands during reconnect and for how long.
- Sentinel/Cluster discovery may briefly route to a stale primary; writes can fail or be retried.
- Reads from replicas may be stale; do not use them for read-after-write.
- Test a restart and a failover, not just a clean start.

## Graceful shutdown

1. Stop accepting new work (readiness false).
2. Await in-flight requests or jobs.
3. Close the OM/client (or dispose the multiplexer).
4. Exit.

A `SIGKILL` or a container stop shorter than the drain window drops queued commands. Align the Kubernetes termination grace period with the drain.

## Health checks

- Use `PING` or a cheap command, not `FT.SEARCH`.
- Distinguish "server reachable" from "index present" if search is critical.
- Do not open a new connection per probe; reuse the client.
