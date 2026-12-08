# MCP source register

## When to load this reference

Load when a claim depends on an exact specification revision, SDK version or
protocol field; when recording what was opened; or when re-verifying before a review.

## Register

| Source | Revision or version | Claim it supports | Accessed |
|---|---|---|---|
| MCP, *Specification* — <https://modelcontextprotocol.io/specification/latest> | 2026-07-28 | JSON-RPC 2.0; host/client/server; stateless per-request metadata; tools, resources, prompts; elicitation; extensions | 2026-12-08 |
| MCP, *Versioning* — <https://modelcontextprotocol.io/specification/versioning> | 2026-07-28 | `YYYY-MM-DD` versions; Draft/Current/Final; `UnsupportedProtocolVersionError`; `server/discover`; backward compatibility | 2026-12-08 |
| MCP, *Transports* — <https://modelcontextprotocol.io/specification/2026-07-28/basic/transports> | 2026-07-28 | stdio vs Streamable HTTP; message directions; cancellation | 2026-12-08 |
| MCP, *Streamable HTTP* — <https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http> | 2026-07-28 | Single POST endpoint; SSE responses; `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`; no sessions; `HeaderMismatch`; Origin validation | 2026-12-08 |
| MCP, *Tools* — <https://modelcontextprotocol.io/specification/2026-07-28/server/tools> | 2026-07-28 | `inputSchema`/`outputSchema`; `structuredContent`; `isError`; protocol vs execution errors; untrusted annotations; stateful handles | 2026-12-08 |
| MCP, *Authorization* — <https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization> | 2026-07-28 | OAuth 2.1 resource server; RFC 9728, 8707, 8414, 9207; bearer tokens; 401/403; step-up scope | 2026-12-08 |
| npm registry, `@modelcontextprotocol/server` — <https://registry.npmjs.org/@modelcontextprotocol%2Fserver/latest> | 2.5.0 | TypeScript v2 server package | 2026-12-08 |
| npm registry, `@modelcontextprotocol/client` — <https://registry.npmjs.org/@modelcontextprotocol%2Fclient/latest> | 2.5.0 | TypeScript v2 client package | 2026-12-08 |
| npm registry, `@modelcontextprotocol/sdk` — <https://registry.npmjs.org/@modelcontextprotocol%2Fsdk/latest> | 1.32.2 | v1 maintenance line, up to 2025-11-25 | 2026-12-08 |
| PyPI JSON API, `mcp` — <https://pypi.org/pypi/mcp/json> | 2.3.0 | Python SDK version | 2026-12-08 |

## Version notes

- **Current revision is `2026-07-28`.** `2025-11-25` is Final. Older revisions
  used an `initialize` handshake and sessions. Field names and transports differ;
  label advice by revision.
- **SDK generations differ.** The TypeScript v2 packages implement `2026-07-28`;
  the monolithic `@modelcontextprotocol/sdk` v1 line stops at `2025-11-25`. Do not
  mix their types.
- **Package names moved.** v2 split into `server`, `client`, `core` and adapters;
  a tutorial using `@modelcontextprotocol/sdk` may target the older revision.
- **Versions are volatile.** Registry values are a 2026-12-08 snapshot; read the
  project lockfile.
- **Do not invent fields or defaults.** If a field is not in the opened revision,
  mark the claim unverified.

## Re-verification checklist

- [ ] The SDK version and supported spec revision match the project.
- [ ] The page was opened during this review, not recalled.
- [ ] The revision is recorded next to the claim.
- [ ] The access date is current.
- [ ] No field, default or transport is quoted from a different revision.
- [ ] Authorization claims are checked against the current authorization page.

## Sources

- Model Context Protocol specification, revision 2026-07-28 (Specification,
  Versioning, Transports, Streamable HTTP, Tools, Authorization) —
  <https://modelcontextprotocol.io/specification/latest>. Accessed 2026-12-08.
- npm registry package metadata (@modelcontextprotocol/server, client, sdk) —
  <https://registry.npmjs.org/>. Accessed 2026-12-08.
- PyPI package metadata (mcp) — <https://pypi.org/>. Accessed 2026-12-08.
