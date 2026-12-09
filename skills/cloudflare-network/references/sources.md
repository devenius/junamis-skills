# Sources

## When to load this reference

Load when choosing an authoritative source for a DNS, TLS, cache, WAF, tunnel or load-balancing claim, or when recording what was opened.

## Authority order

1. Current dashboard, API or CLI output for the exact zone.
2. Official Cloudflare Developers documentation for the product and plan.
3. The product limits and pricing pages.
4. Wrangler release notes for CLI behavior.
5. Community answers as untrusted leads only.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| DNS and proxy | https://developers.cloudflare.com/dns/proxy-status/ | Behavior can change; plan limits vary |
| TLS modes | https://developers.cloudflare.com/ssl/ | Modes and defaults are plan-dependent |
| Cache default | https://developers.cloudflare.com/cache/concepts/default-cache-behavior/ | Defaults and sizes are plan-dependent |
| Cache Rules | https://developers.cloudflare.com/cache/how-to/cache-rules/ | Rule count varies by plan |
| WAF | https://developers.cloudflare.com/waf/ | Feature availability varies by plan |
| Rate limiting | https://developers.cloudflare.com/waf/rate-limiting-rules/ | Counters are approximate and per data center |
| Tunnel | https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/ | Connector guidance changes |
| Load Balancing | https://developers.cloudflare.com/load-balancing/ | Add-on product |
| Limits | https://developers.cloudflare.com/workers/platform/limits/ and product limits pages | Most volatile; always re-check |

## Version discovery

Record the zone ID, plan and add-ons, the hostname and path, the date, and the tool used (`curl`, `dig`, `wrangler`, dashboard). There is no global Cloudflare version.

## Freshness rules

- Do not assert a plan limit, default TTL or cache size from memory.
- Mark preview and beta features explicitly.
- If observed behavior differs from the docs, report both with the zone, plan and date.
- Record the retrieval date for anything you cite.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| Proxy status | https://developers.cloudflare.com/dns/proxy-status/ | 2026-12-08 |
| Default cache behavior | https://developers.cloudflare.com/cache/concepts/default-cache-behavior/ | 2026-12-08 |
| Cache Rules | https://developers.cloudflare.com/cache/how-to/cache-rules/ | 2026-12-08 |
| WAF | https://developers.cloudflare.com/waf/ | 2026-12-08 |
| Rate limiting rules | https://developers.cloudflare.com/waf/rate-limiting-rules/ | 2026-12-08 |
| Cloudflare Tunnel | https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/ | 2026-12-09 (page modified 2026-11-18) |
| Mesh alongside other VPN/mesh | https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-mesh/tips/ | 2026-12-09 |
| Load Balancing | https://developers.cloudflare.com/load-balancing/ | 2026-12-08 |
| Wrangler | https://developers.cloudflare.com/workers/wrangler/ | 2026-12-08 |
