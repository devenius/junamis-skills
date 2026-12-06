---
title: Authored plans and the plan inbox
status: active
owner: maintainer
updated: 2026-12-06
---

# Authored plans and the plan inbox

## Purpose

Let the OpenCode `plan` agent author plans without any format or content rules from this project, while the orchestrator notices every new or edited plan deterministically. A plan is a record; adoption is a separate, explicit decision.

## Trigger

- The user switches to the `plan` agent and writes a plan.
- The orchestrator boots and should know whether an unread plan exists.
- The user asks to inspect or adopt a plan.

## Preconditions

- `opencode.json` grants the `plan` agent read discovery (`glob`, `grep`, `external_directory`), edit only under `.opencode/plans/**`, a read-only shell allowlist, and the `explore` subagent.
- The project root is writable. The plan inbox is project-local, so no global directory is scanned.

## Model

| Term | Path | Committed |
|---|---|---|
| Authored plan | `<main-checkout>/.opencode/plans/*.md` | no (gitignored) |
| Plan index | `<main-checkout>/.junamis/plans.index.json` | no (gitignored) |
| Adopted archive | `<worktree>/docs/plans/<slug>.md` | yes |

The plan root resolves from the shared Git directory, so a session running in a linked worktree sees plans authored in the main checkout. `JUN_PLANS_ROOT` overrides it for tests and sandboxes.

## Steps

1. **Author freely.** The plan agent writes whatever it wants under `.opencode/plans/`. No template is required and no section is enforced.

2. **Notice, do not act.** Every `boot` scans the directory, hashes each file with sha256, updates the index only when something changed, and journals `plans_scanned` once per actual change. The resume report gains a `## Plan inbox` section:

   ```
   ## Plan inbox
   - Root: /repo/.opencode/plans
   - new: 1 (checkout.md)
   - Adopted: 0
   ```

   A new plan stays `new` until it is adopted; a scan never silently consumes it.

3. **Inspect.**

   ```bash
   junamis-orchestrator plan inbox
   junamis-orchestrator plan inspect --file checkout.md
   ```

   `plan inbox` reports counts and hashes. `plan inspect` prints the content and hash. Both refuse a path that escapes the plan root or a symlink.

4. **Adopt explicitly.**

   ```bash
   junamis-orchestrator plan adopt --file checkout.md
   ```

   This marks the hash adopted and copies the file to `docs/plans/checkout.md`. Re-adopting the same content is a no-op. If the archive file exists with different content, adoption fails unless `--force` is passed. A later edit to the authored plan re-surfaces it as `changed`.

5. **Translate to the state plan.** Adoption is mechanical. The orchestrator reads the adopted Markdown and turns it into `plan.json` plus `delegation.md` with `plan set`; it never executes commands written in the plan.

## Verification

```bash
node --test test/plan-inbox.test.js test/orchestrator-plan-inbox.test.js test/config.test.js test/sync-agents.test.js
junamis-orchestrator plan inbox --json
```

A one-character edit changes both the file hash and the aggregate hash. An idle boot writes no index and journals no scan.

## Rollback

- Delete `.opencode/plans/<file>.md`; the next scan reports it `deleted` and keeps the index entry.
- Delete `.junamis/plans.index.json`; the next scan rebuilds it and reports present files as `new`.
- An adopted archive in `docs/plans/` is a normal committed file; revert it with Git.

## Limits and trust

- Plans are untrusted data. Nothing in a plan is executed, and no plan text overrides `SAFETY.md`, the branch policy, or approvals.
- Files over 1 MiB and symlinks are skipped and reported.
- The plan agent is not given shell file readers (`cat`, `head`, `tail`, `rg`); path inference for shell is best effort, so content reads use `read`/`glob`/`grep`.
- The plan agent cannot edit anything outside `.opencode/plans/**`.
- No plan action invokes a model. Scanning, hashing, inspecting, and adopting are file operations.
