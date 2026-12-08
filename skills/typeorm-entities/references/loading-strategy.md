# Loading strategy

## Where the decision lives

Loading is declared on the entity relation (`eager`, `lazy`) or at the query (`relations`, `leftJoinAndSelect`, `relationLoadStrategy`). Because the entity declaration applies everywhere, treat it as a public API change.

## Eager

```ts
@ManyToOne(() => Author, { eager: true })
author: Author
```

- Loads automatically for `find*` methods; QueryBuilder does **not** apply eager relations unless you join.
- Allowed on only one side of a relation.
- Uses LEFT JOIN by default; INNER JOIN when the owning relation is `nullable: false` (1.x).
- Recursive or large eager graphs inflate every query and payload.

Use only for a small relation that is genuinely required everywhere, such as a lookup label.

## Lazy

```ts
@OneToMany(() => Post, (post) => post.author)
posts: Promise<Post[]>
```

- Returning a `Promise` hides a query behind property access.
- Requires an active manager/context; after the entity is detached you get errors or unexpected queries.
- TypeORM's own documentation calls lazy relations non-standard and experimental in JavaScript/Node.
- Serializing a lazy entity can trigger queries or emit `{}`/promise internals.

Prefer explicit loading in request paths. If lazy is used, resolve relations inside the service and map to a DTO before returning.

## Explicit at the query site

```ts
await userRepository.find({
  relations: { profile: true, posts: { comments: true } },
  relationLoadStrategy: "query",
  loadEagerRelations: false,
})
```

- `relations` always LEFT JOINs with selection in 1.x.
- `relationLoadStrategy: "join"` (default) is one statement; `"query"` runs separate queries per relation and avoids cartesian blow-up across multiple one-to-many relations.
- `loadEagerRelations: false` prevents nested eager surprises.
- QueryBuilder equivalent: `leftJoinAndSelect("user.posts", "post")` / `innerJoinAndSelect`.

## Choosing

| Situation | Choice |
|---|---|
| Many-to-one lookup needed by every consumer | Consider `eager`, or explicit join |
| Large or recursive collection | Explicit projection/batch, never eager |
| Several one-to-many relations on one page | `relationLoadStrategy: "query"` or batched `In` |
| Filtering on the related table | QueryBuilder with `innerJoin` |
| Only the FK value is needed | `@RelationId` or select the join column |
| Read-only list | Projection/raw rows, not full entity hydration |

## Context lifetime

The loading context is the DataSource/manager (and transaction) that created the entity. Once the entity leaves that context, lazy access is unreliable. In NestJS this maps to the request scope and any transaction boundary: resolve relations before returning from the service.

## Serialization boundary

Never serialize entities directly. A DTO makes eager/lazy fields explicit, breaks circular graphs, and keeps `select: false` fields out:

```ts
function toUserDto(user: User) {
  return { id: user.id, name: user.name, posts: user.posts?.map((p) => p.id) }
}
```

`class-transformer` with `@Exclude`/`@Expose` is an option, but the allow-list DTO is the safer default.

## Verification

- Count SQL statements for the operation, not repository calls.
- Assert the entity graph shape in a test.
- Include a serialization test for a sensitive field.
- Re-measure after changing eager/lazy.
