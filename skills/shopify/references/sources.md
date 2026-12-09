# Sources

Checked 2026-12-09. Versions are what each official source stated on that date; the project's lockfile or request always wins.

| Source | URL | Version or date | Supports |
|---|---|---|---|
| Shopify API versioning | https://shopify.dev/docs/api/usage/versioning | `2026-10` latest stable, released 2026-10-01, accessible until 2027-10-16; `2027-01` release candidate | Quarterly schedule, versioned vs unversioned APIs, fall-forward, deprecation |
| Shopify API limits | https://shopify.dev/docs/api/usage/limits | Living docs, checked 2026-12-09 | Rate-limit models, leaky bucket, 250-item arrays, 25,000-object pagination, variant throttle |
| About headless commerce | https://shopify.dev/docs/storefronts/headless | Living docs, checked 2026-12-09 | Storefront and Customer Account APIs, channels, token types, headless cost |
| Storefront API reference | https://shopify.dev/docs/api/storefront | `2026-10` | GraphQL-only endpoint, authentication types, `@inContext`, rate limits, error handling |
| Hydrogen documentation | https://shopify.dev/docs/storefronts/hydrogen | `2026-10` docs | Hydrogen's role, Storefront and Customer Account coverage, no Admin client or checkout UI |
| Hydrogen 2026-10 announcement | https://shopify.dev/changelog/blog/hydrogen-2026-10-is-now-available | Published 2026-10-14 | General availability, framework-agnostic library, React Router and Next.js starters, bundled skills |
| Hydrogen API reference | https://shopify.dev/docs/api/hydrogen/2026-10 | `2026-10` | Package API and versioning |
| Hydrogen repository | https://github.com/Shopify/hydrogen | Checked 2026-12-09 | MIT license, templates, bundled skills |

## Caveats

- Shopify ships a new dated API version every quarter. Any version in this file can be superseded; confirm the latest stable version and the detected project version before quoting behavior.
- Fields, limits and deprecations differ by version. The documentation for the detected version is authoritative.
- The platform is proprietary. Nothing here comes from reading Shopify source; it comes from public documentation and observable API behavior.
- Hydrogen `2026.04` and earlier share the package name with `2026.10`, so a caret range can resolve to a newer line than intended. Read the installed version.
