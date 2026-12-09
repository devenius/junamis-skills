# Blocks and relations

## Blocks

A `blocks` field stores an ordered array of objects where each object has its own schema. It is the standard way to build page layouts, form builders and mixed content sections.

```ts
import type { Block, Field } from 'payload'

const Quote: Block = {
  slug: 'quote',
  interfaceName: 'QuoteBlock',
  fields: [
    { name: 'text', type: 'textarea', required: true },
    { name: 'attribution', type: 'text' },
  ],
}

export const layout: Field = {
  name: 'layout',
  type: 'blocks',
  minRows: 1,
  maxRows: 20,
  blocks: [Quote],
}
```

Key properties:

- `slug` - required; stored on each row as `blockType` and used to resolve the schema.
- `fields` - the block schema.
- `interfaceName` - generates a reusable TypeScript interface and GraphQL type.
- `blockName` - an optional per-row editorial label, separate from the shared block label. Hide with `admin.disableBlockName`.
- `imageURL`/`images` - thumbnails in the block drawer.
- `filterOptions` on the blocks field - restrict allowed blocks from sibling data. Saved blocks that become disallowed fail validation.

### Designing a block library

- One block per meaningful content variant; keep each small.
- Prefer a typed block over a group with many optional fields.
- Decide whether blocks may nest and cap depth. Unbounded nesting is hard to render, validate and migrate.
- Store block IDs if editors reorder, comment on or localize individual blocks.
- Share blocks by file, or use `blockReferences` for a single canonical definition. Referenced blocks are isolated from the collection config and their access control cannot see collection data.
- Render an unknown block as a loud error, not a silent skip.

### Nested uniqueness gotcha

`unique: true` on a field inside a block creates a collection-wide index. Two documents cannot share the value, and on MongoDB documents without the block collide on `null`. For per-document uniqueness, use a custom `validate` on the blocks field that inspects the rows.

## Relationships

```ts
{
  name: 'author',
  type: 'relationship',
  relationTo: 'users',
  required: true,
}

{
  name: 'related',
  type: 'relationship',
  relationTo: ['posts', 'pages'],
  hasMany: true,
}
```

- `relationTo` accepts one slug, an array of slugs (polymorphic) or, in newer versions, richer configuration.
- `hasMany` makes a to-many relation.
- `filterOptions` can restrict selectable documents in the admin and API.
- `depth` on reads controls population: `0` returns IDs, `1` objects, higher follows nested relations. Deep population is a common performance cost.
- Polymorphic relations require a discriminator (`relationTo`) in the stored value; renderers must handle every target type.

## Upload fields

```ts
{
  name: 'hero',
  type: 'upload',
  relationTo: 'media',
}
```

The field references a document in an upload-enabled collection. `displayPreview` controls the admin preview. Access to the file is governed by the media collection's `read` access, not by the field.

## Join fields

A `join` field is virtual: it exposes a reverse relationship without storing a column.

```ts
{
  name: 'posts',
  type: 'join',
  collection: 'posts',
  on: 'author',
}
```

It is useful for admin list views and read models. It is not a substitute for an explicit query when you need filtering or pagination at scale.

## Arrays, groups and tabs

- `array` - repeatable homogeneous rows. Use `minRows`/`maxRows`, and give rows stable IDs if they are reordered.
- `group` - a single nested object with a keyed path.
- `tabs` - named tabs store under their own keys; unnamed tabs are layout-only.
- `collapsible` and `row` - layout only, no stored value.

## Reference or embed?

| Reference (`relationship`/`upload`) | Embed (`group`/`array`/`blocks`) |
|---|---|
| Target has identity, URL, lifecycle | Fragment lives only in the parent |
| Reused across documents | Authored for one parent |
| Edited independently | Changes with the parent version |
| Queryable or listable on its own | Always read through the parent |
| Different access than the parent | Inherits parent access |

A reference can dangle; an embed can go stale. Choose deliberately and record the delete policy.

## Delete behavior

Payload does not infer your intent. Before deleting a referenced document, decide:

- **Restrict** - refuse while references exist (check with a query or a hook).
- **Cascade** - delete or update dependents in a beforeDelete hook.
- **Set null** - clear the reference and surface the gap.

Write the policy down, implement it, and test it by deleting a referenced target on a copy.
