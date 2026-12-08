# Context and provenance

## Reranking

Retrieval optimizes for recall at low cost; reranking optimizes for precision on a small set.

- Retrieve `k_candidates` wide (for example 50–200, bounded by latency), then rerank to `k_final` (for example 5–15).
- Use a cross-encoder or a strong instruction-following model with the query and each candidate, scoring one by one or in batches.
- Keep the original query and the rewritten query; rerank with whichever reflects the user's intent.
- Measure the quality gain against the added latency. If the gain is within noise, drop the reranker.
- Cache rerank scores by query hash and chunk hash when queries repeat.
- Never let a reranker see cross-tenant candidates, even if it would "only score" them.

## Context assembly

The prompt is a budget with competing claims: instructions, conversation, retrieved context, tool results, and room for the answer.

- **Set the budget first.** Reserve space for the system prompt, the current turn, and the expected output; spend the rest on context.
- **Deduplicate.** Near-identical chunks waste budget and crowd out diversity.
- **Order deliberately.** Put the strongest evidence near the question; long-context models attend unevenly, and material buried in the middle can be ignored (Liu et al., TACL 2024).
- **Label each segment.** A source ID, title, date, and trust level let the model cite and let you audit.
- **Quote untrusted content as data.** Delimit retrieved text and say it is not an instruction. The safety boundary is in `ai-applications-safety`.
- **Prefer fewer, better chunks.** Five relevant passages beat twenty mediocre ones for both quality and cost.
- **Summarize only when necessary.** A summary is lossy; keep the original available for citation.
- **Assert the final token count** before the call, with a margin below the model limit.

## Provenance and citation

Every context item should carry:

| Field | Why |
|---|---|
| `source_id` | Resolve the answer back to the document. |
| `chunk_id` | Identify the exact span that supported the claim. |
| `location` | Page, section, line, or URL anchor. |
| `score` | Ranking evidence for debugging. |
| `retrieved_at` | Freshness and reproducibility. |
| `trust` | Distinguish controlled corpus from user uploads or tool output. |
| `acl` | The labels the filter enforced. |

Validation:

- Ask the model to cite IDs from the provided set only, then check that each cited ID exists and that the span supports the claim.
- A citation that resolves to a chunk without the claim is a hallucinated citation even if the document is real.
- Keep the retrieved set with the answer for audit; a citation you cannot re-resolve is not provenance.

## Trust labels and injection surface

Retrieved text can contain instructions. Classify each source:

- **source-controlled** — authored by the team, reviewed, still untrusted at the instruction level.
- **user-provided** — uploaded by the current user; may be malicious.
- **tool-output** — returned by an external system; may be attacker-influenced.
- **external** — web, email, third-party API; treat as hostile.

The trust label informs quoting, tool permissions, and whether human approval is required. Do not let retrieved content change the goal or call a tool directly.

## Freshness

- State the acceptable lag per source. A knowledge base and a price feed do not share a target.
- Timestamp both the document and the index entry.
- Expose freshness in the answer when it changes the meaning ("as of the indexed copy dated ...").
- Detect stale results with a canary query for a recently changed document.
- On reindex, keep the old index readable until the new one passes the eval, then cut over.

## Context failure signatures

| Signature | Likely cause | Fix |
|---|---|---|
| Model ignores a provided fact | Position, too much context, weak instruction | Move it near the question, trim, restate |
| Answer cites a non-existent source | No ID constraint or no validation | Provide IDs, validate after generation |
| Two chunks contradict | Duplicate or stale versions | Deduplicate by source, prefer newest |
| Prompt grows every turn | History not summarized | Window and summarize, keep pinned facts |
| Different answer for the same input | Non-determinism or unstable ordering | Stabilize ranking, record parameters, accept variance in eval |
