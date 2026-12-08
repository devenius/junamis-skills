# Child routing

Select the smallest skill that owns the question. This family is an entry
point, not a fifth ORM, and it should hand off rather than duplicate.

## Decision table

| Signal in the task | Route |
|---|---|
| "Where should the session start and end?" | `orm-patterns-mapping` |
| "Detached entity after the request", "stale object", "lost update" | `orm-patterns-mapping` |
| "Cascade deleted too much", "soft-deleted row reappears" | `orm-patterns-mapping` |
| "Entity is returned from the API and leaks a hash" | `orm-patterns-mapping` (serialization) plus `security` |
| "This endpoint makes 300 queries" | `orm-patterns-querying` |
| "Should this relation be eager or lazy?" | `orm-patterns-querying` |
| "Where does this transaction belong?" | `orm-patterns-querying` |
| "The ORM cannot express this query; add raw SQL" | `orm-patterns-querying` |
| "Autogenerate wants to drop and recreate a table" | `orm-patterns-migration` |
| "Zero-downtime rename", "backfill", "drift" | `orm-patterns-migration` |
| "Generated migration is safe?" | `orm-patterns-migration` |
| A concrete Prisma/Drizzle/TypeORM/SQLAlchemy API | That family's relevant child |
| Index or plan with no ORM loading issue | `database` / `database-performance` |
| Isolation, deadlock or retry semantics | `database-transactions` |
| Portable SQL syntax or injection safety | `sql`, `sql-safety` |
| Engine-specific DDL, locks or configuration | `mysql*`, `sqlite*`, `postgresql*` |
| Request/job lifecycle or repository wiring | `backend`, `backend-data-access` |
| Tenant scoping and field exposure | `security`, `authentication-authorization` |
| Query latency and pool metrics | `observability` |

## Sequencing

1. **Establish the stack and the symptom** in this family.
2. **Route to one child** for the method, and to one concrete ORM child for API
   detail if the project uses one.
3. **Add a cross-domain skill only when the task crosses into it**: a missing
   index (`database-performance`), a multi-step invariant
   (`database-transactions`), a live rollout (`database-migrations`,
   `devops-deployment`).
4. **Re-verify** query count, plan or schema after the change.

## Non-selection

State why a child was not used: "no `orm-patterns-migration` because the schema
is unchanged", "no `database-performance` because the plan is unchanged and the
cost is round trips", "no concrete ORM child because the question is
cross-ORM". A non-selection reason is a decision, not an omission.

## Anti-patterns

- Loading all three children plus every ORM family.
- Routing a concrete API question to this family instead of the ORM child.
- Routing a pure SQL/index question to this family when no ORM is involved.
- Using this family to restate a child's content instead of linking to it.
