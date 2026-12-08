# Client boundaries, provider abstraction and prompt versioning

## When to load this reference

Load when you are designing the module that talks to a model provider, deciding
how much abstraction to introduce, supporting more than one provider, or
recording prompt and model versions so a result can be reproduced.

## The boundary is a module, not a wrapper for its own sake

A good boundary has one job: keep provider-specific types, defaults and failure
modes out of application code. It is usually a single file or small package with:

- construction of the client, owning credentials, base URL, timeout and retry;
- one typed function per application operation (`summarizeTicket`,
  `classifyIntent`), not a generic `complete(prompt)` that every caller re-invents;
- a normalized result type carrying text, structured data, finish reason, usage
  and a provider request ID for support and tracing;
- a normalized error type that distinguishes retryable, client error,
  rate-limited, content-filtered and malformed-output cases.

Application code depends on that interface. Only the adapter imports the SDK.

## Abstraction depth

| Depth | Use when | Cost |
|---|---|---|
| Direct SDK at one call site | A prototype or a single feature with no near-term change | Leaks vendor types; hard to test |
| Thin adapter (recommended default) | Most applications | Small interface to maintain |
| Rich provider-neutral model layer | Multiple providers are a real requirement, or routing/failover is needed | Tempts a lowest-common-denominator API that hides useful features |

Prefer the thin adapter. A provider-neutral layer that exposes only the
intersection of providers tends to lose the features that make each provider
useful. Keep an explicit escape hatch: an operation may accept a
provider-specific options object typed as `unknown` at the boundary and narrowed
inside the adapter.

Rules that keep an abstraction honest:

- Do not leak SDK response objects, error classes or stream types across the boundary.
- Do not translate every provider field; translate the fields the application uses.
- Model IDs and provider names are configuration, not code constants.
- Feature parity is documented per operation, including what degrades on a second provider.
- Failover between providers changes output; treat it as a product decision, not a silent retry.

## Prompt and model version management

A prompt is source code with a deployment. Record enough to reproduce a result:

```text
prompt_id: support.ticket-summary
prompt_version: 7            # content hash or semantic version
template_hash: sha256:...    # hash of the exact rendered system+user template
model: <provider>/<model-id>
parameters: { temperature: 0.2, max_output_tokens: 800 }
output_schema_version: 3
created_at: 2026-12-08
```

Practices:

- Keep prompts in version control as files, not string literals scattered through handlers.
- Separate the template from runtime variables; validate that every placeholder is supplied.
- A prompt change is a code change: it needs the same review and a regression check.
- Pin the model ID in production. Floating aliases move under you; record the resolved ID with each request.
- Store the prompt version and model on the request record or trace so an incident can be replayed.
- Roll out prompt changes behind a flag and compare on a fixed dataset before full traffic.
- Never log raw prompts containing user data; log the ID, version and hash.

## Testing the boundary

- Replace the provider with a fake adapter that returns recorded fixtures for unit tests.
- Keep a small contract test against the provider sandbox or a recorded cassette, run explicitly, not on every unit run.
- Assert on the normalized result and error mapping, not on vendor JSON.
- Test the missing-credential, timeout and malformed-response paths as first-class cases.

## Anti-patterns

- A `BaseLLMProvider` hierarchy with one subclass per vendor before a second vendor is needed.
- Retry logic inside both the adapter and the caller.
- Passing the whole conversation history to every function because the interface has no operation shape.
- Hiding a provider's streaming or tool support because the abstraction was designed for the other provider.
- Prompt strings built by concatenation with no template validation.
