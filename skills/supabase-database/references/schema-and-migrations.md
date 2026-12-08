# Schema and migrations

## Migration sources

| Source | Command | When |
|---|---|---|
| Authored SQL | `supabase migration new <name>` | You know the change |
| Local dashboard diff | `supabase db diff -f <name>` | You changed the local database interactively |
| Pull from remote | `supabase db pull --remote` | The remote drifted and must be captured |
| Declarative schema | `supabase db schema declarative sync` | The project uses `supabase/schemas` |

The default diff engine is pg-delta. The legacy migra engine is used only when configured or with `--use-migra`; they capture different objects, so read `docs/guides/local-development/diff-engines` before assuming a diff is complete.

## Rules

- Never change a remote database through the dashboard or SQL editor once migrations are in use. It bypasses `supabase_migrations.schema_migrations` and breaks `db push`.
- Migrations apply in timestamp order. One person or pipeline pushes at a time.
- Test with `supabase db reset`, which replays every migration plus `supabase/seed.sql`.
- Keep migrations small and reversible. Split schema change, backfill and constraint tightening.
- A destructive change needs a backup, approval and a stated data-loss boundary.
- If a lock timeout occurs, consider the project's `lock_timeout` setting rather than retrying blindly.

## History repair

```bash
supabase migration list --remote      # where local and remote diverge
supabase migration repair --status applied <timestamp> --remote
supabase migration repair --status reverted <timestamp> --remote
```

Repair changes the tracking table only. It does not run or undo SQL. Use it only when the actual schema state is known and correct.

## Types

```bash
supabase gen types --lang typescript --remote=<ref> --schema public > database.types.ts
supabase gen types typescript > database.types.ts   # local stack
```

- `--lang` also supports go, python, swift and dart per the current CLI reference.
- Regenerate after every schema change and review the diff.
- Generated types describe shape, not authorization. A typed query can still be denied by RLS.
- Do not hand-edit the generated file; wrap or merge it in a separate file if you need overrides.

## Views and functions

- Postgres 15+ views can use `security_invoker = true` to respect the caller's RLS.
- A `security definer` function should live in a private schema, pin `search_path`, and revoke execute from `public`.

## Verification

- `supabase db reset` succeeds from an empty volume.
- `supabase migration list --remote` matches before a push.
- `supabase db lint` reports no new errors.
- The type diff contains only the intended change.
