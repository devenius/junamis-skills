# Serialization

Entities are persistence objects, not API contracts. Serializing them directly
couples the database schema to the public API and routinely leaks data or
triggers queries.

## Why entities fail as DTOs

- **Over-exposure**: password hashes, tokens, internal flags, tenant IDs and
  soft-delete markers.
- **Under-control**: a schema change silently changes the API.
- **Lazy loading**: serializers touch relationships, causing N+1 or errors
  after the session closes.
- **Cycles**: bidirectional relationships recurse.
- **Coupling**: validation and persistence annotations bleed into the contract.

## The boundary

Map at the edge of the unit of work, inside the session/transaction scope if
you need related data, and return plain DTOs or projections.

```
query -> entity (inside session) -> DTO (plain data) -> response
```

Never let a template or serializer drive loading. Load what the response needs
explicitly, then map.

## Techniques

- **Projection**: select only the columns the response needs. Cheapest and
  avoids hydration.
- **Explicit include**: load named relations in the query, then map.
- **DTO mapping**: hand-written, dataclass/Pydantic/zod, or a mapper. Explicit
  allow-lists beat reflection.
- **View models**: compose several entities into one response object.

```python
# Python sketch
stmt = select(User).options(selectinload(User.posts))
user = session.scalars(stmt).one()
return UserOut(id=user.id, email=user.email, posts=[PostOut(id=p.id) for p in user.posts])
```

```ts
// TypeScript sketch
const rows = await db.query.users.findMany({ with: { posts: true } });
return rows.map((u) => ({ id: u.id, email: u.email, posts: u.posts.map((p) => ({ id: p.id })) }));
```

## Field exposure

- Allow-list output fields; never block-list secrets.
- Keep hashes, tokens and internal flags out of the entity's public shape, or
  out of the query entirely.
- Serialize per role or tenant if the response differs; do not reuse one DTO
  for admin and public endpoints.
- Enforce authorization before loading, and scope the query itself.

## Async and detached contexts

- In async code, lazy loading may raise; map inside the loaded scope.
- After the session closes, only DTOs should remain.
- Do not pass entities into background jobs; pass identifiers and reload.

## Testing

- A response-shape test asserts exact keys, so a new column cannot leak.
- A query-count test catches serialization-driven N+1.
- A permission test asserts another tenant's fields never appear.

## Checklist

- [ ] DTOs are separate from entities.
- [ ] Output fields are allow-listed.
- [ ] Relations are loaded explicitly before mapping.
- [ ] Authorization applies to the query, not only the parent.
- [ ] Sensitive fields are excluded by construction.
- [ ] Response-shape and query-count tests exist.
