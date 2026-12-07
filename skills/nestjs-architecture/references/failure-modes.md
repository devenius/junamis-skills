# NestJS architecture failure modes

## When to load this reference

Load when startup or a test module fails to construct, when two consumers disagree about state, when request data appears on a singleton, or when a module cycle survives a refactor. Each entry names detection, cause, recovery and proof; the change should stay local.

## Triage order

1. **Read the exact error.** "Nest can't resolve dependencies" names the provider and the module context; start there.
2. **Confirm the installed major.** Scope, dynamic-module and gateway behavior differ across majors.
3. **Locate the graph edge.** Distinguish a missing import/export from a cycle, a duplicate declaration or a scope problem.
4. **Reproduce in a `TestingModule`.** A small module that fails isolates the graph from bootstrap and environment.
5. **Fix the owner, not the symptom.** Global modules, `forwardRef()` and extra providers usually hide the defect.
6. **Add proof.** A construction test, an identity assertion, a two-tenant isolation test or a shutdown test belongs to the fix.

## Failure catalogue

| Failure | Detection | Likely cause | Recovery | Proof |
|---|---|---|---|---|
| Unresolved provider | Startup or `TestingModule` error naming the dependency | Provider missing from `providers`, not exported, or owning module not imported | Register in the owner, export the token, import that module in the consumer | Application and the small test module both compile |
| Wrong module imported | The provider exists but the consumer still cannot resolve it | Imported a feature module that does not re-export the provider | Import the owning module directly or re-export it deliberately | `app.get(Token)` resolves from the expected module |
| Duplicate instance | Two services hold different caches, connections or counters | Provider listed in several modules instead of exported once | Declare once in the owner; export it; use `useExisting` for aliases | Identity test asserts the same instance |
| Global module for convenience | Any feature can inject any provider; imports no longer describe dependencies | `@Global()` used to avoid imports | Restrict globals to config, logging, database or similar infrastructure; import owners explicitly | Removing the global import breaks only the intended consumers |
| Global registered twice | Duplicate connections or hooks run twice | Global module imported by root and another module | Register once from the root/core module | Startup log and instance count show one |
| Request-scope leak | Latency or memory rises; one request sees another's tenant | Request-scoped provider injected into a widely used singleton, or mutable state on a singleton | Move scope to the boundary, pass the value explicitly, or use a per-request store | Two concurrent tenants do not cross-talk |
| Context lost across async work | Tenant or principal missing inside a callback, queue job or timer | Request scope does not follow an unmanaged async boundary | Carry context explicitly or use a per-request store that wraps the boundary | A job or callback sees its own context |
| Transient misuse | State resets unexpectedly, or instance count grows | A singleton injects a transient provider once and keeps it, or transient is used for shared state | Use `DEFAULT` for shared state; use `TRANSIENT` only for per-consumer helpers | Instance identity matches the intended lifetime |
| String token collision | Wrong provider injected after a rename or across packages | Two packages use the same string token | Replace with an exported `Symbol` or abstract class; update every registration and `@Inject()` | Search finds one declaration and typed injection |
| Dynamic module reads env too early | Tests and production resolve different options; missing key fails late | `process.env` read at import time or outside the async factory | Move reads into `useFactory`; validate and throw at startup | Invalid options fail construction in a test |
| Double connection | Two pools or clients appear under different tokens | The same infrastructure registered by two dynamic modules | One owning module and token; re-export the configured module | Connection count and token identity are singular |
| Provider cycle | Two services inject each other; construction fails or is indeterminate | Shared behavior split across classes | Move shared behavior to a third provider; then `ModuleRef`; `forwardRef()` last | Graph builds; no `forwardRef()` remains or it has a removal plan |
| Module cycle | Two modules import each other | Two modules own one workflow or data set | Choose the owner; export a narrow provider; invert the other edge | A dependency-cruiser or madge check shows no cycle |
| `forwardRef()` quirks | `#private` fields undefined; a constructor-captured `this` is not the injected object; request-scoped dependency undefined | Placeholder injection used to break the cycle | Restructure; if unavoidable, avoid private fields and constructor-captured `this` | Behavior test passes on the injected instance |
| Barrel-file cycle | A module imports its own directory index, or two barrels reference each other | Convenience re-export | Import concrete files; remove the barrel for module/provider classes | Graph check shows no cycle through `index.ts` |
| Lifecycle order assumption | A resource closes before its consumer, or initializes after use | Relying on sibling module order | Use only the documented broad phase order; release resources in the owning module | Startup and SIGTERM logs show the intended sequence |
| Shutdown hook absent | Timers, consumers or connections survive SIGTERM | `enableShutdownHooks()` not called, or resource owned by a request-scoped class | Enable hooks; move ownership to a singleton provider; drain and close | SIGTERM during load exits cleanly |
| Common-module hub | Nearly every feature imports one utilities module | Unrelated helpers accumulated in a shared module | Split by capability or move helpers to their owners | Imports describe actual dependencies |
| Rewrite without compatibility | Downstream modules break after a boundary change | Public exports changed in one step | Stage the move; keep the token as an alias during migration; add tests | Old consumers pass while the new edge is enforced |

## Recovery sequence

1. **Freeze structural churn.** Stop adding modules or `forwardRef()` until the failing edge is understood.
2. **Reproduce minimally.** Build the smallest `TestingModule` that fails and record the exact provider chain.
3. **Identify ownership.** Decide which module owns the data and decision behind the provider.
4. **Apply one change.** Export, move, narrow the token, change the scope or remove the cycle.
5. **Prove construction and behavior.** Run the small graph test, the narrow integration test and the startup smoke.
6. **Check the blast radius.** Search for the token, the module import and the public export; list downstream consumers.
7. **Record.** Note the major, the removed edge, the scope inventory and the check that prevents recurrence.

## Stop conditions

Stop and report when:

- the installed major is unknown and the fix depends on scope or dynamic-module behavior;
- two modules both write the same data and ownership cannot be agreed;
- a request-scoped change would affect an unbounded subgraph or a shared connection;
- a public module export must change and downstream consumers are unknown;
- lifecycle work controls money, messaging or data retention and no drain/rollback exists;
- the only evidence is a unit test with mocks while the failure occurs at bootstrap or shutdown.

## Reporting a blocked result

State the failing provider chain, the ownership question, the safest temporary posture and the smallest next step. Example: "Blocked on ownership of the risk flag: `OrdersModule` reads user status while `UsersModule` reads order counts. Temporary posture: keep the current exports and add no `forwardRef()`. Next step: confirm whether the risk flag is an orders projection or a users decision."

## Sources

- NestJS documentation, "Modules" and "Circular dependency", living v12 documentation. https://docs.nestjs.com/modules and https://docs.nestjs.com/fundamentals/circular-dependency — accessed 2026-12-07.
- NestJS documentation, "Custom providers" and "Injection scopes", living v12 documentation. https://docs.nestjs.com/fundamentals/dependency-injection and https://docs.nestjs.com/fundamentals/provider-scopes — accessed 2026-12-07.
- NestJS documentation, "Dynamic modules" and "Lifecycle events", living v12 documentation. https://docs.nestjs.com/fundamentals/dynamic-modules and https://docs.nestjs.com/fundamentals/lifecycle-events — accessed 2026-12-07.
- NestJS documentation, "Testing", living v12 documentation. https://docs.nestjs.com/fundamentals/testing — accessed 2026-12-07.
