# Lifecycle hooks in Strapi

Checked 2026-12-09 against Strapi 5 documentation.

## What they are

Lifecycle hooks are functions Strapi calls around database operations performed through its query layer. They fire for writes made from the admin panel, the content API, the Document Service and the Query Engine.

They do **not** fire when code uses Knex directly (`strapi.db.connection`, raw SQL). They are not a database trigger and not a security boundary.

## Events

```
beforeCreate  afterCreate   beforeCreateMany  afterCreateMany
beforeUpdate  afterUpdate   beforeUpdateMany  afterUpdateMany
beforeDelete  afterDelete   beforeDeleteMany  afterDeleteMany
beforeCount   afterCount
beforeFindOne afterFindOne  beforeFindMany    afterFindMany
```

`beforeFind*` and `afterFind*` run on reads too. A hook that queries inside a find hook can recurse.

The `event` object contains:

| Key | Meaning |
|---|---|
| `action` | The event name, for example `beforeCreate` |
| `model` | Array of content-type UIDs the event applies to |
| `params` | `data`, `where`, `select`, `populate`, `orderBy`, `limit`, `offset` for the operation |
| `result` | The operation result, on `after*` events |
| `state` | Shared between the `before*` and `after*` of one operation |

## Declarative hook

```js
// src/api/article/content-types/article/lifecycles.js
module.exports = {
  beforeCreate(event) {
    const { data } = event.params;
    if (!data.slug && data.title) {
      data.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
  },
  afterUpdate(event) {
    const { result, params } = event;
    // queue a search reindex; never do unbounded work inline
  },
};
```

```ts
// lifecycles.ts
export default {
  beforeCreate(event) {
    const { data } = event.params;
    data.title = data.title?.trim();
  },
};
```

Hooks run sequentially and may be synchronous or asynchronous (`await` is allowed in an async function).

## Programmatic subscriber

```js
// src/index.js
module.exports = {
  async bootstrap({ strapi }) {
    strapi.db.lifecycles.subscribe({
      models: ['api::article.article'],
      beforeCreate(event) {
        event.state = 'from-import';
      },
      afterCreate(event) {
        if (event.state === 'from-import') {
          // ...
        }
      },
    });
  },
};
```

A subscriber without `models` applies to all content types; handle `event.action` and `event.model` explicitly. Prefer a content-type hook when the behavior belongs to one model, and a subscriber for cross-cutting behavior such as audit or cache invalidation.

## Rules that prevent incidents

- **One responsibility per hook.** A hook that normalizes, writes another entry, sends mail and invalidates a cache is four failure modes in one place.
- **No recursion.** If a hook writes to the same content type, guard it with `event.state` or move the write to a service. An unguarded write can loop until the process runs out of stack or the database times out.
- **No unbounded work.** Queue heavy jobs; do not call slow external services inline on every save.
- **Idempotence.** Bulk operations, retries and data transfers can replay a hook. Make side effects safe to repeat.
- **Do not rely on `*Many` in bulk paths.** Document Service bulk methods never trigger `*Many` lifecycles.
- **Do not enforce integrity only in a hook.** Hooks are bypassed by Knex, can be disabled by a code path, and are not transactional guarantees by themselves. Use a database constraint or an application-level policy for invariants that must always hold.
- **Mind transaction context.** A hook runs inside the operation's transaction context; a long external call inside it holds the transaction open.
- **Never trust `event.params.data` blindly.** It is user-supplied on API writes. Validate and authorize, and do not let a hook elevate a field the user could not set.

## Debugging

| Symptom | Likely cause | Check |
|---|---|---|
| Hook does not run | Code used Knex directly, or a bulk method | Trace the actual API used |
| Hook runs twice | Two subscribers or a duplicate file | Search `lifecycles` and `subscribe` |
| Stack overflow / timeout | Recursion from a write inside the hook | Guard with state; move the write |
| Transaction stays open | Slow external call inside the hook | Move I/O out or queue it |
| Data inconsistent after import | Import path bypasses hooks | Use the Document Service or run an explicit backfill |
| Hook sees wrong locale | Locale is part of the operation params | Read `params` and test per locale |

Test a hook by triggering the real operation (admin save and API write), then asserting the stored entry and side effect. A unit test that calls the hook function directly does not prove Strapi will invoke it.
