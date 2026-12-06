---
name: docs-maintenance
version: "1.0.0"
idempotent: false
description: Use when the repo's docs/ tree is stale or unstructured. Reads the repo root, archives the current docs, creates the standard structure (records, design, operations, archive), backfills record summaries, and reports the new map. Never deletes the archive and never promotes a draft.
---

# docs-maintenance

Bring `docs/` into the standard structure. This is a work skill owned by `maintainer`.

## Target structure

```text
docs/
  README.md
  _standards.md     # one layout per folder
  records/          # standard summaries + INDEX.md
  design/           # design registry
  architecture/     # current system areas
  specs/            # build specs
  reviews/          # reviews
  plans/            # plan-agent plans only
  runbooks/         # runbooks and contracts
  archive/          # dated archive of the old docs
```

## Steps

1. **Read the repo root.** List the root, read `README.md`, `AGENTS.md`, the package manifests, and the existing `docs/` tree. Do not move anything yet.
2. **Inventory.** List every file under `docs/`. Classify it as record, design, operation, or archive candidate.
3. **Archive.** Create `docs/archive/<YYYY-MM-DD>/` and move the current historical docs there. Keep the archive path in the report. Never delete.
4. **Create the structure.** Create `docs/records/`, `docs/design/`, `docs/architecture/`, `docs/specs/`, `docs/reviews/`, `docs/plans/`, `docs/runbooks/`, and `docs/archive/` with a README in each when missing, plus `docs/_standards.md`.
5. **Backfill.** Run `junamis-skills records backfill --dir <project>` and `junamis-skills records check --dir <project>`. Missing summaries stay `stub`.
6. **Update links.** Update README, AGENTS, CONTRIBUTING, package manifests, and scripts that point at a moved operational file. A moved contract keeps its content.
7. **Report.** Name the archive root, every moved group, the new structure, and any link you could not update.

## Rules

- Never delete a document; move it to the archive.
- Never promote a design draft.
- Never edit external skill content.
- Do not change application code, tests, or configuration except paths that point at moved docs.
- If a move would break a published package path, update the package `files`, the pack check, and the installer source path in the same task.

## Finish

```yaml
agent: docs-maintenance
job: restructure docs
status: complete | blocked | needs-decision
artifacts:
  - path: docs/README.md
    kind: created | updated
  - path: docs/records/INDEX.md
    kind: created | updated
findings: []
decisions_owed: []
next: orchestrator
```
