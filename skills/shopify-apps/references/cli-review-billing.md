# CLI, review and billing

## When to load this reference

Load when scaffolding, deploying or automating an app; preparing an App Store submission; or implementing charges.

## Shopify CLI

Install globally by default, or pin `@shopify/cli` as a local dev dependency for team consistency. Since CLI 3.59.0 the `@shopify/app` package is bundled.

| Command | Purpose |
|---|---|
| `shopify app init` | Create an app from a template |
| `shopify app dev` | Build, tunnel and preview on a dev store |
| `shopify app generate extension` | Add an extension of a chosen type |
| `shopify app deploy` | Create and release an app version |
| `shopify app function typegen` | Regenerate types from the input query |
| `shopify app function replay` | Re-run a captured Function execution locally |

Apps use a conventional structure with an `extensions/` directory and `shopify.app.toml`. Deploying in CI uses the same `deploy` command.

CLI telemetry is on by default; opt out with `SHOPIFY_CLI_NO_ANALYTICS=1`, `OPT_OUT_INSTRUMENTATION=true`, or `DO_NOT_TRACK=1` (CLI 5.1.0+).

## App versions

Configuration and all extensions are versioned together. `deploy` releases a version; the previous one can be restored. A version containing an extension that requires review cannot release until approved. Allow several minutes for stores to pick up a new version.

## App Store review requirements

Grouped from Shopify's published requirements:

**Policy**
- Operate within Shopify's platform: session-token auth, Shopify checkout only, no theme downloads, factual claims, unique app, no marketplace-style storefronts, no off-platform POS, explicit buyer consent for charges, browser extensions optional, web-based app.
- Bill through Shopify App Pricing or the Shopify Billing API.

**Functionality**
- No critical or even minor blocking errors; a usable UI; accurate data sync.
- Use Shopify APIs and a consistent embedded experience.
- Use the latest App Bridge and the GraphQL Admin API (GraphQL-only for new public apps).
- Admin extensions must be feature-complete with no promotions or ads.
- Install only from a Shopify surface, authenticate immediately, redirect to the UI, and re-authenticate on reinstall.

**Security**
- Valid TLS certificate.
- Expiring offline access tokens for public apps.
- Only necessary scopes, with justification for sensitive ones.
- Protected customer data approval where personal data is returned.

**Listing and submission**
- Unique, consistent app name and accurate pricing.
- Truthful listing, clear assets and description.
- Demo screencast in English (or with English subtitles).
- Working test credentials without 2FA/OTP/SSO, or static codes.
- Emergency developer contact configured.
- Submission limits: one new app in review at a time; each already-published app needs 10+ paid installs from active stores on paid plans.
- Automated checks on the review page must pass.

Statuses: Draft, Submitted, Paused, Reviewed, Published. Rejection or a pause comes with required fixes; resubmit after addressing them.

## Billing

Two paths:

1. **Shopify App Pricing** (default and recommended): define plans in the submission form; Shopify hosts the plan page and handles trials, proration, upgrades, downgrades, chargebacks and payouts. Usage charges can be sent through the App Events API.
2. **Manual Pricing with the Billing API** (legacy but supported): your own pricing page and `appSubscriptionCreate`/`billing.request` integration. Needed for one-time purchases and models App Pricing does not yet support.

Every app charge on the App Store must go through Shopify billing. The app must correctly accept, decline and re-request approval, including after reinstall, and must let merchants upgrade and downgrade without contacting support or reinstalling. Charges are added to the merchant's Shopify invoice; revenue share applies. Retrieve the merchant's billing currency with `shopBillingPreferences` if you display localized prices.

## Pre-submission checklist

- App type and distribution correct.
- GraphQL-only Admin API; latest App Bridge; TLS valid.
- Expiring offline tokens.
- Minimum scopes justified.
- Embedded experience works incognito.
- Billing works end to end, including decline and plan change.
- Listing, pricing, screencast, test credentials and emergency contact complete.
- Compliance webhooks configured.
- Protected customer data approval if needed.
- Automated checks pass.
- App version deployed and tested on a fresh dev store.
