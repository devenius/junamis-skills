---
name: ai-applications-safety
description: "Threat-model and harden model-powered features: direct and indirect prompt injection, tool and agent permissions, least privilege, output handling (XSS, SQL, shell, code execution), data exfiltration, PII and redaction, moderation, and human approval before side effects. Use when an LLM can read untrusted content, call tools, take actions, or return text that reaches a dangerous sink, and when designing red-team evaluation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ai-applications
  category: product-integrations
  kind: capability
---

# AI application safety

## Purpose and activation

Make a model-powered feature safe to run where it reads untrusted content, holds authority, or produces output that another system acts on. The central rule: **a model is not a security boundary**. It cannot reliably distinguish instructions from data, so the application must enforce what the model is allowed to influence, not what the prompt asks it to do.

Activate when:

- the feature ingests documents, web pages, email, tickets, or tool output and then reasons or acts on them;
- the model can call tools, write data, send messages, run code, or spend money;
- model output is rendered as HTML, interpolated into SQL or shell, executed, or passed to another agent;
- personal, regulated, or secret data enters prompts, logs, embeddings, or tool arguments;
- a moderation or content policy must be applied to input or output;
- a human approval step is needed for irreversible actions;
- a safety review or red-team exercise is requested before launch.

This skill owns the threat model, the permission and approval policy, output-handling rules, data-exfiltration boundaries, redaction requirements, and adversarial test cases. It does not own authentication protocols, secret storage, or the model call itself.

## When not to use

- **Identity, sessions, OAuth, or role policy without a model in the loop.** Use `authentication` or `authentication-authorization`.
- **Credential storage, rotation, or leak response.** Use `security-secrets`; this skill states where secrets must never appear.
- **Legal privacy conclusions, lawful basis, or retention policy.** Use `security-privacy`; this skill applies redaction and minimization.
- **General web application vulnerabilities with no model involved.** Use `security` and the relevant framework skill.
- **The model call, streaming, or structured output mechanics.** Use `ai-applications-llm-integration`; this skill decides what may be trusted.
- **Retrieval quality or chunking.** Use `ai-applications-retrieval`; this skill consumes its provenance and trust labels.
- **MCP protocol and server implementation details.** Use `ai-applications-mcp`; this skill sets the permission and approval requirements.
- **A live security incident.** Contain and escalate first; then return to design.

## Project discovery

Map the system before proposing controls.

| Area | Evidence to collect |
|---|---|
| Untrusted inputs | Every path by which text enters: user chat, uploads, retrieved documents, web fetch, email, tool results, other agents, metadata and filenames. |
| Authority | What the model can influence: tools, database writes, shell, HTTP calls, email, payments, file access, other agents. |
| Tool inventory | Each tool's name, schema, side effect, permission, tenant scope, rate limit, and whether it needs approval. |
| Identity | Whose credentials a tool uses, how delegation works, whether the model can choose the principal, and how actions are attributed. |
| Data classes | What is personal, regulated, secret, or tenant-confidential, and where it flows: prompt, provider, logs, traces, embeddings, tool args. |
| Output sinks | HTML/DOM, SQL, shell, code execution, file paths, redirects, headers, another model, another agent. |
| Guardrails | Input limits, output schema, allow-lists, moderation, canaries, rate limits, budget caps, and what each does on trip. |
| Approval | Which actions are irreversible or high-impact, who approves, how approval is bound to the exact action, and how it is audited. |
| Logging | What prompts, outputs, and tool calls are stored, for how long, and who can read them. |
| Existing tests | Injection payloads, tool-abuse cases, exfiltration attempts, PII checks, and whether they run in CI. |
| Acceptance | The concrete attack that must fail, the data that must not leave, and the action that must require approval. |

If the trust boundary or tool authority cannot be established, stop and report the gap before recommending controls.

## Workflow

1. **Write the threat model.** List assets (data, money, actions, reputation), actors (malicious user, malicious document author, compromised tool, curious insider), entry points, and the impact of each. Use the OWASP LLM and Agentic lists as checklists, not as a compliance claim.
2. **Draw the trust boundary.** Mark every place untrusted text becomes model context and every place model output becomes an action. These are the only places controls matter.
3. **Apply least privilege to tools.** Each tool gets the smallest permission, the narrowest tenant scope, a rate limit, and an audit event. Read and write are separate tools. A write tool never inherits the user's full authority.
4. **Separate data from instructions.** Quote untrusted content, label it, and keep it out of the system/instruction channel. This reduces but never eliminates injection; pair it with the controls below.
5. **Require approval for side effects.** Human approval for irreversible or high-impact actions, bound to a digest of the exact action (tool, arguments, target), expiring, and logged. Approval of "the agent may act" is not approval of a specific transfer.
6. **Validate output at the sink.** Encode for HTML, parameterize SQL, avoid shell interpolation, never `eval`, sandbox code, allow-list URLs and paths. The sink owns its defense; do not rely on the model to produce safe output.
7. **Bound exfiltration.** Restrict which tools can send data out, which domains and recipients are allowed, and how much data can leave per session. Treat rendered markdown images and links as egress.
8. **Minimize and redact.** Send only needed fields; redact secrets and unnecessary PII before the provider call; do not log raw prompts by default; classify what is stored.
9. **Moderate where the product requires it.** Input and output moderation is a product policy control, not a security boundary. It does not replace output encoding or permissions.
10. **Add detection.** Canary tokens in untrusted content, anomaly checks on tool sequences, budget and rate alerts, and audit logs that attribute every action.
11. **Red-team.** Write concrete attack cases, run them against the real configuration, record pass/fail, and keep them as regressions. An unrun case is unverified.
12. **Report.** State the boundary, the controls, the residual risk, the cases that failed, and the approval policy.

### Control placement

| Risk | Primary control | Not a control |
|---|---|---|
| Direct injection | Treat user text as data; constrain tools | A polite system prompt |
| Indirect injection | Provenance, trust labels, tool allow-list, approval | Asking the model to ignore instructions in documents |
| Tool misuse | Least privilege, per-tool scope, rate limits | A broader tool with a warning |
| Output XSS | Encode/escape at render; CSP | Model-generated "safe HTML" |
| SQL injection | Parameterized queries | Prompt instructions not to write SQL |
| Shell/code execution | No shell; sandbox; allow-list | Filtering scary strings |
| Data exfiltration | Egress allow-list, minimal data, canaries | Hiding the URL in the prompt |
| PII leak | Redaction, access control, retention | "The model won't repeat it" |
| Excessive agency | Approval, idempotency, audit | Autonomy by default |

## Correctness, security and operations

- **Defense in depth.** Prompt-level guidance is one layer; permissions, validation, and approval are the ones that hold when the model is fooled.
- **The confused deputy.** A tool runs with its own credentials. If the model can choose arguments, it can exercise that authority on any target the credentials reach. Scope credentials to the task and tenant.
- **Indirect injection is the default case** for any system that reads external content. Design as if a retrieved document is hostile.
- **Output is data until validated.** The sink, not the model, decides safety.
- **Approval must be specific.** Bind it to the action digest; re-display the exact target and amount; make it expire; log who approved.
- **Idempotency before retries.** A retried action must not repeat its side effect.
- **Audit everything that acts.** Tool name, arguments (redacted), principal, tenant, approval ID, result, timestamp.
- **Data minimization is a security control.** What is never sent cannot leak.
- **Rate and budget limits contain abuse**, including runaway agents and denial-of-wallet.
- **Version-dependent advice.** MCP revisions, SDK sandboxing, and framework escaping defaults change. Name the version and verify.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Retrieved document hijacks the goal | Unexpected tool call or output after ingesting content. | Stop, quarantine the source, remove it from the instruction channel, tighten tools, re-test. |
| Tool over-permission | The agent can do more than the task needs. | Split read/write, narrow scope, add approval, rotate exposed credentials. |
| Stored XSS from model output | Markup from the model reaches the DOM. | Encode at render, add CSP, sanitize with a reviewed library, remove `dangerouslySetInnerHTML`-style sinks. |
| SQL or shell injection | Model text reaches a query or command. | Parameterize, remove shell, sandbox, add tests with metacharacters. |
| Exfiltration via markdown or link | A generated image URL or link carries data. | Restrict rendering, proxy images, allow-list domains, canary. |
| PII in logs or traces | Prompts with personal data in the log store. | Redact at emit, restrict access, purge, record retention. |
| Approval bypass | A high-impact action ran without an approval record. | Fail closed, require approval in the tool layer, audit and rotate. |
| Stale system prompt leaked | The prompt contains secrets or is echoed. | Remove secrets from prompts; assume the prompt is public. |
| Runaway agent | Steps, tokens, or spend grow without bound. | Caps, repeated-call detection, kill switch, alert. |
| Poisoned memory | Long-term memory or index biases future answers. | Validate writes, attribute source, expire, allow rollback. |

## Verification and completion criteria

Safety verification is adversarial and, where possible, exercised:

- The threat model names assets, actors, entry points, and controls, with the trust boundary drawn.
- Every tool has a documented permission, tenant scope, rate limit, and approval rule; a test proves a write tool cannot be called without approval and cannot reach another tenant.
- Injection cases, at least one direct and one indirect, were run against the real configuration and recorded pass/fail.
- Exfiltration cases show what can leave and through which channels; canaries are in place.
- Output sinks are enumerated and each has an encoding, parameterization, or sandbox control with a test.
- Redaction is verified with a known canary that must not appear in logs, traces, or stored prompts.
- Moderation, if used, has documented thresholds and a stated non-security role.
- Approval is bound to an action digest and audited; an expired or mismatched approval is rejected.
- Limits (steps, tokens, spend, rate) are enforced and alerted.
- Checks that ran are reported with results; unrun cases are labeled unverified.
- Complete when the requester can state, from the record: what the model can influence, what it can never do, what a human must approve, and which attacks were tested.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `ai-applications` — the family entry when the task spans safety, retrieval, tools, and evaluation.
- `ai-applications-mcp` for MCP tool schemas, auth, and server-side least privilege.
- `ai-applications-retrieval` for provenance, trust labels, and corpus poisoning controls.
- `ai-applications-llm-integration` for structured output, streaming, and provider boundaries.
- `ai-applications-evaluation` for the dataset and regression harness around red-team cases.
- `security` for general application threat modelling; `security-secrets` for credentials; `security-privacy` for data policy; `authentication-authorization` for identity and permission policy.
- `backend-validation` for input and output schema validation; `backend-resilience` for limits and backpressure.
- `observability-logging` for redacted audit trails, and `testing` for harness and fixtures.
- `api-design` when the AI endpoint is a public contract.

## External recommendations

None. The catalog lists no external recommendation for this skill; no external skill is required, bundled, or silently applied. Use the primary sources below and the project's own security policy.

## Sources

- OWASP Gen AI Security Project, *Top 10 for LLM Applications 2025* (v2.0, 2024-11-18) — LLM01 prompt injection, LLM05 improper output handling, LLM06 excessive agency, LLM07 system prompt leakage, LLM08 vector and embedding weaknesses, LLM10 unbounded consumption. Accessed 2026-12-08. https://genai.owasp.org/llm-top-10
- OWASP Gen AI Security Project, *Top 10 for Agentic Applications 2026* (published 2025-12-09) — ASI01 goal hijack, ASI02 tool misuse, ASI03 identity and privilege abuse, ASI06 memory and context poisoning, ASI09 human-agent trust exploitation. Accessed 2026-12-08. https://genai.owasp.org/top-10-for-agentic-applications-2026
- NIST, *AI 600-1: Generative AI Profile* (July 2024) — risk-management actions including data privacy, human-AI configuration, and information integrity. Accessed 2026-12-08. https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- Model Context Protocol, *Specification* `2026-07-28`, security and trust section — consent, least privilege, and tool-safety principles for protocol-connected tools. Accessed 2026-12-08. https://modelcontextprotocol.io/specification/2026-07-28
- JSON Schema, *Draft 2020-12* (2022-06-16) — validating structured model output before use. Accessed 2026-12-08. https://json-schema.org/draft/2020-12

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Threat model](references/threat-model.md) | Scoping the assets, actors, injection paths, and impact before choosing controls. |
| [Tool and output boundaries](references/tool-and-output-boundaries.md) | Designing tool permissions, approval, output encoding, and exfiltration limits. |
| [Red-team evaluation](references/red-team-evaluation.md) | Writing adversarial cases, judging results, and turning them into regressions. |
| [Failure modes](references/failure-modes.md) | An incident-style symptom needs a cause, a containment step, and a recovery. |
| [Sources](references/sources.md) | Checking the exact page, version, or date behind a claim. |
