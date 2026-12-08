# Sources

All entries checked on 2026-12-08. Versions are recorded because model APIs, SDKs, vector stores, and protocol revisions change quickly; discover the installed version before relying on a detail.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| Model Context Protocol, Specification | current revision `2026-07-28` | Tool/resource/prompt model, JSON-RPC framing, capability negotiation | https://modelcontextprotocol.io/specification/2026-07-28 |
| Model Context Protocol, Versioning | checked 2026-12-08 | Date-named revisions; each request declares its protocol version in `_meta` (no session in the current revision) | https://modelcontextprotocol.io/specification/versioning |
| JSON Schema, Draft 2020-12 | published 2022-06-16 | Structured-output contract, `$defs`, `prefixItems`, validation vocabulary | https://json-schema.org/draft/2020-12 |
| OWASP Gen AI Security Project, Top 10 for LLM Applications | v2.0, 2024-11-18 | Prompt injection, improper output handling, excessive agency, vector weaknesses, unbounded consumption | https://genai.owasp.org/llm-top-10 |
| OWASP Gen AI Security Project, Top 10 for Agentic Applications | 2026 edition, published 2025-12-09 | Agent goal hijack, tool misuse, identity abuse, memory poisoning, cascading failure | https://genai.owasp.org/top-10-for-agentic-applications-2026 |
| NIST, AI 600-1 Generative AI Profile | July 2024 | Risk-management actions for generative AI | https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf |

## Version caveats

- **MCP** revisions are identified by date and are not incremented for backwards-compatible changes. A client and server may support different revisions; each request declares the version in `_meta`, so the per-request version governs. SDK versions adopt revisions at their own pace. Do not assume the current revision is the one installed.
- **JSON Schema** dialects differ. Draft 2020-12 changed `items`/`prefixItems` semantics relative to 2019-09 and earlier. An SDK that generates "JSON mode" is not necessarily enforcing a schema; validate the parsed value yourself.
- **OWASP** lists are revised periodically and are guidance, not a certification. Map the relevant entries to the actual system rather than claiming compliance.
- **NIST AI 600-1** is voluntary guidance and is being revised alongside the AI RMF; cite the edition you used.

## Not cited as reviewed

Provider SDK documentation was not opened for this skill. Model identifiers, request parameters, and pricing must be read from the installed SDK and the provider's current documentation at implementation time. No model call, benchmark, or evaluation was executed while authoring this skill.
