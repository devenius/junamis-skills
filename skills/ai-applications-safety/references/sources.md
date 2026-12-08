# Sources

All entries checked on 2026-12-08. Security guidance is versioned and the model, SDK, and protocol in a project change; confirm the installed versions before relying on a detail.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| OWASP Gen AI Security Project, Top 10 for LLM Applications | v2.0, 2024-11-18 | LLM01 prompt injection, LLM05 improper output handling, LLM06 excessive agency, LLM07 system prompt leakage, LLM08 vector and embedding weaknesses, LLM10 unbounded consumption | https://genai.owasp.org/llm-top-10 |
| OWASP Gen AI Security Project, Top 10 for Agentic Applications | 2026 edition, published 2025-12-09 | ASI01–ASI10: goal hijack, tool misuse, identity abuse, supply chain, code execution, memory poisoning, inter-agent communication, cascading failure, human-agent trust, rogue agents | https://genai.owasp.org/top-10-for-agentic-applications-2026 |
| NIST, AI 600-1 Generative AI Profile | July 2024 | Risk-management actions: data privacy, human-AI configuration, information integrity, confabulation | https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf |
| Model Context Protocol, Specification | current revision `2026-07-28` | Security and trust principles, tool/resource boundaries, consent and least privilege | https://modelcontextprotocol.io/specification/2026-07-28 |
| JSON Schema, Draft 2020-12 | published 2022-06-16 | Validating structured model output before it reaches a sink | https://json-schema.org/draft/2020-12 |

## Version caveats

- **OWASP** lists are revised and are guidance, not certification. The 2025 LLM list and the 2026 Agentic list overlap but do not replace each other. Map entries to controls and tests rather than claiming compliance.
- **NIST AI 600-1** is voluntary and is being revised with the AI RMF; cite the edition used.
- **MCP** revisions are date-named and negotiated per request (declared in `_meta`). Security guidance can change between revisions, and SDK versions lag. Read the revision the project actually negotiates.
- **JSON Schema** dialects differ; a validator that accepts a schema is not proof that the model's output is semantically safe. Validate, then handle the value at its sink.

## Not cited as reviewed

Framework-specific escaping, sandbox, and moderation APIs were not opened for this skill. Consult the installed framework and library documentation for exact APIs and defaults. No red-team case was executed while authoring this skill; the cases described are authored, not run.
