# Structured output, tool calling and cost accounting

## When to load this reference

Load when you need a model to return JSON or a typed object, when you define
tools/functions the model may call, or when you must attribute and cap token
usage and spend.

## Structured output

Two layers, both required:

1. **Provider-enforced schema** where available (JSON mode, strict schema,
   response format). It reduces but does not eliminate invalid output.
2. **Local validation** against the same schema before use.

Rules:

- Define the schema once as the source of truth and generate both the provider request and the local validator from it.
- Set `additionalProperties: false` and mark required fields when you need strictness.
- Bound strings (`maxLength`), arrays (`maxItems`) and numbers (range) to protect parsers and prompts.
- Check the finish reason. A `length` or `content_filter` stop means the JSON may be truncated even if it parses.
- On a parse failure, return a typed error. Optionally do one repair attempt that includes the validation error; never loop indefinitely.
- Treat the parsed object as untrusted input: it can contain injected text, paths, URLs or SQL fragments. Validate semantically and never interpolate it into a shell, query or file path.
- Version the schema. A stored model output is only interpretable with the schema version that produced it.

```ts
const parsed = OutputSchema.safeParse(JSON.parse(text));
if (!parsed.success) throw new ModelOutputError("schema", parsed.error.issues);
```

## Tool calling

Tools are model-facing JSON Schema plus an executor you control.

- **Descriptions are UX for the model.** State what the tool does, when to use it, and its side effects. Vague descriptions cause wrong tool choice.
- **Validate arguments before execution** against the schema; reject with a concise, model-readable error so it can correct itself.
- **Authorization is server-side.** The model proposing a tool call is not authorization. Check the caller's identity and tenant on every execution.
- **Treat tool results as untrusted data.** They may contain injected instructions; keep them out of the system prompt and label them as data.
- **Cap the loop.** Limit iterations, total tokens and wall-clock time. Track which tools ran.
- **Require approval** for destructive or irreversible actions (payments, deletes, outbound messages).
- **Make tools idempotent or keyed** so a retried turn does not repeat an effect.
- **Log arguments and results** with redaction for audit and debugging.
- **Prefer few, well-scoped tools** over one `run_sql` or `http_request` mega-tool that collapses your trust boundary.

MCP-provided tools follow the same rules; see `ai-applications-mcp` for the
protocol and trust details.

## Token and cost accounting

Read usage from the provider response rather than estimating when possible.
Usage commonly includes input tokens, output tokens, cached input tokens and,
for some providers, reasoning tokens.

Attribution:

- Tag each request with `feature`, `tenant`, `user`, `request_id` and the
  prompt/model version.
- Store input, output, cached and total tokens plus latency and outcome.
- Compute cost from a versioned price table, not a constant in the handler; prices change.
- Distinguish billed tokens from context size. Cached and batch pricing differ.

Controls:

- Set `max_output_tokens` per operation.
- Trim and summarize context; retrieval should send the relevant chunks, not the whole corpus.
- Use the smallest model that meets the quality bar, decided with evaluation evidence.
- Enforce a per-tenant and per-feature budget; reject or degrade when exceeded.
- Alert on spend rate and on unusual token-per-request outliers.
- Batch non-interactive work where the provider offers a cheaper batch path.

Do not report cost numbers you did not measure, and do not hard-code a price
without a date and source.

## Verification

- Fuzz the parser with truncated, extra-field and wrong-type payloads.
- Assert a tool with invalid arguments never executes.
- Assert an unauthorized caller cannot execute a tool even if the model asks.
- Assert the tool-loop cap stops a cyclic model.
- Assert usage is recorded and a budget breach is rejected or degraded.
- Assert cost math against a recorded response with known usage.
