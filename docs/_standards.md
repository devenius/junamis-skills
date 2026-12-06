# Documentation standards

Every folder has one layout. Do not invent a second shape.

| Folder | One entry per | Required sections |
|---|---|---|
| `docs/records/` | summarized record | Summary, Key points, Decision or finding, Consequences, Full record |
| `docs/decisions/` | ADR | Status, Context, Decision, Consequences |
| `docs/research/` | question | Summary, Key points, Answer, Evidence, Unverified, Not checked |
| `docs/reviews/` | review | Summary, Scope, Findings, Evidence, Recommendation |
| `docs/releases/` | release | Summary, Changes, Verification, Rollback |
| `docs/specs/` | spec | Summary, Goals, Non-goals, Design, Acceptance, Open questions |
| `docs/design/` | design surface | Intent, Current state, Known gaps, Change log, kind sections |
| `docs/architecture/` | system area | Summary, Context, Components, Data flow, Constraints, Open questions |
| `docs/runbooks/` | runbook | Purpose, Trigger, Preconditions, Steps, Verification, Rollback |
| `docs/plans/` | plan | Summary, Goal, Non-goals, Context, Phases, Risks, Verification, Open questions |
| `docs/archive/` | historical | read-only; keep the original layout |

## Frontmatter

Use a small frontmatter block on every new entry:

```yaml
---
title: <title>
status: draft | active | complete | abandoned
owner: <agent>
updated: <YYYY-MM-DD>
---
```

`docs/records/` uses its own schema in `docs/records/_schema.md`.
`docs/design/` uses `docs/design/_schema.md`.
