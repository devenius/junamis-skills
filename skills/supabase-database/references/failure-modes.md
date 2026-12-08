# Failure modes

## Migrations

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `db push` history mismatch | Remote edited outside migrations | `migration list --remote` | Pull or repair after confirming schema |
| Reset fails | Broken or out-of-order migration | Error location in the replay | Fix forward with a new migration; avoid editing applied ones |
| Diff misses objects | Wrong diff engine or unmanaged schema | Diff engine setting | Use the documented engine or explicit schema pull |
| Lock timeout | Long DDL or backfill | `pg_stat_activity`, locks | Split the migration; set a sensible `lock_timeout`; retry in a window |
| Duplicate type or column | Applied remotely but not recorded | Remote schema | Repair history, do not re-run blindly |

## Policies

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Empty rows, no error | RLS with no matching policy | Policies per operation and role | Add the policy |
| `42501` | Missing grant | `has_table_privilege` | Grant the operation |
| `42P17` | Recursive policies | Policy bodies referencing each other | Private definer function or simpler policy |
| Update fails | No select policy | Policy list | Add select |
| Slow query | Unindexed filter | `explain analyze`, `Rows Removed by Filter` | Index; wrap helper in `select` |
| User sees others' rows | `user_metadata` or `is null` branch | Policy body | Remove the trust |

## Realtime

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| No events | Not in publication | `pg_publication_tables` | Add table |
| No events for signed-in user | Missing select policy or grant | Policies for `authenticated` | Add scoped policy and grant |
| `401` | Missing grant | Table privileges | Grant select |
| `old` empty | Replica identity default | Table setting | `replica identity full` |
| Filtered delete missing | Delete filter needs full identity | Same | Set full; note RLS is not applied to deletes |
| Load too high | Per-subscriber authorization | Subscriber count | Switch to Broadcast |

## Types

| Symptom | Likely cause | Recovery |
|---|---|---|
| Column shows nullable when it is not | View or generated inference | Wrap with a merge/override file; do not edit generated output |
| Missing table | Stale generation | Regenerate against the correct schema and target |
| Types compile but query denied | RLS, not types | Test as the role; types do not encode policy |

## Reporting

State project, migration or policy name, SQL, error, tests run and remaining risk. Do not claim a push or test passed without its output.
