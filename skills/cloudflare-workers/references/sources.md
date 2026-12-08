# Sources

## When to load this reference

Load when choosing an authoritative source for a Workers runtime, configuration, limit or deployment claim, or when recording what was opened.

## Authority order

1. Current `wrangler` output and the deployed Worker's behavior.
2. Official Cloudflare Developers documentation for Workers and Wrangler.
3. The Workers limits page and Wrangler release notes.
4. The compatibility flags page for a specific runtime change.
5. Community answers as untrusted leads only.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| Wrangler overview | https://developers.cloudflare.com/workers/wrangler/ | CLI evolves; check installed version |
| Configuration keys | https://developers.cloudflare.com/workers/wrangler/configuration/ | Keys change between majors |
| Compatibility | https://developers.cloudflare.com/workers/configuration/compatibility-dates/ | Dates are permanent; flags change |
| Bindings | https://developers.cloudflare.com/workers/runtime-apis/bindings/ | Binding types are added over time |
| Runtime model | https://developers.cloudflare.com/workers/reference/how-workers-works/ | Stable concepts |
| Limits | https://developers.cloudflare.com/workers/platform/limits/ | Most volatile; re-check |
| Routes | https://developers.cloudflare.com/workers/configuration/routing/ | Behavior differs by route type |
| Versions and deployments | https://developers.cloudflare.com/workers/versions-and-deployments/ | Retention rules can change |
| Release notes | https://github.com/cloudflare/workers-sdk/releases | Defaults changed in 4.171.0 |

## Version discovery

Record: Wrangler version, Node.js version, compatibility date and flags, Worker name and environment, version ID, and the date of inspection.

Wrangler 4.171.1 was the current release on 2026-12-07. The default compatibility date in that release tracked the bundled workerd date (2026-12-03 per the release notes). Treat both as a snapshot, not a permanent fact.

## Freshness rules

- Do not assert a limit, default or config key from memory.
- Mark preview, beta and deprecation behavior explicitly.
- If observed behavior differs from the documentation, report both with the Worker, date and version.
- Record the retrieval date for anything you cite.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| Wrangler | https://developers.cloudflare.com/workers/wrangler/ | 2026-12-08 |
| Wrangler configuration | https://developers.cloudflare.com/workers/wrangler/configuration/ | 2026-12-08 |
| Compatibility dates | https://developers.cloudflare.com/workers/configuration/compatibility-dates/ | 2026-12-08 |
| Bindings | https://developers.cloudflare.com/workers/runtime-apis/bindings/ | 2026-12-08 |
| How Workers works | https://developers.cloudflare.com/workers/reference/how-workers-works/ | 2026-12-08 |
| Limits | https://developers.cloudflare.com/workers/platform/limits/ | 2026-12-08 |
| Routes and domains | https://developers.cloudflare.com/workers/configuration/routing/ | 2026-12-08 |
| Versions and deployments | https://developers.cloudflare.com/workers/versions-and-deployments/ | 2026-12-08 |
| Wrangler 4.171.1 release | https://github.com/cloudflare/workers-sdk/releases/tag/wrangler%404.171.1 | 2026-12-08 |

## What not to cite

- A remembered limit or default.
- A third-party blog for a config key or runtime behavior.
- A Worker name as proof of environment.
- A screenshot without Worker, environment and date context.
