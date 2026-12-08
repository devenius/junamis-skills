# CLI and local stack

## Install and version

- Global: Homebrew (`supabase/tap/supabase`), Scoop on Windows, or a Linux package from GitHub releases.
- Project-scoped: `npm install supabase --save-dev`, then `npx supabase`; pnpm/yarn/bun equivalents exist. Pin the version so the team and CI agree.
- The CLI requires Node.js 20 or later when run through npx/npm per the getting-started page.
- Stable and beta channels are separate. `supabase --version` is the only reliable statement of what is installed.

## First run

```bash
supabase init          # creates supabase/config.jsonc (or config.toml)
supabase start         # pulls images and starts the stack
supabase status        # local URLs and keys
supabase stop          # keeps data
```

Default local endpoints: Studio 54323, API gateway 54321 (REST, GraphQL, Realtime, Storage, Auth, Functions), Postgres 54322. One stack per machine with default ports; use separate stacks or ports for parallel worktrees.

## Container runtime

A Docker-API-compatible runtime is required: Docker Desktop, OrbStack, Rancher Desktop, Podman or colima. An experimental native runtime exists for Linux and macOS on Apple silicon. If the sandbox has no runtime, say so and fall back to read-only repository and hosted-docs discovery.

On an untrusted network, bind the stack to localhost through a dedicated Docker network rather than exposing it.

## Upgrades

Before upgrading the CLI or images with containers running:

```bash
supabase db diff -f pre_upgrade_schema
supabase db dump --data-only > supabase/seed.sql
supabase stop --no-backup
```

`--no-backup` deletes local volumes. Without it, `stop` preserves data.

## Hosted project workflow

```bash
supabase login
supabase link --project-ref <ref>
supabase migration list --remote
supabase db push --remote
supabase functions deploy <name>
supabase secrets set KEY=value
```

`--project-ref`, `--linked` and `--db-url` are documented as v3 flags that are deprecated in favor of `--remote` and removed in v4. Check `--help` for the installed version.

## Safety

- Confirm the resolved project before any hosted command.
- Do not store access tokens or database passwords in the repository.
- `supabase stop --all --no-backup` deletes every local project's data.
- Never expose the local stack publicly.
