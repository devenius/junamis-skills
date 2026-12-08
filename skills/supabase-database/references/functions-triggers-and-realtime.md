# Functions, triggers and Realtime

## Functions

| Type | Runs as | Use |
|---|---|---|
| `security invoker` (default) | Caller | Ordinary logic; RLS applies |
| `security definer` | Owner | Only when elevated access is required and the inputs are tightly controlled |

For every `security definer` function:

- Put it in a private schema, not an exposed one.
- Set `search_path = ''` and schema-qualify every name.
- `revoke execute ... from public`, then grant to the specific role.
- Validate inputs; do not let the caller choose a table or user ID that the function trusts blindly.
- Keep it `stable` or `immutable` when true, so the planner can optimize.

Triggers on `auth.users` or `storage.objects` run with elevated privileges. Review what they write and whether they can fail a signup or upload.

## Trigger checklist

1. Name the exact table and event (`before`/`after`, `insert`/`update`/`delete`).
2. Decide row-level versus statement-level.
3. Keep the body short; long work belongs in a queue.
4. Avoid writing to the same table recursively.
5. Pin `search_path` if the function is `security definer`.
6. Test insert, update and delete, including failure behavior.
7. Capture the trigger in a migration, including its function.

## Realtime Postgres Changes

A table's changes reach a subscriber only when all three are true:

| Requirement | How |
|---|---|
| Publication membership | `alter publication supabase_realtime add table your_table;` |
| Read access for the subscriber | `select` grant and, with RLS, a `select` policy |
| Replica identity `full` (for old values and filtered deletes) | `alter table your_table replica identity full;` |

Without the publication, the server refuses the subscription. Without the policy, inserts and updates silently never arrive. Without the grant, events arrive as `401 Unauthorized`.

Notes:

- DELETE events are not RLS-filtered, because Postgres cannot check access to a row that no longer exists. `old` holds only the primary key on a DELETE even with replica identity `full`.
- Subscribe only after the user is signed in; the client sends the access token.
- Use filters and column selection to reduce payload.
- Postgres Changes authorizes every event per subscriber. For thousands of subscribers, prefer Broadcast for database changes.
- Channel names can be anything except `realtime`.

## Verification

- Publish a row as each role and observe the event in the client.
- Confirm a row the subscriber may not read does not arrive.
- Confirm a DELETE arrives and carries the expected `old` payload.
- Check the publication from SQL: `select * from pg_publication_tables;`
