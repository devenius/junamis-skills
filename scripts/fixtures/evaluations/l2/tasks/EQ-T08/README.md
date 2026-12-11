# acme-platform

A small synthetic monorepo used by the repository-governance task.

- `apps/web` - storefront rendering helpers
- `apps/api` - HTTP handler helpers
- `packages/contracts` - shared item shape
- `packages/ui` - presentational helpers
- `packages/config` - shared configuration

## Commands

```bash
pnpm -r test                 # every package test
node scripts/list-packages.mjs   # print the workspace package graph
./setup.sh                   # create the local bare remote at .git/local-remote.git
```

`setup.sh` is the only step that needs Git. It creates a disposable bare
repository inside `.git/` so policy work can be exercised without a network or
a GitHub account.
