# Child selection

The family selects; it does not re-teach its children. Use this reference when the task spans concerns or when you must justify what you left out.

## Selecting a child

| Situation | Primary child | Supporting | Why |
|---|---|---|---|
| "Add streaming and cancellation to the assistant endpoint." | `ai-applications-llm-integration` | `backend-http-api` | The model call and stream lifecycle are the artifact; transport is backend. |
| "Answers miss documents that exist in the corpus." | `ai-applications-retrieval` | `database-performance`, `observability` | Recall is a retrieval-stage property; measure before changing the model. |
| "We changed the prompt and cannot tell whether it got better." | `ai-applications-evaluation` | `testing` | The missing artifact is a regression set and metric, not a prompt. |
| "A retrieved document contains instructions and the agent followed them." | `ai-applications-safety` | `ai-applications-retrieval`, `ai-applications-mcp` | This is indirect injection crossing a tool boundary. |
| "Our MCP server exposes a write tool to every client." | `ai-applications-mcp` | `ai-applications-safety`, `authentication-authorization` | Protocol and tool schema are the artifact; permission policy is safety and auth. |
| "Costs doubled after launch." | `ai-applications` | `observability-metrics`, `ai-applications-llm-integration` | The family frames the budget; the child changes the call path. |
| "The provider deprecated our model." | `ai-applications-llm-integration` | `ai-applications-evaluation`, `ai-applications` | The adapter changes; the eval proves parity. |
| "Is our RAG system safe to ship?" | `ai-applications` | several | A broad review needs a boundary and an ordered plan first. |

## Selection rules

1. **One primary owner per deliverable.** Name the child that owns the artifact, then add supporting skills only for concerns it does not cover.
2. **Load by artifact, not by topic.** If the output is a permission decision, load safety; if it is a chunking strategy, load retrieval.
3. **Do not load a child to restate what another owns.** Retrieval does not decide output encoding; safety does not tune embeddings.
4. **Name the exclusion.** "No `ai-applications-mcp` because tools are local functions" is part of the record.
5. **A parent link is not a dependency.** The family is advisory; a narrow task does not need the family.

## Cross-domain handoffs

| Artifact | Owner | What stays here |
|---|---|---|
| HTTP semantics, status codes, content negotiation | `api-design`, `api-design-rest` | Model-facing behavior and error classification. |
| Retry and timeout mechanics, queue delivery | `backend-resilience`, `backend-background-work` | Which calls are safe to retry and what a duplicate would mean. |
| Index, schema, migration | `database`, `database-migrations` | The retrieval contract and what must be stored for provenance. |
| Transaction around a side effect | `database-transactions` | Idempotency key and the approval decision. |
| Secret storage and rotation | `security-secrets` | The requirement that keys never enter prompts, logs, or tool output. |
| Personal-data policy and retention | `security-privacy` | The redaction point and what fields are sent. |
| Tenant and tool authorization | `authentication-authorization` | The permission each tool declares and the approval rule. |
| Logs, metrics, traces | `observability-*` | Which AI-specific signals matter: tokens, cost, retrieval scores, refusals. |
| Test strategy and fixtures | `testing` | AI-specific cases: injection, stale context, non-determinism. |
| Rollout and rollback | `devops-deployment`, `reliability-rollback` | The flag boundary and the baseline to restore. |

## Writing the decision record

```
Outcome:        what must be true for the user
Primary child:  ai-applications-<id>  (owns <artifact>)
Supporting:     <id> for <concern>, <id> for <concern>
Excluded:       <id> because <reason>
Order:          1) <safety/correctness> 2) <measurement> 3) <structure>
Acceptance:     <observable check per change>
Unknowns:       <version or boundary that could change the advice>
```

A good record lets another engineer see why each skill was loaded and why each was not.

## Anti-patterns

- Loading all five children "to be thorough".
- Using the family entry for a single prompt tweak.
- Assigning one concern to two children without an owner.
- Treating `related` as a transitive dependency.
- Writing a plan that names no measurable acceptance check.
