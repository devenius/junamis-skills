# 0025 — Skill inventory, AGENTS.md precedence, and capability batch

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. The closest `AGENTS.md` from the working directory upward wins over every
   parent or global `AGENTS.md`. Every agent reads it before acting; `SAFETY.md`
   and `opencode.json` still gate commands.
2. The library adds P1 skills: `review` (reviewer), `a11y` (frontend), `ci`
   (maintainer), and `stack-detect` (maintainer).
3. The library adds P2 skills: `observability` and `infra` (operator),
   `load-test` (reviewer), `i18n` (frontend), `mobile` (new mobile agent),
   `db-perf`, `auth`, `payments`, `email`, and `search` (maintainer), and
   `realtime` (nestjs).
4. A capability with no skill is a named gap, not an invitation to improvise.

## Consequences

- The roster is 10 agents and 35 internal skills.
- `payments`, `infra`, `auth`, and `mobile` carry explicit production or
  store/submission gates in their prompts.
- `SECURITY.md` records all 35 internal skills.
