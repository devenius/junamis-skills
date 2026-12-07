# Images, fonts and third-party scripts

## When to load this reference

Load when LCP is an image or text block, images download oversized candidates, layout shifts as assets arrive, fonts block first paint, or third-party scripts consume bandwidth and main-thread time.

## LCP image checklist

Work from the actual LCP element in a trace, not the largest image in the markup.

1. Confirm the element and its URL in the trace's LCP attribution.
2. Give the image intrinsic `width`/`height`, or a positioned `fill` parent with reserved space.
3. Set `sizes` whenever CSS makes the image responsive. Without it, the browser assumes `100vw` and may choose a viewport-width candidate.
4. Preload the single LCP image, not a gallery. On Next.js 16 use `preload`; on 15 and earlier use `priority`.
5. Add `fetchPriority="high"` only when the image must outrank other requests. `preload` controls discovery, not paint; an image inside Suspense still waits for the boundary swap.
6. Serve a source large enough for the largest rendered candidate but not a multi-megabyte original. Let the optimiser produce the `srcset`.
7. Check the selected candidate in the browser's network panel. A correct `sizes` with a wrong CSS breakpoint still downloads the wrong file.
8. Verify the CDN caches the optimised image and forwards the `Accept` header when multiple formats are configured.

```tsx
// App Router, Next.js 16: preload the known LCP image.
<Image
  src="/hero.jpg"
  alt=""
  width={1600}
  height={900}
  sizes="(max-width: 768px) 100vw, 60vw"
  preload
  fetchPriority="high"
/>
```

On Next.js 15 and earlier, replace `preload` with `priority`. Do not set both `priority` and `loading="lazy"` on the same image; the intent is contradictory.

## Responsive sizing

| Layout | `sizes` | Failure if omitted |
|---|---|---|
| Full-width hero | `100vw` | Browser may fetch a viewport-width candidate even in a narrow column |
| Two-column card grid | `(max-width: 768px) 100vw, 50vw` | Over-fetches desktop pixels on mobile |
| Fixed 320 px thumbnail | `320px` or no `sizes` with width/height | `100vw` assumption fetches an oversized file |
| `fill` inside a grid cell | Match the cell's rendered width at each breakpoint | `fill` without `sizes` generates only device-width candidates |
| Art-directed mobile/desktop | `getImageProps` with `<picture>` sources | One image cannot serve both crops efficiently |

`width` and `height` describe intrinsic size and aspect ratio, not rendered size. CSS controls display size; the attributes reserve space and prevent CLS.

## Image defaults and version gates

| Setting | Next.js 16 behaviour | Action |
|---|---|---|
| `priority` | Deprecated; `preload` replaces the preloading behaviour | Use `preload` on 16; keep `priority` on 15 and earlier |
| `minimumCacheTTL` | Default 14400 s (4 hours), up from 60 s | Lower it only when upstream images change often; there is no cache invalidation API |
| `imageSizes` | Default no longer includes 16 | Add 16 explicitly only if the design really serves 16 px images |
| `qualities` | Default `[75]`; other values are coerced or rejected by the endpoint | Add every required quality to the allowlist and test direct `/_next/image` requests |
| `localPatterns.search` | Required for local image URLs with query strings | Add the exact search pattern; otherwise the request is rejected |
| `dangerouslyAllowLocalIP` | Local-IP optimisation blocked by default | Enable only for a private network after reviewing SSRF risk |
| `maximumRedirects` | Default 3 | Reduce to 0 for strict sources; redirects are not re-validated against `remotePatterns` |
| `images.domains` | Deprecated | Use specific `remotePatterns` |
| `next/legacy/image` | Deprecated | Migrate to `next/image` |
| `formats` | WebP default; AVIF optional | Measure encode cost and cache storage before adding AVIF; forward `Accept` through the proxy |

Global `unoptimized: true` removes resizing and format negotiation. Use the per-image `unoptimized` prop for SVGs, GIFs and images already served by a competent image CDN.

## Remote image security

- Allow only the protocol, hostname, port, pathname and search the app needs. Omitted fields imply wildcards and widen the optimiser's SSRF surface.
- Do not allow arbitrary user-supplied hosts. A public image optimiser can be abused to fetch internal services.
- Keep the default `contentDispositionType: 'attachment'` and restrictive `contentSecurityPolicy` when SVG pass-through is enabled.
- Prefer serving untrusted SVGs directly with `unoptimized` rather than proxying them through the app origin.
- Custom loaders do not inherit `remotePatterns`, `localPatterns`, local-IP blocking or the SVG policy. The loader owns those protections.

## Font checklist

- Use one family where the design allows it. Each family and weight is another file and another potential render-blocking request.
- Use `next/font/google` or `next/font/local` so CSS and font files are self-hosted at build time. The browser makes no request to Google.
- Prefer variable fonts; specify only the weights and axes used. A non-variable font needs an explicit weight.
- Declare the subset(s) the page actually renders. Missing subsets with preload enabled produce a warning and may download unnecessary glyphs.
- Keep `display: 'swap'` unless the design has a reason to block text. `next/font` generates fallback metrics to reduce CLS; do not disable `adjustFontFallback` without measuring.
- Load fonts in the layout that needs them. A root-layout font preloads on every route; a page-level font preloads only on that page.
- Use CSS variables when several components share a family; call each font loader once and export the object.

A third-party font loaded by a `<link>` is render-blocking and outside `next/font`'s fallback handling. Migrate it or load it with a deliberate strategy and measure the trade-off.

## Script strategy

| Strategy | Timing | Appropriate use | Risks |
|---|---|---|---|
| `beforeInteractive` | Injected in initial HTML, fetched before framework code | Bot detection, a consent manager that must run first | Competes with critical resources; can delay hydration-adjacent work |
| `afterInteractive` | Default; after some/all hydration | Analytics, tag managers | Still main-thread work; a tag manager can inject many more scripts |
| `lazyOnload` | Browser idle, after resources | Chat, social widgets, low-priority embeds | Feature appears late; do not use for consent or critical UI |
| `worker` | Experimental web worker | Advanced third-party offload | Not stable, App Router unsupported; do not plan production work around it |

`beforeInteractive` scripts must be in the root layout and are injected into `<head>`. Use it only for scripts that genuinely must be fetched first. Loading analytics with `beforeInteractive` is almost always a performance and privacy regression.

## Consent and privacy

- Gate analytics, advertising and session-replay scripts on consent where the jurisdiction requires it. A consent banner that loads the trackers before consent is not consent.
- Prefer a consent manager that blocks scripts until the user chooses, then loads them with `afterInteractive`.
- Do not put personal data or secrets in a script URL, query string or `NEXT_PUBLIC_` value. Those values ship to the browser.
- Audit the tags a tag manager injects. The initial script can be small while the container adds several large third-party requests.
- Record the performance cost of consent: a delayed analytics load may lower measured traffic while protecting users. That is a product decision, not a bug.

## Verification

- Compare the LCP element, selected image candidate, total image bytes and request count before/after.
- Check CLS after image and font changes on mobile and desktop, including the fallback-to-font swap.
- Use the network panel to confirm the LCP preload exists once and points at the candidate the browser actually chooses.
- Test direct `/_next/image` requests for allowed qualities and patterns; a config that only works through the component can still return 400 to a cache or bot.
- Measure third-party main-thread time and request count, not only the initial tag's size.
- Re-run the same protocol and report the delta with variance.

## Sources

- Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Font Module* (last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/font
- Next.js, *Script Component* (last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/script
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- web.dev, *Web Vitals* (last updated 2024-10-31; checked 2026-12-07): https://web.dev/articles/vitals
