# Data and cache

## When to load this reference

Load when deciding which Redis-backed infrastructure modules a Medusa deployment needs, enabling the Caching Module, or debugging session versus module Redis connections.

## Two different Redis concerns

Medusa uses Redis in two independent ways:

1. **Session store** through `projectConfig.redisUrl`. This keeps admin and customer sessions across restarts and instances. It is configured directly in `projectConfig`, not as a module.
2. **Infrastructure modules** (Caching, Event, Workflow Engine, Locking), each registered in the `modules` array with its own provider and Redis options.

These connections are separate. Setting `REDIS_URL` for sessions does not configure the Caching Module, and configuring a module does not move sessions to Redis. Name both in the deployment plan.

## Infrastructure modules

| Module | Local default | Production provider | What it gives |
|---|---|---|---|
| Caching | none until enabled | `@medusajs/caching-redis` | Caches Query results and custom data |
| Event | Local Event Module (Node `EventEmitter`) | `@medusajs/medusa/event-bus-redis` | Durable publish/subscribe for events and subscribers |
| Workflow Engine | In-Memory Workflow Engine | `@medusajs/medusa/workflow-engine-redis` | Persists workflow executions and step state |
| Locking | provider-dependent | `@medusajs/medusa/locking-redis` | Prevents concurrent duplicate execution |

Local defaults are suitable for development only. A process restart with the local event module or in-memory workflow engine can lose in-flight work.

## Enabling the Caching Module

The Caching Module was introduced in **v2.11.0**, replacing the deprecated Cache Module. It is installed in the application but needs:

1. the feature flag:

```ts
featureFlags: { caching: true }
```

2. at least one provider:

```ts
modules: [
  {
    resolve: "@medusajs/medusa/caching",
    options: {
      providers: [
        {
          resolve: "@medusajs/caching-redis",
          id: "caching-redis",
          is_default: true,
          options: { redisUrl: process.env.CACHE_REDIS_URL },
        },
      ],
    },
  },
]
```

Without a provider the application throws at startup. The default TTL is **3600 seconds**; `ttl: 0` keeps entries until invalidated or cleared.

Once enabled, Medusa caches cart-related reads: regions, promotion codes, variant price sets, variants, shipping options, sales channels and customers. You can also cache Query results with `options.cache` or use the Caching Module service directly.

## Cache correctness

- **Key scope must include identity.** A cache entry that omits region, tenant or customer can return another user's data or the wrong currency.
- **Invalidation is part of the design.** For Query caching, Medusa handles keys and invalidation. For custom data cached through the service, you own the keys and must set tags and clear them on change.
- **A cache is a copy, not the source of truth.** It must be reconstructible from PostgreSQL.
- **Redis eviction policy matters.** If Redis is shared with sessions or queues, an eviction policy suited to a pure cache can delete live sessions or jobs. Separate instances or choose `noeviction` for stateful data.
- **Measure the hit ratio.** A cache that rarely hits adds latency and failure modes.

## Event bus and subscribers

Workflows emit events; subscribers run in the **worker**. With the local event module, events are process-local and not durable across restarts. In production use the Redis event bus so events survive a process restart and reach the worker instance.

```ts
modules: [
  {
    resolve: "@medusajs/medusa/event-bus-redis",
    options: { redisUrl: process.env.REDIS_URL },
  },
]
```

## Workflow engine

The workflow engine records executions and step state. The in-memory engine loses them on restart; the Redis engine persists them, which matters for long-running workflows and retries. Register it with its Redis connection (the option is `redisUrl`; earlier versions used `url`).

## Locking

Locking prevents two executions of the same critical section. The Redis provider coordinates across worker instances; a process-local provider does not. Locks reduce duplicate work but are not a substitute for idempotency.

## Deployment checklist

- `REDIS_URL` set for sessions.
- Event bus, workflow engine and locking registered for production.
- Caching enabled only with a provider, and with a clear key/invalidation story.
- TLS (`rediss://`) and authentication for every Redis endpoint.
- Separate logical databases or instances where eviction policies conflict.
- Monitor memory, evictions, latency and connection errors.
- Redis is not the system of record for business data; PostgreSQL is.

## Common failures

| Symptom | Cause | Fix |
|---|---|---|
| Startup: caching provider error | Caching enabled without a provider | Register `@medusajs/caching-redis` |
| Events lost after restart | Local event module | Use the Redis event bus |
| Workflow state missing | In-memory workflow engine | Use the Redis workflow engine |
| Sessions disappear | No `redisUrl`, or Redis evicting keys | Configure session Redis; check `maxmemory-policy` |
| Cache returns stale or wrong data | Key omits region/tenant or no invalidation | Fix key scope and tags; clear the affected cache |
| Duplicate jobs run | No distributed locking or not idempotent | Add the Redis locking provider and idempotency |

## Sources

- Caching Module: https://docs.medusajs.com/resources/infrastructure-modules/caching (checked 2026-12-09).
- Event Module: https://docs.medusajs.com/resources/infrastructure-modules/event (checked 2026-12-09).
- Workflow Engine Module: https://docs.medusajs.com/resources/infrastructure-modules/workflow-engine (checked 2026-12-09).
- Deployment (production modules): https://docs.medusajs.com/learn/deployment/general (checked 2026-12-09).
- Configuration (`redisUrl`, `redisOptions`): https://docs.medusajs.com/learn/configurations/medusa-config (checked 2026-12-09).
