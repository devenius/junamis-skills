# Product map

## When to load this reference

Load when a request names a Cloudflare product, when two products could solve the same problem, or when you must decide whether the task is edge, compute, storage or a platform service.

## Layers

### Edge network

- **DNS and proxy** decide whether traffic reaches Cloudflare at all.
- **TLS/SSL** covers edge certificates, the Cloudflare-to-origin leg, and modes such as Flexible, Full and Full (strict). Verify the current mode rather than assuming.
- **CDN and cache** serve and store responses according to origin headers and Cache Rules.
- **WAF, rate limiting, bot and DDoS controls** filter requests before they reach the origin.
- **Tunnel** connects an origin through `cloudflared` without inbound ports.
- **Load Balancing** spreads traffic across endpoints and fails over on health checks.

### Compute

- **Workers** run JavaScript/TypeScript, Python and other supported languages in V8 isolates at the edge.
- **Durable Objects** are stateful Workers with a globally unique identity and attached strongly consistent storage.
- **Queues** provide asynchronous, at-least-once delivery between producers and consumers.
- **Workflows** model multi-step, durable execution.
- **Pages** serves static and full-stack projects; its Functions use the Workers runtime.

### Storage

- **KV**: eventually consistent, read-heavy key-value.
- **R2**: S3-compatible object storage with strong consistency and no egress fees on the documented paths.
- **D1**: managed SQLite with SQL semantics, Time Travel and optional read replication.
- **Queues**: also a storage-like buffer with retention and dead-letter behavior.
- **Durable Object storage**: transactional, strongly consistent storage attached to one object.

### Platform services

Zero Trust (Access, Gateway, Mesh), Images, Stream, Vectorize, Workers AI, Hyperdrive, Secrets Store, AI Search. Decide whether the need is truly Cloudflare-native before adding one; many are integrations to an external system.

## Classification questions

| Question | Points to |
|---|---|
| Is the problem "traffic before the origin"? | Edge network |
| Is the problem "code that runs per request"? | Compute (Workers) |
| Is the problem "state that must be coordinated"? | Durable Objects |
| Is the problem "data at rest with an access pattern"? | Storage |
| Is the problem "work that must happen later"? | Queues or Workflows |
| Is the problem "who can change the configuration"? | Control plane (family entry) |
| Is the problem "how a framework behaves on Workers"? | `hono*`, `frontend*` |
| Is the problem "how the application authenticates users"? | `authentication*`, `security*` |

## Overlap rules

- A cache rule and a Worker can both change a response. Decide which owns the behavior; do not layer both without a reason.
- A WAF rule and a Worker can both block a request. Keep one authoritative layer where possible.
- A Queue and a Durable Object can both serialize work. Choose Queues for decoupling and buffering, Durable Objects for coordination and strong consistency.
- KV and R2 can both serve static content. Choose by object size, consistency need and egress model, not by habit.

Product names, plan availability and feature status change. Confirm the current product and its limits on the official documentation page before relying on it.
