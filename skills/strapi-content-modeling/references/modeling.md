# Modeling in Strapi

Checked 2026-12-09 against Strapi 5 documentation. Schema parameters are version-dependent; confirm against the detected version.

## Where models live

| Model | Location | Created by |
|---|---|---|
| Content type (collection or single) | `src/api/<api-name>/content-types/<name>/schema.json` | Content-Type Builder or `strapi generate` |
| Component | `src/components/<category>/<name>.json` | Content-Type Builder or manually |
| Lifecycle hooks | `src/api/<api-name>/content-types/<name>/lifecycles.js|ts` | Manually |

The Content-Type Builder writes these files. A change made in the admin is therefore a code change: review the diff, commit it, and deploy it like any other.

## Content type schema

```json
{
  "kind": "collectionType",
  "collectionName": "articles",
  "info": {
    "singularName": "article",
    "pluralName": "articles",
    "displayName": "Article",
    "description": ""
  },
  "options": {
    "draftAndPublish": true
  },
  "attributes": {
    "title": { "type": "string", "required": true, "maxLength": 120 },
    "slug": { "type": "uid", "targetField": "title", "required": true },
    "body": { "type": "richtext" }
  }
}
```

- `kind` is `collectionType` or `singleType`; single types have no `kind` ambiguity but still store one entry.
- `collectionName` is the database table name. Changing it after data exists is a migration, not a rename.
- `singularName` and `pluralName` drive API routes and should be kebab-case.
- `options.draftAndPublish` defaults to `true` in the admin builder and `false` from the interactive CLI. Set it explicitly.
- `options.privateAttributes` removes attributes from responses; it is not authorization.
- `pluginOptions.i18n.localized` on the type and on each field controls localization.
- `pluginOptions.content-manager.visible` and `content-type-builder.visible` hide a type from the admin without deleting it.

## Fields

| Category | Types |
|---|---|
| String | `string`, `text`, `richtext`, `enumeration`, `email`, `password`, `uid` |
| Date | `date`, `time`, `datetime`, `timestamp` |
| Number | `integer`, `biginteger`, `float`, `decimal` |
| Generic | `boolean`, `json` |
| Strapi-specific | `media`, `relation`, `customField`, `component`, `dynamiczone` |
| i18n-only | `locale`, `localizations` (only when i18n is enabled) |

Common validators: `required`, `min`, `max`, `minLength`, `maxLength`, `default`, `unique`, `private`, `configurable`.

- `uid` can derive from `targetField` (for example a slug from a title). The result must match `[A-Za-z0-9-_.~]`.
- `unique` is a Strapi validation. With Draft & Publish it is skipped for drafts and enforced at publish. Add a `column.unique` database constraint only if you accept that drafts can bypass it.
- `column: { notNullable, defaultTo, type, args }` maps to the Knex table builder and is an advanced, experimental area. Use it deliberately.

## Relations

```json
{
  "attributes": {
    "author": {
      "type": "relation",
      "relation": "manyToOne",
      "target": "api::author.author",
      "inversedBy": "articles"
    }
  }
}
```

```json
{
  "attributes": {
    "articles": {
      "type": "relation",
      "relation": "oneToMany",
      "target": "api::article.article",
      "mappedBy": "author"
    }
  }
}
```

Rules:

- One side is the owner and declares `inversedBy` (or no inverse at all for a unidirectional relation). The other side declares `mappedBy`.
- An inverse side without a matching owner prevents boot with an explicit error.
- One-to-many is declared as the pair `manyToOne` on the owner and `oneToMany` on the inverse.
- Many-to-many can be unidirectional or bidirectional; if bidirectional, apply the same owner/inverse rule.
- Strapi does not choose your delete policy. Decide at the application level: restrict deletion, cascade deliberately, or null the relation. Test what happens to a published article when its author is deleted.

Use a relation when the target has its own identity and lifecycle. Use a component when the data is owned by the parent and never exists alone.

## Components

```json
// src/components/sections/hero.json
{
  "collectionName": "components_sections_heroes",
  "info": { "displayName": "Hero", "icon": "layout" },
  "options": {},
  "attributes": {
    "heading": { "type": "string", "required": true },
    "image": { "type": "media", "multiple": false, "allowedTypes": ["images"] }
  }
}
```

```json
// attribute on the content type
"hero": { "type": "component", "repeatable": false, "component": "sections.hero" }
```

- Components are stored under `src/components/<category>/` and referenced as `<category>.<name>`.
- `repeatable: true` allows an ordered list; `false` allows one.
- A component can nest other components and relations. Deep nesting makes API responses large and migration harder; keep it shallow.
- An optional `info.preview` image shows in the dynamic-zone picker. It must be committed to `public/`, not the Media Library.

## Dynamic zones

```json
"body": {
  "type": "dynamiczone",
  "components": ["sections.rich-text", "sections.image", "sections.quote"]
}
```

- The editor chooses order and which components to add.
- Every listed component must exist; a missing one now prevents boot.
- Each entry carries a runtime component identifier (`__component` in the response). Renderers must handle unknown components gracefully.
- Keep the allowed set small and stable. A dynamic zone with twenty components is a rendering and migration liability.

## Localization and publishing flags

```json
{
  "pluginOptions": { "i18n": { "localized": true } },
  "options": { "draftAndPublish": true },
  "attributes": {
    "title": {
      "type": "string",
      "pluginOptions": { "i18n": { "localized": true } }
    },
    "sku": { "type": "string" }
  }
}
```

- Type-level i18n creates the `locale` and `localizations` attributes.
- Field-level `localized: true` means the value differs per locale; otherwise it is shared.
- Decide both flags before creating content. Toggling them later changes stored rows and API shape.

## Evolving a schema

| Change | Risk | Approach |
|---|---|---|
| Add an optional field | Low | Deploy; backfill only if readers need a value |
| Add a required field | Medium | Make it optional first, backfill, then require |
| Rename an attribute | High: data appears lost | Add the new attribute, migrate values, keep the old one until consumers move, then remove |
| Change a type | High | New attribute plus migration; never rely on schema sync to convert |
| Move fields into a component | High | Create the component, migrate, update consumers, remove old fields |
| Change `collectionName` | High | Explicit database migration, not a schema edit |
| Enable i18n or Draft & Publish | Medium | Test on a copy; consumers see new fields and different responses |
| Delete an attribute | Data loss | Export first; confirm no consumer reads it |

Schema sync reconciles the database with the schema at boot and can drop removed objects. For any high-risk row, write a migration under `database/migrations`, dry-run it on a copy, and keep a backup plus a rollback.
