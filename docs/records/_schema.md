# Project record schema

Every entry under `docs/records/` uses this layout. `INDEX.md` is generated from
frontmatter only. A reader agent reads `INDEX.md` and one summary entry; it
opens the full artifact only when `summary_status` is not `complete` or the
brief requires it.

## Frontmatter

```yaml
record_id: DEC-2026-001
kind: decision
title: Use task branches for every change
status: accepted
owner: context-keeper
created: 2026-12-06
updated: 2026-12-06
source_path: docs/decisions/0024-orchestrator-only-routing.md
source_sha256: <64 lowercase hex>
tags: [branching, pull-request]
summary_status: complete
confidence: high
sensitivity: internal
supersedes: []
superseded_by: []
related: []
```

- `kind`: decision, research, review, release, incident, performance, design, environment.
- `summary_status`: complete, stub, needs_review.
- `confidence`: low, medium, high.
- `sensitivity`: public, internal, secret.

## Sections

- `## Summary` — at most 120 words.
- `## Key points` — at most five bullets.
- `## Decision or finding`
- `## Consequences`
- `## Full record` — links the source artifact.

## Rules

- `context-keeper` owns this tree.
- The skill that writes the full artifact writes the Summary and Key points block in its own file.
- `context-keeper` writes the record entry and regenerates `INDEX.md`.
- `researcher` never writes `docs/records/`.
