---
name: payload
description: "Use for broad Payload CMS work that crosses more than one concern: planning a content-backed Next.js feature, reviewing a Payload project, deciding between the Local, REST and GraphQL APIs, choosing a database adapter or project layout, or selecting the right Payload capability. Entry point to the payload family; it discovers the installed Payload and Next.js versions, database adapter, routes and deployment shape, maps the request across config, admin, API and data layers, then selects the smallest useful set of children and cross-domain skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payload
  category: full-stack
  kind: domain
---

# Payload

## Purpose and activation

Payload is an MIT-licensed, TypeScript, Next.js-native headless CMS and application framework: one config produces a React admin panel, a database schema with migrations, REST and GraphQL APIs, authentication, access control, uploads and an in-process Local API. The family exists because those layers are coupled. An access function that looks correct in the admin can still be bypassed by a server-side Local API call; an adapter choice changes migrations, transactions and query shape; a route moving inside Next.js changes caching and authorization.

Outcome: a scoped Payload design with recorded versions, adapter and route layout, a boundary map, the minimum set of `payload-*` capabilities plus cross-domain skills, and a verification path against the project's real build and database.

Activate when:

- The request is broad ("build the blog backend", "review this Payload app") and no single concern owns it.
- Config, admin, API, data and deployment interact.
- The API surface is undecided: Local, REST or GraphQL.
- The database adapter, storage or project structure is being chosen or changed.
- A symptom could belong to fields, hooks, access control, adapter behavior or Next.js caching.
- A team needs the family boundary stated before narrowing to one child.

Deactivate once the task resolves to one concern; load that child directly instead of carrying the family.

## When not to use

- **The shape of content is the question** (collections, globals, blocks, fields, drafts, localization, uploads, hooks): use `payload-content-modeling`.
- **Who may read, create, update or delete a document or field**: use `payload-access-control`.
- **Plugin architecture, migrations, admin customization, storage or deployment**: use `payload-plugins-deployment`.
- **Technology-agnostic content strategy, editorial workflow, locale model or migration plan**: use the `content-management` family and its children.
- **Next.js routing, rendering, caching, middleware or deployment mechanics unrelated to Payload**: use the `nextjs` family.
- **Database engine design, query tuning, indexes or transactions**: use `postgresql`, `mongodb`, `database`, `database-modeling` or `database-transactions`; Payload is the caller.
- **A general authentication or authorization model beyond Payload's access functions**: use `authentication` or `authentication-authorization`.
- **UI component, form or accessibility work in the admin or frontend**: use `react`, `frontend` or `frontend-accessibility`.
- **A live incident** (data leak, failed migration, draft exposed): stabilize and roll back first with `reliability-incident-response`; return to design after recovery.

## Project discovery

Record evidence, not a memory of "current Payload". The docs are versioned and behavior changes across majors.

| Area | Evidence to collect |
|---|---|
| Versions | `payload`, `@payloadcms/next`, `@payloadcms/ui`, the adapter and `next`/`react` from the lockfile (`pnpm why payload next react` or equivalent). Note canaries, v4 beta and mismatched official packages. |
| Runtime | Node version against Payload's declared engines; package manager; whether the app is long-running Node or a serverless target. |
| Database adapter | Which of `@payloadcms/db-mongodb`, `@payloadcms/db-postgres`, `@payloadcms/db-sqlite` or `@payloadcms/db-vercel-postgres` is configured, its connection source, and whether migrations are committed. |
| Next.js integration | `app/(payload)/` layout, admin/api/graphql routes, `payload.config.ts` location, `@payload-config` alias, import map, whether routes were removed or relocated via `routes`. |
| API surface | Which of Local, REST and GraphQL are used by which consumer; REST base path; GraphQL enabled or disabled; custom endpoints. |
| Model | Collections, globals, auth-enabled collections, upload collections, versions/drafts, localization, blocks. The child skill owns the depth. |
| Access | Access functions per collection, field and operation; whether the Local API uses `overrideAccess: false`; admin user collection. The child skill owns the depth. |
| Storage and jobs | Local disk versus a storage plugin/CDN, image sizes, request limits, jobs queue and scheduled publish. |
| Deployment | Target, instances, shared cache, environment variables, secrets, migration strategy, backup and restore. |
| Quality gates | Exact type-check, generate-types/importmap, migrate, build, test and preview commands CI enforces. |
| Acceptance | Observable evidence: a built route, an API response, an admin action, a migration diff, a query plan or a runtime smoke check. |

If the Payload major, adapter or route layout cannot be established where the advice depends on it, stop and report the missing evidence rather than presenting a conditional guess as verified.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for an editor, a consumer or an operator, and how it will be observed.
2. **Discover the stack.** Complete the table and record exact versions. Capture a baseline type-check and build on the unmodified tree.
3. **Classify the request.** Greenfield, feature slice, review, migration or incident. Name the single outcome that defines done.
4. **Map the layers.** Trace a request: Next.js route -> Payload HTTP layer (or direct Local call) -> access function -> field hooks -> database adapter -> storage. Mark only the layers the task changes.
5. **Choose the API surface deliberately.** Use the table below. Record why the other surfaces are not used.
6. **Select minimally.** Use the child table. Record why each selected child is needed and why each adjacent child is not.
7. **Plan one vertical slice.** Include the unauthorized read, the unauthorized write, the draft-versus-published path and the error path, not only the happy path. Name the rollback.
8. **Verify and report.** Run project-native checks plus one task-specific scenario. For adapter or deployment changes, prove it on the real database or target. Report evidence, unknowns and residual risk.

### API surface selection

All three surfaces run the same core operations, access control, hooks and validation, but they differ in trust boundary and transport.

| Need | Surface | Reason |
|---|---|---|
| Read in a React Server Component, route handler, hook, access function, seed or script | Local API | In-process, no HTTP hop; `req.payload` or `getPayload({ config })`. |
| Write from a server context that already has `req` | Local API | Shares the request context and, when passed `req`, its transaction. |
| External client, mobile app, browser form, webhook or third-party integration | REST | Standard HTTP CRUD under `routes.api` (default `/api`), with auth endpoints. |
| A client that wants a typed aggregate graph | GraphQL | Generated schema; playground is development-only by default. |
| File upload | REST or Local | Uploads are not supported through GraphQL. |
| Bulk update/delete with a server-side `where` | Local API | Returns updated/deleted docs plus per-document errors. |

Critical: the Local API disables access control by default (`overrideAccess: true`). Passing `overrideAccess: false` and a `user` is the only way a Local call enforces the same rules as REST. Never expose a Local API call directly to untrusted input.

### Child selection

| Child | Select when | Do not load when | Use instead |
|---|---|---|---|
| `payload-content-modeling` | Collections, globals, fields, blocks, versions/drafts, localization, uploads or hooks dominate. | The model is settled and the question is permission or deployment. | `payload-access-control`, `payload-plugins-deployment` |
| `payload-access-control` | Collection, field or admin access, auth strategies, multi-tenancy or API keys dominate. | The question is only where a field lives. | `payload-content-modeling` plus `authentication-authorization` |
| `payload-plugins-deployment` | Plugin patterns, adapters, migrations, admin customization, storage or deployment dominate. | The question is content shape or permissions. | `payload-content-modeling`, `devops-deployment` |

The children are independently selectable. A narrow task loads one child, not the whole family.

### Cross-domain composition

Add a skill only for a concern the task actually has:

- `nextjs` and the relevant `nextjs-*` child for routing, rendering, caching, middleware and deployment adaptation around Payload.
- `react` and `frontend` for admin or frontend components; `frontend-accessibility` for the rendered UI.
- `typescript` and `typescript-contracts` for generated types, field contracts and DTO boundaries.
- `postgresql`, `mongodb`, `sqlite`, `database`, `database-modeling` and `database-transactions` for the store beneath the adapter.
- `authentication` and `authentication-authorization` for the policy model that Payload access functions implement.
- `content-management` and its children for content strategy that is not Payload-specific.
- `api-design-rest` and `api-design-graphql` when the delivery contract is designed rather than merely consumed.
- `devops-deployment`, `security` and `observability` for rollout, threat modelling and production evidence.

## Correctness, security and operations

- **Two trust boundaries, one rule set.** REST and GraphQL are public HTTP surfaces; Local API calls run with server privilege. Write access functions and validation once, then prove the Local path either deliberately bypasses them or explicitly enforces them.
- **Drafts are not private by default.** Enabling drafts injects `_status`; the `draft` read parameter does not itself hide drafts. Read access must constrain `_status` for untrusted callers, and preview must authenticate and stay out of public caches and indexes.
- **Config is code.** `payload.config.ts`, collections, globals, field definitions and migrations belong in review like application code. Generated types and the import map are build artifacts, not hand-edited source.
- **One adapter at a time.** MongoDB (Mongoose), Postgres (Drizzle) and SQLite (Drizzle) differ in migrations, transactions and index behavior. Passing `req` into nested Local calls shares a transaction where the adapter supports it; SQLite transactions are disabled by default and should stay disabled.
- **Uploads are untrusted files.** Enforce mime types and size, keep the collection's `read` access meaningful, and understand that the default multipart limits are bounded (50 MiB per request, 20 MiB per file, three files).
- **Route layout is a security and caching decision.** Removing the GraphQL route reduces surface; relocating routes via `routes` must stay consistent with `app/(payload)/`. Next.js caching above Payload can serve stale or cross-user content.
- **Version before API.** v4 is in beta while 3.x is the documented line. `useAsTitle`, `enableListViewSelectAPI`, localized status, autosave and route defaults are version-dependent; state the installed version, the discovery step and the fallback. Node support is declared by the package (3.95.0: `^22.23.5 || ^24.22.3 || >=26.13.1`).

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Local API treated as user-facing | Any caller can read or write everything | Add an authenticated HTTP boundary or `overrideAccess: false` with a real user; add negative tests. |
| API-surface mismatch | Upload fails through GraphQL, or a server component makes an HTTP hop | Move the operation: uploads to REST/Local, server reads to Local. |
| Adapter surprise | Migrations missing, transaction not rolling back, indexes absent | Inspect the configured adapter and migration state; reproduce on a copy of the real database. |
| Package version skew | Cryptic type or runtime errors across `payload`, `next` and UI packages | Align all official Payload packages to one version; reinstall from the lockfile. |
| Draft leak | Unpublished content appears in REST, sitemap, feed or search | Constrain `_status` in read access at every path; add a negative test; treat an exposure as an incident. |
| Route/caching conflict | Admin or API returns stale or another user's data | Check Next.js route segment config, cache tags and whether the route is dynamic; invalidate explicitly. |
| Config drift | Admin works locally but not after deploy | Regenerate types and import map, rebuild, and compare the deployed config and environment. |
| Destructive migration | Data loss or a locked table in production | Stop; require a backup, a dry run and a rollback before proceeding. |
| Unknown version, adapter or route | Advice would be a guess | Report `blocked`, name the missing evidence and the smallest decision needed. |

The cross-boundary catalogue with symptoms and evidence is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Use the project's own commands. Record **passed**, **failed** or **not run** for each:

```bash
pnpm exec tsc --noEmit
pnpm payload generate:types        # or the project's generate command
pnpm payload generate:importmap
pnpm payload migrate:status       # relational adapters
pnpm build
pnpm start                        # or the target's preview/smoke command
```

Add task-specific evidence: a REST request with and without a user, a Local API call with `overrideAccess: false`, a draft-versus-published comparison, an admin action on the changed collection, a migration diff on a database copy, and a runtime smoke check when deployment changes.

Complete when:

- Payload, Next.js, adapter and Node versions are recorded with evidence;
- the request path is mapped and the chosen API surface is justified against the alternatives;
- selected and deliberately omitted children are justified;
- access control is enforced at every untrusted entry point, and the Local API's default bypass is either intentional or closed;
- draft, preview and public read paths are proven separate;
- the adapter and migration impact is stated, with a rollback;
- the relevant checks ran and their results are reported;
- unknowns and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. The `payload-*` siblings are independently selectable.

- `payload-content-modeling` - collections, globals, fields, blocks, versions/drafts, localization, uploads, hooks.
- `payload-access-control` - collection, field and admin access, auth strategies, multi-tenancy, API keys.
- `payload-plugins-deployment` - plugin patterns, adapters, migrations, admin customization, storage, deployment.
- `content-management` and its children - technology-agnostic modeling, workflow, localization and migration.
- `nextjs` and its children - routing, rendering, caching, middleware, data access and deployment around Payload.
- `react`, `frontend`, `frontend-accessibility` - admin and frontend UI.
- `typescript`, `typescript-contracts` - config, generated types and API contracts.
- `postgresql`, `mongodb`, `sqlite`, `database`, `database-modeling`, `database-transactions` - the store under the adapter.
- `authentication`, `authentication-authorization` - identity and policy.
- `api-design-rest`, `api-design-graphql` - delivery API design.
- `devops-deployment`, `security`, `observability` - rollout, threat modelling and production evidence.

## External recommendations

None target Payload itself. No external skill in `catalog/external-skills.yaml` is required for this family, and none is bundled. The surrounding Next.js/React composition may separately surface `vercel-react`; it is optional and conditional on the team opting in, and is never required here. First-party fallback: this family, its children, `nextjs`, `react` and `content-management`.

## Sources

Verified 2026-12-09 against the official Payload documentation and package metadata.

- Payload, *What is Payload?*: https://payloadcms.com/docs/getting-started/what-is-payload
- Payload, *Concepts* (config, collections, globals, fields, hooks, three APIs, package structure): https://payloadcms.com/docs/getting-started/concepts
- Payload, *Database* (MongoDB/Mongoose, Postgres/Drizzle, SQLite/Drizzle adapters): https://payloadcms.com/docs/database/overview
- Payload, *Local API* (operations, options, `overrideAccess` default, transactions): https://payloadcms.com/docs/local-api/overview
- Payload, *REST API* (routes, endpoints, SDK): https://payloadcms.com/docs/rest-api/overview
- Payload, *GraphQL Overview*: https://payloadcms.com/docs/graphql/overview
- Payload, *The Admin Panel* (project structure, routes, `(payload)` route group): https://payloadcms.com/docs/admin/overview
- Payload, *Access Control* (defaults, Local API bypass): https://payloadcms.com/docs/access-control/overview
- `payload` package metadata on npm, version 3.95.0, MIT, Node engines `^22.23.5 || ^24.22.3 || >=26.13.1`: https://www.npmjs.com/package/payload (registry: https://registry.npmjs.org/payload/latest)
- Payload releases: https://github.com/payloadcms/payload/releases

The research anchor recorded 3.94.2 (released 2026-11-24); the registry at the check date reports 3.95.0. Treat the installed lockfile version as authoritative. The dated register and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Architecture and APIs](references/architecture-and-apis.md) | Deciding between Local, REST and GraphQL, or tracing a request through config, access, hooks, adapter and storage |
| [Next.js integration](references/nextjs-integration.md) | Locating `(payload)` routes, the config alias, import map, server components, caching and route customization |
| [Adapters and project structure](references/adapters-and-project-structure.md) | Choosing a database adapter, laying out collections/globals/migrations, or planning storage and jobs |
| [Failure modes](references/failure-modes.md) | A cross-boundary symptom needs a cause, a recovery path and the evidence that proves the fix |
| [Sources](references/sources.md) | A statement depends on a version or date, or you must record dated evidence |
