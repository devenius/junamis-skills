# Bundles, images, fonts and caching

## When to load this reference

Load when the lever is JavaScript weight, an image, a font or an HTTP cache policy. It covers selection, tradeoffs and the evidence needed to justify each choice.

## JavaScript and bundles

Measure before splitting. Use the installed bundler's analyzer and record both transferred and parsed size per route.

| Lever | When it helps | Cost and risk |
|---|---|---|
| Route-level code splitting | Large app with distinct routes | More requests; shared chunks still matter |
| Dynamic import for a heavy widget | Modal, editor, chart, map below the fold | Loading state and failure path required |
| Remove an unused dependency | Analyzer shows a large package for a small use | Behavior parity and license review |
| Replace a heavy library | A smaller maintained option covers the use | API differences and migration risk |
| Tree-shaking fixes | Barrel files or side-effect imports pull unused code | Build config changes can break output |
| Server rendering or server components | Data and markup need no client JavaScript | Framework support and hydration boundaries |
| Modern browser output | Support matrix allows it | Legacy browsers need a separate decision, not a blanket polyfill |
| Compression and minification | Any text asset | Verify the CDN does not re-compress poorly |

Rules:

- Budget per route or entry point, not only for the whole site.
- Treat a new dependency as a performance decision; record its size and why it is needed.
- Do not ship a polyfill for a browser the support matrix excludes, and do not drop a polyfill without checking the matrix.
- Duplicate framework or utility versions inflate every chunk; deduplicate at the package manager.
- A lazy import that loads immediately after mount is not a saving; verify the chunk is requested later.
- Source maps are for diagnosis; do not assume they are public or free to serve.

## Images

Images usually dominate LCP and transfer size. The order of leverage is format, dimensions, compression, discovery, then lazy loading.

| Step | Action | Verify |
|---|---|---|
| Dimensions | Serve no larger than the rendered slot at the largest DPR you support | Natural size versus rendered size |
| Format | Prefer a modern format with fallback where the support matrix requires it | Content negotiation and actual bytes |
| Compression | Use the build or CDN pipeline, not hand-tuned per file | Visual check at quality settings |
| Responsive selection | `srcset` and `sizes` that match layout breakpoints | Network panel at several viewports |
| Discovery | Keep the LCP image in the initial HTML; preload only if it is not discoverable | Waterfall ordering |
| Lazy loading | Apply below the fold only | LCP element is not lazy |
| Stability | Reserve width and height or an aspect ratio | CLS sources |
| Art direction | Use `<picture>` when crop or ratio must change | Rendered result per breakpoint |

A CDN image optimizer can resize and convert on request. Confirm its cache keys, allowed widths and failure behavior; an optimizer that misses cache can be slower than a pre-generated asset.

## Fonts

| Lever | Effect | Caveat |
|---|---|---|
| Subset to used scripts and glyphs | Large reduction in bytes | Missing glyphs fall back or show tofu |
| Modern container format | Smaller download | Support matrix |
| Self-host | Removes a third-party connection and DNS/TLS cost | You own caching and licensing |
| `font-display` | Controls invisible versus fallback text | Fallback can shift layout |
| Fallback metric matching | Reduces CLS during swap | Requires per-family tuning |
| Preload one critical font | Removes discovery delay | Preloading several competes with other assets |
| Limit weights and styles | Fewer files and less CSS | Design and brand constraints |
| Variable font | One file for many weights | File can be larger than one static weight |

Load only the families and weights the design uses. A font loaded for a single heading may not justify a render-blocking request. Test with the font blocked to see the fallback layout.

## Caching

Caching is the cheapest performance win and the easiest way to ship a stale or private page.

| Asset | Suggested policy shape | Notes |
|---|---|---|
| Hashed JS, CSS, fonts, images | Long-lived, immutable | The hash must change with content |
| HTML | Short lifetime with revalidation | Per-user HTML must not be shared at the edge |
| API responses | Explicit per endpoint | Authenticated data needs `private` or `no-store` |
| Service worker shell | Versioned cache with cleanup | A bad worker can persist after rollback |
| Third-party assets | Their policy, not yours | Self-host when control matters |

Verify the effective response at the CDN, not only the origin config. A proxy can strip, rewrite or override `Cache-Control`, `Vary` and compression. Purge by tag or path with a defined blast radius, and make sure a deploy changes asset URLs before changing HTML.

## Selection checklist

- What is the measured cost today: bytes, requests, main-thread time or layout shift?
- Which route and device segment feels it?
- Does the support matrix permit the format, syntax or API?
- What is the loading, error and fallback state?
- Does the change affect SEO, accessibility or security?
- How will the result be measured, and what is the rollback?

## Sources

- Google, *Reduce JavaScript payloads with code splitting* (last updated 2018-11-05): https://web.dev/articles/reduce-javascript-payloads-with-code-splitting — accessed 2026-12-08.
- Google, *Best practices for fonts* (last updated 2022-10-04): https://web.dev/articles/font-best-practices — accessed 2026-12-08.
- Google, *Browser-level image lazy loading for the web* (last updated 2024-08-13): https://web.dev/articles/browser-level-image-lazy-loading — accessed 2026-12-08.
- Google, *Prevent unnecessary network requests with the HTTP Cache* (last updated 2018-11-05): https://web.dev/articles/http-cache — accessed 2026-12-08.
- Google, *Learn Images* (living course, checked 2026-12-08): https://web.dev/learn/images
- MDN, *HTTP caching* (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
