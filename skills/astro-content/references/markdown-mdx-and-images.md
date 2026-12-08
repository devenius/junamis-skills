# Markdown, MDX and images

## When to load this reference

Load when content rendering, the Markdown processor, MDX components, collection cover images, or `src/` versus `public/` asset handling is involved.

## Markdown pipeline in Astro 7

- **Sätteri is the default processor since Astro 7.** It is a fast Rust-based Markdown/MDX compiler. In Astro 6 and earlier, `unified` was the default.
- `unified` remains available from `@astrojs/markdown-remark` and is the right choice when the project depends on the remark/rehype ecosystem or recma plugins.
- Configure the processor with `markdown.processor` in `astro.config.*`.
- Both processors support GitHub Flavored Markdown and smart punctuation by default; each can be disabled.
- Heading ids are generated with `github-slugger` and injected after custom plugins run.

```ts
// astro.config.mjs
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';

export default defineConfig({
  markdown: {
    processor: satteri({
      mdastPlugins: [/* ... */],
      hastPlugins: [/* ... */],
    }),
  },
});
```

Version note: on an older project, check which processor is configured before recommending plugin packages. A Sätteri plugin does not run under unified and vice versa.

## MDX

Install `@astrojs/mdx` (8.1.6 at the time of writing) with `astro add mdx` or manually.

```ts
import mdx from '@astrojs/mdx';
export default defineConfig({ integrations: [mdx()] });
```

- MDX allows imports, JSX expressions and components inside Markdown.
- `.mdx` must be written in MDX syntax, not Astro's HTML-like syntax.
- Frontmatter is supported and available as `frontmatter.*` in the template.
- Include `.mdx` in the collection loader pattern: `glob({ pattern: '**/*.{md,mdx}' })`.
- MDX inherits the Markdown config by default; `extendMarkdownConfig: false` stops that.
- The `optimize` option trades safety for build speed; it can break custom components unless they are excluded.
- MDX cannot render at runtime, so it does not work in live collections.

## Images in collections

Store processable images under `src/`, not `public/`. Files in `public/` are copied as-is and never optimized.

```ts
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    cover: image(),
    coverAlt: z.string(),
  }),
});
```

```md
---
title: "My post"
cover: "./cover.jpg"
coverAlt: "Sunset behind a mountain range"
---
```

The `image()` helper imports the file and returns `ImageMetadata`, which can be passed to `<Image />`, `<img>` or `getImage()`.

## Rendering images

```astro
---
import { Image, Picture, getImage } from 'astro:assets';
import cover from '../assets/cover.png';
---
<Image src={cover} alt="A descriptive caption" />
<Picture src={cover} formats={['avif', 'webp']} alt="A descriptive caption" />
```

- `alt` is required by `<Image />` and `<Picture />`. Use `alt=""` for decorative images.
- `<Image />` infers width and height, reducing layout shift.
- Responsive `srcset`/`sizes` can be generated with the `layout` property (`constrained`, `full-width`, and so on), and global responsive styles are opt-in.
- `getImage()` is for non-HTML outputs such as endpoints; it runs on the server only.
- In `.md` files, `<Image />` is unavailable; use Markdown `![]()` or MDX.

## Remote and CMS images

```ts
export default defineConfig({
  image: {
    domains: ['images.example.com'],
    remotePatterns: [{ protocol: 'https', hostname: '*.cdn.example.com' }],
  },
});
```

- Only authorized sources are optimized. Others render unprocessed, which is safe but slower to load.
- Authorizing a broad pattern is a supply-chain decision; keep it narrow.
- Remote images are cached in `node_modules/.astro` (configurable with `cacheDir`) and revalidated using the server's `Cache-Control`, `Last-Modified` and `ETag`.
- On-demand pages transform images per request unless the adapter provides a platform image service.

## Sharp and services

- Sharp is the default image service. Under strict package managers such as pnpm it may need to be installed directly.
- Some adapters provide their own service (Vercel's is opt-in). If the target cannot run Sharp, configure `passthroughImageService()` deliberately, accepting that no transformation occurs.
- Build-time processing of many images is slow; record the cost and consider pre-sized sources.

## Accessibility and correctness

- Alt text describes purpose, not the filename.
- Do not put essential text only inside an image.
- Preserve aspect ratio and provide dimensions.
- Lazy loading is the default; set eager/high priority for above-the-fold hero images.
- Check that the generated URL exists in the build output or the on-demand endpoint.
