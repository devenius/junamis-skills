# Catalog

## When to load this reference

Load when modeling or changing products, variants, options, categories, collections, tags or types, or when deciding how catalog records link to pricing, inventory and sales channels.

## Product model

| Record | Role |
|---|---|
| `Product` | Top-level merchandise item: title, description, handle, status, images, type, collection, tags, categories |
| `ProductVariant` | Sellable unit: SKU, option values, price set link, inventory item link |
| `ProductOption` / `ProductOptionValue` | Defines a dimension such as Color or Size and its values |
| `ProductCategory` | Hierarchical classification; a product may belong to several |
| `ProductCollection` | Curated grouping, often seasonal or editorial |
| `ProductTag` | Free-form labels for filtering and search |
| `ProductType` | Coarse type used for rules such as tax overrides |

A product is not sellable by itself: the variant is. Prices, inventory and cart lines attach to the variant.

## Creating a product safely

```ts
const productService = container.resolve(Modules.PRODUCT)

const product = await productService.createProducts({
  title: "Medusa Shirt",
  options: [{ title: "Color", values: ["Black", "White"] }],
  variants: [{ title: "Black Shirt", options: { Color: "Black" } }],
})
```

- Use the Product Module service or the core product workflows; they keep options, variants and links consistent.
- Give each variant a unique SKU and the option values that identify it.
- Link the variant to a price set (Pricing) and an inventory item (Inventory) when it is physically sold.
- Set `requires_shipping` on the inventory item for physical goods; digital goods can disable it.
- Publish deliberately: status and sales-channel links decide visibility, not just existence.

## Organization

- Categories are hierarchical and many-to-many with products.
- Collections and tags are flat groupings; use them for merchandising and search facets.
- Types drive rule matching, including tax rate overrides.
- Changing organization is cheap and reversible; changing a variant's identity is not, because carts, orders and inventory refer to it.

## Links that matter

| Link | Effect |
|---|---|
| Product ↔ Sales Channel | Product is listed only in linked channels |
| Variant ↔ Price Set | Price resolution per currency and region |
| Variant ↔ Inventory Item | Stock, reservations and fulfillment |
| Stock Location ↔ Sales Channel | Which location serves a channel's carts |
| Product ↔ Category/Collection/Tag/Type | Filtering, merchandising, tax rules |

## Lifecycle rules

- Deactivate or unpublish before deleting; historical orders reference product data snapshotted at purchase.
- Do not rename a variant's option semantics in place; create a new variant and migrate.
- Bulk edits should run in bounded batches through workflows, not ad-hoc SQL.
- Inventory kits model bundles and multi-part products; the kit consumes member items, so test availability and reservation together.
- Imports must validate currency, region and channel references before creating variants.

## Review checklist

- Every sellable variant has a price for each target region currency.
- Every physical variant has an inventory item and a stock location that serves its channel.
- Visibility is tested from the Store API for each channel.
- Categories, tags and type are intentional, not accidental duplicates.
- Deletions are blocked or replaced by archival when history exists.
