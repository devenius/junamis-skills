# Caching and variants

Load this when setting cache headers and keys, debugging staleness or leakage, or
designing image and media variants.

## Cache key

The cache key is the request attributes a cache uses to decide reuse. At minimum:

- Path (and host).
- Query parameters that select content or a variant.
- Headers named in `Vary`.
- For private content, whatever distinguishes one identity from another, or do not
  cache it in a shared cache at all.

Every dimension that changes the bytes must be in the key. A missing dimension
causes leakage (wrong user) or corruption (wrong encoding). An extra dimension
causes a low hit ratio.

## Header recipes

| Content | Cache-Control |
|---|---|
| Content-addressed asset (`app.abc123.js`, hashed image) | `public, max-age=31536000, immutable` |
| Mutable public asset | `public, max-age=300, must-revalidate` |
| Per-user document | `private, no-store` |
| Per-user media worth short caching | `private, max-age=60` |
| HTML that embeds identity | `private, no-cache` |
| Error responses | Do not cache a 403/404 for a long time |

Add `ETag` or `Last-Modified` so clients can revalidate. Add `Vary: Origin` only when
CORS responses differ by origin; add `Vary: Accept-Encoding` when you serve multiple
encodings.

## Validators

- `ETag` is an opaque validator. For multipart uploads it is not a content MD5.
- `If-None-Match` returns `304 Not Modified` with no body when unchanged.
- `If-Range` prevents splicing a range from a new object onto an old download.
- Strong vs weak validators matter for ranges; use a strong validator for `If-Range`.

## Range semantics

```http
GET /video.mp4 HTTP/1.1
Range: bytes=1000-1999

HTTP/1.1 206 Partial Content
Content-Range: bytes 1000-1999/10485760
Content-Length: 1000
Accept-Ranges: bytes
```

- Unsatisfiable: `416` with `Content-Range: bytes */10485760`.
- Ignoring the header: `200` with the full body is legal but disables seeking/resume.
- Compression changes offsets. Serve identity encoding for rangeable media.
- Multiple ranges yield `multipart/byteranges`; many clients handle only a single
  range, so test the actual player.

## Image and media variants

| Approach | Pros | Cons |
|---|---|---|
| Precompute at upload | Predictable, cacheable, cheap at read | Storage for every variant; must backfill |
| Transform on read at the edge | Flexible sizes | Cache-key explosion, CPU cost, abuse surface |
| Transform on read at origin | Full control | Origin load, latency |

Design rules:

- Bound allowed widths/heights/formats; reject arbitrary values.
- Include every transform parameter in the cache key.
- Prefer a small named set of variants over unlimited sizes.
- Re-encode untrusted images before serving.
- For video, segment into HLS/DASH and serve segments with ranges and long TTLs.

## Verifying a cache

- Request twice and inspect the CDN's cache status header (provider-specific).
- Change the object under the same key and confirm the old content is served until
  TTL expiry, then plan invalidation or versioned keys.
- Send a request as tenant A, then as tenant B, and confirm different bytes.
- Send an unsupported `Range` and confirm `416`, not a truncated `200`.
