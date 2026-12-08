# Child selection

Four capabilities cover the ASP.NET Core family. Select by the dominant concern, not by which file is open.

## Decision table

| Request signal | Owner | Why |
|---|---|---|
| "POST returns 400 although JSON matches the DTO", "validation shape differs", "migrate controller to minimal API", "OpenAPI is wrong" | `aspnet-core-web` | Binding, validation, filters, result shaping and endpoint metadata. |
| "N+1 on the orders list", "add an index and migration", "transaction spans two saves", "concurrency token", "cartesian explosion from Include" | `aspnet-core-data` | EF Core model, migrations, query shape, transactions and concurrency. |
| "JWT audience is wrong", "policy requires a scope", "CORS preflight fails", "antiforgery token missing", "data protection keys reset on restart" | `aspnet-core-security` | Schemes, Identity, policies, CORS, CSRF and key material. |
| "Readiness probe fails", "appsettings.Production disagrees with env vars", "add WebApplicationFactory tests", "container image", "graceful shutdown" | `aspnet-core-operations` | Configuration, options, health, telemetry, hosting and packaging. |

## Mixed requests

Split the request into concerns and state the order of work:

1. **Runtime and composition** (this family): SDK/TFM, hosting model, DI lifetimes, pipeline order.
2. **Contract** (`aspnet-core-web`): route, binding source, validation, status and error shape.
3. **Persistence** (`aspnet-core-data`): model, query, migration and transaction.
4. **Trust** (`aspnet-core-security`): scheme, policy, origin, token and key.
5. **Operations** (`aspnet-core-operations`): configuration, probe, telemetry, shutdown and deployment.

One skill owns the change at a time. If two changes cannot be separated, make the composition change here, verify it, then hand off.

## Handoffs that are not this family

| Concern | Use |
|---|---|
| C# language, nullable analysis, source generators | `csharp` (planned) |
| OIDC flow selection, token lifetime strategy, cross-platform session design | `authentication`, `authentication-oauth-oidc`, `authentication-sessions` |
| SQL plan analysis, engine configuration, schema design | `database`, `database-performance`, `postgresql-queries` |
| Container and cluster mechanics | `docker`, `kubernetes`, `devops-deployment` |
| Tracing and metrics backends | `observability-tracing`, `observability-metrics` |
| API contract and versioning policy | `api-design`, `api-design-rest`, `api-design-versioning` |
| Test strategy beyond the harness | `testing`, `testing-integration` |
| Live incident and rollback | `reliability-incident-response`, `reliability-rollback` |

## Anti-patterns

- Loading all four children for one endpoint change.
- Handling EF Core query tuning inside the family entry.
- Duplicating generic backend or authentication guidance instead of linking it.
- Treating the family link as a transitive dependency that silently loads children.
