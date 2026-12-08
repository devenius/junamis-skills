---
name: ai-applications
description: "Plan and review model-powered application features. Use when a task spans more than one AI concern (model calls, retrieval, tools, safety, evaluation), when an AI feature must be decomposed before implementation, when choosing among the five ai-applications children, or when setting architecture boundaries, cost and latency controls. Discovers the model and SDK, vector store, prompt assets and tooling, then selects the smallest useful set of children and cross-domain skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ai-applications
  category: product-integrations
  kind: domain
---

# AI applications

## Purpose and activation

Plan and review application features that call a language model and do something useful around it: ground an answer in private data, call a tool, stream a response, guard an action, or measure whether the feature actually improved. The family exists because these concerns are coupled. A retry around a model call duplicates a side effect; a retrieval change silently breaks an evaluation baseline; a tool exposed to the model becomes an authorization boundary; a prompt change without a regression set is an unmeasured production change.

The outcome is a scoped decision record plus an ordered change plan, with one observable acceptance check per change. It is not a tour of every AI topic and not a rewrite of a working feature.

Activate when:

- the request is broad ("add an AI assistant", "review our RAG feature", "make this production ready") and no single AI concern owns it;
- several concerns interact: model calls, retrieval, tools, safety, evaluation, protocol;
- the same symptom could belong to more than one layer, such as a wrong answer caused by retrieval, prompt, model, or stale data;
- a new provider, model, vector store, SDK major, or MCP server changes assumptions;
- the task asks what to build first, what to leave alone, and how to prove the change is safe.

Deactivate once the task resolves to one concern; load that child directly. Do not carry the family for a narrow prompt tweak or a single embedding bug.

## When not to use

- **One narrow AI concern.** Load the owning child from the selection table instead of running a family review.
- **Public HTTP contract for the AI endpoint.** Use `api-design` and its children; this family owns the model-facing behavior, not the external API shape.
- **Credential storage, rotation, or leak response.** Use `security-secrets`; this family states where secrets must not appear.
- **Personal-data classification, retention law, or privacy policy.** Use `security-privacy`; this family requires the policy and applies redaction.
- **Database schema, indexes, or transaction isolation.** Use `database`, `database-migrations`, or `database-transactions`.
- **Telemetry pipeline design or SLO policy.** Use `observability` and its children.
- **Test strategy across the application.** Use `testing`; this family supplies AI-specific scenarios.
- **Fine-tuning, model training, or GPU infrastructure.** Out of scope; this family integrates and evaluates models, it does not train them.
- **A live incident.** Stabilize and roll back with `reliability-incident-response` first.

## Project discovery

Record evidence, not "a typical chatbot". Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Model and SDK | Provider, model identifier, SDK package and version, lockfile entry, API surface in use (chat, responses, embeddings, tools), and where the model name is configured. Never assume a model name is permanent. |
| Runtime | Language and version, framework, deploy target, concurrency model, request timeout, and whether calls are synchronous, streamed, or queued. |
| Prompt assets | Where system prompts, templates, few-shot examples, and tool descriptions live; how they are versioned, reviewed, and deployed. |
| Retrieval | Vector store and version, embedding model and dimensions, index type, chunking code, metadata filters, reranker, and who owns reindexing. |
| Tools and protocol | Tool/function definitions, MCP servers and clients if present, their auth model, the permissions each tool carries, and whether writes have approval. |
| Data boundary | What leaves the process, what the provider retains, which fields are personal or regulated, and redaction before send. |
| Guardrails | Input limits, output validation, allow-lists, moderation, rate limits, budget caps, and what happens when each trips. |
| Evaluation | Datasets, task metrics, regression baseline, adversarial cases, and whether evaluation runs in CI or manually. |
| Observability | Prompt/response logging policy, token and cost metrics, latency percentiles, trace correlation, and error classification. |
| Acceptance | The observable outcome: a failing eval case, a metric threshold, a latency budget, or a verified refusal. |

If the model, SDK major, vector store, or data boundary cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what the user gets and how it will be observed.
2. **Inventory the stack.** Complete the discovery table with commands and file evidence.
3. **Trace one request.** Follow a representative call from input through prompt assembly, retrieval, model call, tool use, output handling, and response. Mark every external call and side effect.
4. **Trace one failure.** Pick a wrong, slow, or unsafe answer and follow it back to the layer that caused it.
5. **Map trust boundaries.** List untrusted inputs (user text, retrieved documents, tool results, model output) and what each can influence.
6. **Rank gaps.** Score by user impact, blast radius, and reversibility. Separate correctness and security defects from preferences.
7. **Select children.** Use the tables below. Name the owner of each fix, the order, and what is deliberately left out.
8. **Define acceptance.** One observable check per change: an eval case, a latency budget, a token ceiling, or a refusal test.
9. **Stage and verify.** Apply the smallest change behind a flag where possible, compare against the baseline, then report residual risk.

### Child selection

All five children are independently selectable and ready. Never require all of them.

| Child | Load when | Do not load when |
|---|---|---|
| `ai-applications-llm-integration` | Model/SDK boundary, structured outputs, streaming, cancellation, retries, timeouts, provider abstraction, or prompt assembly is the task. | The problem is what to retrieve or whether output is safe. |
| `ai-applications-retrieval` | Embeddings, chunking, indexing, vector or hybrid search, metadata filters, reranking, context assembly, freshness, or citation is the task. | The model call is the issue and retrieval is unchanged. |
| `ai-applications-evaluation` | Datasets, task metrics, regression gates, human review, or adversarial inputs must be designed or repaired. | A single known bug needs a unit test only. |
| `ai-applications-safety` | Prompt injection, tool permissions, output handling, exfiltration, PII, moderation, or human approval is the task. | The concern is ordinary authentication policy with no model in the loop. |
| `ai-applications-mcp` | MCP protocol, tool schemas, server/client auth, error handling, or least privilege for MCP is the task. | The tool is a plain function with no protocol layer. |

### Cross-domain selection

Add these only when the task requires them; a family entry does not need the whole catalog.

| Need | Load |
|---|---|
| HTTP contract, validation, streaming transport | `api-design`, `api-design-rest`; `backend-http-api` |
| Server-side orchestration, queues, timeouts, retries, graceful shutdown | `backend`, `backend-resilience`, `backend-background-work` |
| Schema, indexes, vector extension, migrations | `database`, `database-migrations`, `database-performance` |
| Transactional writes around model side effects | `database-transactions` |
| Secrets, keys, redaction policy | `security-secrets`, `security-privacy` |
| Authorization for tools and tenants | `authentication-authorization` |
| Logs, metrics, traces, cost visibility | `observability`, `observability-logging`, `observability-metrics`, `observability-tracing` |
| Test strategy, fixtures, load | `testing` |
| Deployment, rollout, rollback | `devops-deployment`, `reliability-rollback` |

Record the inverse too: which skill is *not* loaded and why. "No `ai-applications-retrieval` because retrieval is unchanged" is a decision, not an omission.

## Correctness, security and operations

- **The model is not a boundary.** Treat every model output as untrusted input to the next layer. Validate before rendering, executing, querying, or passing to a tool.
- **Pin and discover versions.** Model identifiers, SDK majors, embedding dimensions, and MCP revisions change. Read them from configuration and lockfiles; do not assume the newest version is installed.
- **Structured output is a contract.** Define the schema, validate the parsed value, reject unknown fields, and decide what happens on a validation failure. JSON Schema 2020-12 is the current dialect; confirm what the installed SDK actually supports.
- **Retrieval and generation fail differently.** A wrong answer may be missing context, stale context, bad ranking, a prompt defect, or a model limit. Diagnose the layer before changing it.
- **Token and latency budgets are design constraints.** Set input, output, and retry ceilings, measure percentiles, and stream only when the product needs partial output.
- **Tool calls are privileged actions.** Each tool carries a permission, a tenant scope, and an audit record. Write actions need human approval or an explicit policy.
- **Data minimization.** Send only the fields the task needs, redact before the provider call, and know the retention terms of the configured account.
- **Cost is a signal.** Track tokens, requests, retries, and cache hits per feature. An unbounded retry or an agent loop is a budget incident.
- **Version-dependent advice.** SDK APIs, model capabilities, vector-store syntax, and MCP revisions are dated. Name the version and the discovery command; never present one provider's API as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Prompt change with no baseline | Eval scores are unknown or unchanged because nothing measured them. | Add a small regression set before changing the prompt. |
| Retry duplicates a side effect | The same tool call, charge, or write appears twice. | Make the operation idempotent, then retry. |
| Untrusted content treated as instruction | Retrieved text or a tool result changes the goal or triggers a tool. | Separate data from instructions, constrain tools, require approval. |
| Context overflow | Truncated input, dropped citations, or rising 4xx errors. | Budget tokens, rank and trim context, summarize older turns. |
| Silent model or SDK drift | Behavior changes after an unpinned upgrade. | Pin versions, record model identifiers, re-run the eval set. |
| Hallucinated citation | A cited source does not support the claim or does not exist. | Require provenance from retrieval, validate citations against chunks. |
| Unbounded agent loop | Tool calls or tokens grow without a stopping condition. | Cap steps, tokens, and wall time; add a termination check. |
| Cost or rate-limit surprise | Spend or 429s rise faster than traffic. | Add budgets, backoff, caching, and per-tenant quotas. |
| Broad refactor for a narrow defect | The diff touches prompts, retrieval, and tools at once and cannot be attributed. | Bound the change, keep the baseline, change one layer at a time. |

The cross-cutting catalogue with detection and rollback is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Use the project's own commands and distinguish **passed**, **failed**, and **not run**:

```bash
# record versions first
cat package.json pnpm-lock.yaml 2>/dev/null | head -50
# then the project's actual gates
pnpm exec tsc --noEmit
pnpm test
pnpm build
# plus the project's eval, migration, and smoke commands
```

Add task-specific evidence:

- one eval run comparing the change against the baseline, with per-case results;
- one injection attempt that shows the boundary holds or records that it does not;
- one latency and token measurement before and after, in the same environment;
- one authorization test for a tool or tenant boundary;
- one rollback or flag-off rehearsal for a risky change.

Complete when:

- the model, SDK, vector store, prompt assets, and tooling are recorded with evidence;
- one request and one failure were traced end to end;
- correctness and security gaps are separated from preferences;
- every selected child has an owner and a position in the sequence;
- excluded concerns are stated with a reason;
- each change has a measurable acceptance check;
- checks that ran are reported with their result, and unrun checks are labeled;
- residual risk and the next check are listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `ai-applications-llm-integration`, `ai-applications-retrieval`, `ai-applications-evaluation`, `ai-applications-safety`, `ai-applications-mcp` — select with the table above.
- `backend`, `backend-resilience`, `backend-background-work` — orchestration, timeouts, retries, queues, shutdown.
- `database`, `database-migrations`, `database-performance`, `database-transactions` — storage, indexes, migrations, transactional writes.
- `api-design`, `api-design-rest` — the external contract around the AI endpoint.
- `security`, `security-secrets`, `security-privacy`, `authentication-authorization` — threat modelling, keys, data policy, tool authorization.
- `observability`, `observability-logging`, `observability-metrics`, `observability-tracing` — telemetry and cost visibility.
- `testing` — test strategy and fixtures; this family supplies the AI-specific scenarios.
- `devops`, `devops-deployment`, `reliability`, `reliability-rollback` — rollout and recovery.

## External recommendations

None. The catalog lists no external recommendation for this skill, and no external skill is required, bundled, or silently applied. Use official documentation and first-party guidance.

## Sources

- Model Context Protocol, *Specification* and *Versioning*, current revision `2026-07-28` — date-named protocol revisions and version negotiation. Accessed 2026-12-08. https://modelcontextprotocol.io/specification/2026-07-28 and https://modelcontextprotocol.io/specification/versioning
- JSON Schema, *Draft 2020-12* (published 2022-06-16) — the current dialect for structured output contracts. Accessed 2026-12-08. https://json-schema.org/draft/2020-12
- OWASP Gen AI Security Project, *OWASP Top 10 for LLM Applications 2025* (v2.0, 2024-11-18) — prompt injection, output handling, excessive agency, vector weaknesses, unbounded consumption. Accessed 2026-12-08. https://genai.owasp.org/llm-top-10
- OWASP Gen AI Security Project, *OWASP Top 10 for Agentic Applications 2026* (published 2025-12-09) — goal hijack, tool misuse, identity abuse, memory poisoning. Accessed 2026-12-08. https://genai.owasp.org/top-10-for-agentic-applications-2026
- NIST, *AI 600-1: Generative AI Profile* (July 2024) — risk-management actions for generative AI. Accessed 2026-12-08. https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Architecture and discovery](references/architecture-and-discovery.md) | Inventorying a stack, drawing boundaries, or deciding where a feature belongs. |
| [Cost and latency](references/cost-and-latency.md) | Setting token, retry, caching, or latency budgets, or diagnosing a cost spike. |
| [Child selection](references/child-selection.md) | Choosing among the five children and the cross-domain skills, or writing the decision record. |
| [Failure modes](references/failure-modes.md) | A cross-layer symptom such as a wrong answer, duplicated side effect, or runaway loop needs a cause and a recovery. |
| [Sources](references/sources.md) | Checking the exact page, version, or date behind a claim. |
