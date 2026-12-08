# Tools, resources and prompts

## When to load this reference

Load when designing or reviewing a server's primitives, writing tool schemas,
returning results, or mapping errors.

## The three server primitives

| Primitive | Control | Purpose | Example |
|---|---|---|---|
| Prompts | User-controlled | Templated messages/workflows the user invokes | Slash commands, menu actions |
| Resources | Application-controlled | Contextual data attached by the client | File contents, git history |
| Tools | Model-controlled | Functions the model may execute | API calls, writes, queries |

Tools are the highest-risk primitive because the model decides to call them.
Resources and prompts are still untrusted content when they come from a
third-party server.

## Tools

### Definition

- `name`: unique per server; SHOULD be 1-128 characters using ASCII letters,
  digits, `_`, `-`, `.` and no spaces.
- `title`: optional human-readable name.
- `description`: what it does, when to use it, side effects, and limits. This is
  prompt text the model reads; vague descriptions cause wrong calls.
- `inputSchema`: valid JSON Schema object (default dialect 2020-12 when no
  `$schema`). Use `{"type":"object","additionalProperties":false}` for no-argument
  tools rather than `null`.
- `outputSchema`: optional; if present, structured results MUST conform and
  clients SHOULD validate.
- `annotations`: hints about behavior. Treat as untrusted unless the server is trusted.

### Listing and calling

- `tools/list` supports pagination and caching; servers SHOULD return a
  deterministic order.
- `tools/call` takes `name` and `arguments`. Results contain `content` (text,
  image, audio, resource links, embedded resources), optional
  `structuredContent`, and `isError`.
- The tool set MAY vary by the authorization presented on the request (only
  permitted tools), but MUST NOT vary per connection or as a side effect of
  another request.
- `listChanged` plus `subscriptions/listen` notify clients of changes.

### Errors

Two mechanisms, used for different purposes:

1. **Protocol errors** (JSON-RPC `error`): unknown tool, malformed request,
   server failure. The model usually cannot fix these.
2. **Tool execution errors** (`result.isError: true` with content): validation
   failure, business rule, upstream API error. Give the model actionable text so
   it can correct itself.

Do not return a stack trace, secret or internal path in either.

### Design rules

- One tool, one job. Avoid `run_sql` / `http_request` / `exec` mega-tools.
- Validate arguments server-side; reject extra fields when strictness matters.
- Bound output size; truncate with a clear marker and paginate where possible.
- Make side-effecting tools idempotent or keyed.
- Require explicit confirmation for destructive actions in the host UI.
- Return structured content when the client will consume it programmatically, and
  keep a text fallback for older clients.
- Document state handles and their expiry in the tool description.

### Stateful tools without sessions

Because `2026-07-28` has no protocol session, a server that needs state returns
an opaque handle from a creation tool and accepts it on later calls. The model
carries the handle. The server must authorize the handle on every call, keep it
opaque, bound its lifetime, and return a clear error for expired handles.
For unauthenticated servers the handle is a bearer token: use high entropy and a
short expiry.

## Resources

- Identified by URI; listed with `resources/list`, read with `resources/read`.
- Templates are declared with URI templates.
- Treat contents as untrusted, especially from third-party servers; they can carry
  injected instructions.
- Bound size and MIME types; do not read arbitrary local paths for a remote caller.
- Annotations (audience, priority, last modified) are metadata, not trust.

## Prompts

- User-invoked templates with arguments; `prompts/list`, `prompts/get`.
- Validate arguments and escape interpolated content.
- A prompt is not an authorization mechanism: it cannot grant a tool access.

## Elicitation

A client feature: the server asks the user for input through the client. In this
revision it is delivered via `InputRequiredResult` and retried by the client.
Never use elicitation to collect secrets you could take from the environment or a
secure store, and always show the user what is requested.

## Verification

- Schema-validate every tool input and output in a test.
- Assert invalid arguments produce `isError`, not a crash or a protocol error.
- Assert an oversized result is bounded.
- Assert an expired handle returns a recoverable error.
- Assert a resource read cannot escape its allowed root.
