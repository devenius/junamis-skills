# Content collections and the content layer

## When to load this reference

Load when creating a collection, migrating an older `src/content/` setup, choosing a loader, or debugging an empty or stale `getCollection()` result.

## Mental model

A collection has three parts:

1. **Source** — a loader that reads entries from files, a CMS, a database or an API.
2. **Shape** — an optional Zod schema that validates each entry and produces TypeScript types.
3. **Store** — the content layer, a persisted data store that lets queries run without re-reading the source on every request.

In current Astro, build-time collections are declared in `src/content.config.ts`. Live collections are declared separately in `src/live.config.ts`.

```ts
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
  }),
});

const authors = defineCollection({
  loader: file('src/data/authors.json'),
  schema: z.object({ name: z.string(), portfolio: z.url() }),
});

export const collections = { blog, authors };
```

## Built-in loaders

| Loader | Source | Notes |
|---|---|---|
| `glob({ base, pattern })` | A directory of Markdown, MDX, Markdoc, JSON, YAML or TOML files | Generates an id from the filename; a frontmatter `slug` overrides it; supports a custom `generateId` |
| `file(path)` | One JSON, YAML or TOML document | Each entry must carry a unique `id`; accepts a custom `parser` for CSV or nested JSON |

A custom loader implements the Content Loader API when the source is remote or non-standard. A loader that calls `renderMarkdown()` gets the same Markdown pipeline as `glob()`.

## Build-time versus live

| Property | Build-time | Live |
|---|---|---|
| Config file | `src/content.config.ts` | `src/live.config.ts` |
| Definition | `defineCollection` | `defineLiveCollection` |
| Loader contract | `load` | `loadCollection` / `loadEntry` |
| Query functions | `getCollection`, `getEntry` | `getLiveCollection`, `getLiveEntry` |
| Persistence | Content layer store | Returned directly per request |
| MDX | Supported | Not supported |
| Runtime image optimization | Supported | Not supported |
| Adapter | Only for on-demand routes | Required |

Use a build-time collection by default. Live collections trade build speed for request freshness; they are a poor fit for a blog and a good fit for inventory, previews or per-user data.

## Entry identity

- `glob()` produces URL-friendly ids from filenames; uppercase may be lowered.
- Frontmatter `slug` overrides the id and may contain `/` for nested URLs.
- `file()` requires an explicit `id` in each entry.
- Ids become route params. Duplicate ids silently overwrite routes, so check uniqueness before `getStaticPaths()`.

## Sync and generated types

- `astro dev` and `astro build` sync the content layer and generate the `astro:content` module.
- `astro sync` regenerates types without a full build.
- After editing a schema, restart the dev server or sync; otherwise `CollectionEntry<'blog'>` is stale and the editor reports old fields.
- TypeScript needs `strictNullChecks` and `allowJs` when the project does not use Astro's `strict` or `strictest` tsconfig.

## Legacy projects

Older Astro majors (before the content layer) used `src/content/config.ts` with `type: 'content'` or `type: 'data'` collections and directory-based entries. Current Astro uses loaders. If discovery finds the older shape:

1. Record the major and the existing entry locations.
2. Keep the site building while you migrate one collection at a time.
3. Replace `type: 'content'` with a `glob()` loader over the same directory.
4. Replace `type: 'data'` with `file()` or `glob()`.
5. Move the config to `src/content.config.ts`.
6. Re-run queries and confirm counts and ids before deleting the old config.

Do not mix advice from the two models in one explanation.

## Checklist

- [ ] The collection is exported from the `collections` object.
- [ ] The loader base and pattern match the real files.
- [ ] The schema covers every field the templates read.
- [ ] Ids are unique and route-safe.
- [ ] Types were regenerated after the last schema change.
- [ ] Build-time versus live was chosen deliberately.
