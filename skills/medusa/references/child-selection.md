# Child selection and composition

## When to load this reference

Load when a Medusa task touches several areas and you must choose the fewest skills, when deciding whether a concern is Medusa-specific or platform-neutral, or when checking what a family entry deliberately leaves out.

## Selection procedure

1. **Discover the stack.** Confirm `@medusajs/*` versions, Express major, database and process mode.
2. **Name the deliverable.** "A reviews module with an admin page" is two deliverables, not one.
3. **Find the owning layer.** Data model or module → `medusa-modules`; business logic → `medusa-workflows`; HTTP surface → `medusa-api`; dashboard → `medusa-admin`; storefront → `medusa-storefront`; commerce semantics → `medusa-commerce` or `medusa-order-lifecycle`; runtime → `medusa-operations`.
4. **Add cross-domain skills only when required.** A navigation widget does not need backend or deployment.
5. **State exclusions.** "No `medusa-workflows` because the change is a query with no side effects" is a decision.

## Routing table

| Task | Primary | Often also | Usually not |
|---|---|---|---|
| Add a custom data model and table | `medusa-modules` | `database-modeling` | `medusa-admin` |
| Link a custom model to Product | `medusa-modules` | `postgresql-schema` | `medusa-commerce` |
| Checkout retry with compensation | `medusa-workflows` | `database-transactions`, `backend-resilience` | `medusa-api` |
| Validate and protect a new endpoint | `medusa-api` | `backend-validation`, `authentication-authorization` | `medusa-workflows` |
| Add an admin order widget | `medusa-admin` | `frontend-components` | `medusa-api` |
| Connect a Next.js storefront | `medusa-storefront` | `nextjs-data-access`, `state-management-tanstack-query` | `medusa-admin` |
| Configure regions, prices, promotions | `medusa-commerce` | `ecommerce-catalog` | `medusa-order-lifecycle` |
| Fix reservation leak at checkout | `medusa-order-lifecycle` | `medusa-workflows`, `database-transactions` | `medusa-commerce` |
| Split server and worker | `medusa-operations` | `devops-deployment`, `redis` | `medusa-api` |
| "Where does this go?" | `medusa` | the one matching child | the rest |

## Worked compositions

**Reviews module with an admin page.** `medusa-modules` for the data model, service and migration; `medusa-admin` for the widget and route; `medusa-api` only if the admin page needs a custom endpoint; `medusa-workflows` if creating a review has side effects that need compensation. Do not duplicate the module tutorial inside the admin guidance.

**Payment webhook that restocks inventory.** `medusa-api` for the route and signature handling; `medusa-workflows` for the compensating steps; `medusa-order-lifecycle` for reservation semantics; `payments-webhooks` for the provider contract. The route stays thin.

**Storefront checkout bug.** `medusa-storefront` for SDK calls and cache invalidation; `medusa-order-lifecycle` if the cart or order state is wrong; `nextjs-caching` if the data is stale on the server. Do not start with backend modules.

## Platform-neutral boundaries

| Concern | Stays in the Medusa family | Goes to an existing family |
|---|---|---|
| Layer names and project structure | Yes | — |
| Module isolation and links | Yes | `database-modeling` for general schema rules |
| Workflow compensation mechanics | Yes | `database-transactions` for transaction theory |
| Cart totals, orders, refunds | Medusa implementation only | `ecommerce-*`, `payments-*` for invariants |
| Auth module and API keys | Medusa mechanics | `authentication-*`, `security-*` for policy |
| PostgreSQL, Redis, Docker, deployment | Configuration only | `postgresql-*`, `redis-*`, `docker`, `devops-*` |
| Next.js rendering and caching | SDK integration only | `nextjs-*`, `frontend-*` |

## Anti-patterns

- Loading every child because the project is "a Medusa app".
- Re-teaching Express, PostgreSQL or Next.js inside a Medusa skill.
- Putting a workflow's logic in a route because the route is convenient.
- Reaching across module boundaries instead of linking or orchestrating.
- Treating `related` as a transitive dependency; it is advisory.

## Version note

Child availability can differ by release. If a named capability is not present, use the closest ready skill and record the gap rather than inventing guidance.
