# Images and SEO on deployment

## When to load this reference

Load when images must be optimized on the deployed target, remote images fail to optimize, or sitemap, canonical, robots and status codes need to be correct in production.

## Image services by target

| Situation | Service | Consequence |
|---|---|---|
| Prerendered pages, Sharp available | Default Sharp | Images optimized at build time |
| On-demand pages, Sharp available | Default Sharp | Optimized per request; cache them |
| Adapter provides a platform service | Platform service (for example Vercel, opt-in) | Offloads work to the CDN; configure domains |
| Runtime cannot run Sharp | `passthroughImageService()` | No transformation; components still enforce alt and dimensions |

```ts
import { defineConfig, passthroughImageService } from 'astro/config';
export default defineConfig({
  image: { service: passthroughImageService() },
});
```

Write the choice down. A silent passthrough looks like optimization but ships the original bytes.

## Remote images

```ts
export default defineConfig({
  image: {
    domains: ['images.example.com'],
    remotePatterns: [{ protocol: 'https', hostname: '*.cdn.example.com' }],
  },
});
```

- Unauthorized remote images render but are not optimized.
- Keep patterns narrow; a wildcard is a trust decision.
- Remote images are cached in `node_modules/.astro` (or `cacheDir`) and revalidated using the origin's HTTP cache headers.
- CMS images should be sized close to display size before Astro sees them when possible.

## Asset caching

- Hashed `_astro/` assets are immutable.
- Preserve the image cache directory between builds to reuse processed assets.
- Do not commit the cache.
- On read-only filesystems, confirm a writable cache location or a platform image service.

## Alt text and layout

- `alt` is required by `<Image />` and `<Picture />`; use `alt=""` for decorative images.
- Width and height are inferred to prevent layout shift.
- Keep text out of images where possible.

## SEO checklist for Astro

- **`site`** must be set in `astro.config.*`; sitemap and absolute canonical URLs depend on it.
- **Sitemap:** install `@astrojs/sitemap` (3.7.7) and confirm `sitemap-index.xml` (or the configured output) in `dist/`.
- **Canonical:** emit one `<link rel="canonical">` per page using the deployed URL, not `localhost`.
- **Robots:** a `robots.txt` that points to the sitemap and excludes private paths.
- **Meta:** title and description per page, unique and meaningful.
- **Open Graph:** absolute image URLs.
- **Status codes:** a missing page returns 404, not 200; redirects use 301/308 for permanent moves.
- **404 page:** real, styled, accessible, and served with the 404 status on the target.
- **Structured data:** JSON-LD validated if used.
- **`base` and `trailingSlash`:** canonical URLs and sitemap entries must match the deployed URL shape.
- **Rendering:** on-demand pages may not be crawled the same way as static ones; confirm what is public.

## Verification

```bash
astro build
ls dist
rg -n "canonical|og:image|robots" dist --glob '*.html'
curl -I https://<target>/                       # status and headers
curl -I https://<target>/definitely-missing      # expect 404
curl -s https://<target>/sitemap-index.xml | head
```

- Request one optimized image from the target and inspect content type and size.
- Confirm a remote image is optimized only for authorized hosts.
- Confirm the sitemap contains production URLs and no drafts.
- Confirm no secret or internal host appears in metadata.
