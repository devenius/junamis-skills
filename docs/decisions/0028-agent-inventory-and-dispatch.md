# 0028 — Agent inventory and dispatch

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. `junamis-skills agents list` writes `.junamis/agents-inventory.json` from
   library agents, OpenCode built-ins, global and project OpenCode agents, and
   inline `agents` entries.
2. Project scope wins over global for the same ID. Shadows are recorded.
3. `mode: subagent` or `all` is dispatchable; `primary`, `hidden`, and
   `disabled` agents are not.
4. The orchestrator prefers a library specialist that owns the capability. If
   none fits, it may dispatch the best dispatchable OpenCode subagent.
5. `subagent *` stays `ask`; `opencode.restrictions.json` may grant specific
   agent IDs.

## Consequences

- User-defined OpenCode subagents become usable without copying them into the
  library.
- The orchestrator has one deterministic inventory instead of guessing from the
  filesystem.
- Duplicate IDs and conflicts are reported by `agents check`.
