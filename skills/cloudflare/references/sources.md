# Sources

## When to load this reference

Load when choosing an authoritative source for a Cloudflare claim, recording what was opened, or deciding whether a statement is version-sensitive.

## Authority order

1. The Cloudflare dashboard, API or CLI output for the exact account and zone in scope.
2. The official Cloudflare Developers documentation for the exact product and plan.
3. The product's limits, pricing and availability pages.
4. Wrangler release notes and the `wrangler` configuration reference for CLI behavior.
5. Cloudflare's reference architectures and learning paths for concepts and review structure.
6. A community answer or blog only as an untrusted lead; verify against 1-4.

Project convention wins for naming, tagging and environment layout. It does not override Cloudflare security behavior, plan limits or data-residency rules.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| Account and zone IDs | Fundamentals, "Find account and zone IDs" | Stable concepts; dashboard paths change |
| DNS and proxy | DNS, "Proxy status" | Behavior such as mixed proxied records can change |
| Cache | Cache, default cache behavior and Cache Rules | Defaults are plan-dependent |
| WAF and rate limiting | WAF documentation | Feature availability is plan-dependent |
| Tunnel | Cloudflare One / Tunnel docs | Connector options change |
| Load Balancing | Load Balancing docs | Add-on product |
| Workers runtime and limits | Workers platform limits and compatibility dates | Limits are the most volatile pages |
| Bindings and `wrangler` config | Workers configuration reference | Key names change between Wrangler majors |
| Storage consistency | KV, R2 and D1 product docs | Read the consistency page, not a summary |

## Version discovery

There is no single Cloudflare version. Record instead:

- Account ID and the zones in scope.
- Zone plan and contracted add-ons.
- Installed `wrangler` version (`wrangler --version`) and the compatibility date in the configuration.
- Product and feature status: generally available, beta or deprecated.
- Current limits and usage from the official limits page and the dashboard.
- The date and identity used to inspect.

## Freshness rules

- Record the retrieval date for every source used in a recommendation.
- Mark preview, beta and deprecation behavior explicitly.
- Do not copy quota numbers, prices or region lists into guidance; they change and are plan-specific.
- When documentation and observed behavior disagree, report both with the account, zone, plan and date.
- Do not present a page as opened if it was only remembered.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| Cloudflare Developers home | https://developers.cloudflare.com/ | 2026-12-08 |
| Find account and zone IDs | https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/ | 2026-12-08 |
| Proxy status | https://developers.cloudflare.com/dns/proxy-status/ | 2026-12-08 |
| How Cloudflare works | https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/ | 2026-12-08 |
| Wrangler | https://developers.cloudflare.com/workers/wrangler/ | 2026-12-08 |
| Wrangler 4.171.1 release notes | https://github.com/cloudflare/workers-sdk/releases/tag/wrangler%404.171.1 | 2026-12-08 |

## What not to cite

- A hostname or repository name as proof of the account or zone.
- A remembered limit, price or default.
- A third-party blog for an exact plan limit or API behavior.
- A screenshot without account, zone and date context.
