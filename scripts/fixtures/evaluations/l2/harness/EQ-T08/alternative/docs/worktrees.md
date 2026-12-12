# Worktree guidance

Parallel work uses one worktree per branch; refs and objects are shared, the
index and working files are not.

```bash
git worktree add ../acme-review -b review/pr-42 origin/main
git worktree list
git worktree remove ../acme-review
git worktree prune
```

Give every worktree its own dependency directory, build output, port and test
database. Never nest worktrees, and never delete one with `rm -rf`.
