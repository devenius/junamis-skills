# Social and structured data

## When to load this reference

Load when link previews are missing or wrong, when per-route or per-locale OG images must scale, when `ImageResponse` layout or fonts fail, or when adding Product, Article, BreadcrumbList or Organization JSON-LD to a server-rendered page.

## 1. Social metadata precedence

Open Graph and Twitter tags can come from a metadata object, a metadata file, or both. The page's explicit `openGraph.images` or `twitter.images` wins over a colocated `opengraph-image`/`twitter-image` file, including images inherited from a parent. A page's colocated image file can replace a layout image when the page omits the `images` property.

| Source | Wins when |
|---|---|
| `metadata.openGraph.images` in the page | Always, for that page. |
| `generateMetadata` returning `openGraph.images` | Always, for that page. |
| `app/blog/[slug]/opengraph-image.tsx` | The page does not set `openGraph.images`. |
| `app/blog/opengraph-image.png` | No closer image and no page override. |
| Parent layout image | No closer file or page override. |
| `images: []`, `null` or `undefined` in metadata | Still overrides the file; `[]` can suppress a fallback. |

Debugging order: inspect the rendered `og:image`, check the page metadata for `openGraph.images`, then remove the explicit property to let the file win.

## 2. OG image strategy

| Approach | Good for | Constraints |
|---|---|---|
| Static `opengraph-image.(jpg\|jpeg\|png\|gif)` | Brand default, a handful of landing pages | Fixed content; per-route files duplicate assets. |
| Generated `opengraph-image.tsx` with `ImageResponse` | Per-product, per-post, per-locale images | Flexbox and a CSS subset; fonts and data cost. |
| Route Handler + `generateMetadata` | Catch-all segments, where `opengraph-image` cannot be colocated | You own the URL, caching and metadata reference. |
| No image | Text-only cards | Weak preview; acceptable for utility pages. |

```tsx
// app/products/[slug]/opengraph-image.tsx
import { ImageResponse } from 'next/og'
import { getProduct } from '@/lib/products'

export const alt = 'Product preview'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await getProduct(slug)
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#0b1020', color: '#fff', padding: 64 }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 28 }}>Acme</span>
        <span style={{ fontSize: 64 }}>{product.name}</span>
        <span style={{ fontSize: 28 }}>{product.price}</span>
      </div>
    </div>,
    { ...size },
  )
}
```

Rules:

- 1200×630 is the common large-card size. Keep important text away from the edges; previews crop differently.
- Export `alt` and `contentType`. The generated tags need both to be useful.
- `ImageResponse` supports flexbox and a subset of CSS. Grid, advanced selectors and many layout features do not work; test the actual image, not the JSX in a browser.
- Load fonts explicitly (for example, read a `.ttf` and pass it in `fonts`). Do not assume a system font is available in the rendering environment.
- Generated images are statically optimized by default unless they use request-time APIs or uncached data. Per-user images therefore become dynamic and costlier.
- In Next.js 16, `params` and `id` are Promises. Await them.
- Catch-all segments cannot host `opengraph-image`; serve the image from a Route Handler and reference it from `generateMetadata`.
- Per-locale variants need either a locale segment file or generated metadata that selects the right image.

Twitter cards reuse Open Graph values when `twitter` fields are missing. Set `card: 'summary_large_image'` explicitly when the design needs a large image, and provide a Twitter-specific image only when the crop differs.

## 3. JSON-LD placement

Render JSON-LD from a Server Component so it is in the initial HTML. Use one script per graph or a `@graph` array. Keep the markup consistent with visible content.

```tsx
const data = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.name,
  image: [product.image],
  description: product.summary,
  offers: {
    '@type': 'Offer',
    price: product.price,
    priceCurrency: 'USD',
    availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
  },
}

const json = JSON.stringify(data).replace(/</g, '\\u003c')

export function ProductJsonLd() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
```

| Type | Use when |
|---|---|
| `Product` + `Offer` | A product page with a price and availability. |
| `Article` / `BlogPosting` | Editorial content with author and dates. |
| `BreadcrumbList` | The page shows a breadcrumb trail. |
| `Organization` | Site identity, logo and contact points on the home or about page. |
| `WebSite` + `SearchAction` | A real site search endpoint; do not claim one that does not exist. |
| `FAQPage` | Visible question-and-answer content; do not add hidden FAQs. |

Do not add every type to every page. Choose the types the content actually represents and validate them.

## 4. Safe serialization

`dangerouslySetInnerHTML` is appropriate here only because the content is JSON produced by the server. The danger is not `JSON.stringify` itself; it is the HTML parser closing the script early.

- Escape `<` to `\u003c` after serialization. This prevents `</script>` and `<!--` from terminating or confusing the script element.
- Optionally escape `>` and `&` for defence in depth, and U+2028/U+2029 if the output is also evaluated as JavaScript.
- Never concatenate raw user HTML into the JSON string. Serialize data, not markup.
- Validate the object shape; a user-controlled key can inject unexpected properties but not break out if escaping is correct.
- Do not trust a CMS field that is rendered as HTML inside a JSON-LD value without sanitizing it for its actual context.
- Add a regression test with a value containing `</script><script>alert(1)</script>` and assert the rendered page does not contain an executable second script.

## 5. Validation

| Check | Method |
|---|---|
| Tags present in raw HTML | `curl` with a crawler user agent; do not rely on the hydrated DOM. |
| Image dimensions and type | Fetch the `og:image` URL and inspect the bytes or headers. |
| Rich-result eligibility | Google Rich Results Test and Schema Markup Validator for each type. |
| Social preview | The platform's card validator or a preview debugger on a production-like URL. |
| No injection | Render a record with quotes, `<`, `>`, `&` and `</script>`; inspect the source. |
| Per-locale variants | Fetch one URL per locale and compare canonical, `og:locale` and image. |

A rich-results pass does not guarantee a rich result; it confirms the markup is eligible. Do not promise ranking or appearance.

## 6. Checklist

- [ ] The page's OG/Twitter tags appear in raw HTML and point at absolute image URLs.
- [ ] The image is 1200×630 or another supported card size, with `alt` and the right content type.
- [ ] `ImageResponse` uses supported layout and explicitly loaded fonts; the generated image was opened and checked.
- [ ] Page metadata does not accidentally override a correct file-based image, and `[]` suppression is intentional.
- [ ] Dynamic images have a documented cache and cost profile.
- [ ] JSON-LD is server-rendered, matches visible content and uses a type the content supports.
- [ ] `<` is escaped after serialization and a malicious value was tested.
- [ ] Rich-results and social-preview checks ran for a representative page per type and locale.

## Sources

- Next.js, "Metadata and OG images", last updated 2026-08-25, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- Next.js, "`opengraph-image` and `twitter-image`", last updated 2026-11-12, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image
- Next.js, "`ImageResponse`", accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/image-response
- Next.js, "How to upgrade to version 16" (async image params), last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16
- Google Search Central, "Intro to structured data", accessed 2026-12-07: https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
- Google Search Central, "Product structured data", accessed 2026-12-07: https://developers.google.com/search/docs/appearance/structured-data/product
- Schema.org, "Product" and "Article", accessed 2026-12-07: https://schema.org/Product and https://schema.org/Article
- MDN, "`<script>` element", accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script
