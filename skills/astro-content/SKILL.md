---
name: astro-content
description: "Use when Astro work centers on content rather than components: defining content collections, writing Zod schemas, querying with getCollection/getEntry, rendering Markdown or MDX, handling collection images, or connecting a CMS through a loader. Covers build-time versus live collections, the content layer, type-safe queries, drafts, and validation so content fails at build time instead of in production."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: astro
  category: full-stack
  kind: capability
---

# Astro content

Content in Astro is data with a contract. A collection names a set of structurally identical entries, a loader decides where they come from, and a schema decides what is valid. When those three agree, templates get typed data and a bad frontmatter field fails the build. When they drift, the site builds and then renders `undefined`, misses a draft filter, or ships an unoptimized image. This skill keeps the contract explicit.

## Purpose and activation

Use this skill to produce or review:

- a new or migrated content collection in `src/content.config.ts`;
- a Zod schema for frontmatter, JSON, YAML or CMS records;
- typed queries with `getCollection()`, `getEntry()` or `getEntries()`;
- rendered Markdown/MDX through `render()` and `<Content />`;
- collection-backed images through the schema `image()` helper;
- a CMS or database source wired through a custom or community loader;
- live collections in `src/live.config.ts` for request-time content.

Activate when the prompt names content collections, frontmatter schemas, Markdown/MDX rendering, content-layer loaders, CMS integration, or "my blog posts do not show up". Do not activate for islands and hydration directives (`astro-frontend`), output modes and endpoints (`astro-rendering`), or adapter choice (`astro-deployment`).

## When not to use

- A component hydrates incorrectly or an island directive is wrong: use `astro-frontend`.
- The question is static versus server output, middleware or an API endpoint: use `astro-rendering`.
- The question is which adapter to install or how to cache a deployed page: use `astro-deployment`.
- The task is generic Markdown prose, accessibility or CSS: use `frontend`, `frontend-accessibility` or `html-css`.
- The data lives in a database and the task is schema design, indexes or transactions: use `database` and only bring the query into Astro here.
- The task is test strategy for content: use `testing`; this skill supplies content-specific checks.
- The task is CMS content modeling or locale strategy independent of Astro: use `content-management-modeling` or `content-management-localization`; this skill keeps only the Astro loader, schema and query mechanics.

## Project discovery

Establish these before changing a collection:

| Area | Evidence to collect |
|---|---|
| Version | `node -p "require('astro/package.json').version"`, the lockfile, Node version, and any adapter version. |
| Collection model | Whether the project uses `src/content.config.ts` with loaders, or a legacy `src/content/` config with `type: 'content'`/`type: 'data'` from an older major. |
| Entries | Directories and files per collection, file extensions (`.md`, `.mdx`, `.json`, `.yaml`, `.toml`), nesting, and the id shape the loader generates. |
| Schemas | Existing `schema` objects, `reference()` fields, the `image()` helper, defaults, transforms and `.refine()` checks. |
| Query sites | Every `getCollection`, `getEntry`, `getEntries`, `render`, and any `CollectionEntry<'...'>` prop type. |
| Rendering | Whether pages are prerendered (default) or rendered on demand, and whether an adapter is installed. |
| Markdown pipeline | The configured processor (`satteri` default in Astro 7, or `unified`), plugins, syntax highlighting, and the MDX integration version. |
| Images | Where assets live (`src/` versus `public/`), the image service, authorized remote domains, and the asset cache directory. |
| Data source | Local files, CMS, database or API; authentication; rate limits; whether content must be fresh per request. |
| Acceptance | The observable check: `astro check`, a successful `astro build`, an entry count, a filtered draft list, or a rendered image URL. |

If the Astro major or the collection model cannot be determined, stop before editing. The content API changed across majors and a guess will silently break queries.

## Workflow

1. **State the outcome.** Name the collection, its source, its consumers, and the check that proves it works.
2. **Discover.** Complete the table above and run the existing build to capture a baseline.
3. **Choose the collection type.** Use a build-time collection for static or mostly static content, MDX, and image processing. Use a live collection only when the data must be fresh on each request and an adapter is present.
4. **Define or revise the loader.** Use `glob({ base, pattern })` for a directory of files, `file(path)` for one JSON/YAML/TOML document, a custom loader for a CMS or API, or a live loader in `src/live.config.ts`.
5. **Write the schema.** Model required fields, coerce dates, constrain enums, use `reference()` for cross-collection links, and use the `image()` helper for cover images. Prefer `.default()` and `.optional()` over untyped `any`.
6. **Migrate existing entries.** Fix frontmatter to satisfy the schema rather than loosening the schema to accept inconsistent data. Do it file by file with a build after each batch.
7. **Query type-safely.** Sort explicitly, filter drafts deliberately, and keep the filter in one place so a page cannot forget it.
8. **Render.** Use `render(entry)` and `<Content />`; pass custom components when MDX needs them.
9. **Generate routes.** Use `getStaticPaths()` for prerendered pages, or `getEntry()` in a `prerender = false` route when rendering on demand.
10. **Handle images.** Store processable assets under `src/`, authorize remote sources, and render through `<Image />` or `<Picture />`.
11. **Verify and report.** Run the project checks and a task-specific query, then report evidence, drafts excluded, and anything unverified.

### Build-time versus live

| Need | Choose | Consequence |
|---|---|---|
| Blog, docs, products, MDX, images | Build-time collection | Fast reads, image and MDX support, data persisted between builds |
| CMS preview, stock, per-user data | Live collection | Fresh per request, needs an adapter, no MDX or runtime image optimization |
| Both in one project | Separate collections | Keep `src/content.config.ts` and `src/live.config.ts` distinct |

## Correctness, security and operations

- **Version before syntax.** Loader-based collections in `src/content.config.ts` are the modern model. A project on an older major may still define collections with `type: 'content'`; discover first, then advise. `z` comes from `astro/zod` and in Astro 7 tracks Zod 4.
- **The schema is the gate.** Treat a schema failure as a content bug to fix, not as permission to weaken validation. Unknown frontmatter keys are silently dropped unless the schema is strict, so define every field you consume.
- **Order is not guaranteed.** `getCollection()` returns entries in a platform-dependent order. Sort by date, title or explicit weight before rendering lists and sitemaps.
- **Drafts are a filter, not a folder.** Apply `data.draft !== true` (or an equivalent) consistently, and only relax it in development via `import.meta.env.PROD`.
- **Ids are URLs.** The glob loader derives ids from filenames; a `slug` in frontmatter overrides it. Collisions produce overwritten routes, so check uniqueness before generating `getStaticPaths()`.
- **Live data is untrusted and remote.** Validate with a schema, set timeouts, handle loader errors, cache where the source allows, and never render remote HTML without a sanitizing decision.
- **Secrets stay on the server.** CMS tokens belong in server environment variables (`astro:env/server` or `process.env` at runtime), never in `PUBLIC_` variables or client bundles.
- **Images are a build cost.** Remote images are cached and revalidated; an unauthorized domain silently skips optimization. Processing thousands of images at build time is slow, so record the tradeoff.
- **Content is a supply chain.** A CMS or loader is code with access to the build. Pin versions, review custom loaders, and do not execute content-supplied code.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| `getCollection` returns nothing | Wrong collection name, empty glob base, or unsynced types | Check the exported `collections` object, the base path and the pattern; restart dev or run `astro sync`. |
| Schema error on one entry | Frontmatter violates a required field or type | Fix the entry; use `z.coerce.date()` for dates and `.optional()` only when the field is genuinely optional. |
| Types are stale after a schema edit | The `astro:content` module was not regenerated | Restart the dev server or run `astro sync`. |
| Entries render in the wrong order | Relying on the loader's order | Sort explicitly in the query or a shared helper. |
| Draft post appears in production | Filter applied in one page but not others | Centralize the filter and add a negative check. |
| Duplicate route or overwritten page | Duplicate ids or slugs | Inspect ids, rename files or set distinct slugs. |
| Cover image renders unoptimized | Image in `public/`, or remote domain not authorized | Move it to `src/` and pass the import, or add the domain/pattern to the image config. |
| Live collection fails at runtime | No adapter, or the loader throws or times out | Confirm the adapter, add error handling and caching, and fall back to a build-time collection if freshness is not essential. |
| MDX works locally but not in a live collection | MDX cannot render at runtime | Render MDX at build time; use plain HTML/Markdown for live entries. |
| Build hangs or fails on network | A build-time loader depends on an external service | Cache responses, add timeouts and retries, or move the source to a live collection. |

When blocked by a missing version, credential or environment, report `blocked`, name the missing evidence, and propose the smallest safe next step. Never claim a collection was validated when the build was not run.

## Verification and completion criteria

Run the project's own commands and record pass, fail or not run:

```bash
astro sync
astro check
astro build
astro dev    # then request the affected page
```

Add task-specific evidence:

- the number of entries returned by the collection, before and after filtering;
- a draft entry absent from the production build and present in dev;
- a generated route per entry, with unique ids;
- one rendered Markdown/MDX page including headings;
- one optimized image URL under `_astro/` (or a documented on-demand endpoint);
- a schema-negative test: temporarily break one field and confirm the build fails, then restore it.

Complete when the collection source, loader and schema are recorded; queries are typed and explicitly sorted; drafts and image sources are handled; the build passes; and unverified items (for example a CMS that was unreachable) are stated with a next check.

## Related first-party skills

- `astro` — family entry and version discovery; load when the task crosses content, rendering and deployment.
- `astro-frontend` — islands, components and accessible content presentation.
- `astro-rendering` — static versus server output, endpoints and per-route `prerender`.
- `astro-deployment` — adapters, image services and deployed caching.
- `typescript` and `typescript-contracts` — `CollectionEntry` types, schema inference and content DTOs.
- `frontend`, `frontend-accessibility`, `html-css` — generic UI, semantics and styling.
- `testing` and `testing-unit` — test strategy for content queries and loaders.
- `security-secrets` and `security-web-security` — CMS tokens, remote content and sanitization.
- `performance` and `database` when build-time content processing or a database-backed loader is the bottleneck.
- `content-management-modeling` and `content-management-localization` — generic CMS model and locale design. Load them when a collection mirrors a CMS schema or needs localized entries instead of duplicating that guidance here.

Load only the skills the task needs; family links are advisory, not transitive.

## External recommendations

None. No Astro-specific recommendation exists in `catalog/external-skills.yaml`, and the listed content and design recommendations target other frameworks. Use the official Astro documentation and this skill plus its siblings instead. Recommendations are optional, disabled by default and never bundled.

## Sources

- Astro documentation, *Content collections* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/content-collections/
- Astro documentation, *Images* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/images/
- Astro documentation, *Markdown in Astro* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/markdown-content/
- Astro documentation, *@astrojs/mdx* (integration 8.1.6, checked 2026-12-08): https://docs.astro.build/en/guides/integrations-guide/mdx/
- Astro documentation, *On-demand rendering* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/on-demand-rendering/
- npm registry metadata for `astro` 7.4.14 (checked 2026-12-08): https://registry.npmjs.org/astro/latest

The dated register and version caveats are in [sources](references/sources.md).

## Reference map

- [Content collections](references/content-collections.md) — collection definitions, loaders, build-time versus live, and the content layer. Load when creating or migrating a collection.
- [Schemas and queries](references/schemas-and-queries.md) — Zod patterns, references, typed queries, filtering, sorting and route generation. Load when designing the schema or fixing a query.
- [Markdown, MDX and images](references/markdown-mdx-and-images.md) — processors, MDX components, the `image()` helper, `<Image />`/`<Picture />` and remote sources. Load when content rendering or assets are involved.
- [CMS and loaders](references/cms-and-loaders.md) — custom loaders, remote sources, live collections, caching and failure handling. Load when content comes from a CMS, database or API.
- [Sources](references/sources.md) — verified versions, page URLs and the claims they support. Load when a statement depends on a version.
