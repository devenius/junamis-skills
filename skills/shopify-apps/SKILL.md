---
name: shopify-apps
description: "Use when building, packaging or shipping a Shopify app: embedded app structure and App Bridge, ID-token/token-exchange authentication, access scopes and expiring offline tokens, app extensions and theme extensions, Shopify Functions, checkout extensibility, Shopify CLI workflows, App Store review requirements, or app billing. Covers the app shell and distribution; use shopify-admin-api for the API calls themselves and shopify-hydrogen for storefronts."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shopify
  category: product-integrations
  kind: capability
---

# Shopify apps

## Purpose and activation

Build and ship a Shopify app that installs cleanly, authenticates correctly, extends the surfaces it targets and passes review without policy surprises. The deliverable is an app with a justified type, a session-token flow, a scoped token model, the right extension types, a repeatable CLI deploy and a billing path.

Activate when:

- scaffolding a new app or converting an existing service into an embedded Shopify app;
- an embedded app breaks in incognito, relies on cookies or local storage, or fails the App Bridge check;
- authentication must move from a hand-rolled OAuth redirect to ID tokens and token exchange;
- an app needs admin UI extensions, checkout UI, a theme app extension, a web pixel or a payment extension;
- business logic must run inside checkout, discounts, delivery or order routing as a Shopify Function;
- checkout customization still uses `checkout.liquid` or script tags;
- Shopify CLI setup, app versions, CI deploys or extension previews are unclear;
- the app is approaching App Store submission or needs billing;
- a merchant reports that an extension renders but cannot call the backend.

Shopify is proprietary hosted SaaS. The app runs on your infrastructure (or as an extension-only app hosted by Shopify); the platform itself cannot be self-hosted, and you never have access to its source.

## When not to use

- **Admin API queries, mutations, bulk jobs, webhooks or metafields.** Use `shopify-admin-api`; this skill covers the app shell around them.
- **Storefront, Hydrogen or Oxygen.** Use `shopify-hydrogen`.
- **Generic commerce modeling.** Use `ecommerce` and its children.
- **Generic OAuth/OIDC or session design outside Shopify.** Use `authentication-oauth-oidc`, `authentication-sessions` or `authentication-authorization`.
- **Payment processor implementation.** Use `payments`; this skill covers the Shopify payments extension packaging.
- **Theme development itself.** Use the storefront/theme guidance; here only the theme app extension boundary matters.
- **Generic deployment or CI mechanics.** Use `devops-deployment` and `devops-ci-cd`; this skill names the Shopify-specific commands.

## Project discovery

| Area | Evidence to collect |
|---|---|
| App type | Public, custom or extension-only; distribution method; whether a backend exists. |
| Surfaces | Embedded admin, App Home, admin actions/blocks/links, checkout, customer accounts, POS, theme, web pixel, payments. |
| API versions | Admin API version, extension API versions in `shopify.extension.toml`, CLI version. |
| Auth | Grant in use, token types, storage, refresh, App Bridge version, ID-token validation. |
| Scopes | Declared in `shopify.app.toml` versus granted on the installation. |
| Extensions | Each extension's type, target, bundle size, whether review is required. |
| Functions | Target, input query, output operations, language, test and replay path. |
| Checkout | Whether `checkout.liquid`, script tags or an upgraded extensibility setup is in use. |
| Billing | Shopify App Pricing or Billing API, plan model, trial, upgrade/downgrade path. |
| Submission | Listing assets, screencast, test credentials, emergency contact, protected customer data, compliance webhooks. |
| Acceptance | The install, extension and billing scenarios that prove completion. |

If the app type or distribution method is unknown, the extension and billing guidance may not apply; establish it first.

## Workflow

1. **Classify the app.** Choose public, custom or extension-only, and confirm the distribution method. Extension-only apps can use only custom distribution. Public apps face the full review requirements.
2. **Scaffold with Shopify CLI.** Run `shopify app init`, pick the template that matches the stack, and keep the generated `shopify.app.toml` as the source of truth. Prefer the official template over hand-rolling OAuth.
3. **Make it embedded and session-token-only.** Use the latest App Bridge. The app must work without third-party cookies or local storage, including in incognito. Never gate the UI on a `shop` query parameter before authentication.
4. **Implement the token flow.** The frontend obtains an ID token (JWT, one minute lifetime); the backend validates its claims and exchanges it for an access token. Use expiring offline tokens for background work and online tokens only for per-user actions.
5. **Declare the minimum scopes.** Put them in the app configuration, deploy, and verify what was granted. Write scopes imply read; approval-gated scopes need a documented need.
6. **Choose extension types by surface.** Admin UI extension for blocks/actions/links and App Home; checkout UI extension for checkout; theme app extension for storefront injection; web pixel for analytics; payments extension for payment customization. Generate with `shopify app generate extension` and commit the `shopify.extension.toml`.
7. **Put business logic in Functions, not UI hacks.** A Function receives a JSON input produced by its input query and returns operations. It is invoked by Shopify inside the customer journey, never directly by URL. Rust is strongly recommended for performance; JavaScript is supported; any language compiling to a conforming WebAssembly module is possible.
8. **Stay inside checkout extensibility.** Use checkout UI extensions, Functions, web pixels and payments extensions. Do not build new `checkout.liquid` or script-tag customizations; those surfaces are deprecated and sunset on dated milestones.
9. **Design billing.** For a new public app, use Shopify App Pricing, configured in the submission form. If a supported custom model requires it, use Manual Pricing with the Billing API. Support plan changes without reinstall.
10. **Prepare for review.** Meet the App Store requirements: latest App Bridge, GraphQL-only Admin API, TLS, expiring offline tokens, least scopes, Shopify billing, working UI, no promotions in admin extensions, an accurate listing, a demo screencast, test credentials without external auth, an emergency contact and compliance webhooks.
11. **Deploy as an app version.** `shopify app deploy` creates and releases a version containing configuration and extensions. Record the version, test it on a dev store, and know how to revert.
12. **Verify and report.** Exercise install, reinstall, incognito, token expiry, extension rendering, Function execution with `shopify app function replay`, billing approval and decline. State what was run and what was not.

## Correctness, security and operations

- **Authentication is not optional or deferrable.** Embedded apps must authenticate with ID tokens; OAuth must complete before the merchant can interact. On reinstall, authenticate again before showing workflow.
- **Validate ID tokens yourself if you do not use a template.** Check the HS256 signature with the client secret, then `exp`, `nbf`, `aud`, `iss` and `dest`. Reject failures with `401` before calling the token endpoint. Never trust a shop domain from the query string.
- **Separate token types.** Online tokens follow the staff member's permissions and last 24 hours or until logout. Offline tokens persist and are required for webhooks and jobs. Delegate tokens scope a subsystem. Read `expires_in`; do not hard-code lifetimes.
- **Keep secrets and tokens server-side.** The client secret never reaches the browser or an extension. UI extensions should call your backend, which holds the Admin token; they should not receive it. Store tokens encrypted and never log them.
- **Least privilege.** Request only what the feature uses. Protected customer data needs separate approval. Review is stricter for `read_all_orders`, payment mandates and checkout extension scopes.
- **Extensions are sandboxed and bounded.** UI extension bundles are limited to 64 KB compressed (128 KB for full-page customer account extensions). Request only the extension capabilities you use, handle network failures, and keep the UI accessible with Polaris guidance.
- **Functions are deterministic and fast.** They run on Shopify infrastructure during checkout, so they must be efficient, must not call external networks, and must handle large carts. The input query is the only data source. Test with replay against captured executions.
- **Checkout advice is version-dependent.** Extension APIs, Function APIs and checkout capabilities change quarterly. Confirm the versions in the extension TOML and the store's upgrade state before prescribing a target.
- **App versions are deployable units.** Configuration and all extensions release together. A bad version can be reverted, but review-required extensions block release until approved.
- **Operability.** Log install, scope changes, token refresh failures, webhook failures and billing events. Monitor the Dev Dashboard alerts for deprecations. Handle uninstall by honoring data-retention and redaction obligations.
- **Privacy and compliance.** Handle mandatory compliance webhooks, minimize retained customer data, and make deletion requests testable. Protected customer data access is a reviewed capability, not a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cookie-based session | App fails in incognito or after App Bridge update | Move to ID-token validation and token exchange; drop local storage for auth |
| Trusting the shop parameter | Request reaches a backend for an unauthenticated shop | Derive the shop from the verified ID token and validate `dest`/`iss` |
| Wrong token type | Background job gets `401` or acts as the wrong user | Use an expiring offline token for jobs; online only for interactive work |
| Non-expiring token | Review rejection or future API rejection | Migrate to expiring offline tokens with refresh |
| Over-broad scope | Review asks for justification or installation fails | Reduce scopes; verify granted scopes |
| Stale extension API version | Extension fails to deploy or render | Update the version in `shopify.extension.toml`; redeploy |
| Function too slow | Checkout errors or function timeouts on large carts | Move to Rust, trim the input query, benchmark with replay |
| Bundle over limit | Deploy fails | Remove dependencies, split responsibilities, measure compressed size |
| Token exposed to the extension | Admin token visible in browser devtools | Proxy through the backend; rotate the token |
| Billing not releasable | Charge cannot be accepted, declined or re-approved | Correct the Billing API or App Pricing implementation; support plan changes |
| Review blocked | Automated checks fail | Fix TLS, auth, listing, screencast, test credentials or emergency contact and rerun |
| Unhandled uninstall | Data retained without basis | Implement redaction and retention policy; test with a dev store |

Report a blocked app with: app type, distribution, extension types and versions, API version, exact CLI command, the error output, and what has been tested. Redact tokens, secrets, customer data and store-identifying details.

## Verification and completion criteria

Use the project's tooling and label results **passed**, **failed** or **not run**:

- **Install and reinstall:** a fresh dev-store install completes OAuth, lands on the UI, and a reinstall re-authenticates.
- **Incognito:** the embedded app works without cookies or local storage.
- **Token paths:** ID token with a bad signature, expired `exp`, wrong `aud` and wrong `dest` is rejected with `401`; an expiring offline token refreshes before expiry.
- **Scopes:** declared scopes equal the justified set; granted scopes are read back from the installation.
- **Extensions:** each extension builds, deploys, renders on its target and handles a backend failure.
- **Function:** `shopify app function replay` on a captured execution returns the expected operations for a normal and a large cart.
- **Checkout:** the customization works on the upgraded checkout, and no `checkout.liquid` or script tag is required.
- **Billing:** charge approval, decline, re-approval, upgrade and downgrade all work in a dev store.
- **Review readiness:** every App Store requirement relevant to the app is checked, automated checks pass, and the listing assets, screencast, test credentials and emergency contact exist.

Complete when install, auth, scopes, extensions, Functions, checkout, billing and review readiness are each evidenced, and residual unverified items are named. A local `shopify app dev` session is not proof that review will pass.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `shopify` | Platform context or family selection is unresolved | Family entry point |
| `shopify-admin-api` | The app reads or writes Admin data, runs bulk jobs or handles webhooks | API contract |
| `shopify-hydrogen` | A storefront accompanies the app | Storefront rendering |
| `api-design-graphql` | The app's own GraphQL schema or Admin query design needs review | Generic GraphQL |
| `authentication-authorization` | Your backend must authorize its own users or tenants | Your policy |
| `payments` | Payment flows or a payments extension is the core task | Payment processing |
| `security-supply-chain`, `security-secrets` | Extension dependencies or credential storage dominate | Security review |
| `devops-deployment`, `devops-ci-cd` | CLI deploys are wired into pipelines | Deployment mechanics |
| `testing-integration`, `observability` | Test harness or telemetry is missing | Name the gap |

## External recommendations

None. No Shopify recommendation is registered in `catalog/external-skills.yaml`. Shopify ships Hydrogen skills inside `@shopify/hydrogen`, but they cover the storefront toolkit, not app packaging; do not copy or bundle them. First-party fallback: this skill, its references and the official documentation below.

## Sources

Accessed 2026-12-09. Admin API version `2026-10`.

- Shopify, *About app authentication*: https://shopify.dev/docs/apps/build/authentication-authorization
- Shopify, *Access tokens*: https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens
- Shopify, *ID tokens*: https://shopify.dev/docs/apps/build/authentication-authorization/id-tokens
- Shopify, *Shopify API access scopes*: https://shopify.dev/docs/api/usage/access-scopes
- Shopify, *App extensions*: https://shopify.dev/docs/apps/build/app-extensions
- Shopify, *About Shopify Functions*: https://shopify.dev/docs/apps/build/functions
- Shopify, *Apps in checkout*: https://shopify.dev/docs/apps/build/checkout
- Shopify, *Create checkout validation*: https://shopify.dev/docs/apps/build/checkout/cart-checkout-validation/create-checkout-validation
- Shopify, *About Shopify CLI for apps*: https://shopify.dev/docs/apps/build/cli-for-apps
- Shopify, *App Store requirements*: https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements
- Shopify, *About billing for your app*: https://shopify.dev/docs/apps/launch/billing
- Shopify, *About Shopify API versioning*: https://shopify.dev/docs/api/usage/versioning

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [App architecture](references/app-architecture.md) | Structuring an embedded app, choosing grants and validating ID tokens |
| [Extensions and Functions](references/extensions-and-functions.md) | Selecting extension types, building Functions and staying inside checkout extensibility |
| [CLI, review and billing](references/cli-review-billing.md) | Scaffolding, deploying app versions, preparing for review and implementing billing |
| [Failure modes](references/failure-modes.md) | A symptom needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Confirming a version, requirement or date behind a claim |
