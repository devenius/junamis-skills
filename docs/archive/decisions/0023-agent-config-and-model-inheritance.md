# 0023 — Agent config and model inheritance

**Status:** accepted
**Date:** 2026-12-06
**Supersedes:** 0021 for the model-surface and `agents`-block clauses.

## Decision

1. No shipped agent has a default model or fallback chain. The orchestrator and
   every subagent use the model the user selects; subagents inherit the parent
   session model. A user may add a model per agent in `opencode.json`.
2. Every agent is listed in the shipped `opencode.json` under `agents`: the
   orchestrator is `primary`, every specialist is `subagent`.
3. A project install always writes or merges `<project>/opencode.json`,
   including a Claude install. A global install writes the global OpenCode
   config only for the OpenCode target.
4. Existing config is merged. The managed agents block and config guard are
   written; user keys such as `model`, `fallback_models`, `mcp`, and `plugins`
   are preserved. `--force` still replaces the file.
5. Every agent is denied edits to the project and global `opencode.json`. The
   orchestrator may request a project-level edit with a single-use `ask`; the
   global config stays denied for every agent, including the orchestrator.

## Consequences

- `init --sync-agents` preserves a user model while adding missing agents and
  modes.
- `status` reports a missing project `opencode.json` as a failure, so a
  guide-only project install no longer passes.
- The fallback plugin has no default chain to read; a user adds one when they
  pin a model.
