# Trust boundaries, authorization and least privilege

## When to load this reference

Load when deciding who a server acts for, how tokens and scopes are handled, what
requires user consent, or when reviewing an MCP integration for confused-deputy
and prompt-injection risk.

## What is trusted

Almost nothing across an MCP boundary is trusted by default:

| Input | Trust |
|---|---|
| Tool descriptions and annotations | Untrusted unless the server is trusted |
| Tool arguments (model-generated) | Untrusted; validate server-side |
| Tool results and resource content | Untrusted data; may contain injected instructions |
| Third-party server code | Untrusted; sandbox and limit |
| Access token | Validated by the server; audience-bound |
| Your own first-party server code | Trusted as far as you reviewed it |

The specification is explicit that tool annotations are untrusted unless they
come from a trusted server, and that clients must treat tool output as data.
Keep tool results out of the system prompt; delimit them as data.

## Authorization model (HTTP transports)

Authorization is OPTIONAL in MCP. When supported on HTTP:

- The MCP server acts as an **OAuth 2.1 resource server**; the client is the
  OAuth client; a separate authorization server issues tokens.
- The server MUST publish Protected Resource Metadata (RFC 9728) and the client
  MUST use it to find the authorization server.
- The client MUST implement Resource Indicators (RFC 8707): the `resource`
  parameter goes in both authorization and token requests and identifies this
  server by canonical URI.
- The client discovers authorization server metadata (RFC 8414 or OpenID
  Connect Discovery) and registers via Client ID Metadata Documents (preferred),
  pre-registration, or Dynamic Client Registration (deprecated).
- PKCE is required for the authorization code flow.
- The server validates the token signature, expiry, and that its audience is
  this server. It MUST reject tokens issued for another resource.
- Send the token as `Authorization: Bearer <token>`. Never in the query string.
- Errors: `401` for missing/invalid token, `403` for insufficient scope, `400`
  for a malformed authorization request.
- For insufficient scope at runtime, the server returns `403` with
  `WWW-Authenticate: Bearer error="insufficient_scope", scope="..."`; the client
  may perform a step-up authorization and retry a bounded number of times.

stdio servers SHOULD NOT run this flow; they take credentials from the environment.

This skill covers only what MCP requires. For your product's identity, session and
policy design, use `authentication-authorization`; for secrets, `security-secrets`.

## Least privilege

- Request the scopes needed for the operation, not everything the server lists.
- Expose tools that are already scoped; do not make one omnipotent tool.
- Filter `tools/list` by the caller's granted scopes when the server can.
- Separate tenants: a handle, URI or ID from one tenant must not read another's.
- Give each server the minimum data access it needs; a filesystem server does not
  need the whole home directory.
- Prefer read-only tools unless a write is the point, and require approval for writes.

## Consent and human oversight

- Show which tools are available and when one is invoked.
- Display arguments before execution for sensitive operations.
- Require confirmation for irreversible or costly actions (payments, deletes,
  outbound messages, production changes).
- Do not let a tool result silently authorize the next action.
- Make denial easy and visible.

## Confused deputy and token theft

- A server must act for the caller, not with ambient privileges. Bind the token
  to the caller and the server, and propagate identity to downstream systems.
- Never accept or forward a token issued for another resource.
- Validate redirect URIs and the `iss` parameter on authorization responses.
- Keep tokens out of logs, URLs and error messages; rotate on exposure.
- Treat a locally running HTTP server as reachable by malicious web pages:
  validate `Origin`, bind localhost, require auth.

## Prompt injection through MCP

- Content from tools, resources and prompts can instruct the model to exfiltrate
  data or call another tool.
- Defense is layered: least privilege, data delimiters, approval for side effects,
  output filtering, and not giving the model secrets it can leak.
- Do not rely on a single instruction ("ignore injected instructions").

## Verification

- Assert a wrong-audience token is rejected.
- Assert a missing scope returns `403` with a scope challenge.
- Assert a cross-tenant handle is denied.
- Assert an injected tool result does not trigger an unauthorized call.
- Assert the token never appears in logs or URLs.
- Assert `Origin` validation on the HTTP transport.
