# Storage policies

## Access model

| Bucket | Download | Other operations |
|---|---|---|
| Private (default) | User JWT under RLS, or a signed URL | RLS on `storage.objects` |
| Public | Anyone with the URL; policy skipped | Still enforced: upload, list, move, copy, update, delete |

Policies on `storage.objects` govern upload, download, list, move, copy, update, delete and signed-URL creation, in both bucket types. Policies on `storage.buckets` matter only when clients call bucket methods.

## Operation to permission

| Operation | `storage.objects` | Notes |
|---|---|---|
| Upload | `insert` | `with check` scopes the destination |
| Overwrite / upsert | `insert` + `select` + `update` | Missing select/update causes an upsert failure |
| Download (private) | `select` | User JWT |
| List | `select` | A broad select on a public bucket enables listing |
| Move / copy | `select` + `insert` (and `update`/`delete` as applicable) | Check both source and destination |
| Delete | `delete` | |
| Create signed URL | Read policy on the object | Policy checked when the URL is created; confirm the operation name against the Storage helper docs for your version |

Bucket methods:

| Operation | `storage.buckets` |
|---|---|
| Create bucket | `insert` |
| Retrieve / list | `select` |
| Update | `select` + `update` |
| Delete | `select` + `delete` |
| Empty | `select`, plus `select` + `delete` on objects |

## Policy patterns

```sql
-- Authenticated users upload into their own folder.
create policy "own folder upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'documents'
  and (storage.foldername(name))[1] = (select auth.jwt()->>'sub')
);

-- Users read only their own objects.
create policy "own objects read"
on storage.objects for select to authenticated
using ( (select auth.jwt()->>'sub') = owner_id );
```

- Scope every policy by `bucket_id`.
- Prefer `owner_id` or a folder derived from `sub` over a client-supplied path.
- Use `storage.foldername(name)` for path segments.
- Helper functions such as operation-aware filters exist for cases where listing and reading need different `select` policies; check the current Storage helper documentation.

## Signed URLs

- Create on the server with a short expiry.
- Treat the URL as a bearer credential: anyone holding it gets the object until expiry.
- Removing the user's policy or session does not revoke an issued URL.
- Do not log or persist signed URLs.
- For sensitive objects, rotate or delete the object if a URL leaks.

## Upload restrictions

Buckets can enforce maximum file size and allowed MIME types. These are a second layer, not a substitute for policies. Validate content server-side when the type matters.

## Service key

A service key bypasses Storage policies entirely. It belongs on a trusted server. If it appears in a client bundle or log, rotate it and audit access.
