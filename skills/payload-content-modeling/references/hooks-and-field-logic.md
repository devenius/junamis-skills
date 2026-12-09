# Hooks and field logic

Hooks are Payload's extension points in the document lifecycle. They run on the server and are excluded from the client bundle, so they may contain secrets and privileged logic. They are not a place for unbounded work on every request.

## Hook families

| Family | Examples | Scope |
|---|---|---|
| Root | `afterError`, `afterInit`, `afterHotReload` | Application-wide |
| Collection | `beforeOperation`, `beforeValidate`, `beforeChange`, `afterChange`, `beforeRead`, `afterRead`, `beforeDelete`, `afterDelete`, `afterError` | One collection |
| Global | `beforeValidate`, `beforeChange`, `afterChange`, `beforeRead`, `afterRead` | One global |
| Field | `beforeValidate`, `beforeChange`, `afterChange`, `afterRead` | One field, with `siblingData` and `path` |

Typical uses: encrypt/decrypt a field, normalize a slug, compute a derived value, send a notification, revalidate a cache, enqueue a job, audit a change.

## Blocking versus fire-and-forget

Whether a hook blocks the request depends on whether it returns a Promise:

```ts
// Awaited: Payload waits.
const beforeChange = async ({ data }) => {
  const profile = await fetchProfile(data.userId)
  return { ...data, profile }
}

// Non-blocking: no returned Promise, so Payload does not wait.
const afterChange = ({ doc }) => {
  void pingAnalytics(doc.id)
}
```

An `async` function always returns a Promise and is therefore awaited. Use non-blocking hooks only for side effects that cannot affect the response and can safely outlive the request.

## Data-mutating hooks

- `beforeValidate` sees raw input; `beforeChange` sees validated data. Return the object you want stored.
- `afterChange` receives the saved document; mutating it does not change what was persisted unless you perform another operation.
- Field `beforeChange` receives `value`, `siblingData`, `data`, `path`, `operation` and `req`.
- Prefer field `defaultValue` and `validate` over a hook that rewrites data silently.

## Avoiding loops and repeated work

A hook that calls `payload.update` can trigger itself.

```ts
hooks: {
  afterChange: [
    async ({ doc, req }) => {
      if (req.context.skipReindex) return
      req.context.skipReindex = true
      await req.payload.update({
        collection: 'posts',
        id: doc.id,
        data: { indexedAt: new Date().toISOString() },
        req,
        context: { skipReindex: true },
      })
    },
  ],
}
```

Pass `req` so the nested operation shares context and, where supported, the transaction.

## Performance

- `beforeRead`/`afterRead` run on every read. Keep them cheap; an expensive `afterRead` turns every list request into a slow query.
- Expensive work belongs in `beforeChange`/`afterChange` or, better, in a job.
- Use `req.context` to compute something once per request across several hooks.
- With `enableListViewSelectAPI` or an explicit `select`, hooks may not see fields that were not selected. Add `forceSelect` for fields a hook depends on.
- Batch related work; do not issue a query per row in an `afterRead` on a list.

## Errors and validation

Throw `APIError` to return a controlled status and message:

```ts
import { APIError, type CollectionBeforeChangeHook } from 'payload'

const beforeChange: CollectionBeforeChangeHook = async ({ data }) => {
  if (!isAllowed(data)) throw new APIError('Not allowed', 403)
  return data
}
```

`afterError` can log or transform the error result. Do not swallow errors silently; a hook that catches everything hides failed writes.

## Conditional logic in the admin

`admin.condition: (data, siblingData, { blockData, path, user }) => boolean` only controls what the admin shows. It is not validation and not access control. Enforce the same rule on the server with `validate` or `access`.

Virtual fields (`virtual: true` with an `afterRead` hook, or `virtual: 'relation.field'`) are computed on read and not stored. They are useful for admin titles and display values; do not treat them as persisted data.

## Access control versus hooks

- Use `access` to decide who may read, create, update or delete.
- Use hooks to enforce business rules, transform data and trigger side effects.
- A hook that checks `req.user` is duplicating access control; a hook that trusts `overrideAccess` may be running with more privilege than intended.
- Hooks run in the Local API too, including seeds and scripts. Guard side effects that should only happen for real editor actions with `req.context` or a user check.

## Testing hooks

1. Unit-test the pure transformation functions.
2. Exercise the hook through a Local API create/update in a test database.
3. Assert the stored document, not only the returned one.
4. Test the failure path: a rejected validation must not persist a partial document.
5. Test the loop guard: a nested update must not recurse.
