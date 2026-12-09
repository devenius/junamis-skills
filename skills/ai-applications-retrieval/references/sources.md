# Sources

Entries were checked on 2026-12-08; pgvector was re-checked on 2026-12-09. Retrieval behavior depends on the extension, index and embedding model installed in the project; discover those versions before relying on a detail.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| pgvector, README | checked 2026-12-09 | HNSW and IVFFlat index types, distance operators and opclasses, quantization (`halfvec`, `bit`, `sparsevec`), filtered/iterative scans, PostgreSQL 15+ requirement for 1.0.0 | https://github.com/pgvector/pgvector |
| pgvector, CHANGELOG | latest release `1.0.0` (2026-12-08); `0.8.7` (2026-10-01) fixed CVE-2026-103484 | Version history, index-build and recall fixes, iterative-scan default change in 1.0 | https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md |
| Muennighoff et al., MTEB | EACL 2023 (arXiv:2210.07316v3) | Embedding quality varies across tasks; no single model dominates | https://arxiv.org/abs/2210.07316 |
| Liu et al., Lost in the Middle | TACL 2024, 12:157–173 (arXiv:2307.03172) | Long-context use is position-dependent; assemble context deliberately | https://arxiv.org/abs/2307.03172 |
| OWASP Top 10 for LLM Applications 2025, LLM08 | v2.0, 2024-11-18 | Vector and embedding weaknesses: poisoning, inversion, cross-tenant risk | https://genai.owasp.org/llm-top-10 |

## Version caveats

- **pgvector** defaults and available settings change between releases. 1.0.0 (2026-12-08) requires PostgreSQL 15+ and enables iterative HNSW scans by default, which can slow selective filtered queries; 0.8.7 (2026-10-01) fixed CVE-2026-103484. The values installed in a given database must be read with `SELECT extversion FROM pg_extension WHERE extname = 'vector';` and from the extension's own settings. Managed providers often ship an older version.
- **Embedding models** are released frequently and are not interchangeable. Public benchmark rankings do not transfer automatically to a private corpus. Store the model identifier and dimension with every vector.
- **MTEB** has multiple language and task subsets that change over time; cite the subset when you cite a score.
- **Lost in the Middle** studied a specific set of models in 2023; the effect is a design caution, not a fixed constant for every current model.

## Not cited as reviewed

No vector database, embedding provider, or reranker API documentation was opened for this skill. Consult the installed library's documentation for exact method names, parameters and defaults. No retrieval evaluation was executed while authoring this skill.
