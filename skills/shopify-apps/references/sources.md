# Shopify app sources

## When to load this reference

Load when a claim depends on a Shopify app version, review requirement, extension capability or billing rule, or when recording what was reviewed for a submission decision.

## Review register

Check date: 2026-12-09. Admin API version reviewed: `2026-10`.

| Source | Version / date | Used for | Status |
|---|---|---|---|
| About app authentication | Living document | Grants, ID tokens, managed installation | Opened 2026-12-09 |
| Access tokens | Living document | Token types, lifetimes, refresh, migration dates | Opened 2026-12-09 |
| ID tokens | Living document | Claim validation, one-minute lifetime | Opened 2026-12-09 |
| Shopify API access scopes | Living document | Scope semantics and approvals | Opened 2026-12-09 |
| App extensions | Living document | Extension model, bundle limits, versioning | Opened 2026-12-09 |
| About Shopify Functions | Living document | Wasm model, input/output, language support | Opened 2026-12-09 |
| Apps in checkout | Living document | Checkout extension types, sunset milestones | Opened 2026-12-09 |
| Create checkout validation | Living document | Function workflow and CLI commands | Opened 2026-12-09 |
| About Shopify CLI for apps | Living document | CLI features, installation, requirements | Opened 2026-12-09 |
| App Store requirements | Living document, subject to change | Review categories and submission limits | Opened 2026-12-09 |
| About billing for your app | Living document | App Pricing versus Manual Pricing | Opened 2026-12-09 |
| About Shopify API versioning | Living document | Quarterly versions, extension version policy | Opened 2026-12-09 |

## Version-dependent facts

- Extension and Function API versions follow the quarterly Admin API schedule; Shopify CLI refuses deploys older than 12 months.
- Checkout `checkout.liquid` and script-tag sunset dates are dated milestones and must be re-checked.
- Token lifetimes and expiring-offline-token mandates have dated rollouts.
- Review requirements change without a version number; the live requirements page is authoritative.
- App Pricing is the default for new public apps; Manual Pricing remains supported for existing integrations.
- UI extension bundle limits (64 KB, 128 KB for full-page customer account) are enforced at deploy.

## Claim-to-source map

| Claim | Source |
|---|---|
| Embedded apps must use ID tokens, not cookies | About app authentication; ID tokens |
| ID tokens expire after one minute | ID tokens |
| Public apps must use expiring offline tokens | Access tokens; App Store requirements |
| A write scope implies read | Shopify API access scopes |
| Functions run as WebAssembly invoked by Shopify | About Shopify Functions |
| UI extension bundle is 64 KB compressed | App extensions |
| `checkout.liquid` and script tags are sunset | Apps in checkout |
| New public apps must be GraphQL-only | App Store requirements; REST Admin API reference |
| One new app in review at a time | App Store requirements |
| All App Store charges use Shopify billing | About billing for your app; App Store requirements |

## Recording new evidence

Record the page title, section, URL and access date. Use `shopify.dev` primary pages, not search snippets, blog summaries or screenshots. Do not invent a CLI flag, version, limit or requirement you did not see. Shopify is proprietary; cite documentation only and never imply source access.
