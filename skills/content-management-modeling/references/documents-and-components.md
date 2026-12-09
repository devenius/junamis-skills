# Documents, collections, components and blocks

Load this when choosing the unit of identity, grouping content, or modeling reusable and heterogeneous sections.

## Units

| Unit | Definition | Owns |
|---|---|---|
| Document | One addressable, versioned entry with a lifecycle | Identity, URL, publication state, top-level fields |
| Collection | A set of documents sharing a shape | Schema, access rules, query surface |
| Component | A reusable structured fragment with a fixed contract | Its fields; no independent URL or lifecycle |
| Block | One variant in an ordered heterogeneous list | Its discriminator, fields and position |
| Singleton or global | One entry per environment, such as site settings | Configuration-like content reused everywhere |

Choose the document boundary by asking: does this thing get its own URL, version and publication event? If yes, it is a document. If it only exists to compose a parent, it is a component or block.

## Collections

Group by shape, not by navigation. Two menus with different fields are different collections even if they appear in one menu. One collection may serve many routes; a route may compose several collections.

For each collection decide:

- required fields and the field that makes it publishable;
- whether entries are ordered, and by what;
- whether it is localized per field or per document;
- who may read, create, edit and delete;
- what a consumer receives by default versus on request.

Avoid a "pages" collection with a union of every field. It defeats validation and makes consumers defensive. Prefer several collections with shared components.

## Components

A component should have a name that states its purpose, a small required core, and optional refinements that cannot contradict each other.

Good component boundaries:

- `seo` (title, description, canonical override, image, noindex);
- `address` (lines, locality, region, postal code, country);
- `cta` (label, href or target reference, style variant);
- `media` (asset reference, alt, caption, credit, rights).

Bad component boundaries:

- `section` with fifteen optional fields covering unrelated layouts;
- `text` that accepts raw HTML for every consumer;
- `link` that stores a title copied from the target instead of referencing it.

A component used by one document is still fine if it clarifies the model, but do not create a component merely to shorten a flat list of fields.

## Blocks

Model a page body as an ordered list of typed blocks:

```text
body: Block[]
Block = Hero | Prose | Quote | MediaGallery | Embed | CallToAction
```

Rules:

- Each variant has a discriminator and its own schema.
- Order is meaningful and preserved.
- Unknown variants fail loudly in the renderer, not silently.
- Embeds reference an entry or asset, or carry a validated URL; they do not carry arbitrary HTML.
- Cap nesting. One level of blocks inside prose is usually enough; deeper nesting is hard to edit, render, validate and migrate.
- Give blocks stable IDs if editors reorder, comment on, localize or schedule them individually.
- Provide a renderer per variant and a default fallback that reports the unknown type.

## Naming and contracts

- Use domain names (`publishAt`, `byline`, `relatedProducts`), not UI names (`field3`, `leftColumn`).
- Use one convention for casing and plurals across the whole model.
- Name booleans as assertions (`isFeatured`), dates with their meaning (`publishedAt`, `updatedAt`), and references with their target (`authorId`).
- Keep units and time zones explicit in the field name or documentation (`priceMinor`, `durationMinutes`, `startsAt` in UTC).
- Document every field's meaning, allowed values and whether it is localized, required or deprecated.

## Review checklist

- One example entry per collection can be written and rendered.
- Every field is read by a consumer or written by an editor; dead fields are removed.
- Required means invariant, not merely common.
- Blocks cover the real page shapes without a catch-all rich-text escape hatch.
- The model reads the same way to an editor and to an API client.
