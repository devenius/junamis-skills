---
name: cloudflare-network
description: "Work on Cloudflare's edge network: DNS records and proxy status, TLS modes, CDN caching and Cache Rules, WAF managed and custom rules, rate limiting, Cloudflare Tunnel and Load Balancing. Use when traffic before the origin is the problem - caching, exposure, blocking, origin connectivity or failover - and you need to inspect the zone's current configuration before changing it."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloudflare
  category: infrastructure-devops
  kind: capability
---

# Cloudflare network

## Purpose and activation

Outcome: a named, verified change or diagnosis for the path between the client, Cloudflare's edge and the origin, with the current DNS, proxy, TLS, cache, WAF and origin-connectivity state recorded before anything changes.

Activate when:

- A DNS record, proxy status (orange cloud versus DNS-only), TLS mode or redirect is wrong or must change.
- Cache behavior is the task: hit rate, stale content, per-user data cached, or a Cache Rule that needs review.
- WAF, rate limiting, bot or DDoS controls need inspection or a rule change.
- An origin must be connected without inbound ports (Tunnel) or traffic must fail over across origins (Load Balancing).
- You must diagnose "the site is down/slow/blocked" and cannot yet tell whether DNS, TLS, cache, WAF, tunnel or origin is responsible.

## When not to use

- **The task is Worker code, bindings, compatibility dates or deployment.** Use `cloudflare-workers`.
- **The task is KV, R2, D1, Queues or Durable Objects.** Use `cloudflare-storage`.
- **The task is account, zone, token or plan structure without a network product.** Use `cloudflare`.
- **The task is provider-neutral network design, subnetting, routing or DNS theory.** Use `networking`, `networking-topology` or `networking-protocols`.
- **The task is the origin application's own TLS, auth or server config.** Use the owning application, `security*` or `authentication*` skill; Cloudflare only carries the traffic.
- **A production traffic change is requested without approval or rollback.** Stop and require both.

## Project discovery

Cloudflare network behavior is plan- and configuration-dependent. Record the actual state; do not assume defaults. Verify the product pages at the moment of use.

| Area | What to find |
|---|---|
| Zone and plan | Zone name and ID, plan (Free, Pro, Business, Enterprise), add-ons such as Load Balancing or advanced rate limiting. |
| DNS | Every record for the hostnames in scope: type, name, content, proxied or DNS-only, TTL. Note leftovers and wildcard records. |
| TLS | Current SSL/TLS mode, edge certificate status, origin certificate, whether the origin accepts only Cloudflare connections. |
| Cache | Cache Rules, page rules if any, default behavior, the origin's `Cache-Control`/`Expires`/`Set-Cookie` headers, and current hit rate. |
| WAF | Managed rulesets enabled, custom rules, rate limiting rules, and recent Security Events for the path in question. |
| Origin path | Tunnel connectors or public origin IPs, load balancer pools and monitors, health status, and whether the origin is reachable directly. |
| Limits | Request body size, cacheable object size, rate-limiting rule count, and any plan-specific cap that affects the design. |
| Acceptance | The exact hostname, path, expected status/body, latency or cache target, and who approves the change. |

## Workflow

1. **Reproduce and scope.** Name the hostname, path, method and client. Capture `curl -sSI` (or equivalent) showing `server`, `cf-cache-status`, `age`, `cache-control` and TLS details. One example beats a theory.
2. **Trace the layers.** In order: DNS resolution, TCP/TLS to the edge, edge rules (redirect, WAF, rate limit), cache, then origin fetch (proxy timeout, tunnel, load balancer). Identify the first layer that misbehaves.
3. **Read the current configuration.** Export DNS records and the cache/WAF rules in scope. Do not edit from memory of the dashboard.
4. **Choose the smallest change.** One rule, one record, one mode. Broader changes make attribution impossible.
5. **Stage and verify.** Apply to a non-production hostname or a narrow rule first when possible. Re-run the same evidence command and compare.
6. **Plan rollback.** Save the previous record, rule or mode. Know the exact reversal before applying.
7. **Apply with approval.** Mutating DNS, TLS, WAF or cache is a production change. State what will change, obtain explicit confirmation, then apply.
8. **Report.** Hostname, before/after evidence, remaining risk, what was not checked, and who owns the next action.

### Layer checklist

| Layer | Evidence | Common fault |
|---|---|---|
| DNS | `dig +short`, proxy status | DNS-only record exposing origin; stale A record; wildcard shadowing |
| TLS | `curl -v`, edge certificate, mode | Flexible mode leaving origin leg in plaintext; expired origin cert; redirect loop |
| Redirect/URL | Status and `location` | Loop between origin and edge; wrong scheme |
| WAF/rate limit | Security Events, rule expression | Over-broad block; challenge on APIs; limit counted per data center |
| Cache | `cf-cache-status`, `age`, `cache-control` | HTML cached; per-user response cached; nothing cached due to cookies |
| Origin | Response time, 5xx, tunnel status | 524 timeout; tunnel down; unhealthy load-balancer endpoint |

### DNS and proxy rules

- Only A, AAAA and CNAME records can be proxied. Other types are always DNS-only.
- Proxied records use an automatic TTL (300 seconds at the time of writing); it cannot be edited.
- If a name has several A/AAAA records and at least one is proxied, Cloudflare treats all of them as proxied.
- DNS-only is appropriate for email, domain verification, non-HTTP services and third-party SaaS that cannot tolerate the proxy. It is not appropriate for ordinary web traffic.
- CNAME chains can inherit proxying from another zone; cross-account CNAMEs are rejected.

### Cache rules

- Default behavior respects origin cache headers. `private`, `no-store`, `no-cache`, `max-age=0` and `Set-Cookie` prevent caching; non-GET methods are not cached. HTML and JSON are not cached by default.
- Cache Rules can override eligibility, Edge TTL, browser TTL, cache key and purge behavior. Rules require proxied records.
- Prefer a narrow rule keyed on hostname and path. A broad "cache everything" rule is how authenticated pages leak between users.
- When a custom cache key includes headers or cookies, URL-only purge may not clear it. Purge by tag, prefix or host instead.
- R2-backed custom domains add a second cache layer; a deleted object can still be served until the TTL expires or the cache is purged.

### WAF and rate limiting

- Order matters: managed rules, custom rules and rate limiting rules are evaluated in a defined sequence, and a blocking action can stop later rules.
- Rate limiting counters are not a precise request cap; there can be a delay before mitigation, and counters are scoped per data center. Do not promise exactly N requests.
- Test a new rule in log or simulate mode where available, and read Security Events before and after.
- Challenge or block actions on APIs need a product decision, not only a security one.

### Tunnels and load balancing

- Cloudflare Tunnel uses `cloudflared` to make outbound-only connections; the origin needs no inbound port. Each tunnel has a UUID and can run several connectors. Confirm the connector is healthy and the DNS record points at the tunnel.
- A connector can reach an origin over a mesh-overlay address only if its host is on that overlay, and the Cloudflare One Client must not share a host with another VPN/mesh client. See `networking-mesh-vpn` for the overlay and [Tunnels and load balancing](references/tunnels-and-load-balancing.md) for the decision.
- Authenticated Origin Pulls does not apply to tunnel-routed hostnames; the connector credentials authenticate the origin.
- Load Balancing is an add-on. Verify pools, endpoint health, monitors and steering before attributing an outage to it. A failing monitor can drain a healthy pool.

## Correctness, security and operations

- Read-only by default. DNS, TLS, WAF, cache purge and load-balancer changes are production changes.
- Enabling a permissive TLS mode or a broad cache rule can quietly weaken security. Treat both as findings.
- Never test with production traffic or credentials when a staging hostname exists.
- Record plan-dependent limits instead of asserting them. The limits page changes.
- Keep the origin unreachable except through Cloudflare when the protection model depends on it.
- Do not quote prices; check the current Cloudflare pricing page.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Origin bypass | WAF misses, direct-IP access works | Enumerate DNS-only records and leaked IPs; lock the origin firewall; re-test direct access |
| Cache leak | One user sees another's response | Disable the offending rule immediately; purge; verify `Set-Cookie`/`Vary`; re-enable narrowly |
| TLS misconfiguration | Redirect loop, mixed content, origin leg plaintext | Check mode, edge and origin certificates; move to Full (strict) when the origin supports it |
| WAF over-block | Legitimate requests challenged or blocked | Inspect the matching rule and event; narrow the expression; use managed-rule exceptions deliberately |
| Rate-limit surprise | Shared IPs (NAT, mobile carriers) throttled | Re-check characteristics (IP versus header), raise or scope the limit, monitor false positives |
| Tunnel down | 502/1033 or origin unreachable | Check connector status and logs, restart the connector, keep a fallback path |
| Load-balancer false failover | A healthy pool drained | Inspect monitor expectations, timeouts and endpoint address; do not disable health checks to "fix" it |
| 524 timeout | Origin slow, Cloudflare gives up | Measure origin time; increase timeout only on plans that allow it; fix the origin |
| Unverified claim | "It is cached/blocked/protected" without headers or events | Withdraw; show the header or event, or mark unverified |

## Verification and completion criteria

Use read-only evidence, repeated before and after:

```bash
dig +short example.com
curl -sSI https://example.com/path          # server, cf-cache-status, age, cache-control
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' https://example.com/path
wrangler tail <worker>                      # only when a Worker is in the path
```

Complete when:

1. The hostname, path and failing layer are identified with evidence.
2. DNS, proxy, TLS, cache, WAF and origin-connectivity state are recorded or marked unverified.
3. The change is minimal, approved, and reversible; the rollback is written down.
4. Before/after evidence uses the same command, and unchanged behavior is stated honestly.
5. Security consequences (exposure, cache, TLS downgrade) are surfaced.
6. Remaining risk and the owner of follow-up are written down.

## Related first-party skills

- `cloudflare`: the family entry for account, zone and trust-boundary questions.
- `cloudflare-workers`: when the edge behavior is produced by Worker code or routes.
- `cloudflare-storage`: when the origin is R2 or the cache interacts with storage.
- `networking`, `networking-topology`, `networking-diagnostics`, `networking-protocols`: provider-neutral DNS, TLS, routing and packet-path reasoning.
- `networking-mesh-vpn`: Tailscale/Headscale/WireGuard overlay when a Tunnel connector or origin sits on a tailnet.
- `security`, `security-web-security`, `security-threat-modeling`: application threat model and control design around the edge.
- `frontend-performance`: when cache and compression choices are driven by a frontend performance budget.
- `terraform-changes`, `devops-infrastructure`: reviewing the same configuration as infrastructure as code.

## External recommendations

None apply to this capability. Cloudflare's own agent guidance belongs to the family entry (`cloudflare-official` in `catalog/external-skills.yaml`); it is optional and never bundled. The first-party fallback is this skill and its references.

## Sources

- Cloudflare, Proxy status: https://developers.cloudflare.com/dns/proxy-status/ — opened 2026-12-08.
- Cloudflare, Default cache behavior: https://developers.cloudflare.com/cache/concepts/default-cache-behavior/ — opened 2026-12-08.
- Cloudflare, Cache Rules: https://developers.cloudflare.com/cache/how-to/cache-rules/ — opened 2026-12-08.
- Cloudflare, Web Application Firewall: https://developers.cloudflare.com/waf/ — opened 2026-12-08.
- Cloudflare, Rate limiting rules: https://developers.cloudflare.com/waf/rate-limiting-rules/ — opened 2026-12-08.
- Cloudflare, Cloudflare Tunnel: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/ — page modified 2026-11-18; opened 2026-12-09.
- Cloudflare, Mesh tips, *Running Mesh alongside other VPN or mesh software*: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-mesh/tips/ — opened 2026-12-09.
- Cloudflare, Load Balancing: https://developers.cloudflare.com/load-balancing/ — opened 2026-12-08.

Defaults differ by plan and change over time. No Cloudflare configuration was changed for this revision.

## Reference map

| File | Load when |
|---|---|
| [DNS and proxy](references/dns-and-proxy.md) | You are changing DNS records, proxy status, TLS mode or origin exposure. |
| [Cache and security rules](references/cache-and-security-rules.md) | You are diagnosing caching or designing Cache Rules, WAF rules or rate limits. |
| [Tunnels and load balancing](references/tunnels-and-load-balancing.md) | You are connecting an origin without inbound ports or designing failover. |
| [Failure modes](references/failure-modes.md) | A bypass, cache leak, TLS loop, tunnel outage or false failover is in front of you. |
| [Sources](references/sources.md) | You need the source register and the version/plan caveats. |
