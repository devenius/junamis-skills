# Cost and latency

Model-powered features have three coupled budgets: tokens, wall-clock time, and money. Treat all three as design constraints with owners and alerts.

## Where the cost comes from

| Driver | Typical cause | Control |
|---|---|---|
| Input tokens | Long system prompt, many retrieved chunks, full history, tool schemas repeated every turn | Trim and rank context, summarize history, cache stable prefixes where the SDK supports it. |
| Output tokens | Verbose instructions, no max length, retries that regenerate | Set an output ceiling, ask for the shortest complete answer, validate before retrying. |
| Retries | Transient errors, timeouts, malformed structured output | Classify errors, cap attempts, use jittered backoff, repair instead of regenerate where possible. |
| Agent loops | No stop condition, tool errors that invite another call | Cap steps, tokens, and wall time; detect repeated calls. |
| Embeddings | Re-embedding unchanged content, oversized chunks | Content-hash before embedding, batch, store the model and dimension with the vector. |
| Reranking | Reranking everything, or too many candidates | Retrieve wide, rerank narrow, measure the quality gain. |
| Vector search | Full scans, missing index, over-fetching | Match the index to the query, filter before or during search, cap `k`. |

Numbers are version- and provider-specific. Estimate from observed usage, not from memory, and never present an invented price as fact.

## Latency budget

Break the request into stages and assign a budget to each, summing to less than the caller's timeout.

```
validate + authorize      ~5%
retrieve + rerank         ~25%
model call (first token)  ~40%
generation to completion  ~25%
post-process + persist    ~5%
```

- **Time to first token** matters for streamed UX; **total time** matters for jobs and synchronous endpoints.
- Retrieval and reranking are often the cheapest to parallelize or cache.
- A retry resets the stage budget. If a retry can exceed the caller timeout, do not retry.
- Measure p50, p95, and p99 per stage. Averages hide the tail that users feel.

## Caching

- **Exact-match cache** for deterministic calls: key on model, prompt, parameters, and relevant context hash.
- **Semantic cache** only with a similarity threshold you have evaluated; a near-miss returns a wrong answer confidently.
- **Prompt-prefix cache** where the provider supports stable-prefix reuse; keep the stable part first and the variable part last.
- **Retrieval cache** keyed on the normalized query plus filters, with a short TTL if the corpus changes.
- Every cache needs an invalidation rule, a tenant key, and a metric for hit rate. A cache that crosses tenants is a data leak.

## Budgets and guardrails

- Per-request: max input tokens, max output tokens, max steps, max retries, max wall time.
- Per-tenant or per-user: rate limit, concurrency limit, and spend cap.
- Per-feature: a daily or monthly budget with an alert at a chosen fraction.
- On breach: degrade (shorter context, smaller model, queued job) or fail closed with a clear error. Decide in advance.

## Verification

- Compare token counts and latency before and after a change in the same environment.
- Confirm a retry cannot duplicate a side effect.
- Confirm a cache hit returns the same tenant's data only.
- Record the measured baseline and the target; do not claim an improvement without both.

## Anti-patterns

- Optimizing the model call while retrieval sends three times the necessary context.
- Adding a semantic cache without measuring its false-hit rate.
- Setting a timeout without a per-stage budget, so the timeout always fires in post-processing.
- Retrying a non-idempotent tool call.
- Reporting an average latency that hides a multi-second p99.
