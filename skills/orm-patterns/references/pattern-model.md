# Pattern model

A durable vocabulary for ORM decisions. The patterns are older than any
framework; the point is to recognize which one a given ORM implements and
where it stops.

## Data mapper versus active record

- **Active Record**: a domain object wraps its own database row and contains
  both data and persistence behavior (`save`, `delete`, `find`). It is simple
  and direct, but domain logic and SQL concerns entangle. TypeORM supports an
  active-record style through models that extend its base entity; many small
  tools and document mappers behave this way by default.
- **Data Mapper**: a separate mapping layer moves data between domain objects
  and the database, keeping the domain ignorant of the schema. SQLAlchemy's
  `Session`, TypeORM's `EntityManager`/repository, and most full ORMs are data
  mappers. The domain can be tested without a database, at the cost of a
  mapping layer and more moving parts.

Neither is "better". Active record fits small CRUD services and scripts; data
mapper fits rich domains and long-lived schemas. What matters is knowing which
one you have, because the failure modes differ: active record tends to leak SQL
into the domain, data mapper tends to hide persistence until a session
boundary surprises you.

Prisma and Drizzle are closer to a typed query builder over a schema than to a
classic identity-map unit of work. They expose rows and query results rather
than a long-lived graph of mutable entities. This is a real architectural
difference, not a naming quibble.

## Identity

- **Object identity** is the in-memory reference. **Database identity** is the
  primary key. An ORM that has an identity map guarantees one in-memory object
  per database row per session.
- **Surrogate keys** (auto-increment, UUID, ULID) decouple identity from
  business meaning. **Natural keys** carry meaning but change. Prefer a stable
  surrogate key and a unique constraint on the natural key.
- Auto-increment leaks ordering and count and is awkward for distributed
  writes; UUIDv4 is random and index-unfriendly in some databases; time-ordered
  UUIDv7/ULID trade some opacity for locality. Decide per database, not by habit.

## Lifecycle states

Most full ORMs distinguish:

- **transient/new** - created in memory, not associated with a session;
- **persistent/managed** - associated with a session and corresponding to a row;
- **dirty** - managed and modified since the last flush;
- **removed** - marked for deletion;
- **detached** - was managed, no longer associated.

SQLAlchemy and TypeORM expose much of this state. Prisma and Drizzle expose far
less: there is no mutable managed graph to inspect, so "detached entity" is not
the relevant failure mode there. Do not import one model's vocabulary into
another.

## Unit of work and identity map

The **Unit of Work** tracks everything changed during a business transaction
and writes it out in one coordinated flush. The **Identity Map** ensures that
each row is represented by one object within that scope.

Practical consequences:

- The session/context boundary is the transaction boundary. Scope it to a
  request, job or explicit service call, never to a process or thread pool.
- `flush` writes pending SQL; `commit` ends the transaction. They are not the
  same, and a rollback does not necessarily restore in-memory attributes.
- Flush ordering (inserts before updates before deletes, with dependency
  sorting) is the ORM's job, but constraints still decide whether it succeeds.
- After a commit, many ORMs expire loaded objects so the next access reloads
  them. SQLAlchemy's `expire_on_commit` defaults to true; setting it false
  avoids surprise IO but can serve stale attributes. Verify the installed
  version's behavior.

## Repository boundaries

A repository is a collection-like interface over domain objects. Use it to:

- concentrate query construction and keep it out of controllers;
- define an aggregate's persistence surface (`find_by_id`, `save`,
  `find_overdue`) rather than exposing a generic query builder everywhere;
- make transaction scope explicit at the service boundary.

Do not use a repository to hide a transaction or to return ORM entities across
a process boundary. A repository that opens its own transaction per method
turns a multi-step invariant into several partially committed steps.

## Loading strategies

| Strategy | Shape | Cost | Use when |
|---|---|---|---|
| Lazy | Load on attribute access | N+1, IO after context close | Interactive work with a live session and bounded graph |
| Eager (join) | Same query joins related rows | Row multiplication, wide payload | Many-to-one or small bounded collections on the same query |
| Eager (separate/batch) | Extra query with `IN` | Bounded round trips | One-to-many collections, especially in SQLAlchemy `selectinload` |
| Explicit projection | Select only needed columns | Least IO | Read-only lists and API responses |
| Batch/DataLoader | Deduplicate and group by key | Extra machinery | Graph-shaped APIs and resolvers |

Default to explicit loading at the call site. Lazy loading is a convenience
that should be a deliberate choice, not the architecture.

## Transaction boundaries

- One unit of work per request or job is the common default; per-repository
  transactions break multi-step invariants.
- Keep external calls (HTTP, email, queues) outside the transaction. A database
  rollback does not unsend an email.
- Choose isolation and locking from the anomaly you must prevent, not from a
  copy-pasted default. Optimistic version columns suit low-contention
  read-modify-write; pessimistic locks suit short critical sections.
- Retry only known retryable errors (serialization failure, deadlock), after a
  rollback, with a bounded attempt count.

## Schema ownership

- **Code-first**: entities/models are the source and migrations are generated.
  Convenient, but generators miss renames, types, defaults and indexes.
- **Database-first**: the schema is the source and mappings are reflected or
  generated. Accurate to the database, but generated mappings need review for
  naming, nullability and types.
- Either way, applied migrations are immutable history. Fix forward.
