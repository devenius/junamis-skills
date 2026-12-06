# 0029 — One task worktree, parallel scopes

**Status:** accepted
**Date:** 2026-12-06

## Decision

1. Every prompt checks the bootstrapped contents first and bootstraps any
   missing piece.
2. The orchestrator understands the question before creating anything.
3. It creates one worktree from the default branch:
   `<project>/.worktrees/<task-slug>` on `task/<task-slug>`.
4. The worktree is the project root for the session. State, design registry,
   records, config, commits, and the pull request all live there.
5. Every sub-agent works in that same worktree and branch. There are no
   sub-branches and no per-subtask worktrees.
6. Each sub-agent gets a disjoint directory/file scope. Parallel dispatch is
   allowed only with disjoint scopes. A generated artifact has one owner.
7. Sub-agents do not commit, merge, or open a pull request. The orchestrator
   reviews the combined diff, runs the gate, and commits on the shared branch.

## Consequences

- Worktree count stays low; checkouts are not duplicated per subtask.
- Parallelism is bounded by scope, not by branch.
- The shared worktree has one committer, so the git index cannot race.
