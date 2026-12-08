# Astro content sources and version register

## When to load this reference

Load when a statement depends on an Astro or integration version, or when you need the exact URL behind a content claim.

## Discovery commands

```bash
export PATH=/tmp/opencode/toolchain/node/bin:/tmp/opencode/toolchain/pnpm/bin:$PATH
node -p "require('astro/package.json').version"
node -p "process.version"
node -p "require('@astrojs/mdx/package.json').version"
rg -n "content\.config|live\.config|defineCollection|defineLiveCollection|glob\(|file\(" src
rg -n "getCollection|getEntry|getEntries|getLiveCollection|getLiveEntry|render\(" src
rg -n "markdown|processor|satteri|unified" astro.config.*
rg -n "image\s*:|domains|remotePatterns" astro.config.*
```

## Version register (checked 2026-12-08)

| Package or feature | Version observed | Consequence |
|---|---|---|
| `astro` | 7.4.14 | Current major is 7; content layer and loaders are the documented model |
| Node.js required by Astro 7 | `>=22.23.4` (from package `engines`) | Older Node is unsupported |
| Vite used by Astro 7 | `^8.4.0` (dependency) | Vite 8 behavior underlies the build |
| Zod used by Astro 7 | `^4.6.7` (dependency); `astro/zod` re-exports Zod 4 | Use Zod 4 syntax |
| `@astrojs/mdx` | 8.1.6 | Peer range targets Astro 7; MDX is build-time only |
| Default Markdown processor | Sätteri since Astro 7 | `unified` is opt-in; plugin ecosystems differ |
| Content collections config | `src/content.config.ts` | Legacy `src/content/config.ts` belongs to older majors |
| Live collections config | `src/live.config.ts` | Requires an adapter |

## Verified content facts and their limits

- Content collections are defined with `defineCollection` and a required `loader`, plus an optional `schema`.
- Built-in loaders are `glob()` and `file()` from `astro/loaders`.
- `getCollection()`, `getEntry()` and `getEntries()` come from `astro:content`; `render()` returns `<Content />` and headings.
- Collection order is non-deterministic; sort explicitly.
- `glob()` ids derive from filenames and a frontmatter `slug` overrides them.
- Live collections use `defineLiveCollection`, `getLiveCollection` and `getLiveEntry`, require an adapter, and do not support MDX or runtime image optimization.
- The schema `image()` helper is available through the schema function argument; it imports and validates a local image.
- Remote images are optimized only when authorized via `image.domains` or `image.remotePatterns`.
- Sharp is the default image service; `passthroughImageService()` disables transformation.

Limits: the Astro docs are living documentation for the latest release. A project on an older major may use the legacy collection model or the unified Markdown default. Always read the installed version and the project's own config first.

## Sources

| Source | URL | Used for | Checked |
|---|---|---|---|
| Astro, *Content collections* | https://docs.astro.build/en/guides/content-collections/ | Collections, loaders, schemas, queries, live collections | 2026-12-08 |
| Astro, *Images* | https://docs.astro.build/en/guides/images/ | Image components, schema helper, remote authorization, caching | 2026-12-08 |
| Astro, *Markdown in Astro* | https://docs.astro.build/en/guides/markdown-content/ | Processors, Sätteri default, MDX, remote Markdown | 2026-12-08 |
| Astro, *@astrojs/mdx* | https://docs.astro.build/en/guides/integrations-guide/mdx/ | MDX options, collection usage | 2026-12-08 |
| Astro, *On-demand rendering* | https://docs.astro.build/en/guides/on-demand-rendering/ | Adapter requirement for live and dynamic routes | 2026-12-08 |
| npm registry, `astro` | https://registry.npmjs.org/astro/latest | Version, engines, dependencies | 2026-12-08 |
| npm registry, `@astrojs/mdx` | https://registry.npmjs.org/@astrojs/mdx/latest | Integration version and peers | 2026-12-08 |

## Citation format

```
Astro, *Content collections* (living page; checked 2026-12-08):
https://docs.astro.build/en/guides/content-collections/
```

Do not cite a search snippet or an unopened page as a primary source.
