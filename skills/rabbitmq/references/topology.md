# Topology and AMQP model

Load this when designing exchanges, bindings, routing keys or queue declarations, or when reading an existing topology.

## Model

```
producer -> exchange --binding--> queue -> consumer
                     \-> exchange (E2E) -> queue
```

- **Exchange**: a named routing table. Types: direct, topic, fanout, headers, plus plugin types.
- **Binding**: a rule from an exchange to a queue, stream or exchange, optionally with a routing key and arguments.
- **Queue**: an ordered buffer with properties (durable, exclusive, auto-delete, arguments) and a type.
- **Virtual host**: an isolated namespace for exchanges, queues, bindings, users and permissions.
- **Default exchange** (`""`): every queue is auto-bound to it by queue name. Convenient for point-to-point, not for custom topology.
- **Channel**: the multiplexed session for declarations, publishes, deliveries and acks. Delivery tags are scoped per channel.

## Exchange types

| Type | Match | Notes |
|---|---|---|
| `direct` | Binding key equals routing key exactly | Most common for commands and per-entity events |
| `topic` | Segments split by `.`; `*` matches exactly one, `#` zero or more | `orders.*.created`, `audit.#` |
| `fanout` | All bound destinations; routing key ignored | One queue per independent consumer |
| `headers` | Match on header map (`x-match` all/any) | Slower to reason about; use when keys do not fit |
| default | Implicit binding to queue by name | Queue name is the routing key |

Topic examples: binding `regions.na.cities.*` matches `regions.na.cities.toronto` but not `regions.na.cities`. Binding `audit.events.#` matches `audit.events` and `audit.events.orders.placed` but not `audit.users`.

## Declaration rules

- Declarations are idempotent only when name and properties match. A mismatch is a channel-level `PRECONDITION_FAILED` (406).
- `x-queue-type` must be supplied at declaration; it cannot be set or changed by policy.
- Hardcoded `x-arguments` cannot be changed without deleting and redeclaring the queue. Prefer policies for anything mutable.
- Exchange and queue names beginning with `amq.` are reserved.
- Queue names are limited to 255 bytes of UTF-8.
- Bindings inherit durability from source and destination.

## Queue properties

| Property | Meaning | Caution |
|---|---|---|
| durable | Survives broker restart | Required for replicated queue types |
| exclusive | Tied to the declaring connection | Implies classic; use server-named |
| auto-delete | Deleted after last consumer leaves | Race with client recovery on named queues |
| arguments | TTL, max-length, DLX, queue type, priorities, SAC | Immutable keys need redeclare |

## Design checklist

1. Enumerate messages and their business meaning before choosing a type.
2. Assign a routing-key scheme with a documented grammar and version.
3. Give each consumer its own queue; never share a queue across services.
4. Prefer durable exchanges and queues; use temporary queues only for transient client state.
5. Choose `x-queue-type` per queue and record why.
6. Avoid broad `#` fan-out that copies every message to every queue.
7. Use alternate exchanges to capture unroutable messages during migrations.
8. Export definitions and diff them before and after a change.
