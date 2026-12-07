# Validation limits

## When to load this reference

Load when choosing or reviewing body, depth, collection, string, numeric, file or URL limits, when a payload can exhaust memory or CPU, or when the proxy and application disagree about a cap. Use `schema-boundary.md` for schema shape and `failure-modes.md` for attack payloads.

## Layers and ownership

| Layer | Enforces | Must not rely on it for |
|---|---|---|
| Edge (CDN/WAF/proxy) | Coarse body/header size, rate, timeouts, connection limits | Domain schema, JSON depth or field semantics |
| Framework/parser | Media type, parse errors, sometimes a body cap | Per-operation limits it does not know |
| Schema/validator | Types, ranges, depth, array and string caps | Transport memory protection after a full parse |
| Database | Column length, precision, uniqueness, checks | User-facing rejection or early memory safety |
| Application job | Retry, batch size, per-message limits | Incoming network limits |

Set each limit at the earliest layer that can enforce it, keep a second check at the application boundary, and keep the values in one reviewed configuration. An edge limit above the application limit lets the application absorb the cost; an edge limit below it changes the client-visible error.

## Baseline table

Starting points to confirm against payload size, latency and memory; not universal constants.

| Limit | Example baseline | Rejection | Layer |
|---|---|---|---|
| JSON body | 64 KB–1 MB per operation | `413` | Proxy + app |
| Form/multipart body | 5–25 MB; large media via signed direct upload | `413` | Proxy + app |
| Request header block | 8–16 KB | `431` | Proxy + server |
| Request URI | 2 KB | `414` | Proxy + server |
| JSON nesting depth | 10–20 | `400`/`422` | Parser/schema |
| Array length | 100–1,000 items | `422` | Schema |
| Object keys per level | 100–1,000 | `422` | Parser/schema |
| String length | 1 KB–64 KB per field | `422` | Schema |
| Files per request | 10 | `413`/`422` | Proxy + app |
| File size | product-specific byte cap | `413` | Proxy + app |
| Decompressed body | absolute cap, not a ratio alone | `413` | Proxy/app |
| Request timeout | route-specific budget | `408`/`504` | Proxy + server |

Record the actual values, the layer, the status and who owns the change. A limit that exists only in documentation is not enforced.

## Body and parse order

1. Reject an unsupported `Content-Type` with `415` before reading the body.
2. Check declared `Content-Length` when present, but never trust it as the only check; chunked bodies have no length.
3. Stream-count bytes and stop at the cap; do not buffer the whole body first.
4. Bound decompression before parsing; the compressed size is not the memory cost.
5. Parse with a depth and key-count limit; a parser that builds the whole tree before the schema runs has already spent the memory.
6. Validate the parsed value against the schema, then map to a command.

Return `413` for a body over the cap, `400` for malformed syntax, `415` for media type and `422` for a well-formed body that violates field rules. A truncated read must not become a partial success.

## Depth and shape

- Cap nesting depth and total nodes; a recursive schema without a depth limit still parses the whole graph.
- Cap array length and object key count. A JSON body with a million keys is a memory attack even at shallow depth.
- Reject duplicate keys with a strict parser, or normalize before validation; validator and downstream parser must agree on which value wins.
- Bound query-string depth and parameter count at the parser; nested query syntax can be a second, less obvious graph.
- Bound multipart part count, header size per part, filename length and total field count.
- Reject `__proto__`, `constructor` and `prototype` as keys; use null-prototype maps and explicit copies for untrusted objects.

## Strings and Unicode

- Distinguish bytes, UTF-16 code units, code points and user-perceived characters. A database `varchar(n)` may count characters or bytes depending on the engine; verify it.
- Normalize to NFC when the domain compares or stores human text, but do not normalize opaque tokens, hashes, passwords or signatures.
- Reject NUL and disallowed control characters; define whether newlines and tabs are allowed per field.
- Cap grapheme clusters with a segmentation library, not `String.length`, when the limit is about visible length. Reject or flag bidirectional override and zero-width characters in names and identifiers where they enable spoofing.
- Do not trim passwords or secrets. Trim only fields whose semantics allow it, and do so before length validation.
- Test emoji, combining marks, surrogate pairs and boundary-length strings; ensure truncation never splits a surrogate pair.

## Numeric and temporal limits

- Integers: enforce the storage range and the safe-integer bound when the runtime uses IEEE-754 doubles. Reject fractional values for integer fields.
- Decimals and money: use a decimal type or integer minor units, not binary floating point. Bound precision and scale.
- Reject `NaN`, `Infinity`, exponent abuse and values that overflow on parse.
- Dates: require an explicit offset or UTC, validate the calendar date and a sensible range, and store in a canonical format. Decide whether a date-only value is allowed.
- Durations and time zones: validate against an allowlist or a known database, not free text.
- Compare timestamps with a defined clock and tolerance; do not accept client time as authoritative for security decisions.

## File uploads

- Enforce total request size, file count, per-file size, filename length and part count at the proxy and application.
- Allowlist declared media types and verify magic bytes or a parser; the `Content-Type` header is client-controlled.
- Reject executable, script, HTML and SVG types unless a documented, sanitized use case exists. Re-encode images to strip metadata and payloads.
- Generate a random storage name; never trust the client filename as a path. Store outside the web root with no execute permission.
- Serve user content with `Content-Disposition: attachment` and a safe `Content-Type`; never inline untrusted HTML or SVG.
- Bound archive entries, decompressed size and nesting when archives are accepted; reject absolute paths, `..` and symlinks.
- Scan or quarantine where the product requires it; deletion must remove the stored object, not only the database row.

## URLs, redirects and SSRF

- Allowlist schemes (`https` for outbound), hosts and ports; parse with a real URL parser, not a regex.
- Resolve the hostname and block loopback, private, link-local, multicast, unspecified and cloud-metadata addresses, including IPv6 forms.
- Re-resolve after redirects or disable redirects; a public hostname can resolve to a private address.
- Cap redirect count, response size and timeout; do not forward credentials to a different origin.
- For redirect targets, allow only same-origin relative paths or an allowlisted destination; never reflect an unvalidated `next`/`return_to`.
- Do not treat a URL that passes syntax validation as safe to fetch; SSRF is a network policy check.

## Capacity and rejection behaviour

- Estimate worst-case memory per request: body + parsed tree + normalized copy + response. Compare it with the per-worker memory budget and concurrency.
- Rate-limit expensive endpoints in a shared store; per-instance counters reset and do not survive horizontal scaling.
- Log the limit name, route, observed size and decision, not the payload. Alert on a spike in `413`/`422` that suggests abuse or a broken client.
- Return a stable error code and a safe message; do not reveal internal buffer sizes or parser limits beyond the documented contract.
- Test limits through the real proxy; a test that posts directly to the app does not prove the edge configuration.

## Checklist

- [ ] Body, header, URI and timeout limits exist at proxy and application.
- [ ] Depth, node, array, key, string and multipart caps are enforced before the full tree is built.
- [ ] Decompression has an absolute cap; compressed size is not the budget.
- [ ] Numeric, money, date and timezone rules are explicit.
- [ ] Upload type, size, name, storage and serving are bounded.
- [ ] Outbound URLs are allowlisted and private ranges are blocked.
- [ ] Limit values, statuses and owners are recorded and tested through the edge.

## Sources

- OWASP, *Input Validation Cheat Sheet* and *File Upload Cheat Sheet*. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023, API4 Unrestricted Resource Consumption. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- RFC 8259, *JSON Data Interchange Format*, December 2017. https://www.rfc-editor.org/rfc/rfc8259.html — accessed 2026-12-07.
- Unicode Consortium, *UAX #15* and *UAX #29*, living — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022 (`413`, `414`, `431`, `415`). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
