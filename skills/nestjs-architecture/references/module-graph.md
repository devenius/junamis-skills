# NestJS module graph

## When to load this reference

Load when mapping module ownership, classifying a dependency edge, breaking a cycle, deciding whether a shared or global module is justified, or planning a staged extraction across Nest CLI libraries. It assumes the installed major and adapter are known.

## Discovery

| Step | Command or artifact | Record |
|---|---|---|
| Version and layout | `node -p "require('@nestjs/core/package.json').version"`, `nest info`, `nest-cli.json` | Major, ESM/CommonJS, monorepo projects, path aliases |
| Module inventory | Every `*.module.ts` and the root module | Module, imports, exports, providers, controllers, `@Global()` |
| Edge graph | Imports in module metadata; `madge --circular src` or `dependency-cruiser` for files | Module edges, file cycles, barrel files |
| Provider ownership | Each `provide`/class provider and every `exports` entry | Token, owning module, consumers, duplicate declarations |
| Injection sites | `@Inject()` and constructor parameter types | Which token each consumer expects |
| Data ownership | Migration/schema files and repository usage | Which module writes each table or aggregate |
| Test graph | `TestingModule` files and provider overrides | Which modules can build without the application |
| Runtime evidence | Startup log, `app.get(...)`, `ModuleRef` usage | Unresolved dependencies, duplicate instances |

An unreachable module is either dead or mounted dynamically; confirm before deleting or moving it.

## Ownership test

For each module, answer in order:

1. **Which invariant does it protect?** If the answer is "none, it only forwards calls", it is a pass-through layer.
2. **Which data does it write?** One writer per table or aggregate. Shared writes create a distributed transaction even inside one process.
3. **Which decisions does it own?** Pricing, eligibility, tenancy and lifecycle rules belong with the data they need.
4. **What may consumers see?** Export the smallest provider or token that expresses the capability.
5. **Who may depend on it?** Infrastructure may not import features; features may import shared contracts and infrastructure.

A module that exports everything has no boundary. A module that exports nothing but is imported everywhere is a side-effect module; make that explicit or remove it.

## Edge classification

| From → to | Allowed | Reason |
|---|---|---|
| Feature → shared contract | Yes | Stable types, tokens and pure policy |
| Feature → infrastructure | Yes | Database, cache, broker, config adapters |
| Feature → feature | Only through an exported capability | Direct table access or internal imports couple lifecycles |
| Infrastructure → feature | No | Inverts the dependency and creates cycles |
| Composition root → anything | Yes, one direction | Nothing depends on the composition root |

## Cycle taxonomy

| Cycle | Typical evidence | Usual cause | Fix order |
|---|---|---|---|
| Provider cycle | Two services inject each other | Shared behavior split across two classes | Move the shared behavior to a third provider; then `ModuleRef`; `forwardRef()` last |
| Module cycle | `OrdersModule` imports `UsersModule` and the reverse | Two modules own one workflow | Decide the owner; export a narrow provider from the owner; make the consumer depend one way |
| Barrel cycle | `index.ts` imports its own directory, or two barrels reference each other | Convenience re-exports | Import concrete files; delete the barrel for module/provider classes |
| Data cycle | Each module reads and writes the other's tables | No aggregate owner | Move the write to one owner; expose a query or event |

If the cycle is really two modules owning the same data, no DI technique fixes it. Restructure ownership first.

## Extraction patterns

Choose the smallest pattern that removes the edge:

1. **Export an existing provider.** The provider already lives with its data; consumers import the owning module.
2. **Move the provider to its owner.** The logic is in the wrong module; move code and tests, keep the public token.
3. **Introduce a narrow contract.** A token plus a small interface breaks a direct class dependency without moving data.
4. **Use an event.** Correct when eventual consistency is acceptable and the consumer can be idempotent; wrong when the caller needs the result.
5. **Use `ModuleRef`.** Resolve one side lazily when construction order is the only problem, not ownership.
6. **Use `forwardRef()`.** Last resort, both sides, with a comment, an owner and a dated removal plan. It does not fix ownership and complicates private fields and captured `this`.
7. **Split the module.** Only when two capabilities genuinely change for different reasons; a new module adds a boundary to maintain.

### Staged extraction

Preconditions: a characterization test for the behavior being moved, a known data owner and a rollback path.

1. Add the narrow contract and make the consumer use it inside the monolith.
2. Move the provider and its tests to the owner; keep the old token as an alias with `useExisting` during the transition.
3. Remove the old import edge and run the architecture check.
4. Move data ownership only with an expand/contract migration and a backfill window.
5. Remove the alias after consumers migrate; keep the public export stable until the rollout closes.

Do not combine a module move, a data migration and a public export change in one step.

## Global and shared modules

- `@Global()` is for configuration, logging, a database connection or another truly cross-cutting infrastructure provider.
- Register a global module once, normally from the root or a core module. Registering it twice creates duplicate instances.
- Global modules still need `exports`; global scope changes visibility, not encapsulation.
- A shared module must be small, stable and owned. If two features change it for different reasons, split it.
- Re-export a module when the parent is the intended public surface; otherwise import the module directly.

## Monorepo and library boundaries

| Layout | Use when | Watch |
|---|---|---|
| Single application | One deployable and one team | Module graph is the only boundary; enforce it in review |
| Nest CLI monorepo with `apps/` and `libs/` | Several deployables share contracts or infrastructure | Build order, path aliases and accidental app-to-app imports |
| Published libraries | External consumers or independent release cadence | Public entry points, versioning, peer ranges and tree-shaking |

Libraries should expose a deliberate entry file and depend downward on contracts, not on an application. A shared "common" library that contains feature logic becomes the monorepo's god module. Check `nest-cli.json` project boundaries and the package graph, not only TypeScript paths.

## Worked example

Request: "`OrdersModule` imports `UsersModule`, which imports `OrdersModule`; we only need to check whether a user is active."

- Discovery: both modules export their services; `UsersService` injects `OrdersService` to count recent orders for a risk flag; `OrdersService` injects `UsersService` to check active status.
- Ownership: users own identity and status; orders own order history. The risk flag is an orders concern that reads a user fact.
- Smallest change: `UsersModule` exports a narrow `UserStatusQuery`; `OrdersModule` imports it. The reverse edge exists only for the risk count, so move that count into `OrdersModule` or publish a user-risk projection updated from order events if consistency allows.
- Avoided: `forwardRef()` on both modules, which would keep the ownership conflict and make construction order indeterminate.
- Verification: build, a `TestingModule` for `OrdersModule` with a fake `UserStatusQuery`, a startup log with no unresolved dependency, and a test that an inactive user is rejected.

## Review checklist

- [ ] Every module names one invariant and one data owner.
- [ ] Exports are the minimum public surface.
- [ ] No infrastructure module imports a feature.
- [ ] No feature writes another feature's data.
- [ ] `@Global()` is limited to cross-cutting infrastructure and registered once.
- [ ] Cycles are removed or documented with an owner and removal plan.
- [ ] The changed graph builds in a `TestingModule` without the full application.

## Sources

- NestJS documentation, "Modules", living v12 documentation. https://docs.nestjs.com/modules — accessed 2026-12-07.
- NestJS documentation, "Circular dependency" and "Module reference", living v12 documentation. https://docs.nestjs.com/fundamentals/circular-dependency and https://docs.nestjs.com/fundamentals/module-ref — accessed 2026-12-07.
- NestJS documentation, "Testing" and "CLI libraries", living v12 documentation. https://docs.nestjs.com/fundamentals/testing and https://docs.nestjs.com/cli/libraries — accessed 2026-12-07.
- NestJS documentation, "Version compatibility", v12 documentation. https://docs.nestjs.com/faq/versions — accessed 2026-12-07.
