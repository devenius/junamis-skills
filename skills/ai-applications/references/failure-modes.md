# Failure modes

Cross-layer failures in model-powered applications. For each: symptom, likely cause, detection, recovery, and the layer to fix.

## Wrong or ungrounded answer

- **Symptom:** confident answer that contradicts the source, or cites a document that does not exist.
- **Cause:** retrieval missed the chunk; context was truncated; the prompt invited invention; the model ignored context in the middle.
- **Detect:** log the retrieved IDs and scores with the answer; check whether the correct chunk was in the candidate set; ask the model to cite IDs and validate them.
- **Recover:** fix the earliest broken stage. If the chunk was never retrieved, do not rewrite the prompt. If it was retrieved but ignored, change ordering or instructions and re-run the eval.
- **Layer:** retrieval vs. context assembly vs. generation must be separated before a fix.

## Duplicated side effect

- **Symptom:** two charges, two emails, two tickets from one user request.
- **Cause:** retry around a non-idempotent tool; stream reconnect; consumer redelivery; user double-submit.
- **Detect:** search for the same idempotency key or payload hash more than once; compare attempt logs.
- **Recover:** stop retries, add an idempotency key and a unique constraint, then replay.
- **Layer:** `ai-applications-safety` (approval and tool policy) plus `database-transactions` and `backend-resilience`.

## Indirect prompt injection

- **Symptom:** the agent changes goal, calls an unexpected tool, or leaks data after reading a document, web page, email, or tool result.
- **Cause:** untrusted content was concatenated into the instruction channel; the model cannot reliably separate data from instructions.
- **Detect:** mark provenance of every context segment; diff tool calls against the allow-list; canary strings in untrusted content.
- **Recover:** remove the content from the instruction channel, constrain the tool, require approval, and re-test with the same payload.
- **Layer:** `ai-applications-safety`; retrieval supplies provenance.

## Context overflow and truncation

- **Symptom:** dropped citations, rising input errors, answers that ignore the latest turn.
- **Cause:** unbounded history, too many chunks, oversized tool schemas.
- **Detect:** measure input tokens per stage; assert the assembled prompt fits the model window with a margin.
- **Recover:** rank and trim, summarize history, move stable text first, cap `k`.
- **Layer:** `ai-applications-llm-integration` with retrieval.

## Silent model or SDK drift

- **Symptom:** behavior changes with no code change; a previously passing case fails.
- **Cause:** floating model alias, unpinned SDK, changed default, retired model.
- **Detect:** record the resolved model identifier and SDK version per request; re-run the eval on upgrade.
- **Recover:** pin, compare, and roll back to the last known-good combination.
- **Layer:** `ai-applications-llm-integration`; evaluation supplies the evidence.

## Runaway loop or cost spike

- **Symptom:** token spend or tool calls grow without a corresponding user action.
- **Cause:** no stop condition, a tool error that invites another call, retry storm, oversized context.
- **Detect:** per-request step and token counters; alert on p99 and on spend rate.
- **Recover:** cap steps, tokens, and time; detect repeated identical calls; degrade or fail closed.
- **Layer:** `ai-applications` for the budget, the child for the mechanism.

## Stale index

- **Symptom:** answers reflect deleted or outdated documents; new content never appears.
- **Cause:** no reindex trigger; embeddings from an old model mixed with new ones; missing deletion propagation.
- **Detect:** compare index count and checksum with the source; query for a known deleted item.
- **Recover:** version the embedding model and index, add incremental upsert and delete, rebuild when dimensions change.
- **Layer:** `ai-applications-retrieval` with `database-migrations`.

## Unsafe output handling

- **Symptom:** model text is rendered as HTML, executed as code, or interpolated into SQL or a shell.
- **Cause:** output treated as trusted because "the model wrote it".
- **Detect:** trace every sink that receives model output; fuzz with markup and shell metacharacters.
- **Recover:** encode at the sink, parameterize queries, never `eval`, sandbox code execution, allow-list commands.
- **Layer:** `ai-applications-safety`.

## Data leakage through logs or traces

- **Symptom:** prompts, completions, or tool arguments containing PII or secrets appear in a log store.
- **Cause:** debug logging of the whole payload; no redaction at the boundary.
- **Detect:** scan logs for known canaries and secret patterns; review what the SDK logs by default.
- **Recover:** redact at emit time, restrict access, purge, and rotate any exposed secret.
- **Layer:** `observability-logging`, `security-secrets`, `security-privacy`; this family states the requirement.

## Reporting a blocked task

When the version, dependency, credential, or environment cannot be verified:

1. State what you inspected and what was missing.
2. State which advice depends on the missing fact.
3. Offer the safe subset that does not depend on it.
4. Do not claim the feature works or the check passed.
