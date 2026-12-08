# Mapping and fetch strategy

## When to load this reference

Load when designing or reviewing entity relationships, identity and equality, cascade and orphan removal, fetch types, entity graphs, projections or batch fetching; or when a query count is too high and the cause is not yet proven.

## Identity and equality

- Use a generated surrogate key (`@Id @GeneratedValue`) as the database identity. A natural key is a uniqueness constraint, not automatically the primary key.
- `equals`/`hashCode` on a JPA entity is subtle because the id is assigned on persist. Prefer a stable business key for equality, or compare by id only when the id is non-null; never base `hashCode` on a mutable field.
- Do not put mutable associations into `hashCode`/`equals` for entities held in a `Set`; the hash changes when the field changes.
- Detached entities with the same id are not automatically equal unless you say so. Decide and document.

## Relationships

- Every bidirectional association has one owning side (the side without `mappedBy`, or the `@ManyToOne` side). Changes to the inverse side alone do not reach the database.
- `@ManyToOne` defaults to `EAGER`; `@OneToMany` and `@ManyToMany` default to `LAZY`. Relying on the default is a decision, not a design: set it explicitly.
- Cascade types have consequences: `CascadeType.REMOVE`/`orphanRemoval = true` delete children when the parent or the collection entry goes away. Use them for true composition only, never for shared reference data.
- `@ManyToMany` hides a join table; if the join needs columns or lifecycle, model the join entity explicitly.
- Prefer an explicit `@JoinColumn` name over relying on the naming strategy when the schema is migrated.

## Fetch strategy is per query

| Technique | Fixes | Costs |
|---|---|---|
| `@EntityGraph` on a repository method | Loads named associations for that query | Does not apply to every caller; nested graphs need care |
| `JOIN FETCH` in JPQL | One query for the graph | To-many plus pagination pages in memory or duplicates rows |
| Batch fetching (`default_batch_fetch_size`, `@BatchSize`) | N+1 bounded to N/batch | Still several queries; tune the size |
| Projection (interface, record or DTO constructor) | Fetches exactly the columns the view needs | Bypasses the persistence context; no dirty checking |
| `@Fetch(FetchMode.SUBSELECT)` | One extra query per collection | Provider-specific, can load more than needed |
| Two-step id query then fetch | Pagination stays correct with a fetch join | Two queries, more code |

Rules:

1. Decide fetch strategy at the query, not by flipping the whole entity to `EAGER`.
2. A to-many fetch join with a `Pageable` is a known trap: either paginate ids first, or accept `Slice` semantics and avoid the derived count query over a multiplied join.
3. The count query for `Page<T>` is generated separately; inspect it, because a fetch join in the content query can make the count wrong or slow.
4. Open Session in View (`spring.jpa.open-in-view`) keeps the persistence context open for the whole request. It hides lazy loads but turns them into per-view queries and delays connection release. Read the effective value; do not enable it to silence `LazyInitializationException`.

## Detecting N+1 with evidence

- Enable SQL logging in a test only: `spring.jpa.show-sql=true` or a `hibernate.SQL`/`org.hibernate.orm.jdbc.bind` logger at DEBUG.
- Use Hibernate statistics (`hibernate.generate_statistics=true`) and assert `getPrepareStatementCount()` or the query count around the call.
- Or wrap the `DataSource` with a counting proxy, or assert on a datasource-proxy output. Any method is fine if the count is asserted, not eyeballed.
- Write the test at the layer that reproduces the bug (repository slice or full web slice), with a fixed data set so the count is stable.

## Projection and boundary rules

- Never return a managed entity graph to the web layer when a field is sensitive, large or lazy. Use a DTO projection or an explicit mapper.
- Interface projections are convenient but can trigger extra selects for non-projected accessors; a record/constructor projection is explicit.
- Keep transactions in the service layer. A controller that opens a transaction to keep a lazy association alive has moved the boundary for the wrong reason.

## Verification

- A SQL-count assertion for the changed path, before and after.
- A pagination test that asserts both page contents and total count.
- A detached-entity test that proves no `LazyInitializationException` escapes the service.
