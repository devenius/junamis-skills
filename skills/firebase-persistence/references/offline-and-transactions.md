# Offline behavior, transactions and batches

Facts checked 2026-12-08 against the Firestore documentation.

## Offline persistence

- Android and Apple: enabled by default.
- Web: disabled by default; enable with `initializeFirestore` and
  `persistentLocalCache`. Supported browsers are Chrome, Safari and Firefox.
- Server SDKs (C#, Go, Java, Node.js, PHP, Python, Ruby) have no offline
  persistence.

```js
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
} from "firebase/firestore";

const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
```

Considerations:

- The cache persists between sessions. For sensitive data, ask whether the
  device is trusted before enabling it, and clear the cache on sign-out if the
  product requires it.
- Listeners may deliver cached data. Check `snapshot.metadata.fromCache` and
  pass `{ includeMetadataChanges: true }` when the UI must distinguish cache
  from server.
- While offline, queued writes are reconciled later; for the same document,
  last write wins.
- Queries run against cached documents only, so results can be incomplete.
- `disableNetwork(db)` / `enableNetwork(db)` let you exercise offline behavior
  deliberately in tests.

## Transactions

Use when a write depends on the current value of a document.

```js
import { runTransaction, doc } from "firebase/firestore";

await runTransaction(db, async (tx) => {
  const ref = doc(db, "counters", "orders");
  const snap = await tx.get(ref);
  if (!snap.exists()) throw new Error("missing counter");
  tx.update(ref, { count: snap.data().count + 1 });
});
```

Documented behavior:

- All reads must come before any write.
- The function may run more than once under contention; it must be pure and
  must not modify application state.
- Transactions fail when the client is offline.
- Limits: 270 seconds total, 60 seconds idle, 10 MiB request size.
- Concurrent modification causes an automatic retry, up to a finite limit.

If the value is only being incremented, `FieldValue.increment()` avoids the
transaction entirely.

## Batched writes

Use when several writes must commit atomically and no read is needed.

```js
import { writeBatch, doc } from "firebase/firestore";

const batch = writeBatch(db);
batch.set(doc(db, "audit", id), { action: "rename", at: serverTimestamp() });
batch.update(doc(db, "projects", projectId), { name: newName });
await batch.commit();
```

Documented behavior:

- Atomic: all or nothing.
- No retries and no read-before-write requirement.
- Executes even while offline (queued).
- Each operation counts separately for billing.
- Very large batches can exceed the request or index limits; split them.

## Rules interaction

For atomic operations, rules can use `getAfter()` to validate the post-commit
state. The document-access call limits still apply: 20 for multi-document
reads, transactions and batches, plus 10 per individual operation.

## Choosing

| Need | Use |
|---|---|
| Write depends on read value | Transaction |
| Several writes, no reads | Batched write |
| Increment/decrement | `FieldValue.increment` |
| Very large import | Server SDK with parallel writes |
| Works offline | Batched write (transactions do not) |

## Testing

- Run the same scenario online and offline.
- Assert retry behavior by forcing contention with two clients.
- Assert that a failed transaction wrote nothing.
- Check `fromCache` transitions in the UI.
