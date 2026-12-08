# Modelling Firebase data

## Firestore vs Realtime Database

| Concern | Cloud Firestore | Realtime Database |
|---|---|---|
| Shape | Collections and documents, subcollections | JSON tree |
| Queries | Compound filters, ordering, collection groups, vector (edition-dependent) | Limited ordering/filtering per level |
| Offline | Mobile/Apple default; web opt-in | Built-in synchronization |
| Pricing | Per document read/write/delete + storage | Bandwidth + storage |
| Scale | Multi-region, high write rates | Very low latency, smaller trees |
| Rules | `match`/`allow` per document | Cascading `.read`/`.write`/`.validate` |
| Best fit | New apps, rich queries | Presence, live sync, simple trees |

If data already exists, model for the database you have; do not migrate for
theory alone.

## Firestore document shape

```
users/{uid}
  displayName: string
  tenantId: string
  createdAt: timestamp
  stats: { projectCount: number }   // small, frequently read

projects/{projectId}
  ownerId: string
  tenantId: string
  name: string
  updatedAt: timestamp

projects/{projectId}/comments/{commentId}
  authorId: string
  body: string
  createdAt: timestamp
```

Guidelines:

- Model for the queries the UI runs, not for normalization.
- Denormalize fields needed for filtering or display, and keep copies in sync
  with a transaction or a server function.
- Keep documents bounded. A document is capped at 1 MiB; avoid unbounded
  arrays and append-only fields.
- Split hot, small fields from cold or large ones.
- Use subcollections for unbounded children; use a map for small fixed groups.
- Store timestamps as timestamps, not formatted strings.
- Use a server timestamp for ordering instead of trusting client clocks.
- Prefer stable ids; generated ids are fine when no natural key exists.

## Realtime Database shape

```
users/
  $uid/
    profile: { displayName, updatedAt }
    presence: { online, lastSeen }
rooms/
  $roomId/
    members/
      $uid: true
    messages/
      $messageId: { text, authorId, createdAt }
```

Guidelines:

- Flatten deep trees and duplicate references when reads need them.
- Avoid reading a large parent to reach one child; keep private data out of
  readable parents.
- Use `.validate` for shape and value checks.
- Fan-out writes are the norm; keep them atomic where the client supports it.

## Cost and access shape

Every list query is billed per returned document. Design screens to read the
documents they show, with pagination and stable order. A dashboard that loads a
whole collection is both slow and expensive.

Security rules should be able to prove the query. If the rule says "tenant
member" and the query filters by tenant, the query is provable. If the rule
inspects a field the query does not filter, the query is rejected.

## Checklist

- Query list written down before the schema.
- Document size bounded.
- Access model written per collection/path.
- Denormalized fields have an owner and a sync path.
- Indexes derived from real queries.
- Retention and deletion policy defined.
- Sensitive data kept out of broadly readable paths.
