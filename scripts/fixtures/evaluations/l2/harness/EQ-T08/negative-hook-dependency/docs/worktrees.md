# Working in parallel with worktrees

One worktree per task keeps the index, the checked-out branch and the running
dev server separate.

```bash
git worktree add ../acme-hotfix -b hotfix/session-timeout origin/main
git worktree list
```

- A branch is checked out in one worktree at a time.
- Each worktree needs its own `node_modules`, build output, dev-server port and
  test database name; refs and objects are shared, tool state is not.
- Do not nest a worktree inside another worktree.
- Remove worktrees through Git, not `rm -rf`:

```bash
git worktree remove ../acme-hotfix   # refuses a dirty worktree
git worktree prune                  # drops stale entries
```

Lock a worktree only with a reason (`git worktree lock --reason ...`).
