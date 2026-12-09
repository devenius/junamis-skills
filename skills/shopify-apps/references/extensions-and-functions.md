# Extensions and Functions

## When to load this reference

Load when choosing extension types, building a Shopify Function, or migrating checkout customization.

## Extension selection

| Surface | Extension type | Use for |
|---|---|---|
| Admin | Admin UI extension (block, action, link), App Home | Merchant-facing tools and landing pages |
| Checkout | Checkout UI extension | Fields, banners, validation UI inside checkout |
| Checkout and cart | Shopify Function | Discounts, payment methods, delivery options, validation, bundles |
| Storefront | Theme app extension | App blocks and app embeds injected into themes |
| Storefront analytics | Web pixel extension | Customer-event collection through the Web Pixels API |
| Payments | Payments extension | Payment customization and provider integration |
| Customer accounts | Customer account UI extension | Account-area experiences |
| POS | POS UI extension | Point-of-sale workflows |

Each extension is configured by `shopify.extension.toml` in its directory, with a target and API version. Configuration and extensions release together as one app version.

Bundle limits: UI extensions are capped at 64 KB compressed at deploy, except full-page customer account extensions at 128 KB.

## Shopify Functions

How a Function works:

1. You declare a target (for example a discount, cart validation or delivery option).
2. Shopify runs your input query and produces a JSON input document.
3. Your WebAssembly module computes output operations.
4. Shopify applies those operations inside the customer journey.

Key properties:

- Functions are never invoked by URL; Shopify invokes them as needed.
- Input is limited to the input query; do not assume access to external services at runtime.
- Output is a JSON document of operations, such as adding discount operations or validation errors.
- Rust is strongly recommended for performance; JavaScript templates and libraries are available; any language compiling to a conforming Wasm module can work.
- Function APIs are versioned with the quarterly API versions.
- Test with `shopify app dev` and `shopify app function replay` on captured executions.
- Some capabilities and custom apps are Plus-only; public apps can offer Functions on any plan where Shopify enables them.

```bash
shopify app generate extension --template cart_checkout_validation --name cart-checkout-validation
shopify app function typegen
shopify app function replay
```

Function code must be fast and bounded: large carts, many line items and complex conditions are the normal failure case. Prefer the smallest input query and the simplest output.

## Checkout extensibility

Valid customization types: checkout UI extensions, Functions, web pixel extensions and payments extensions. They are upgrade-safe, so merchants keep Shopify checkout releases.

Do not build new `checkout.liquid` or script-tag customizations. Documented sunset milestones at the check date included:

- `checkout.liquid` unsupported for the Information, Shipping and Payment steps;
- `checkout.liquid`, additional scripts and script tags sunset on Thank You and Order Status pages on 2025-08-28 (script tags for Plus), and script tags for non-Plus on 2026-08-26.

Confirm the current dates before planning a migration. Plan in-checkout, Thank You and Order Status upgrades together where possible.

## Theme app extensions

Use a theme app extension to add app blocks and embeds rather than editing a merchant's theme. Modifying theme files requires `write_themes` plus an exemption for public apps.

## Functions versus UI extensions

- Use a UI extension when the merchant or buyer must see or enter something.
- Use a Function when the platform must change its own backend decision: price, discount, delivery, payment availability, validation.
- Use both when a UI collects configuration that a Function later applies.

## Testing

- Preview each extension on its target with `shopify app dev`.
- Exercise the Function with a normal cart, an empty cart, a large cart and an edge condition.
- Replay a captured execution to debug deterministically.
- Check the extension bundle size before deploy.
- Confirm the extension still works after an app version release and a checkout upgrade.

## Common mistakes

- Putting Admin API calls or secrets inside a UI extension.
- Reaching for `checkout.liquid` because an old customization exists.
- Writing a Function that assumes network access.
- Skipping the input query and hard-coding values that should come from the cart.
- Deploying an extension with an outdated API version.
- Forgetting that an extension that needs review blocks the whole app version.
