# Data models and module links

## When to load this reference

Load when defining DML models, relationships or indexes, or when connecting data across modules with links and Query. Verified 2026-12-09.

## DML basics

```ts
// src/modules/blog/models/post.ts
import { model } from "@medusajs/framework/utils"

const Post = model.define("post", {
  id: model.id().primaryKey(),
  title: model.text(),
})

export default Post
```

- `model.define(tableName, schema)` uses a snake-case table name.
- Every model automatically has `created_at`, `updated_at` and `deleted_at`; do not declare them.
- Property helpers include IDs, text, numbers, booleans, enums, JSON, arrays, dates and nullable variants. Check the properties reference for the installed version rather than guessing a helper.
- A model represents a table, so any change needs a migration.

## Relationships inside one module

Use DML relations for models in the same module, for example a `Post` with many `Comment` records. Manage the relation through the service's generated methods or custom methods.

Do not create a DML relation to a model in another module. Module boundaries are enforced; the correct mechanism is a link.

## Indexes and constraints

Declare unique constraints, indexes and check constraints in the model where the DML supports them. Review the generated migration to confirm they reached the database. A uniqueness rule that exists only in application code will lose a race.

## Module links

A link associates two data models from different modules without breaking isolation.

```ts
// src/links/blog-product.ts
import BlogModule from "../modules/blog"
import ProductModule from "@medusajs/medusa/product"
import { defineLink } from "@medusajs/framework/utils"

export default defineLink(
  ProductModule.linkable.product,
  {
    linkable: BlogModule.linkable.post,
    isList: true,
  }
)
```

- Link files live in `src/links`.
- By default a link is one-to-one. `isList` on one side makes it one-to-many; `isList` on both sides makes it many-to-many.
- `alias` overrides the query relation name (available since v2.17.2).
- `deleteCascade` deletes linked records when the source is deleted through the link API.
- A third argument can set the link table name under `database.table`, which is useful after renaming a module or model.

## Link tables

- The table name is `module1_table1_module2_table2`, for example `product_product_blog_post`.
- Columns store only the linked record IDs, for example `product_id` and `post_id`.
- There are no foreign-key constraints. Cascade and cleanup are application responsibilities.
- Create or update link tables with `npx medusa db:sync-links` or `npx medusa db:migrate`.
- Removing a link file and syncing drops the table; confirm before doing it in production.
- Renaming a module or table makes Medusa treat the old link as deleted and ask to drop and recreate it. Persist the old name with the `database.table` option if that data matters.

## Querying linked data

Use Query (`query.graph`) rather than importing the other module's model:

```ts
const { data } = await query.graph({
  entity: "product",
  fields: ["id", "posts.*"],
  filters: { id: productId },
})
```

The relation name is the data model alias, or the link's `alias`. Query is a Medusa-container resource, so call it from a workflow or an API route with `req.scope`, not from inside an isolated module.

## Read-only and custom links

Links can be read-only, and link tables can carry extra columns. Both are documented features. When you add columns, define how they are written and read; the link service, not raw SQL, should own them.

## Checklist

- [ ] Relations within a module use DML; cross-module relations use links.
- [ ] Indexes and uniqueness constraints are present in the migration.
- [ ] `isList` matches the real cardinality on both sides.
- [ ] Cascade behavior is deliberate.
- [ ] Linked data is read through Query, not a cross-module import.
- [ ] Link files are synced in every environment.
