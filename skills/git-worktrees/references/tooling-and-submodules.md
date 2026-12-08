# Worktree effects on tooling and submodules

## When to load this reference

Load when dependency directories, build caches, generated files, watchers, containers, hooks or submodules behave unexpectedly across checkouts, or when designing a parallel-task setup that must not share mutable state.

## Why tooling breaks across worktrees

A worktree isolates tracked files, `HEAD` and the index. It does not isolate:

- dependency directories and package-manager stores;
- build output, coverage and test caches;
- generated files containing absolute paths;
- dev-server ports, databases and container names;
- untracked environment files;
- language servers, file watchers and IDE indexes;
- global or per-repository hooks and credentials.

Tools that resolve paths relative to the repository root may behave correctly. Tools that cache by absolute path, project name or port may collide.

## Dependency and build state

| State | Recommended treatment |
|---|---|
| `node_modules`, `.venv`, `vendor`, `target` | Install per worktree, or use an immutable content-addressed store; never share a mutable directory |
| Package-manager download cache | Safe to share when the tool supports concurrent access; pin and verify integrity |
| Build output | Per-worktree directory; do not point two checkouts at one output tree |
| Test/coverage output | Per-worktree path and unique report names |
| Incremental compilation | Per-worktree cache, keyed by checkout or content |
| Generated code | Regenerate in each worktree from tracked inputs |
| Lockfiles | Tracked and shared through Git; regenerate after dependency changes |

A shared cache is acceptable only when it is content-addressed, immutable and safe under concurrency. A shared `node_modules` or `target` directory is not.

## Absolute paths and generated files

Generated files often embed the checkout path: compiler databases, IDE project files, source maps, test configs, scripts and native build metadata. After creating or moving a worktree:

1. Regenerate, do not copy, path-bearing files.
2. Search tracked and untracked generated files for the old absolute path.
3. Re-run the project's configure or generation step.
4. Rebuild from a clean output directory if the tool caches paths.

## Ports, databases and containers

| Resource | Collision symptom | Isolation |
|---|---|---|
| Dev-server port | Address already in use | Unique port per worktree via env var or local config |
| Database/schema | Tests read or truncate each other's data | Unique database name or schema prefix |
| Docker Compose project | Containers and volumes are replaced | Unique project name per worktree |
| Volume/bind mount | One checkout writes another's files | Per-worktree host path |
| Queue/topic names | Workers consume the wrong jobs | Unique prefix |
| Object-storage bucket/prefix | Test artifacts overwrite each other | Unique prefix |
| Browser profile | Sessions and storage collide | Separate profile directory |

Read the project's documented environment mechanism. Do not invent a new configuration layer if the project already has one.

## Watchers, editors and language servers

- Open each worktree as a separate project root; do not point one IDE workspace at two roots that share generated files.
- Cap the number of running watchers, test runners and language servers. Parallel worktrees multiply CPU, memory and file descriptors.
- Exclude build output and dependency directories from watchers.
- Re-index after a move or a large branch change.
- If an editor writes `.idea`, `.vscode` or similar files inside the checkout, decide whether they are tracked; do not let one worktree's settings silently affect another through a shared external config.

## Hooks and credentials

```bash
git rev-parse --git-path hooks
git config --get core.hooksPath
```

- Default hooks resolve through the common Git directory: `$GIT_COMMON_DIR/hooks`. From any linked worktree, `git rev-parse --git-path hooks` normally returns that shared path, so the default hooks apply everywhere.
- Set `core.hooksPath` to a tracked, reviewed directory if every worktree must run the same hooks.
- Hooks execute code and can read credentials available to the process. Keep them reviewed and version-pinned.
- Credential helpers are usually global or repository-scoped, not worktree-scoped. A worktree does not create a separate identity.
- Do not place secrets in shared config, hooks, generated files or command lines.

## Submodules

| Concern | Rule |
|---|---|
| Recording | The superproject stores a gitlink commit, not the submodule files |
| Initialization | Run `git submodule update --init --recursive` in each worktree |
| Commit selection | Check the recorded gitlink; do not assume the submodule's current branch is correct |
| Dirty submodule | A superproject can be clean while a submodule has changes; check both |
| Removal | A dirty or submodule-containing worktree may need `--force`; confirm what will be lost |
| Move | `git worktree move` refuses linked worktrees containing submodules |
| Support | Multiple-checkout submodule support is incomplete per `git-worktree(1)`; test the actual layout |
| CI | Submodule credentials and recursion settings may differ from the main checkout |

Nested submodules multiply the state to initialize. Record the depth and use `--recursive` deliberately.

## CI and remote environments

- Most CI systems create one workspace per job and do not preserve worktree metadata. Do not assume a linked worktree survives between jobs.
- Cache keys that include an absolute path will miss across agents. Key by lockfile, toolchain and content instead.
- Artifacts produced in a worktree must be addressed by content or commit, not by a path that exists only on one agent.
- If CI creates multiple checkouts, give each a unique workspace and artifact name.
- Deployment credentials should not be available to a worktree used for untrusted code.

## Verification checklist

- [ ] Dependencies installed per worktree; no mutable shared directory.
- [ ] Build output and caches separated.
- [ ] Generated files regenerated and free of stale absolute paths.
- [ ] Ports, databases, queues and container names unique.
- [ ] Untracked environment files provisioned without exposing secrets.
- [ ] Hooks resolve to the intended path and are reviewed.
- [ ] Submodules initialized at the recorded commits, including nested ones.
- [ ] Watchers and language servers scoped to the checkout.
- [ ] Baseline check run before changes.

## Sources

- Git, `git-worktree(1)`, manual updated for 2.56.0 — per-worktree `$GIT_DIR`, submodule limitation, move restriction. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- Git, `githooks(5)` — hook path resolution and `core.hooksPath`. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `git-submodule(1)` — initialization, update and status. https://git-scm.com/docs/git-submodule — accessed 2026-12-08.
- Git, `gitsubmodules(7)` — gitlink model and submodule layout. https://git-scm.com/docs/gitsubmodules — accessed 2026-12-08.
- Git, `git-sparse-checkout(1)` — partial working-tree effects on tools. https://git-scm.com/docs/git-sparse-checkout — accessed 2026-12-08.
