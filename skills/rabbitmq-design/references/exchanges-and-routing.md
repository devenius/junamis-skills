# Exchanges and routing

Load this when choosing an exchange type, designing routing keys or reviewing bindings.

## Routing model

An exchange is an empty routing table until bindings are added. A binding maps an exchange to a queue, stream or exchange, with an optional routing key and arguments.

## Exchange types in detail

### Direct
Routing key must equal the binding key exactly. Use for commands addressed to one handler and for per-entity events where the key is a stable identifier.

### Topic
Keys are dot-separated. In binding patterns, `*` matches exactly one segment and `#` matches zero or more.

| Binding | Matches | Does not match |
|---|---|---|
| `regions.na.cities.*` | `regions.na.cities.toronto` | `regions.na.cities` |
| `audit.events.#` | `audit.events`, `audit.events.users.signup` | `audit.users` |
| `#` | anything | nothing |

Topic is powerful but a `#` binding turns it into fanout and copies every message. Audit the number of bound queues per message.

### Fanout
Delivers to every bound destination and ignores the routing key. Use when each subscriber is independent and all need every message.

### Headers
Matches on header key/value pairs; `x-match` is `all` or `any`. More flexible but harder to observe and debug. Prefer topic unless the attributes are genuinely multi-dimensional.

### Default exchange
Direct exchange named `""`. Every queue is automatically bound by its name, so `basic.publish("", "queue.name", ...)` reaches that queue. It is a convenience, not a substitute for explicit topology.

## Routing-key grammar

1. Choose a scheme, for example `<domain>.<entity>.<action>.<version>`.
2. Keep segments bounded and machine-readable; never embed unbounded ids in a wildcard position.
3. Document whether consumers bind exact keys or patterns.
4. Version the grammar so a schema change does not silently reroute traffic.
5. Test every pattern against representative keys, including near-misses.

## Bindings and fan-out

- One queue per consumer group; a fanout with one queue per service is the normal broadcast shape.
- Exchange-to-exchange bindings route once across the combined binding set; they do not republish.
- Alternate exchanges catch unroutable messages during a migration; bind a capture queue to the alternate.
- Binding durability follows source and destination; transient bindings can disappear on node restart.

## Design checks

- Every published message class has at least one intended queue.
- No routing key accidentally matches an unrelated binding.
- Unroutable messages are captured rather than dropped.
- Exchange and queue declarations are identical across all clients.
- The topology is exported and reviewed as a diff before deployment.
