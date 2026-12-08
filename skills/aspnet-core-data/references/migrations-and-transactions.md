# Migrations and transactions

## Migration commands

```bash
dotnet ef migrations add AddOrderIndex
dotnet ef migrations list
dotnet ef migrations script --idempotent --output /tmp/schema.sql
dotnet ef migrations bundle --self-contained -r linux-x64
dotnet ef database update
```

- Verify `dotnet ef --version` matches the project's EF Core major.
- Read the generated `Up` and `Down`; a rename may appear as drop + add (data loss). Rename explicitly or split into expand/contract.
- `--idempotent` scripts are the reviewable artefact for shared databases.
- Bundles are executable deployment artefacts; keep them in the release pipeline, not in source.
- `__EFMigrationsHistory` records applied migrations. Do not edit it by hand.

## Expand/contract deployment

For a zero-downtime change:

1. **Expand** (release N): add a nullable column, new table or index with `CONCURRENTLY` where the engine supports it. Old code keeps working.
2. **Backfill**: batched updates with a bounded batch size, progress logging, throttling and an idempotent predicate. Do not hold one long transaction over a large table.
3. **Switch**: deploy code that writes both or reads the new shape; verify.
4. **Contract** (release N+1 or later): stop writing the old column, then drop it after confirming no old instance is running.

Never drop or rename a column in the same release that stops using it.

## Index creation

- PostgreSQL: `CREATE INDEX CONCURRENTLY` avoids a long write lock but cannot run inside a transaction; EF's migration may wrap it, so plan a manual script.
- SQL Server: consider `ONLINE = ON` where supported, and check blocking.
- Verify the index is actually used with the plan, and check write cost.

## Explicit transactions

`SaveChanges` is atomic for its own changes. Use an explicit transaction when several `SaveChanges` calls or an external side effect must be atomic:

```csharp
await using var transaction =
    await context.Database.BeginTransactionAsync(cancellationToken);
try
{
    context.Orders.Add(order);
    await context.SaveChangesAsync(cancellationToken);

    context.Outbox.Add(OutboxMessage.From(order));
    await context.SaveChangesAsync(cancellationToken);

    await transaction.CommitAsync(cancellationToken);
}
catch
{
    await transaction.RollbackAsync(cancellationToken);
    throw;
}
```

- Keep the transaction short; no HTTP calls inside it unless the design explicitly accepts the risk.
- An external side effect (email, payment) cannot be rolled back; use an outbox or compensation.
- Savepoints (`CreateSavepointAsync`) allow partial rollback, but provider support varies.

## Execution strategies

Retrying providers (SQL Server, Npgsql with retry enabled) wrap operations in an execution strategy. A manual transaction must run inside it:

```csharp
var strategy = context.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async () =>
{
    await using var tx = await context.Database.BeginTransactionAsync();
    // ...
    await tx.CommitAsync();
});
```

Every operation inside the retried unit must be idempotent or safe to repeat.

## Concurrency

```csharp
try
{
    await context.SaveChangesAsync(cancellationToken);
}
catch (DbUpdateConcurrencyException ex)
{
    foreach (var entry in ex.Entries)
    {
        var current = await entry.GetDatabaseValuesAsync(cancellationToken);
        if (current is null) { /* deleted: return 404/410 */ }
        else { /* merge or return 409 with current values */ }
    }
}
```

Do not swallow the exception and retry blindly; decide the conflict policy and test it.

## Bulk operations

`ExecuteUpdateAsync`/`ExecuteDeleteAsync` run immediately, bypass the change tracker, interceptors and concurrency tokens, and are not part of a pending `SaveChanges`. Re-query after the operation, use them for bounded backfills and audits, and avoid mixing them with tracked changes in the same unit of work.

## Deployment gates

Require a reviewed script, a backup or snapshot, an estimated lock time, a lock timeout, an approval, and a rollback or forward-fix plan. For large tables, rehearse on a production-sized copy.
