---
name: ai-applications-llm-integration
description: "Use when wiring a language-model provider into an application: defining the client boundary, streaming responses, retries, timeouts and idempotency, structured output, tool/function calling, token and cost accounting, prompt and model version management, or a provider abstraction that does not leak one vendor's types. Discovers the installed SDK, model and deployment first, applies safe defaults, and verifies with a failing-before/passing-after check. Defers retrieval, evaluation, MCP and safety policy to sibling ai-applications capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ai-applications
  category: product-integrations
  kind: capability
---

# AI applications: LLM integration

## Purpose and activation

Own the seam between application code and a model provider. That seam decides
whether a timeout becomes a stuck request, whether a retry double-charges the
user, whether a streamed answer can be cancelled, and whether swapping providers
is a one-file change or a rewrite. The outcome is a small, typed client boundary
with explicit timeouts, retry and cost rules, a validated structured-output path,
and prompt/model versions that can be reproduced.

Activate when the task is:

- adding or replacing an LLM call, SDK or provider inside an application;
- making a response stream to a UI, queue or HTTP client, including cancellation;
- adding retries, timeouts, rate-limit handling or idempotency around a model call;
- requesting JSON or a typed object from a model and parsing it safely;
- defining tools/functions the model may call and executing them;
- tracking tokens, spend or latency per request, user or feature;
- versioning prompts or models and rolling them out without silent regressions;
- abstracting one or more providers behind an interface.

## When not to use

- **Retrieval, chunking, embeddings or reranking**: use `ai-applications-retrieval`.
- **Datasets, metrics, judges or regression gates**: use `ai-applications-evaluation`.
- **Prompt injection defense, tool trust policy, privacy and human approvals**: use `ai-applications-safety`.
- **MCP client or server wiring**: use `ai-applications-mcp`.
- **Generic HTTP client, retry or circuit-breaker mechanics**: use `backend-resilience`; this skill only supplies the model-specific policy.
- **API contract design or webhook shape**: use `api-design`.
- **Secret storage or key rotation**: use `security-secrets`.
- **Metrics, traces and dashboards**: use `observability`.

## Project discovery

Record evidence before advising. Model and SDK APIs change quickly; never assume
a version from memory.

| Area | Evidence to collect |
|---|---|
| Runtime and SDK | `node --version` or language runtime, the installed SDK and version from the lockfile (`npm ls openai`, `pip show anthropic`, etc.), not the README |
| Provider and endpoint | Which provider(s), base URL, gateway/proxy, region, and whether the deployment is hosted, self-hosted or on-prem |
| Model | The configured model ID or deployment name, its context limit, and whether it is pinned or floating |
| Credentials | How the key is injected (env, secret manager), whether it is scoped, and what happens when missing |
| Call sites | Every place the SDK is imported; which are request-path, background, or batch |
| Streaming | Whether responses stream, to whom, how the consumer cancels, and what happens on disconnect |
| Structured output | Schema source, whether the provider enforces it natively, and how the result is parsed and validated |
| Tools | Tool definitions, who executes them, argument validation, loop limits, and trust level |
| Retry and timeout | Existing retry layer, per-attempt timeout, total budget, idempotency keys |
| Cost and limits | Token accounting, per-key rate limits, quota, budget caps, and who is alerted |
| Prompts | Where prompts live, how they are versioned, and how a change is tested |
| Acceptance | The observable outcome: a failing test, a timeout scenario, a schema rejection, a cost assertion |

If the SDK version, model, or credential source cannot be established where the
advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** What must be true for the user and the operator, and
   how it will be observed (latency, error rate, cost per request, schema pass).
2. **Pin the boundary.** Create or inspect one client module. It owns
   construction, credentials, base URL, timeout, retry and logging. Application
   code must not call the SDK directly.
3. **Record the contract.** Define typed request and response shapes for each
   operation. Keep provider-specific fields behind the interface; expose a
   narrow, application-shaped API.
4. **Handle streaming explicitly.** Choose streaming only when a consumer needs
   partial output. Propagate cancellation, cap total duration, and persist the
   final message server-side rather than trusting the client's partial stream.
5. **Set retry and timeout policy.** One per-attempt deadline, one total budget,
   retry only classified errors, exponential backoff with jitter, respect
   `Retry-After`, and an idempotency key for any side-effecting call.
6. **Make output parsing strict.** Request a schema where the provider supports
   it, then validate locally anyway; treat a parse failure as a typed error, not
   an empty object.
7. **Constrain tool calls.** Validate arguments against the schema before
   execution, treat model-supplied arguments and tool output as untrusted, cap
   the loop, and require approval for destructive actions.
8. **Account for usage.** Read the provider's usage fields, attribute tokens and
   cost to a feature/tenant/request, and enforce a budget rather than only
   reporting after the fact.
9. **Version prompts and model.** Store prompt text, model ID, parameters and
   schema together with a version. A prompt change is a code change that needs a
   regression check.
10. **Verify.** Exercise success, timeout, retryable error, malformed output and
    cancellation. Record what ran and what did not.

## Correctness, security and operations

- **One client boundary.** A single module per provider owns construction and
  defaults. Scattered `new Client()` calls drift in timeout and key handling.
- **Timeouts are budgets.** Per-attempt timeout < request deadline < caller
  deadline. A retry without a remaining budget amplifies an outage.
- **Retry only what is safe.** Retry connection errors, 408, 409, 429 and 5xx
  with `Retry-After`; never retry a validation error or a deterministic refusal.
  A non-idempotent call needs an idempotency key before retries are enabled.
- **Streams must be cancellable.** Wire `AbortSignal`, close upstream on client
  disconnect, and do not keep generating (and billing) after cancellation.
- **Structured output is adversarial input.** Validate against the schema,
  bound string lengths, reject unknown fields where it matters, and never feed
  the raw value into a shell, SQL string or file path.
- **Tool output is untrusted.** A tool result can carry injected instructions.
  Keep it in a data channel, not the system prompt, and re-check authorization
  server-side on every execution.
- **Secrets stay out of prompts and logs.** Redact keys, tokens and PII; do not
  log full request bodies by default.
- **Cost is a correctness property.** Cap max output tokens, track usage, set a
  per-tenant budget, and alert before the quota, not after.
- **Version-dependent advice.** SDK package names, response shapes and defaults
  change. Name the version you inspected and the discovery command; never
  present one provider's API as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| SDK calls scattered | `grep` finds direct client construction in handlers | Extract one client module; migrate call sites behind the interface |
| Retry on everything | Retry count rises with 4xx; duplicate side effects | Classify errors; retry only transient; add idempotency key |
| Retry storm | Latency and error rate climb together; no budget | Cap attempts, add jitter and a circuit breaker, honor `Retry-After` |
| Hung request | No per-attempt timeout; worker pool exhausted | Add per-attempt and total deadlines; propagate abort |
| Truncated JSON | Parse throws on streamed or length-capped output | Check finish reason, enforce schema, treat as typed error |
| Hallucinated tool args | Tool runs with missing/extra fields | Validate against schema before execution; reject with a model-readable error |
| Runaway tool loop | Infinite call/response cycles | Cap iterations, track budget, require approval for destructive tools |
| Cost blowout | Token spend per user spikes | Max-token caps, per-tenant budget, usage attribution, alerts |
| Silent model change | Behavior shifts with no code change | Pin the model ID; record it with prompt version; regression-test before moving |
| Provider lock-in | Types from one SDK leak across the app | Keep the interface application-shaped; confine vendor types to the adapter |

Report blocked work explicitly: if the SDK, model, credential or sandbox is
unavailable, say which check could not run and what evidence is missing.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and
**not run**:

```bash
npm ls openai @anthropic-ai/sdk            # or pip show / lockfile
npm test -- --runInBand                    # the project's test command
npm run typecheck
# plus a provider sandbox or recorded-fixture smoke test
```

Add task-specific evidence:

- a timeout test proving the call aborts and the error is mapped;
- a retryable-error test proving bounded attempts and no duplicate side effect;
- a malformed-output test proving schema rejection is handled;
- a cancellation test proving the stream stops and resources close;
- a usage-accounting assertion for token and cost fields;
- a prompt-version diff showing the model and parameters recorded.

Complete when:

- the installed SDK and model version are recorded with evidence;
- every call goes through one documented boundary;
- timeout, retry, idempotency, streaming and cancellation behavior are explicit;
- structured output and tool arguments are validated locally;
- usage and cost are attributed and bounded;
- prompt and model versions are recorded and reproducible;
- checks that ran are reported with results, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not
transitive dependencies.

- `ai-applications` — family entry for a broad model-powered feature that spans
  several capabilities.
- `ai-applications-retrieval` — embeddings, chunking, indexing and reranking.
- `ai-applications-evaluation` — golden sets, metrics and regression gates for a
  prompt or model change.
- `ai-applications-safety` — injection defense, tool trust, privacy and approvals.
- `ai-applications-mcp` — when the tools come from an MCP server.
- `backend-resilience` — generic retry, timeout, circuit-breaker and backpressure.
- `api-design` and `observability` — endpoint contract and telemetry around the call.
- `security-secrets` and `authentication-authorization` for key handling and access.
- `testing` for the test strategy behind the verification cases.

## External recommendations

None. This skill uses official provider documentation and first-party guidance
only; no external skill is required, bundled or silently applied.

## Sources

- Model Context Protocol, *Specification* and *Versioning* (current revision
  `2026-07-28`) — <https://modelcontextprotocol.io/specification/latest>.
  Accessed 2026-12-08. Cited for the stateless, per-request-metadata model only;
  MCP specifics belong to `ai-applications-mcp`.
- OpenAI Node SDK `openai@7.71.0` and Python `openai@3.66.0`; Anthropic
  TypeScript SDK `@anthropic-ai/sdk@1.18.0` and Python `anthropic@2.18.0`; MCP
  TypeScript packages `@modelcontextprotocol/server@2.5.0`,
  `@modelcontextprotocol/client@2.5.0`, `@modelcontextprotocol/sdk@1.32.2`; MCP
  Python `mcp@2.3.0` — versions read from the npm and PyPI registries on
  2026-12-08. These are volatile; always read the installed package version.
  Provider documentation targets (<https://platform.openai.com/docs>,
  <https://docs.anthropic.com/>) were not opened for this review; verify API
  details against the installed SDK before relying on them.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Client boundaries](references/client-boundaries.md) | Designing the adapter, provider abstraction or prompt/version record |
| [Streaming and retries](references/streaming-retries.md) | Implementing streaming, cancellation, timeouts, retries or idempotency |
| [Structured output and cost](references/structured-output-and-cost.md) | Requesting JSON/typed output, defining tools, or accounting tokens and spend |
| [Sources](references/sources.md) | Checking the exact version, package or date behind a claim |
