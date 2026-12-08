# Failure modes

## Client and session

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Login loop | Cookie not written, or server reads a different store | Response `Set-Cookie`, domain/path, client creation per request | Fix cookie adapter; create the server client inside the request |
| Random logout | Refresh race or reuse detection | Multiple tabs, SSR plus client refresh, duplicate client instances | Serialize refresh; keep the default reuse interval |
| Works in browser, not server | Server client missing session | Cookie read path | Pass cookies through the framework adapter |
| Old role persists | JWT stale | `app_metadata` changed but token not refreshed | Refresh or force re-auth |
| Session valid forever | Limits not enabled or plan-gated | JWT expiry, inactivity, time-box settings | Configure deliberately, with approval |

## Claims and policies

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| User can self-escalate | Policy reads `user_metadata` | Policy expression | Move to `app_metadata` or a server table |
| Anonymous request sees rows | `or auth.uid() is null` or no `to` clause | Policy body | Remove the branch; name the role |
| Empty result, no error | RLS on, no matching policy | Policies per operation and role | Add the missing policy |
| `42501` | Missing grant | `has_table_privilege` | Grant only what the role needs |
| Slow auth queries | Unindexed policy filter | `explain analyze` | Add an index; wrap helper calls in `select` |

## Storage

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Upload 403 | No `insert` policy, or wrong bucket/folder check | `storage.objects` policies | Add scoped insert policy |
| Upsert fails | Missing `select` or `update` | Operation to permission table | Add the missing policies |
| Public bucket lists files | Broad `select` policy | Policy scope | Remove or scope to owner/folder |
| Signed URL works after access loss | URL is still within expiry | Expiry setting | Short expiry; rotate object if leaked |
| Download works for one user only | Policy compares wrong column (`owner_id` vs folder) | Stored path and owner | Align policy with how objects are written |
| Service key in bundle | Secret exposed | Build output and env names | Rotate first, remove, audit |

## Reporting

State the framework and client versions, the operation, the role and claims, the policy inspected, the evidence, and what remains unverified. Never report a login, upload or policy test as passed unless it was exercised.
