---
name: cloudflare
description: "Select and operate Cloudflare as a family entry point: account and zone discovery, the product map across network, storage and Workers, trust boundaries between Cloudflare and the origin, API token and permission model, and routing to cloudflare-network, cloudflare-storage, cloudflare-workers or cross-domain skills. Use for a broad Cloudflare task, an account or zone decision, an ambiguous product choice, or a mixed change that must be split before work starts."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloudflare
  category: infrastructure-devops
  kind: framework
---

# Cloudflare

## Purpose and activation

Outcome: a Cloudflare decision whose account, zone, environment, product set, plan and trust boundary are known; whose blast radius and rollback path are named; and whose next step is routed to the capability that owns it.

This is the family entry point. It owns reasoning that spans the children: account and zone structure, the product map, shared responsibility at the edge, token and permission scope, and selection among `cloudflare-network`, `cloudflare-storage` and `cloudflare-workers`. It does not re-teach their procedures.

Activate when:

- A Cloudflare task is broad, multi-product or not yet classified: "review our Cloudflare setup", "should this run on Workers or a normal origin", "which zone and account owns this".
- You must establish the account, zone, domain, environment or plan boundary before any design or change.
- A request mixes DNS, caching, security, storage and compute concerns and must be split before work starts.
- You must decide whether a task belongs to Cloudflare at all or to `cloud`, `networking`, `hono*`, `frontend*` or `security*`.

## When not to use

- **The task is DNS, proxying, TLS, CDN cache, WAF, rate limiting, tunnels or load balancing as the main work.** Use `cloudflare-network`.
- **The task is R2, KV, D1, Queues or Durable Objects selection, consistency, limits, backup or cost.** Use `cloudflare-storage`.
- **The task is the Workers runtime, compatibility dates, bindings, `wrangler` configuration, module format, CPU limits or deployment and rollback.** Use `cloudflare-workers`.
- **The task is generic cloud account, region, IAM or shared-responsibility reasoning outside Cloudflare.** Use `cloud`; for provider-neutral network design use `networking`.
- **The task is a Hono application's routing, middleware or runtime adapter.** Use `hono*`; this family only supplies the Workers runtime context.
- **The task is frontend framework structure, rendering or accessibility.** Use `frontend*`; Cloudflare only serves and runs it.
- **The task is threat modelling, secret handling, authorization or supply chain for the application.** Use `security*` and `authentication*`, keeping the Cloudflare control as one input.
- **The request is to apply a production change without review.** This family is read-only by default; mutating commands need explicit confirmation and a rollback plan.

## Project discovery

Cloudflare products change continuously and have no single version anchor. Wrangler 4.171.1 was current when this skill was written (2026-12-07), but verify the installed CLI, the account plan and the product documentation at the moment of use. Record what was inspected rather than a remembered default.

| Area | What to find |
|---|---|
| Account and zone | Account ID, the zones (domains) in scope, zone IDs, who owns each, and whether the zone is active or pending. |
| Environment | Production, staging or preview; the hostnames, Workers and storage namespaces mapped to each; the `workers.dev` subdomain policy. |
| Plan and products | Zone plan (Free, Pro, Business, Enterprise) and which add-ons are contracted: Load Balancing, WAF managed rules, Advanced Rate Limiting, Zero Trust, R2, D1, Queues, Durable Objects. |
| Identity and tokens | API tokens in use, their scopes (account versus zone), who holds them, whether long-lived global API keys remain, and the break-glass path. |
| Traffic path | DNS records and proxy status, TLS mode, cache rules, WAF rules, tunnels or load balancers, and the origin behind them. |
| Data and compute | Workers, their routes and bindings; KV namespaces, R2 buckets, D1 databases, Queues and Durable Object namespaces; where each stores data. |
| Limits and cost | Current usage against plan limits, workers.dev exposure, egress path, storage lifecycle and the billing owner. |
| Acceptance | The measurable outcome, the change window, who approves, and what must be true before the work is complete. |

Do not infer the zone or account from a hostname or a repository name. If dashboard, API or CLI access is unavailable, record the gap and treat configuration statements as claims to verify.

## Workflow

1. **Discover the estate.** Establish account, zones, environments, plans, products in use and token scope. Prefer read-only dashboard, API or CLI reads; never mutate to "check".
2. **Draw the trust boundary.** State which traffic terminates at Cloudflare, which hostnames are proxied versus DNS-only, what reaches the origin, and what data crosses each hop.
3. **Classify the request.** Decide whether it is network, storage, Workers or genuinely family-level. A request that spans several is split before work starts.
4. **Bound the blast radius.** Name the account, zone, environment and hostname set that a change may affect, and whether customer traffic or data is in scope.
5. **Apply the baseline once.** Check token least privilege, proxied-by-default for web records, TLS mode, cache rules, WAF posture, backup and retention, and limit headroom. Record exceptions.
6. **Select the child and cross-domain skills.** Use the tables below; load one child for execution and add another only when evidence crosses the boundary.
7. **Hand off with evidence.** Return the discovered model, the decision, the child selected, the risks, the unverified items and the owner of the next action. Do not claim a query, deploy or purge ran.

### Product map

| Layer | Products | Family-level question | Deeper owner |
|---|---|---|---|
| Edge network | DNS, proxy, TLS/SSL, CDN cache, WAF, rate limiting, Tunnel, Load Balancing, DDoS | What terminates where, what is cached, and what is inspected before the origin? | `cloudflare-network` |
| Compute | Workers, Pages, Durable Objects, Queues, Workflows | What must run per request, what must be stateful, and what must be asynchronous? | `cloudflare-workers` |
| Storage | KV, R2, D1, Queues, Durable Object storage | What consistency, size, durability and access pattern does the data need? | `cloudflare-storage` |
| Platform services | Zero Trust, R2, Images, Stream, Vectorize, Workers AI, Hyperdrive | Is this a Cloudflare-native service or an integration to an external system? | Family decision, then child or `cloud-architecture` |
| Control plane | Accounts, zones, API tokens, members and roles, billing | Who can change what, and how is it recovered? | This skill |

### Trust boundaries

| Boundary | Cloudflare side | Customer side |
|---|---|---|
| TLS at the edge | Terminates client TLS, manages edge certificates | Chooses TLS mode, origin certificate and key, and whether the origin is reachable directly |
| Proxy | Applies WAF, cache and DDoS controls to proxied records | Decides proxy status, origin exposure, and origin-side controls |
| Workers | Provides the runtime, isolates and bindings | Owns code, bindings, compatibility date, limits and secrets |
| Storage | Operates the storage service | Owns schemas, keys, access policy, backups, retention and data classification |
| Account | Provides identity, roles and audit | Owns membership, token scope, least privilege and break-glass access |

A proxied record is not automatically protected end to end: DNS-only subdomains, direct origin IPs and permissive origin firewalls bypass the edge. Verify the origin is not reachable around Cloudflare when that matters.

### Selecting the child capability

| Task | Load |
|---|---|
| DNS records, proxy status, TLS mode, cache rules, WAF, rate limiting, Tunnel, Load Balancing | `cloudflare-network` |
| Choose or design KV, R2, D1, Queues or Durable Objects; consistency, limits, backup, cost | `cloudflare-storage` |
| Worker runtime, compatibility date, bindings, `wrangler` config, module format, CPU limits, deploy or rollback | `cloudflare-workers` |
| Account, zone, token, plan or product-map decision | This skill |
| Provider-neutral network or edge design | `networking`, `networking-topology` |
| Application framework on Workers | `hono`, `hono-routing`, `hono-runtime` |
| Frontend build or rendering | `frontend`, `frontend-architecture` |
| Threat model, secrets, authz | `security`, `security-secrets`, `authentication-authorization` |

## Correctness, security and operations

**Correctness**

- Discovery precedes advice. Account, zone, plan and proxy status change the answer more than a generic best practice does.
- Distinguish zone-level from account-level settings. A WAF or cache rule on one zone does not describe another.
- Distinguish the control plane from the data plane: a dashboard setting may take time to reach every location, and deployments can skew across locations.
- Cache behavior follows origin headers and rules together. Never assume an asset is cached or uncached without checking the response.

**Security**

- Read-only by default. Purging cache, changing DNS, editing WAF rules, deploying Workers or deleting buckets are production changes and need explicit approval.
- API tokens should be scoped to the account or zone and permission actually needed; global API keys and broadly scoped tokens are findings. Never print token values.
- Proxied web records are the default; DNS-only records expose the origin. Email, verification and non-HTTP services are legitimate exceptions.
- TLS mode matters: a permissive mode between Cloudflare and the origin can leave that leg unprotected. Verify the origin certificate and whether strict mode is possible.
- Treat Workers bindings as permissions. A binding grants access to a resource; do not widen it for convenience.

**Operations**

- Keep environments separated by zone, Worker name or storage namespace, not only by a variable.
- Record the current configuration before changing it, and keep a rollback path: previous Worker version, exported DNS records, or a saved ruleset.
- Watch the plan limits that actually bind: Workers CPU and subrequests, cacheable size, rate-limiting rule count, and storage product quotas.
- Do not quote prices. Route billing questions to the Cloudflare pricing page or `cloud-cost`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong account or zone | A record, Worker or bucket appears somewhere unexpected | Stop; identify the owning account and zone; plan a controlled move rather than duplicating. |
| Origin bypass | Traffic reaches the origin directly, skipping WAF and cache | Find DNS-only records and leaked origin IPs; restrict the origin firewall; re-check after the change. |
| Cache surprise | Stale content, per-user data cached, or nothing cached | Inspect response headers and cache rules; purge deliberately; fix the rule rather than purging repeatedly. |
| Token overreach | One token can change unrelated zones or accounts | Inventory scope, replace with least-privilege tokens, rotate, and remove the old token. |
| Unverified WAF claim | "The WAF blocks that" with no rule or event evidence | Withdraw the claim; inspect rules and Security Events, or mark it unverified. |
| Lockout | A tunnel, DNS or access change cuts off the team | Keep an out-of-band path and a saved configuration; reverse the last change before debugging further. |
| Storage durability assumption | Data is believed backed up because it lives in a managed service | Check the product's own backup or versioning model; managed does not mean recoverable to any point. |
| Unverified claim | "The query showed…" with no account, zone or date | Withdraw it; state what was inspected, by whom and when. |

When blocked, report the missing access, account, zone or owner decision; do not fill the gap with a plausible-looking value.

## Verification and completion criteria

Verification is read-only evidence: dashboard or API output, exported configuration, CLI output, response headers and provider documentation. Record the account, zone, environment, date and who performed the check. Never present an unrun query or deploy as passed.

Complete when:

1. Account, zones, environments, plans and products in scope are stated, with the owner of each.
2. The trust boundary is named: what is proxied, what reaches the origin, and which controls apply at the edge versus the origin.
3. Token scope, DNS exposure, TLS mode, cache rules and WAF posture have evidence or are listed as unverified.
4. The request is routed to exactly the child or cross-domain skills it needs, and the family does not re-teach them.
5. No DNS, cache, WAF, Worker or storage change was made without explicit approval, and any change has a rollback path.
6. Remaining risk, assumptions and the evidence still needed are written down.

Useful read-only checks, adapted to the installed CLI:

```bash
wrangler whoami                    # account and token in use
wrangler deployments list          # current Worker deployments
dig +short example.com             # compare origin vs Cloudflare anycast
curl -sSI https://example.com      # cf-cache-status, server, age headers
```

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `cloudflare-network`, `cloudflare-storage`, `cloudflare-workers`: the children, selected by the table above.
- `cloud`: provider-neutral account, region and shared-responsibility reasoning when the question spans providers.
- `networking`, `networking-topology`, `networking-diagnostics`: DNS, routing, TLS and packet-path work outside Cloudflare's controls or when diagnosing an edge-to-origin path.
- `hono`, `hono-routing`, `hono-runtime`, `hono-security-testing`: application framework behavior on the Workers runtime.
- `frontend`, `frontend-architecture`, `frontend-performance`, `frontend-security`: what is served through the edge.
- `security`, `security-secrets`, `security-threat-modeling`, `authentication-authorization`: application security, secret handling and access design around Cloudflare controls.
- `devops-infrastructure`, `terraform`, `terraform-changes`: expressing Cloudflare configuration as reviewable infrastructure as code.
- `observability`, `observability-logging`: log and metric pipelines that consume Cloudflare analytics.

## External recommendations

`cloudflare-official` (upstream: https://github.com/cloudflare/skills) applies when you want Cloudflare's own published agent guidance alongside this skill. It is optional, disabled by default, and never bundled. Review its source, license, scope and version before use. The first-party fallback is this skill and its references; do not install or copy the external content.

## Sources

- Cloudflare, Developers documentation home: https://developers.cloudflare.com/ — opened 2026-12-08.
- Cloudflare, Find account and zone IDs: https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/ — opened 2026-12-08.
- Cloudflare, Proxy status: https://developers.cloudflare.com/dns/manage-dns-records/reference/proxied-dns-records/ (canonical path: https://developers.cloudflare.com/dns/proxy-status/) — opened 2026-12-08.
- Cloudflare, How Cloudflare works: https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/ — opened 2026-12-08.
- Cloudflare, Wrangler: https://developers.cloudflare.com/workers/wrangler/ — opened 2026-12-08.
- Wrangler release notes, 4.171.1 (2026-12-07): https://github.com/cloudflare/workers-sdk/releases/tag/wrangler%404.171.1 — opened 2026-12-08.

Cloudflare products, plans, limits and defaults change continuously. These pages were opened for this revision; no Cloudflare change, deploy or purge was executed.

## Reference map

| File | Load when |
|---|---|
| [Account and zone model](references/account-and-zone-model.md) | You need the account/zone/environment structure, token scope or trust-boundary reasoning. |
| [Product map](references/product-map.md) | You are classifying a Cloudflare product or deciding whether it is edge, compute, storage or platform. |
| [Capability selection](references/capability-selection.md) | You must choose a child or cross-domain skill and avoid loading the whole family. |
| [Failure modes](references/failure-modes.md) | An account, zone, bypass, cache, token or lockout failure is in front of you. |
| [Sources](references/sources.md) | You need the source-selection guide, the dated register or the version boundaries. |
