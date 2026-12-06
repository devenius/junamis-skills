# 0026 — OpenCode per-agent restrictions

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. `opencode.restrictions.json` is the source for per-agent permission rules.
   Project scope wins over global; a project entry replaces the global entry for
   that agent unless it sets `"inherit": "global"`.
2. `junamis-skills restrictions apply` compiles the effective rules into
   `opencode.json` `agents.<id>.permissions` and writes a state file and audit
   line.
3. A mandatory guard is appended last: config edits, global config edits,
   `.orchestrator/**`, `.junamis/**`, and the restrictions files cannot be
   granted to a subagent. The orchestrator may ask for the project config and
   project restrictions; the global files stay denied.
4. `restrictions explain` names the winning rule and its source. Dangerous
   grants need `--allow-dangerous`.
5. The orchestrator owns the `agent-permissions` meta skill and may edit the
   project restrictions file with one approval. The global file is user-owned.

## Consequences

- A user can allow the orchestrator to read secrets without allowing other
  agents.
- Removing a rule from the file and re-applying removes the permission.
- OpenCode still reads only `opencode.json`; the restrictions file is compiled,
  not loaded directly.
