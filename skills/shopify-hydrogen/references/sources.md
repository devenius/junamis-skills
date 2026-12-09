# Sources

Checked 2026-12-09. Versions are what each official source stated on that date; the installed lockfile always wins.

| Source | URL | Version or date | Supports |
|---|---|---|---|
| Hydrogen documentation | https://shopify.dev/docs/storefronts/hydrogen | `2026-10` docs | Framework-agnostic toolkit, Storefront and Customer Account APIs, no Admin client or checkout UI |
| Hydrogen 2026-10 announcement | https://shopify.dev/changelog/blog/hydrogen-2026-10-is-now-available | Published 2026-10-14 | GA, library model, React Router and Next.js starters, bundled agent skills |
| Hydrogen API reference | https://shopify.dev/docs/api/hydrogen/2026-10 | `2026-10` | Package API, versioning |
| Query the Storefront API | https://shopify.dev/docs/storefronts/hydrogen/data-fetching | Living docs, checked 2026-12-09 | Client types, request context, `gql`, errors, buyer IP, testing |
| Cache Storefront API queries | https://shopify.dev/docs/storefronts/hydrogen/data-fetching/caching | Living docs, checked 2026-12-09 | Cache store, `Cache.long()`/`short()`/`none()`, Next.js data cache |
| Support multiple markets | https://shopify.dev/docs/storefronts/hydrogen/markets | Living docs, checked 2026-12-09 | Market resolution, `@inContext`, `formatMoney`, scripts and links |
| Set up customer accounts | https://shopify.dev/docs/storefronts/hydrogen/customer-accounts | Living docs, checked 2026-12-09 | OAuth routes, session storage, cart buyer identity, local HTTPS |
| About the Hydrogen cart | https://shopify.dev/docs/storefronts/hydrogen/cart | Living docs, checked 2026-12-09 | Optimistic state, pending, scoped errors, server-rendered fallback |
| Deploy to Oxygen | https://shopify.dev/docs/storefronts/hydrogen/deploy/oxygen | Living docs, checked 2026-12-09 | Worker model, MiniOxygen, build and deploy commands, runtime differences |
| Storefront API reference | https://shopify.dev/docs/api/storefront | `2026-10` | Authentication, `@inContext`, rate limits, error handling |
| Shopify API versioning | https://shopify.dev/docs/api/usage/versioning | `2026-10` latest stable; accessible until 2027-10-16 | Version schedule and fall-forward |
| Hydrogen repository | https://github.com/Shopify/hydrogen | Checked 2026-12-09 | MIT license, templates, bundled skills |

## Caveats

- Hydrogen and Shopify API versions move quarterly. Re-check the installed `@shopify/hydrogen` version and the latest stable API before quoting behavior.
- Hydrogen `2026.04` and earlier share the package name with `2026.10`; a caret range can resolve to a newer line than intended.
- The docs site serves the current Hydrogen version by default. A project on an older line must be read against its own version's docs or the `2026-04` branch.
- Shopify's platform is proprietary; nothing here comes from reading its source. Hydrogen is MIT-licensed, but this skill describes documented usage rather than quoting its implementation.
- The bundled Hydrogen agent skills are upstream content. They are linked, never copied.
