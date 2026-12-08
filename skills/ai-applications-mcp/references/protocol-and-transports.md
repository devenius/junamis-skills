# Protocol, transports and version compatibility

## When to load this reference

Load when choosing a transport, debugging connectivity, handling protocol
version negotiation, or supporting more than one SDK generation.

## Roles and message model

- **Host**: the LLM application the user runs.
- **Client**: the connector inside the host that talks to one server.
- **Server**: the service exposing context and capabilities.

MCP uses JSON-RPC 2.0, UTF-8 encoded. In the current revision (`2026-07-28`)
the protocol is stateless: every request is self-contained and carries its
protocol version and client capabilities in `_meta` fields under
`io.modelcontextprotocol/*`. There is no `initialize` handshake and no
protocol-level session.

## Transports

### stdio

- Newline-delimited JSON-RPC over the standard streams of a subprocess the
  client launches.
- Use for local tools, CLIs and desktop integrations where the client controls
  the process.
- Credentials come from the environment, not from an OAuth flow (the spec says
  stdio implementations SHOULD NOT follow the HTTP authorization spec).
- The process lifecycle belongs to the client: start, monitor stderr, restart,
  and kill on exit.
- stdout is the protocol channel. Never print logs to stdout; use stderr.

### Streamable HTTP

- One MCP endpoint that accepts HTTP POST. Each JSON-RPC message is its own POST.
- The client must send `Accept: application/json, text/event-stream`.
- The server replies with either a single JSON object or a request-scoped SSE
  stream carrying progress notifications and then the final response.
- Every POST carries `MCP-Protocol-Version` and `Mcp-Method`; requests that name a tool, resource or prompt (`tools/call`, `resources/read`, `prompts/get`) also carry `Mcp-Name`.
  Header values must match the body or the server returns `400` with a
  `HeaderMismatch` error (`-32020`).
- There is no GET stream endpoint and no `Mcp-Session-Id` in this revision.
  Streams are not resumable via `Last-Event-ID`.
- Cancellation is closing the SSE stream; the server must stop work.
- Server-to-client interactions (sampling, elicitation, roots) are delivered as
  `InputRequiredResult` inside a response and retried by the client with
  `inputResponses` (multi round-trip requests), not as server-initiated requests.
- Validate the `Origin` header to prevent DNS rebinding, bind localhost when
  local, and require authentication for remote servers.

### Older HTTP+SSE transport

Deprecated since `2025-03-26`. New implementations should use Streamable HTTP.
Keep it only for interoperability with old peers, and isolate it.

## Version negotiation

- Versions are `YYYY-MM-DD` strings identifying the last backwards-incompatible
  change. Current: `2026-07-28`. Final: `2025-11-25`. Older: `2025-06-18`,
  `2025-03-26`, `2024-11-05`.
- Each request declares its version in `_meta`; on Streamable HTTP also in the
  `MCP-Protocol-Version` header.
- Servers reject unsupported versions with `UnsupportedProtocolVersionError`
  listing what they support; clients may retry with a mutually supported version.
- Clients may call `server/discover` to learn versions, capabilities and identity
  up front. It is a mandatory RPC for servers, but calling it is optional for
  clients.
- Peers MAY support multiple versions. Do so only with a test matrix.

## Backward compatibility with handshake-based peers

Revisions `2025-11-25` and earlier used an `initialize` handshake and
connection-scoped sessions. A dual-era client may try a modern request first:
on `400`, inspect the body. A recognized modern JSON-RPC error means the server
is modern (unsupported version, missing capability, header mismatch) and should
be corrected or retried, not treated as legacy. If the body is empty or not a
recognized modern error, fall back to `initialize`.

## SDK generations (TypeScript)

- v2 (current): split packages `@modelcontextprotocol/server`,
  `@modelcontextprotocol/client`, `@modelcontextprotocol/core`, with adapters
  for Node, Express, Hono and Fastify. Implements `2026-07-28`.
- v1 (maintenance): monolithic `@modelcontextprotocol/sdk`, implements up to
  `2025-11-25`. It is not planned to support `2026-07-28`.

Read the lockfile. Do not mix v1 and v2 types in one process.

## Verification

- Start the server and list capabilities with the inspector or a test client.
- Assert the negotiated version is the expected one.
- Send an unsupported version and assert the error lists supported versions.
- Exercise the legacy fallback against an old peer if you claim support.
- Test `Origin` rejection on the HTTP transport.
