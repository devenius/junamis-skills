# 0021 — Agent settings and runtime conformance

**Status:** accepted; model-surface and `agents`-block clauses superseded by 0023
**Date:** 2026-12-01

## Context

The nine designated agents were fully fixed: their model and fallback chain
lived in the shipped `opencode.json`, their bodies were written on install, and
the route table in prose decided the owner of every path. A user could not
change a model, skip an agent, or point a path at a different owner without
editing an installed file, which the next install treats as a conflict.

Separately, the orchestrator's rules were prose only. The state engine checked
the handoff schema, idempotency, drift, and the lease, but nothing checked the
branch, the delegation plan, the allowed-file diff, the dispatch cap, or the
pull-request boundary.

## Decision

1. **Agent frontmatter is the model surface.** `library/agents/<name>.md` is the
   source of truth for body, description, default model, fallback chain, and
   owned skills. The shipped `opencode.json` drops its `agents` block: an
   explicit entry takes precedence over frontmatter in the fallback plugin, so
   keeping both would silently ignore the file.
2. **Layered settings.** `~/.config/junamis/skills/agents.json` then
   `<project>/.junamis/agents.json` override the defaults per key. Supported
   keys are `model` (string or per-target map), `fallback_models`, `enabled`,
   `extends`, `source`, `description`, `skills`, and a top-level `routing` map.
   Unknown keys are errors. The orchestrator cannot be disabled or replaced.
3. **Render per target.** Model and fallback are rendered into the agent
   Markdown for the target that accepts them. A plain string model is an
   OpenCode model; other targets require the object form.
4. **Conformance is enforced by the engine.** `preflight` evaluates branch,
   library, run state, delegation, owners, allowed-file ownership, approvals,
   and profile, and journals one event. `start` refuses without a passing
   preflight. `plan set` validates owners and records `allowed_files`.
   `verify-diff` checks a changed-file set; `end` refuses a task with
   `allowed_files` and no verified diff. `pr-opened` ends dispatch. Eight
   dispatches is the cap. Agent settings are fingerprinted; a change mid-run is
   drift.
5. **The rule list is always loaded.** `library/ORCHESTRATOR.md` is installed at
   the config root and matched by the existing `instructions` glob, with stable
   rule ids the engine checks.

## Consequences

- Existing installs keep working: without a settings file the effective map is
  the package defaults.
- An existing `opencode.json` that still pins models shadows the frontmatter
  until the user runs `init --sync-agents`, which rewrites only that block and
  keeps a `.bak`. `status --agents` reports the effective map.
- A plan that names an unknown or disabled owner fails at `plan set`.
- Tests and scripts that call `start` must have a passing preflight; `boot`
  records one, so the normal path is unchanged.
