# Working with Git worktrees

Use one worktree per parallel task so review, a hotfix and a long build do not
share an index.

```bash
git worktree add ../acme-hotfix -b hotfix/session-timeout origin/main
git worktree list
```

Rules:

- One branch is checked out in exactly one worktree.
- Give each worktree its own `node_modules`, build output, dev-server port and
  test database name. Worktrees share refs and objects, not tool state.
- Do not put a worktree inside another worktree.
- Clean up through Git, never with `rm -rf`:

```bash
git worktree remove ../acme-hotfix      # refuses a dirty worktree
git worktree prune                      # drop stale administrative entries
```

Lock a worktree only for a real reason (`git worktree lock --reason ...`), and
unlock it when the reason is gone.
