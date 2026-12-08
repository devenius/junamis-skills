# Schemas and type-safe queries

## When to load this reference

Load when designing a Zod schema, adding cross-collection references, writing or fixing `getCollection`/`getEntry`, filtering drafts, sorting entries, or generating routes from content.

## Schema design

Import `z` from `astro/zod`. In Astro 7 this re-exports Zod 4, so Zod 4 syntax and limitations apply.

```ts
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().max(160),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    category: z.enum(['engineering', 'design', 'product']),
  }),
});
```

Guidelines:

- **Coerce dates.** YAML dates arrive as strings; `z.coerce.date()` produces a real `Date`.
- **Prefer defaults to optional.** A default keeps downstream code free of `undefined` checks.
- **Constrain enums and ranges.** They catch typos that a plain string hides.
- **Avoid `z.any()`.** It disables exactly the safety the collection exists for.
- **Strictness matters.** Unknown frontmatter keys are dropped unless the object is strict, so declare every field you consume.
- **Refine sparingly.** `image().refine()` is documented as unsupported; validate the surrounding data instead.

## References

```ts
import { defineCollection, reference } from 'astro:content';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
  schema: z.object({
    author: reference('authors'),
    relatedPosts: z.array(reference('blog')),
  }),
});
```

A reference becomes `{ collection, id }` in `data`. Resolve it with `getEntry(entry.data.author)` or `getEntries(entry.data.relatedPosts)`. Do not assume the referenced entry exists; a broken reference surfaces at query time, so handle `undefined`.

## Querying

```ts
import { getCollection, getEntry, getEntries } from 'astro:content';

const posts = await getCollection('blog');
const post = await getEntry('blog', 'hello-world');
const drafts = await getCollection('blog', ({ data }) => data.draft);
```

- `getCollection(name, filter?)` returns an array. The filter receives the entry (`id`, `data`).
- `getEntry(collection, id)` returns one entry or `undefined`.
- `getEntry({ collection, id })` also accepts a resolved reference object.
- `getEntries([...])` resolves several references.

### Always sort

The order of `getCollection()` is non-deterministic and platform-dependent. Sort explicitly:

```ts
const posts = (await getCollection('blog'))
  .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
```

### Filter drafts once

```ts
// src/lib/content.ts
import { getCollection, type CollectionEntry } from 'astro:content';

export async function publishedPosts(
  includeDrafts = !import.meta.env.PROD,
): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog');
  return posts
    .filter((p) => includeDrafts || p.data.draft !== true)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}
```

Every page imports the helper, so production and dev agree and no page forgets the filter.

## Rendering entries

```ts
import { getEntry, render } from 'astro:content';

const entry = await getEntry('blog', 'hello-world');
if (!entry) throw new Error('Entry not found');
const { Content, headings, remarkPluginFrontmatter } = await render(entry);
```

`render()` returns the `<Content />` component, the headings, and frontmatter modified by Markdown plugins. Pass custom MDX components through `<Content components={...} />`.

## Typing props

```ts
import type { CollectionEntry } from 'astro:content';

interface Props { post: CollectionEntry<'blog'>; }
const { post } = Astro.props;
```

The type follows the schema, so it updates when the schema does.

## Route generation

### Prerendered (default)

```ts
// src/pages/posts/[id].astro
export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}
const { post } = Astro.props;
```

The file must map every entry to a param. A duplicate `id` produces one page, not an error.

### On demand

```ts
// src/pages/posts/[id].astro
export const prerender = false; // unnecessary in output: 'server'
const { id } = Astro.params;
const post = id ? await getEntry('blog', id) : undefined;
if (!post) return Astro.redirect('/404');
```

Returning a 404 `Response` is better than redirecting for a missing resource; choose deliberately.

## Failure checklist

- [ ] Query returns the expected count.
- [ ] Drafts are excluded from the production build.
- [ ] Entries are sorted in every list.
- [ ] References resolve or are handled when missing.
- [ ] Route params are unique.
- [ ] The schema rejects a deliberately invalid entry.
