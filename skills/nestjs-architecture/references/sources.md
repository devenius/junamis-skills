# NestJS architecture sources

## When to load this reference

Load when you need the exact NestJS page behind a structural claim, when recording review evidence, or when deciding whether provider, scope or lifecycle behavior is documented for the installed major. The project's packages and observed startup behavior outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Modules](https://docs.nestjs.com/modules) | Encapsulation, `imports`/`exports`, shared modules, re-exporting, `@Global()` | Living v12 | 2026-12-07 |
| [Custom providers](https://docs.nestjs.com/fundamentals/dependency-injection) | Class/value/factory/alias providers, string/symbol/abstract tokens, `@Inject()` | Living v12 | 2026-12-07 |
| [Injection scopes](https://docs.nestjs.com/fundamentals/provider-scopes) | `DEFAULT`/`REQUEST`/`TRANSIENT`, bubbling, `REQUEST` injection, durable providers | Living v12 | 2026-12-07 |
| [Dynamic modules](https://docs.nestjs.com/fundamentals/dynamic-modules) | `register`, `registerAsync`, `forRoot`, `forFeature`, `ConfigurableModuleBuilder` | Living v12 | 2026-12-07 |
| [Circular dependency](https://docs.nestjs.com/fundamentals/circular-dependency) | Provider/module `forwardRef()`, `ModuleRef`, order caveats, barrel files | Living v12 | 2026-12-07 |
| [Lifecycle events](https://docs.nestjs.com/fundamentals/lifecycle-events) | Hook order, `enableShutdownHooks()`, request-scoped exclusion | Living v12 | 2026-12-07 |
| [Module reference](https://docs.nestjs.com/fundamentals/module-ref) | `ModuleRef`, resolving scoped providers, DI sub-trees | Living v12 | 2026-12-07 |
| [Async local storage](https://docs.nestjs.com/recipes/async-local-storage) | Per-request store as an alternative to request scope | Living v12 | 2026-12-07 |
| [Testing](https://docs.nestjs.com/fundamentals/testing) | `TestingModule`, overrides, application construction | Living v12 | 2026-12-07 |
| [CLI libraries](https://docs.nestjs.com/cli/libraries) | Nest CLI library layout and boundaries | Living v12 | 2026-12-07 |
| [Version compatibility](https://docs.nestjs.com/faq/versions) | Nest/Node/RxJS matrix and upgrade policy | 12.x, released 2026-08 | 2026-12-07 |
| [`nestjs/nest` v12.6.3](https://github.com/nestjs/nest/releases/tag/v12.6.3) | Current major evidence and patch behavior | 2026-11-26 | 2026-12-07 |

## Version statements used in this skill

- **The documentation site currently serves v12.x; the installed major decides the API.** Nest 12 was released in August 2026 and needs Node 20.19+ (22.12+ on the 22.x line) and RxJS 7.1+.
- **Modules encapsulate providers by default.** Only explicitly exported providers are injectable by an importing module. A module's exports are its public API.
- **`@Global()` is a visibility shortcut, not an ownership change.** Register a global module once; it still needs `exports`.
- **Scope bubbles upward for `REQUEST` but not for `TRANSIENT`.** A controller that depends on a request-scoped provider becomes request-scoped; a singleton keeps one transient instance.
- **Request-scoped classes do not receive lifecycle hooks.** Their lifetime is the request context, not the application.
- **Request-scoped gateways are a v12 behavior.** The scope is tied to the socket connection, not one message; older majors differ.
- **Durable providers group request-scoped providers into DI sub-trees.** Verify the feature in the installed major; a per-request `AsyncLocalStorage` store is the singleton-preserving alternative.
- **`registerAsync` accepts exactly one of `useFactory`, `useClass` or `useExisting`.** `ConfigurableModuleBuilder` can generate the methods; hand-written modules remain valid.
- **`forwardRef()` makes instantiation order indeterminate.** It injects a placeholder; `#private` fields and `this` captured in a constructor may not refer to the final object. Request-scoped cycles can yield undefined dependencies.
- **Hook order follows distance from the root.** Initialization runs deepest-first; shutdown runs in reverse. Do not rely on sibling order.
- **Shutdown hooks are opt-in.** `enableShutdownHooks()` is required for signal-driven shutdown, and `app.close()` does not terminate the process by itself.

## Evidence to record in a review

| Field | How to capture |
|---|---|
| Framework major | `node -p "require('@nestjs/core/package.json').version"` and `nest info` |
| Module graph | Root module, every module's metadata, global modules and orphan modules |
| Dependency edges | Module imports plus a file-level cycle check such as `madge --circular src` |
| Tokens | `provide` values, `exports`, `@Inject()` sites and any duplicate declarations |
| Scopes | Every `Scope.REQUEST`/`TRANSIENT`, `durable` flag and `REQUEST`/`CONTEXT` injection |
| Dynamic modules | Static and async methods, options token, environment reads and duplicate connections |
| Lifecycle | Implemented hooks, `enableShutdownHooks()` and resources opened per module |
| Tests | `TestingModule` files, overrides and whether they build without the full application |

## How to use sources

1. **Prefer the project.** Startup logs, `app.get()`, the lockfile and tests outrank documentation.
2. **Match the major.** Use `/v11`, `/v10` or `/v9` documentation when the project is older; scope and gateway behavior changed.
3. **Cite the claim.** Name the page and version or date; living documentation needs an access date.
4. **Separate documented fact, project observation and assumption.** Label the third.
5. **Do not generalize an example.** A sample module graph is not evidence about this project's ownership.
6. **Record the access date.** Undated claims cannot be re-checked.

## What this skill does not source

- HTTP contract, guard/filter order, ORM transactions, queues, gateways and deployment mechanics: use the matching `nestjs-*` skill.
- Framework-neutral layering and dependency rules: use `backend-architecture`.
- Test strategy and coverage: use `nestjs-testing` for the harness and `testing` (planned) for strategy.
- Threat modelling for a new boundary: use `security`.
- Rollout and incident recovery: use `devops-deployment` and `reliability`.

## Maintenance note

Re-check when a NestJS major ships, scope or dynamic-module behavior changes, or the project moves between ESM and CommonJS or between single-app and monorepo layouts. Update the version statements and the register together.

## Sources

- NestJS documentation, "Modules", "Custom providers", "Injection scopes", "Dynamic modules", "Circular dependency" and "Lifecycle events", living v12 documentation. https://docs.nestjs.com/modules and https://docs.nestjs.com/fundamentals — accessed 2026-12-07.
- NestJS documentation, "Module reference", "Async local storage", "Testing" and "CLI libraries", living v12 documentation. https://docs.nestjs.com/fundamentals/module-ref, https://docs.nestjs.com/recipes/async-local-storage, https://docs.nestjs.com/fundamentals/testing and https://docs.nestjs.com/cli/libraries — accessed 2026-12-07.
- NestJS documentation, "Version compatibility", v12 documentation. https://docs.nestjs.com/faq/versions — accessed 2026-12-07.
- `nestjs/nest` release `v12.6.3`, published 2026-11-26. https://github.com/nestjs/nest/releases/tag/v12.6.3 — accessed 2026-12-07.
