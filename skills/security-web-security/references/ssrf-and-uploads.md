# SSRF and uploads

## When to load this reference

Load this reference when a server fetches a URL supplied by a user, or when an upload, archive, image, document or media parser accepts hostile content. It covers destination allowlisting, address classification, redirect and DNS handling, egress isolation, safe upload serving and parser limits.

## SSRF surface inventory

Server-side fetchers hide in features that do not look like "proxy" features: link previews, image import, avatar from URL, feed readers, webhook test buttons, PDF and screenshot renderers, subtitle fetch, calendar import, OAuth metadata discovery and "fetch OpenAPI from URL".

For each fetcher record: who supplies the URL, the expected scheme and host, whether redirects are followed, whether the body is returned to the user, the network identity and the timeout.

## URL parsing pitfalls

| Pitfall | Example | Why a naive check fails |
|---|---|---|
| Userinfo confusion | `https://trusted.example@evil.example/` | A `contains("trusted.example")` check matches the userinfo, not the host. |
| Scheme-relative | `//evil.example/path` | Not an absolute URL to every parser but navigates cross-origin in a browser. |
| Backslash | `https:\\\\evil.example` | Some parsers normalize backslashes to slashes. |
| Encoded host | `https://evil%2Eexample/` | Decoding order differs across parsers. |
| Decimal or octal IP | `http://2130706433/`, `http://0177.0.0.1/` | Resolves to loopback but does not match a string blocklist. |
| IPv6-mapped | `http://[::ffff:127.0.0.1]/` | Bypasses IPv4-only checks. |
| Redirect | `https://allowed.example/redirect?to=http://169.254.169.254/` | The first host is allowed; the next hop is not. |
| DNS rebinding | Attacker-controlled name resolves to a public IP, then to a private one. | Validation and connection resolve at different times. |

Use one maintained URL parser, reject anything it cannot parse, then make the security decision on its normalized components: scheme, host, port and resolved address. Do not make the decision with substring or regex checks on the raw string.

## Destination allowlist

1. **Allowlist the scheme.** Usually `https` only. Permit `http` only for a named internal service with a documented reason.
2. **Allowlist the host and port.** Prefer an explicit set of destinations or a small set of partner domains over "any public host".
3. **Resolve every address.** Resolve A and AAAA records, and reject the request if any resolved address is not allowed.
4. **Connect to the resolved address.** Pin the connection to the approved IP rather than re-resolving, or re-check the peer address after connect. This closes the DNS-rebinding window.
5. **Re-apply on every redirect.** Follow at most a small fixed number of redirects; validate scheme, host and address at each hop. Simpler: disable redirects and handle them explicitly.
6. **Isolate the fetcher.** Run it with a dedicated network identity and egress policy that cannot reach private, link-local, metadata or management networks, even if application validation is bypassed.
7. **Do not reflect the response blindly.** Parse only the expected content type, cap size, strip active content and never return raw internal error pages.

## Address classification

| Range or target | Why to block by default |
|---|---|
| `127.0.0.0/8`, `::1` | Loopback reaches local services and admin ports. |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Private networks and internal APIs. |
| `169.254.0.0/16`, `fe80::/10` | Link-local, including cloud metadata services. |
| `100.64.0.0/10` | Carrier-grade NAT and some provider internals. |
| `0.0.0.0/8`, `::` | Unspecified or "this network" addresses; behavior varies. |
| `fc00::/7` | Unique local IPv6 addresses. |
| Provider metadata endpoints | Instance credentials and configuration; block by address and by egress policy. |

Cloud providers may expose metadata on additional addresses or require a header. Treat the provider's documented endpoint as hostile by default and verify the current documentation for the deployed platform.

## Redirects, DNS and timeouts

- Disable automatic redirects in the HTTP client where possible, then validate each `Location` yourself.
- Resolve once per hop, check all returned addresses, and connect to the checked address.
- Cap total redirects, connect time, time to first byte, total duration and response bytes.
- Reject a scheme downgrade, a port change or a host outside the allowlist at every hop.
- Treat a DNS failure, an empty answer or a mixed public/private answer as a denial, not a reason to retry with a fallback resolver.
- Do not send credentials, cookies or internal headers to user-supplied destinations.

## SSRF verification payloads

Test in a non-production environment with a canary internal service, not against production metadata.

| Payload | Expected result |
|---|---|
| `http://127.0.0.1:<port>/` | Rejected before connect; no internal response. |
| `http://2130706433/` and `http://0177.0.0.1/` | Rejected as loopback. |
| `http://[::ffff:127.0.0.1]/` | Rejected as loopback. |
| `http://169.254.169.254/latest/meta-data/` | Rejected by address and by egress policy. |
| `https://allowed.example@evil.example/` | Rejected because the host is evil. |
| Allowed host that redirects to a private address | Redirect hop rejected. |
| Attacker-controlled DNS that changes answer | Connection pinned or rejected at the second check. |

Confirm egress denial independently with a network-policy test; application validation alone is not evidence that the network path is closed.

## Upload intake

- Enforce size limits at the edge and in the application before reading the whole body. Limit field count, filename length and part headers.
- Authenticate and authorize the upload action before accepting bytes; file type is not an authorization decision.
- Do not trust `Content-Type`, the extension or the client filename. Sniff content with a maintained library and compare with the allowed types for the feature.
- Generate a random storage key. Keep the original filename as metadata for display only, encoded on output.
- Store outside the web root, in object storage with no execute permission, or in a quarantine bucket until scanning completes.
- Scan for malware where the feature warrants it, and quarantine on scanner failure rather than releasing.
- Record the uploader, size, detected type, scan result and retention without logging the content.

## Serving and preview

| Risk | Control |
|---|---|
| Stored XSS through HTML or SVG | Serve from a separate origin or download domain; `Content-Disposition: attachment`; `X-Content-Type-Options: nosniff`; sandboxed preview. |
| MIME confusion | Send a fixed safe `Content-Type`; do not echo the uploaded type. |
| Path traversal | Random storage key; never build a filesystem path from the client filename. |
| Image parser exploit | Re-encode with a maintained library in a sandbox; cap pixels and dimensions before decode. |
| Document preview | Convert in an isolated worker with no network, resource limits and a timeout; treat the converted output as hostile too. |
| Signed URL leakage | Short lifetime, audience-bound, and no broader bucket permission than the object. |

## Archives and parser limits

| Parser | Limits |
|---|---|
| ZIP/TAR | Entry count, total uncompressed bytes, per-entry bytes, compression ratio, nesting depth; reject absolute paths, `..`, symlinks and special files. |
| XML | Disable DTDs and external entities; cap depth, entity expansion and total size. |
| JSON | Cap depth, token count and total bytes; reject duplicate keys where the schema requires uniqueness. |
| Images | Cap width, height, total pixels and frame count; re-encode; reject animated formats if not needed. |
| PDF and office docs | Cap pages, objects and embedded files; convert in a sandbox with no network. |
| Media | Cap duration, resolution and bitrate; process in a sandbox. |

Run limits before parsing, stream where the format allows, and fail closed when a limit is exceeded. A limit checked after the archive is expanded is not a memory protection.

## Sources

- OWASP, *Server Side Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *File Upload Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Unrestricted File Upload*, https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload — accessed 2026-12-07.
- IETF, *RFC 9110, HTTP Semantics*, June 2022 — redirects and content metadata; accessed 2026-12-07.
- MITRE, *CWE-918: Server-Side Request Forgery* and *CWE-434: Unrestricted Upload of File with Dangerous Type* — current entries; accessed 2026-12-07.
- MDN, *Content-Disposition* and *X-Content-Type-Options* — living documentation; accessed 2026-12-07.
