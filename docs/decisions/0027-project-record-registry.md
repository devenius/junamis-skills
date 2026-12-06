# 0027 — Project record registry

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. `docs/records/` is the standard project record registry. Every entry uses
   the layout in `docs/records/_schema.md`, regardless of kind.
2. `INDEX.md` is generated from frontmatter only. A reader agent reads the
   index and one summary, not the full artifact tree.
3. The full artifact stays in its own folder (`docs/decisions`, `docs/research`,
   `docs/reviews`, `docs/releases`, and so on). The record entry points at it
   with `source_path` and `source_sha256`.
4. `context-keeper` owns `docs/records/**`. The producing skill writes the
   standard `## Summary` and `## Key points` block; `context-keeper` validates,
   writes the entry, and regenerates the index.
5. `junamis-skills records index|check|new` validates the schema, summary length,
   source hash, and index freshness.

## Consequences

- Context grows with the index, not with every full record.
- A missing or stale summary is explicit (`stub`, `needs_review`) instead of
  silently loading the full record.
