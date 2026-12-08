# Expand-contract

The technique: make additive changes first, keep both app versions working, switch reads, then remove the old shape. It is the default for rolling deploys where old and new code overlap.

## Worked example: rename `User.name` to `displayName`

### 1. Expand (deploy N)

```sql
ALTER TABLE "user" ADD COLUMN "displayName" varchar(255);
```

```ts
@Column({ nullable: true }) displayName?: string
```

Application N writes both columns (dual write) and still reads `name`.

### 2. Backfill

```sql
UPDATE "user" SET "displayName" = "name" WHERE "displayName" IS NULL;
```

Do it in batches on large tables (see `locks-and-backfills.md`), idempotently.

### 3. Switch reads (deploy N+1)

Application reads `displayName`, continues dual write, and falls back to `name` for rows not yet backfilled. Verify no NULLs remain for new rows.

### 4. Enforce

```sql
ALTER TABLE "user" ALTER COLUMN "displayName" SET NOT NULL;
```

Only after the backfill is complete and validated. Add a check constraint first if you want a less locking validation path on Postgres.

### 5. Contract (deploy N+2)

Stop writing `name`, then:

```sql
ALTER TABLE "user" DROP COLUMN "name";
```

Do not drop while any deployed version still reads or writes it.

## Worked example: required column

Naive: `ALTER TABLE ADD COLUMN tenantId uuid NOT NULL` fails on existing rows (or locks while rewriting).

Safe:

1. Add nullable (or with a safe default).
2. Backfill in batches.
3. Add a check constraint `NOT VALID`, then `VALIDATE CONSTRAINT` (Postgres) or the dialect equivalent.
4. Set NOT NULL once no NULLs remain.
5. Optionally drop the default if it was only for the transition.

## Worked example: type change

Narrowing or changing type can be lossy and may rewrite the table.

1. Add a new column with the target type.
2. Dual write with a conversion; backfill from the old column.
3. Compare old and new values for mismatches.
4. Switch reads.
5. Stop writing the old column and drop it after the compatibility window.

Prefer this over in-place `ALTER TYPE` when the cast is not guaranteed lossless or when the table is large and hot.

## Compatibility window

| Deploy | Schema | Code |
|---|---|---|
| N | old + additive | old |
| N+1 | additive | dual write, new read |
| N+2 | enforced | new only |
| N+3 | contracted | new only |

Every step must tolerate the previous app version. Rollback within a step is a redeploy, not a schema revert.

## Checklist

- [ ] Additive first; no destructive change while old code runs.
- [ ] Dual write where both shapes must be consistent.
- [ ] Backfill batched, idempotent and observable.
- [ ] Constraints added after data is valid.
- [ ] Reads switched and verified before enforcement.
- [ ] Old shape dropped only after the window.
- [ ] Rollback/forward-fix defined per step.
- [ ] Rehearsed on a production-like copy.
