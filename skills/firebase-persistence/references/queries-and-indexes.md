# Queries and indexes

## Query patterns

```js
import {
  collection, query, where, orderBy, limit, startAfter, getDocs,
} from "firebase/firestore";

const q = query(
  collection(db, "projects"),
  where("tenantId", "==", tenantId),
  orderBy("updatedAt", "desc"),
  limit(20)
);
const page = await getDocs(q);
const next = startAfter(page.docs.at(-1));
```

Guidelines:

- Write every query down: collection, filters, order, limit.
- Equality filters followed by one range/order field are the common indexable
  shape.
- Range filters on multiple fields are limited; check current docs.
- Paginate with a stable order and a cursor, not an offset.
- Prefer `getDocs` for one-shot reads and `onSnapshot` only while the screen is
  live; unsubscribe on unmount.
- Keep listeners bounded by query, not by whole collection.
- Array-contains and `in` queries have their own limits; consult current docs.

## Indexes

Single-field indexes are automatic. Composite indexes are manual and live in
`firestore.indexes.json`:

```json
{
  "indexes": [
    {
      "collectionGroup": "projects",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "tenantId", "order": "ASCENDING" },
        { "fieldPath": "updatedAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

- A query failing with an index link is the normal signal that an index is
  missing.
- Deploy indexes before the client release that uses them:
  `firebase deploy --only firestore:indexes`.
- Build time depends on existing data; a large backfill can take a long time.
- Remove unused indexes: each one adds write cost and index-entry limits.
- Exempt large or unneeded fields via field overrides if they inflate indexes.

## Collection group queries

```js
const q = query(collectionGroup(db, "comments"), where("authorId", "==", uid));
```

Requires `rules_version = '2';` and an index with
`"queryScope": "COLLECTION_GROUP"`. Rules for collection groups must use the
recursive wildcard correctly.

## Query and rules alignment

Rules are evaluated against the query, not each returned document. To allow a
query, the rule must be provable from the query's own filters. Example:

```
match /projects/{projectId} {
  allow list: if request.auth != null
    && request.auth.token.tenantId == resource.data.tenantId;
}
```

A query without `where("tenantId", "==", claim)` cannot be proven and is
denied, even if every document belongs to the tenant. Add the filter.

## Realtime Database queries

`orderByChild`, `orderByKey`, `orderByValue` plus `equalTo`, `startAt`,
`endAt`, `limitToFirst`/`limitToLast` require indexed rules (`.indexOn`) for
children you order by. Without an index the client downloads the node and
filters locally, which is slow and expensive.

## Diagnostics

- Read the full error; it names the missing index and links to the console.
- Compare the failing query with the index file.
- Reproduce in the emulator, then on a staging project with indexes deployed.
- Check that the SDK and project are the intended ones.
- Measure document reads, not just latency.
