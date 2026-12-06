# Documentation map

The repository uses these documentation areas. Every folder has one layout; see
`docs/_standards.md`.

| Area | Purpose |
|---|---|
| `docs/records/` | Standard summaries and `INDEX.md`. Reader agents start here. |
| `docs/design/` | Design registry surfaces, schema, and index. |
| `docs/architecture/` | Current system areas, one file per area. |
| `docs/specs/` | Build specs, one folder per spec. |
| `docs/reviews/` | Security, performance, accessibility, and correctness reviews. |
| `docs/plans/` | Plans written by the OpenCode built-in `plan` agent. |
| `docs/runbooks/` | Runbooks and contracts: RECONCILE, sandbox, TypeScript, publishing, external-skill maintenance. |
| `docs/archive/` | Historical decisions, research, reviews, releases, and specs. Read-only history. |

New full artifacts still live in their kind folder (`docs/decisions/`,
`docs/research/`, `docs/releases/`). The summary entry in `docs/records/` points
at the full artifact.

`docs/plans/` is the committed archive of adopted plans. The built-in `plan`
agent writes free-form Markdown under `.opencode/plans/`; a plan reaches
`docs/plans/` only through explicit adoption.
