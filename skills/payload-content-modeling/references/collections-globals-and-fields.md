# Collections, globals and fields

## Choosing the document unit

| Unit | Use when | Trade-off |
|---|---|---|
| Collection | Many documents share a schema, have their own lifecycle, URL or version | Gets full CRUD, pagination, auth and upload options |
| Global | Exactly one document: navigation, footer, settings, banner | No create/delete; only find and update endpoints |
| Auth collection | The document is a user who can log in | Adds login, logout, refresh, verify, reset and `me` operations |
| Upload collection | The document is a file with metadata | Adds filename, mime type, filesize and sizes |

A collection with a single document is usually a global. A global that needs a list of many items is usually a collection.

## Collection essentials

```ts
import type { CollectionConfig } from 'payload'

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', '_status'] },
  versions: { drafts: true },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
  ],
}
```

Options that change behavior materially:

- `slug` - URL and API identifier; kebab-case.
- `fields` - the schema.
- `access` - per-operation rules (owned by `payload-access-control`).
- `hooks` - lifecycle side effects.
- `versions` / `versions.drafts` - history and drafts.
- `upload` - file support.
- `auth` - authentication.
- `timestamps` - `createdAt`/`updatedAt`; disable only with a reason.
- `trash` - soft deletes.
- `orderable` - drag-and-drop ordering with fractional indexes.
- `indexes`, `defaultSort`, `lockDocuments`, `defaultPopulate`, `forceSelect`.
- `admin` - `useAsTitle`, `group`, `hidden`, `defaultColumns`, `preview`, `livePreview`, `listSearchableFields`.

`useAsTitle` should point at a real field, not the ID. If it points at a relationship, only the ID is shown; create a virtual field for the related title.

## Global essentials

```ts
import type { GlobalConfig } from 'payload'

export const Header: GlobalConfig = {
  slug: 'header',
  fields: [
    {
      name: 'items',
      type: 'array',
      maxRows: 8,
      fields: [{ name: 'page', type: 'relationship', relationTo: 'pages', required: true }],
    },
  ],
}
```

Globals support `access`, `hooks`, `versions`, `admin`, `localized` fields and `graphQL` options. They are read with `payload.findGlobal` and written with `payload.updateGlobal`; REST exposes only `GET` and `POST` under `/api/globals/{slug}`.

## Field types

| Category | Types | Notes |
|---|---|---|
| Scalar | `text`, `textarea`, `email`, `number`, `checkbox`, `date`, `code`, `json`, `point` | `point` is not supported by SQLite yet. |
| Choice | `select`, `radio` | Prefer constrained options over free text when consumers branch. |
| Relational | `relationship`, `upload`, `join` | `join` is a virtual reverse relationship. |
| Structured | `array`, `blocks`, `group`, `tabs`, `collapsible`, `row` | Layout-only fields do not store data. |
| Rich content | `richText` | Requires a rich-text editor package. |
| Special | `ui` | Renders a custom component; stores nothing. |

## Field options that matter

- `name` - unique among siblings; becomes the API key, column and GraphQL field. Avoid hyphens and leading digits.
- `required` - enforce a real invariant. Adding it to populated collections breaks old documents.
- `defaultValue` - static value or function of `user`, `locale`, `req`. A changed default reinterprets old documents.
- `validate` - return `true` or an error string; `ctx` includes `data`, `siblingData`, `operation`, `path`, `id`, `req` and `event` (`onChange` or `submit`). Gate expensive checks on `event === 'submit'`.
- `localized` - stores a value per locale. Toggling on a populated field changes the stored shape; plan a migration.
- `access` - field-level read/create/update. Not the same as `admin.hidden`.
- `hidden` - removed from every API response and the admin. It still exists in the database.
- `index` - add for fields used in filters, sorts and `listSearchableFields`.
- `unique` - database-level uniqueness; see the block caveat in `blocks-and-relations`.
- `admin.condition` - show/hide in the admin only. It is not validation and not security.
- `admin.description`, `admin.position`, `admin.width` - editorial ergonomics.
- `hooks` - field-level `beforeValidate`, `beforeChange`, `afterChange`, `afterRead`.

## Validation strategy

1. Use built-in constraints (`required`, `min`, `max`, `minRows`, `maxRows`, `unique`) where they express the rule.
2. Add custom `validate` for cross-field rules and external checks.
3. Keep validation on the server; admin-side validation is convenience.
4. Return actionable messages; localize them with `req.t` when the project supports it.
5. Test both a valid and an invalid document through the API, not only through the admin.

## Reserved and dangerous names

`__v`, `salt`, `hash` and `file` are reserved. `_status` is injected with the Postgres adapter when drafts are enabled; avoid a bare `status` field too until confirmed against the installed adapter. Hyphenated names break GraphQL generation. Renaming a field changes its database column and API key; treat it as a migration.

## Schema evolution

- Add optional, backfill, then make required in a later release.
- Keep old and new fields readable for at least one deploy window.
- Version enum-like values: keep a deprecated value until content is migrated.
- Test on a copy of real content and compare rendered output, not only counts.
- Regenerate types after every config change and commit the generated file if the project does.
