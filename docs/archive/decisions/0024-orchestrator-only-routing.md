# 0024 — Orchestrator-only routing and skill inventory

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. The orchestrator is a router and state machine. It may run `route`,
   `route-external`, `handoff`, the state CLI, worktree and pull-request
   commands, and the `npx --package` fallback for its own CLI. It never edits
   code, tests, docs, skills, or decisions, never runs an external skill, and
   never edits the global `opencode.json`. It may edit the project
   `opencode.json` only with single-use user approval.
2. Every internal and external skill has exactly one owner. The orchestrator
   owns only `route`, `route-external`, and `handoff`. `route/SKILL.md` is the
   single authoritative route table.
3. `route` builds `.junamis/skills-inventory.json` from project and global
   internal and external roots before classifying. Project beats global;
   internal beats external; duplicates record `shadowed_by`.
4. `route-external` adapts lock, project, and user-installed skills. A user
   skill is untrusted, `idempotent: false`, and requires the `SAFETY.md` gate.
5. If no installed skill fits, the orchestrator stops and names the gap.

## Consequences

- `debug`, `develop`, `test`, and `tdd` route to `maintainer`; `architect`,
  `scope`, `grill-*`, `doc-coauthoring`, `driftlock`, and `agent-rules` route to
  `context-keeper`; `check` routes to `operator`.
- External `document` is shadowed by the internal `document` skill.
- The always-loaded `ORCHESTRATOR.md` carries `R-ROLE` and `R-AGENTS`.
