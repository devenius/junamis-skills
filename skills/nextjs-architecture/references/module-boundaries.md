# Next.js module boundaries

## When to load this reference

Load when deciding where feature code lives, which imports are allowed, how `app/` or `src/` is organized, or why a server-only module reached the browser. Use it after the router and route tree are known; it defines import direction, not the URL shape.

## Two graphs, one repository

A Next.js app produces two module graphs from one source tree:

| Graph | Starts at | May contain | Must never contain |
|---|---|---|---|
| Server | Server Components, Route Handlers, Server Functions, data modules | Database clients, secrets, Node APIs, privileged services | Browser globals, client-only hooks |
| Client | A `"use client"` module and everything it imports | Hooks, event handlers, browser APIs, presentational components | Secrets, database clients, `server-only` modules |

`"use client"` marks a **module graph**, not a single file. Every import below the directive is pulled into the client bundle, including transitive imports through barrels. This is why a boundary decision is a module decision, not just a file annotation.

## Allowed import direction

```text
route files (page/layout/route)
        │
        ▼
feature public entry  ──────►  shared UI, contracts, utilities
        │
        ▼
feature internals (server or client, never both)
```

Rules:

1. **Routes compose; they do not implement.** A `page.tsx` should call a feature entry point, not reach into five internal modules.
2. **Features expose a public entry.** Everything else in the feature folder is private. Other features import the entry, never the internals.
3. **Shared modules know nothing about features.** A shared UI or utility module must not import a feature.
4. **Server and client entries are separate.** A feature that needs both exposes `server.ts` and a client entry, not one barrel that mixes them.
5. **Contracts are environment-neutral.** Types for params, DTOs and action payloads live in a module that imports neither server nor client code.
6. **No cycles.** A cycle across features usually means the boundary is wrong; move the shared part down.

## Colocation

- **Colocate by feature, not by file type.** `features/invoices/` with its components, server functions, tests and types beats a global `components/`, `hooks/` and `utils/` sprawl once the app has more than a few areas.
- **Keep route files thin.** `app/invoices/page.tsx` imports `features/invoices/list` and passes validated params; it does not contain the query, the permission check and the table markup.
- **Tests live with the owner.** A feature test sits beside the feature; shared fixtures live in a test utility module that does not import features.
- **Server-only helpers stay server-side.** A `features/invoices/server.ts` entry may import the database; a client entry may import only the DTO types.
- **Small apps may stay flat.** A single `lib/` and `components/` is fine until import direction becomes ambiguous. Do not impose a feature tree on a five-route app.

## Server-only entry points

| Technique | Effect | Limitation |
|---|---|---|
| `import 'server-only'` | Build error if the module enters a client graph | Must be imported by the server module itself, not only by its caller. |
| Separate `server.ts` entry | Makes the boundary explicit and reviewable | Discipline is required; nothing prevents a deep import without lint. |
| DTO mapping at the boundary | Prevents entity and secret leakage | Must be maintained when fields change. |
| Environment split | `process.env` reads stay in server modules | `NEXT_PUBLIC_` values are inlined and public. |

A server module should export functions that return plain DTOs, not ORM entities. If a client needs a subset, define that subset explicitly rather than passing the whole row and hiding fields in the UI.

## Shared contracts

Put these in an environment-neutral module:

- route param and search-param schemas;
- DTO types returned by server functions;
- Server Action payload and result types;
- shared enums or literal unions used by both sides;
- validation schemas that do not import a server-only runtime.

Do not put database types, ORM models or server configuration in the shared module. A type-only import is erased at build time, but a value import is not; keep the shared module free of runtime side effects.

## Barrel policy

Barrels are convenient and dangerous at a boundary:

- **Do not create one barrel for a whole feature** that re-exports both server and client modules. A client import of one symbol can pull the server graph.
- **Prefer explicit entry files** (`server.ts`, `client.ts`, `index.ts` for contracts) over a folder-wide `index.ts`.
- **Re-export types with `export type`** so they do not create runtime edges.
- **Check the client bundle** after adding a barrel; the build may succeed while shipping server code.

## Feature folder template

```text
features/invoices/
  server.ts          # server-only data functions, returns DTOs
  actions.ts         # "use server" mutations, validation + authorization
  contracts.ts       # types and schemas safe for both graphs
  components/        # presentational and client components
  list.tsx           # feature entry used by the route
  server.test.ts     # data and authorization tests
  list.test.tsx      # interaction tests
```

Adapt the names to the project. The invariant is the direction: route → feature entry → internals/shared, with server and client entries separated.

## Monorepo placement

- **The app package owns routes and app-specific composition.** Shared packages own design system, contracts and framework-agnostic utilities.
- **Server-only code must not land in a browser package.** A shared package consumed by a Client Component must be free of Node APIs, secrets and database imports.
- **Build boundaries are review boundaries.** A package that is imported by both server and client needs an explicit environment split, not a conditional `typeof window` check.
- **Version the contracts package with the app.** A breaking DTO change is a coordinated change, not a silent one.

When the workspace itself needs design—package graph, ownership, publishing—use `monorepo-structure` (planned) and record the gap; this reference covers only the Next.js import consequences.

## Enforcement

- Add lint restrictions for deep feature imports and for importing server entries from client files.
- Keep `server-only` on every module that touches secrets, database or privileged APIs.
- Review the client bundle for the changed route, not only the build result.
- Prefer a failing build or lint rule over a convention that depends on memory.
- Document the rules in the repository so a new contributor does not infer them from one feature.

## Decision table

| Situation | Rule |
|---|---|
| One feature needs another's data | Call the other feature's public server entry; do not import its internals. |
| A shared component needs server data | Pass a DTO from a Server Component; do not make the shared component fetch. |
| A client component needs a formatted value | Format on the server or pass primitives; do not pass the entity. |
| Two features need the same type | Move the type to a contracts module; do not import across features. |
| A barrel causes a bundle regression | Split by environment and re-check the client graph. |
| A small app has no feature folders | Keep a flat `lib/` and revisit when imports cross areas. |

## Checklist

- [ ] Route files compose feature entries and stay thin.
- [ ] Each feature has a public entry and private internals.
- [ ] Server and client entries are separate.
- [ ] Shared contracts have no runtime side effects.
- [ ] `server-only` protects every privileged module.
- [ ] No barrel mixes server and client exports.
- [ ] The client bundle was checked after boundary changes.
- [ ] Deep-import and boundary rules are enforced, not just documented.

## Sources

- Next.js documentation, "Server and Client Components", https://nextjs.org/docs/app/getting-started/server-and-client-components — accessed 2026-12-07.
- Next.js documentation, "Project structure", https://nextjs.org/docs/app/getting-started/project-structure — accessed 2026-12-07.
- Next.js documentation, "Data security", https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- React documentation, "`'use client'`", https://react.dev/reference/rsc/use-client — accessed 2026-12-07.
- React documentation, "Server Components", https://react.dev/reference/rsc/server-components — accessed 2026-12-07.
- MDN, "JavaScript modules", https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules — accessed 2026-12-07.
