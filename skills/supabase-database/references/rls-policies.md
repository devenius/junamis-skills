# RLS policies

## Two checks

1. **Grants** decide whether the role may run the operation at all. A missing grant raises `42501` before any policy runs.
2. **Policies** decide which rows the operation sees or writes.

Always set both. On many projects a new table in `public` starts with every privilege granted to `anon`, `authenticated` and `service_role`; adding a policy does not take those grants back.

```sql
alter table public.reports enable row level security;
revoke all on table public.reports from anon, authenticated;
grant select, insert, update, delete on table public.reports to authenticated;
```

## Policy shape

```sql
create policy "owner reads"
on public.reports for select
to authenticated
using ( (select auth.uid()) = user_id );

create policy "owner inserts"
on public.reports for insert
to authenticated
with check ( (select auth.uid()) = user_id );

create policy "owner updates"
on public.reports for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );
```

| Operation | Clause |
|---|---|
| select | `using` |
| insert | `with check` |
| update | `using` (existing row) and `with check` (new row) |
| delete | `using` |

## Rules

- Name the role with `to`. Without it the policy applies to `public`, including `anon`.
- No `or auth.uid() is null` branch. It matches every row for requests without a subject.
- Use `(select auth.uid())` to cache the call per statement.
- Index every column the policy filters on; a composite index only helps its leading column.
- Prefer `buyer_id`/`seller_id` column checks over joins.
- Update also needs a select policy.
- Test both `anon` and `authenticated`, and test a signed-in non-owner.

## Definer functions

Use them when a policy must read another protected table:

```sql
create schema if not exists private;

create function private.has_good_role()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.roles
    where user_id = (select auth.uid()) and role = 'good_role'
  );
$$;

revoke execute on function private.has_good_role() from public;
grant execute on function private.has_good_role() to authenticated;
```

Never create a `security definer` function in an exposed schema: it is callable over the Data API with the owner's privileges.

## Tests

```bash
supabase test new reports_rls
supabase test db
```

Assert:

- `anon` is denied (grant or policy) for each operation.
- `authenticated` owner can perform the allowed operations, proven with `returning`.
- A signed-in non-owner cannot, and the target row is unchanged afterward.
- A member who is not the owner gets exactly the shared access intended.

A denied `using` clause returns zero rows; assert `is_empty` plus a read proving the row is intact. A missing grant or `with check` violation raises `42501`; assert `throws_ok`.
