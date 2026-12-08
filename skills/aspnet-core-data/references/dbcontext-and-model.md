# DbContext and model

## Registration and lifetime

| Registration | Use when | Watch |
|---|---|---|
| `AddDbContext<T>(options => ...)` | Default for request-scoped work | Scoped by default; never captured by a singleton |
| `AddDbContextPool<T>(...)` | High-throughput services with stateless contexts | Pooled contexts must not hold per-request state between requests |
| `AddDbContextFactory<T>(...)` | Background services, Blazor, parallel units of work | Create and dispose a context per unit of work |
| `AddDbContext<T>(..., ServiceLifetime.Singleton)` | Almost never | A singleton context is not thread-safe and accumulates tracked entities |

A `DbContext` is not thread-safe. Do not run parallel queries or tasks on one instance. In a `BackgroundService`, create a scope or a factory-created context per iteration.

```csharp
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddDbContextFactory<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));
```

Enable validation in non-production: `options.ValidateScopes = true; options.ValidateOnBuild = true;`.

## Model configuration

- Prefer `IEntityTypeConfiguration<T>` classes applied with `modelBuilder.ApplyConfigurationsFromAssembly(...)` over a growing `OnModelCreating`.
- Keys: `HasKey`, composite keys, alternate keys, generated values (`Identity`, `Sequence`, `Guid`).
- Indexes: `HasIndex(o => new { o.TenantId, o.CreatedAt })`, `IsUnique()`, `HasFilter(...)` for partial indexes, `IncludeProperties(...)` for covering indexes. An index that does not match the predicate and sort order may not be used.
- Relationships: `HasOne/WithMany`, `HasForeignKey`, `OnDelete(DeleteBehavior.Restrict)` for data that must not cascade.
- Owned types: `OwnsOne` maps columns into the owner table; `ComplexProperty` (EF Core 8+) has value semantics and no identity. Choose deliberately; migrations differ.
- Value converters: store enums as strings, normalise `DateTime` to UTC, and be aware that converted columns may not translate in queries.
- Query filters: `HasQueryFilter(e => e.TenantId == _tenantId)` applies to every query, including `Include`, but is bypassed by `IgnoreQueryFilters()` and raw SQL. Do not treat it as the only tenant defence.

## Change tracking

- `SaveChanges` detects changes on tracked entities by comparing snapshots.
- `AsNoTracking()` removes snapshotting and identity resolution; `AsNoTrackingWithIdentityResolution()` deduplicates instances in one result.
- Do not load an entity tracked and then re-query the same key expecting a fresh copy; identity resolution returns the tracked instance.
- For updates without loading, attach a stub, set `Entry(entity).Property(...).IsModified = true`, and save; validate ownership first.

## Concurrency tokens

- SQL Server: `[Timestamp] byte[] RowVersion` mapped to `rowversion`.
- PostgreSQL: `xmin` via `UseXminAsConcurrencyToken()` or a `uint`/`Guid` token updated by the app.
- SQLite: a manually maintained token.
- Configure the token, catch `DbUpdateConcurrencyException`, and decide between retry, merge and `409 Conflict`. Reload the current values with `entry.ReloadAsync()` before merging.

## Provider notes

- Npgsql maps `DateTime` with `timestamp with time zone` by default for UTC; `DateTimeOffset` and `decimal` mappings have provider-specific behaviour.
- SQL Server has different default compatibility levels across EF majors; check the version before relying on a translation.
- SQLite has limited type affinity and no `rowversion`; do not use it to prove production concurrency behaviour.

Discover the provider and its version from the project file before configuring anything provider-specific.
