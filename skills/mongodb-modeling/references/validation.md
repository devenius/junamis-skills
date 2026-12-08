# Validation

Load this when adding, changing or debugging MongoDB schema validation.

## Mechanics

`validator` is a query expression (often `$jsonSchema`) evaluated on insert and update.

- `validationLevel: "strict"` (default) applies to inserts and to updates of already-valid documents.
- `validationLevel: "moderate"` applies to inserts and to updates that leave a document valid; existing invalid documents are not blocked when updated in unrelated ways.
- `validationAction: "error"` (default) rejects the write; `"warn"` logs and allows it.

```javascript
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["email", "tenantId", "createdAt"],
      additionalProperties: false,
      properties: {
        email: { bsonType: "string", pattern: "^[^@]+@[^@]+$" },
        tenantId: { bsonType: "string", minLength: 1 },
        createdAt: { bsonType: "date" },
        status: { enum: ["active", "suspended"] },
        score: { bsonType: ["int", "double"], minimum: 0, maximum: 100 }
      }
    }
  },
  validationLevel: "moderate",
  validationAction: "error"
})
```

Change an existing collection:

```javascript
db.runCommand({ collMod: "users", validator: { ... }, validationLevel: "strict" })
```

Inspect:

```javascript
db.getCollectionInfos({ name: "users" })[0].options
```

## Safe rollout

1. **Survey violations** with the same predicate before enforcing:
   ```javascript
   db.users.find({ $nor: [ /* the jsonSchema as a query */ ] }).limit(10)
   ```
   `$jsonSchema` is itself a query operator, so `db.users.find({ $jsonSchema: {...} })` finds matches and `$nor` finds violations.
2. **Choose `moderate` or no validator** while old documents exist.
3. **Backfill** in batches with a resume point; make each batch idempotent.
4. **Tighten to `strict`** only after the violation count is zero and old application versions no longer write invalid shapes.
5. **Rehearse** on a copy: apply the validator, run the app's write paths, confirm no legitimate write is rejected.

## What validation cannot do

- It does not backfill or repair existing documents.
- It does not enforce uniqueness (use a unique index) or referential integrity.
- It does not replace application validation for authorization or business rules.
- It applies per collection; cross-collection invariants are not expressible.
- It can reject writes from an older app version during a rolling deploy.

## Common mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| `strict` validator on a collection with legacy documents | Writes fail after deploy | `moderate`, backfill, then tighten. |
| Validator added without checking writers | Old app version breaks | Deploy validator after all writers comply. |
| `bsonType: "number"` assumed | Alias behavior differs; be explicit | Use `["int","long","double","decimal"]` deliberately. |
| `additionalProperties: false` without auditing fields | New fields rejected | Audit writers or omit it. |
| Enum tightened while old values exist | Updates rejected | Migrate values first. |
| Expecting `warn` to fix data | Nothing is repaired | Backfill separately. |

## Testing

- Insert a valid document: expect success.
- Insert one missing each required field, one wrong type, one out-of-enum value: expect rejection (or the configured action).
- Update a legacy invalid document the way the app does: observe whether `moderate` allows it.
- Run the migration then re-run the violation query: expect zero.
