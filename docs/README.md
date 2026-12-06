# Documentation map

The repository uses four documentation areas:

| Area | Purpose |
|---|---|
| `docs/records/` | Standard summaries and `INDEX.md`. Reader agents start here. |
| `docs/design/` | Design registry surfaces, schema, and index. |
| `docs/operations/` | Runbooks and contracts: RECONCILE, sandbox, TypeScript, publishing, external-skill maintenance. |
| `docs/archive/` | Historical decisions, research, reviews, releases, and specs. Read-only history. |

New full artifacts still live in their kind folder (`docs/decisions/`,
`docs/research/`, `docs/reviews/`, `docs/releases/`). The summary entry in
`docs/records/` points at the full artifact.

`docs/archive/` is never edited. If an old record is needed, link to it from a
new summary; do not move it back.
