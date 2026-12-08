# Capability selection

## When to load this reference

Load when you know the task is Cloudflare-related but not which child skill to use, or when a task starts in one child and crosses into another.

## Decision table

| Signal in the request | Primary skill | Add only if |
|---|---|---|
| DNS record, proxy status, TLS mode, cache rule, WAF, rate limit, tunnel, load balancer | `cloudflare-network` | The change is caused by Worker routing (`cloudflare-workers`) or storage origin (`cloudflare-storage`) |
| KV, R2, D1, Queues, Durable Object choice; consistency; limits; backup; cost | `cloudflare-storage` | The consumer is a Worker binding (`cloudflare-workers`) |
| Runtime API, compatibility date, binding syntax, `wrangler` config, module format, CPU limit, deploy or rollback | `cloudflare-workers` | The binding target is a storage product (`cloudflare-storage`) or the route is a DNS concern (`cloudflare-network`) |
| Account, zone, token, plan, product classification | `cloudflare` (this family) | A child once the product is known |
| Hono routing or middleware | `hono*` | `cloudflare-workers` for runtime limits |
| Frontend framework, rendering, accessibility | `frontend*` | `cloudflare-network` only if caching or edge behavior is the question |
| Threat model, secrets, authz, web security | `security*`, `authentication*` | The Cloudflare control as one input |

## Selection rules

1. Discover the actual stack, account and task before selecting.
2. Load the family when the product or concern is not yet identified.
3. Load exactly one capability for execution; add another only when evidence crosses the boundary.
4. Do not load every child of the family.
5. Cross-domain skills are added for their own concern, not as a transitive dependency of Cloudflare.
6. Project, owner and platform safety rules take precedence over a general recommendation.

## Worked examples

- "Our Worker returns stale pages behind Cloudflare." Load `cloudflare-workers` (code and version) plus `cloudflare-network` (cache rules and headers). Not storage.
- "Should this upload go to R2 or KV?" Load `cloudflare-storage` only; the Worker binding detail comes after the storage choice.
- "Users are blocked at login." Load `cloudflare-network` for WAF and rate limiting; add `security-web-security` only if the application control is in question.
- "Deploying fails after a compatibility-date bump." Load `cloudflare-workers`; add `hono-runtime` only if a framework adapter is involved.
- "We need a new environment for a customer." Family entry for account and zone structure, then one child per concrete change.

## Anti-patterns

- Loading network, storage and Workers for a single DNS question.
- Treating `cloudflare` as a parent that automatically loads its children.
- Using `cloud` or `networking` for a Cloudflare-specific mechanism, or Cloudflare for a provider-neutral design.
- Adding `hono*` or `frontend*` when the question is purely about caching or runtime limits.
