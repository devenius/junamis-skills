# LLM integration source register

## When to load this reference

Load when a claim depends on an exact SDK version, package name, protocol
revision or date; when you must record what was actually opened; or when
re-verifying advice before a review.

## How to use the register

1. Match the claim to the row that supports it.
2. Check the version or date against what is installed in the project.
3. Re-open the URL if the version has moved; update the access date.
4. If no row covers the claim, mark it unverified instead of stretching a source.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| MCP specification, *Specification* — <https://modelcontextprotocol.io/specification/latest> | Revision 2026-07-28 | Stateless requests, per-request metadata, JSON-RPC base | 2026-12-08 |
| MCP specification, *Versioning* — <https://modelcontextprotocol.io/specification/versioning> | Revision 2026-07-28 | `YYYY-MM-DD` version IDs; Draft/Current/Final states; per-request negotiation | 2026-12-08 |
| npm registry, `openai` latest — <https://registry.npmjs.org/openai/latest> | 7.71.0 | Node SDK package name and current version | 2026-12-08 |
| npm registry, `@anthropic-ai/sdk` latest — <https://registry.npmjs.org/@anthropic-ai%2Fsdk/latest> | 1.18.0 | Anthropic TypeScript SDK version | 2026-12-08 |
| npm registry, `@modelcontextprotocol/server` latest — <https://registry.npmjs.org/@modelcontextprotocol%2Fserver/latest> | 2.5.0 | MCP TypeScript server package | 2026-12-08 |
| npm registry, `@modelcontextprotocol/client` latest — <https://registry.npmjs.org/@modelcontextprotocol%2Fclient/latest> | 2.5.0 | MCP TypeScript client package | 2026-12-08 |
| npm registry, `@modelcontextprotocol/sdk` latest — <https://registry.npmjs.org/@modelcontextprotocol%2Fsdk/latest> | 1.32.2 | Legacy v1 monolithic MCP SDK (maintenance line) | 2026-12-08 |
| PyPI JSON API, `openai` — <https://pypi.org/pypi/openai/json> | 3.66.0 | OpenAI Python SDK version | 2026-12-08 |
| PyPI JSON API, `anthropic` — <https://pypi.org/pypi/anthropic/json> | 2.18.0 | Anthropic Python SDK version | 2026-12-08 |
| PyPI JSON API, `mcp` — <https://pypi.org/pypi/mcp/json> | 2.3.0 | MCP Python SDK version | 2026-12-08 |

## Version notes

- **SDKs are volatile.** The registry versions above are a snapshot on
  2026-12-08. Read the project lockfile before quoting a version; a tutorial or
  search result may describe a different one.
- **Provider APIs differ.** OpenAI and Anthropic use different request and
  response shapes. Keep provider-specific detail in the adapter and document it
  as conditional.
- **Model names are configuration.** Do not hard-code a model ID as permanent;
  record the resolved ID with each request.
- **MCP is referenced narrowly here.** The protocol details are owned by
  `ai-applications-mcp`; this skill cites only the stateless request model.
- **Not opened for this review:** provider documentation at
  <https://platform.openai.com/docs> and <https://docs.anthropic.com/>. Treat
  API specifics from memory as unverified until checked against the installed SDK.

## Re-verification checklist

- [ ] The SDK and model version match the project's lockfile.
- [ ] The page was opened during this review, not recalled.
- [ ] The version or revision is recorded next to the claim.
- [ ] The access date is current.
- [ ] No provider-specific API is presented as universal.
- [ ] No price, limit or default is quoted without a source and a date.

## Sources

- Model Context Protocol specification, revision 2026-07-28 —
  <https://modelcontextprotocol.io/specification/latest>. Accessed 2026-12-08.
- npm registry package metadata (openai, @anthropic-ai/sdk,
  @modelcontextprotocol/server, @modelcontextprotocol/client,
  @modelcontextprotocol/sdk) — <https://registry.npmjs.org/>. Accessed 2026-12-08.
- PyPI package metadata (openai, anthropic, mcp) — <https://pypi.org/>.
  Accessed 2026-12-08.
