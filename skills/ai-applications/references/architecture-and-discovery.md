# Architecture and discovery

## Discovery with evidence

Record what the repository actually contains. A memory of "we use OpenAI and Pinecone" is not evidence.

```bash
# package surface and versions
cat package.json
rg -n '"(openai|@anthropic-ai/sdk|ai|langchain|llamaindex|@modelcontextprotocol/sdk|pgvector|chromadb|weaviate|qdrant)' package.json pnpm-lock.yaml 2>/dev/null
# where model identifiers live
rg -n 'gpt-|claude-|o[0-9]-|embedding|model\s*[:=]' --glob '!**/node_modules/**' .
# prompt assets
rg -n 'system|prompt|template' --glob '*.{ts,tsx,js,py,md,yaml,json}' .
# vector store and migrations
rg -n 'CREATE EXTENSION|vector\(|hnsw|ivfflat|collection|index_name' .
```

Record: language and runtime version, SDK package and resolved version, model identifier and where it is configured, vector store and version, embedding model and dimension, MCP servers if any, and the deploy target. If a version is not in the lockfile or a manifest, mark it unknown rather than guessing.

## Boundary map

Draw the feature as a chain and label each arrow with its trust level.

```
user input ──▶ validation ──▶ prompt assembly ──▶ model call ──▶ output handling ──▶ side effect
                                   ▲                                   │
                              retrieval ◀──────────────────────────────┘
                                   ▲
                              tool result
```

For every boundary record:

| Question | Why it matters |
|---|---|
| What can the model influence? | Model output may reach a shell, SQL, HTML, a tool, or another model. |
| What is untrusted? | User text, retrieved documents, tool results, and model output are all untrusted by default. |
| Where is authority enforced? | Authorization must be enforced by code, not by the prompt. |
| What leaves the process? | Provider calls, logs, traces, and error messages are egress points. |
| What is persisted? | Prompts, completions, embeddings, and tool arguments may contain personal data. |

## Where a feature belongs

- If the deliverable is a model call, schema, stream, or provider adapter, it belongs in `ai-applications-llm-integration`.
- If the deliverable is what the model sees as context, it belongs in `ai-applications-retrieval`.
- If the deliverable is a permission, validation, or approval decision, it belongs in `ai-applications-safety`.
- If the deliverable is a protocol or tool-schema concern, it belongs in `ai-applications-mcp`.
- If the deliverable is how you will know the feature improved, it belongs in `ai-applications-evaluation`.
- If the deliverable is a queue, transaction, HTTP endpoint, index, or dashboard, it belongs to the matching cross-domain skill. Keep only the AI-specific decision here.

## Architectural patterns

- **Prompt assembly is a function, not string concatenation scattered across handlers.** One place builds the message list from versioned assets, retrieved context, and the current turn, so it can be tested and diffed.
- **The model call sits behind an interface.** A narrow adapter isolates provider SDK types and makes the provider replaceable and the call mockable. Do not abstract so early that the interface hides streaming or tool-call capability you need.
- **Retrieval is a separate stage with its own contract.** It returns ranked chunks with stable IDs, scores, and source metadata; generation consumes that contract.
- **Tools are capabilities with policy, not free functions.** Each has a name, a schema, a permission, a tenant scope, and an audit event.
- **Side effects happen after validation, with an idempotency key.** A model that proposes an action is not the same as a system that performs it.
- **State is explicit.** Conversation memory, caches, and indexes live in named stores with retention rules, not in module-level variables.

## Decision record

For each significant choice, write: context, options considered, the decision, the consequence, and the check that would reverse it. Example: "Chose hybrid search over dense-only because exact identifiers appear in queries; reverse if the eval shows no recall gain and latency rises above budget."

## Common discovery mistakes

- Reading only the README and not the lockfile.
- Assuming the production model equals the default in the sample code.
- Missing a second vector store or an embedded cache that also holds embeddings.
- Treating the prompt file in the repository as the prompt actually sent (it may be overridden per environment).
- Forgetting that logs and traces also leave the process.
