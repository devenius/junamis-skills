# JWT and RLS

## Claims

| Claim | Meaning | Trust for authorization |
|---|---|---|
| `sub` | User ID; what `auth.uid()` returns | Yes, for identity |
| `role` | Postgres role, usually `authenticated` or `anon` | Yes, as the request role |
| `session_id` | Session UUID, matches `auth.sessions.id` | Yes, for session checks |
| `aal` | Assurance level, for example `aal2` after MFA | Yes, for step-up policies |
| `app_metadata` | Server-controlled metadata | Yes, if the server writes it |
| `user_metadata` | User-editable metadata | No |
| `is_anonymous` | Anonymous Auth user | Yes, only to distinguish that case |

`auth.uid()` returns null when the JWT has no `sub`, including every `anon` request. `auth.jwt()` returns the whole claims object.

## Policy rules

- Name the role: `to authenticated` or `to anon`. A policy without `to` applies to `public`, which includes `anon`.
- Never add `or auth.uid() is null` to let anonymous requests through; it matches every row.
- Use `(select auth.uid())` and `(select auth.jwt())` so the planner caches the result per statement.
- Index every column a policy filters on.
- Separate policies per operation. Update also needs a select policy.
- Use `with check` for the resulting row on insert and update, and `using` for the rows visible to select, update and delete.

## Staleness

A JWT is a snapshot. Removing a user from a team or changing a role does not change an already-issued token until it is refreshed. For high-risk changes, refresh the session or re-authenticate, and do not rely on a long-lived claim for revocation.

## Service role

A secret key maps to `service_role`, which bypasses RLS. A request that also carries a user token still runs under that user's policies. Keep the key server-side and never use it to "fix" a policy error in a client.

## Testing

Set the role and claims inside a transaction to reproduce a request:

```sql
set local role authenticated;
set local request.jwt.claim.sub = '<uuid>';
```

Assert both allowed writes (with `returning`) and denied cases (`throws_ok` for missing grants or check violations, `is_empty` for filtered rows), then confirm the target row is intact after a denial.
