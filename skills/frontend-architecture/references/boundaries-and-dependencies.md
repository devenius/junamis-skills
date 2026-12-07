# Boundaries and dependencies

## When to load this reference

Load when choosing a slicing model, writing a feature's public contract, deciding what may import what, promoting code into a shared folder, or adding an import-boundary check. Load before moving files: the graph, not the folder names, determines the boundary.

## Start from the real import graph

Folder names are a hypothesis. Trace the imports before agreeing to a structure.

| Evidence | How to collect it | Why |
|---|---|---|
| Route entry points | Framework route directory, router config, server entry | Shows where composition is allowed to happen |
| Actual import edges | `npx madge --circular --extensions ts,tsx src`, `npx depcruise src`, or the configured lint rule | Reveals cycles and deep cross-feature imports |
| Barrel files | `rg -n "export \* from" src` | A wildcard barrel hides edges and can defeat tree shaking |
| Path aliases | `tsconfig` `paths`, bundler aliases, package `exports` | An alias can make an illegal edge look local |
| Bundle entry | Build config, dynamic `import()` sites, framework output | Shows what actually ships on first load |
| Ownership | Code owners, review rules, recent change history | A boundary with no owner will not be maintained |

If a graph tool is unavailable, say the graph is unverified and give the exact command needed. A diagram drawn from memory is not evidence.

## Choose the slicing axis

| Model | Use when | Failure signal |
|---|---|---|
| Feature folders | Change is localized and one team owns the capability | Features importing each other's internals |
| Route-colocated | The route is the feature and the framework owns routing | Shared domain logic copied into several routes |
| Technical layers (`components/`, `hooks/`, `services/`) | The app is genuinely small or the framework mandates it | Every change touches four top-level folders |
| Workspace packages | Independent versioning, separate consumers, or hard enforcement is required | Package overhead with one consumer and no release cadence |

Hybrid is allowed. A route tree may compose features, and features may use layer folders internally. The dependency rule must still be explicit.

Decision rules:

- Choose the axis that matches where change happens, not the axis that looks tidy.
- Do not create a package until a real independent consumer or a hard ownership boundary exists.
- Record the reason in one paragraph. A future contributor must be able to tell whether the axis still holds.

## Define a module contract

Each feature exposes a small public surface and keeps everything else private.

| Contract field | Write it as | Example |
|---|---|---|
| Public entry | One path per feature | `features/checkout/index.ts` |
| Exposes | Components, hooks/composables, types, commands | `CheckoutPage`, `useCheckout`, `CheckoutError` |
| Hides | Internals that may change | Reducers, API adapters, styling internals |
| Owns | Data and state the feature is authoritative for | Cart draft, submission status |
| May import | Allowed lower layers | `shared/`, `ui/` |
| Must not import | Forbidden edges | Other features' internals, app routes |

A public entry may re-export a named list. Avoid `export *`, which turns every internal rename into a public API change and can pull unrelated modules into a bundle.

```ts
// features/checkout/index.ts — explicit public surface
export { CheckoutPage } from "./CheckoutPage";
export { useCheckout } from "./useCheckout";
export type { CheckoutError, CheckoutSummary } from "./types";
// Everything else in this folder is private.
```

## Set dependency direction

| Layer | May import | Must not import |
|---|---|---|
| App / routes | Features, shared, UI primitives | Feature internals |
| Features | Shared, UI primitives, their own internals | Other features' internals, app routes |
| Shared | UI primitives, framework-agnostic utilities | Features, routes, product copy |
| UI primitives | Framework runtime and tokens | Shared product logic, data fetching, feature names |

Rules that survive refactors:

1. Dependencies point toward stable, lower-level modules. A cycle is a defect even when the bundler tolerates it.
2. A feature imports another feature only through its public entry, and only when the app layer cannot own the composition.
3. Shared code never names a feature. A module that knows `checkout` is a feature module in the wrong folder.
4. Server-only modules sit behind an explicit server boundary and are enforced by the build, not by a `server-` prefix alone.
5. Every exception has an owner and a removal condition. An unowned exception is permanent.

## Handle cross-feature collaboration

| Situation | Preferred approach | Avoid |
|---|---|---|
| One feature renders another | App/route composes both | Feature importing the other's page |
| Two features need the same domain rule | Move the rule to a shared contract with two real consumers | Copying the rule and letting it drift |
| One feature must notify another | Explicit event/command interface at the app layer | Reaching into the other feature's store |
| Two features look similar but change separately | Duplicate the small piece | A generic abstraction with flags |

## Promote code to shared deliberately

Promotion test, all three must be true:

- at least two real consumers need the same contract now;
- the contract and its change cadence are the same;
- the code is domain-neutral or the domain concept is genuinely shared.

| Candidate | Shared? | Reason |
|---|---|---|
| Date formatter used by invoices and reports | Yes | Same contract, no product rule |
| `formatCheckoutTotal` | No | Names one feature; keep it in checkout |
| Generic dialog primitive | Yes, in UI primitives | Interaction only, no product data |
| Button that submits an order | No | Product behavior in a primitive |
| API client | Shared transport, feature-owned endpoints | Transport is neutral; endpoints are not |

## Enforce mechanically

A boundary that exists only in a document will decay. Add the cheapest check that fails on the real failure.

| Tool | Catches | Limitation |
|---|---|---|
| `no-restricted-imports` (ESLint) | Deep imports, forbidden packages, alias misuse | Per-file patterns become verbose |
| `dependency-cruiser` | Cycles, orphan modules, layer rules, cross-feature edges | Needs a maintained rule file |
| `madge --circular` | Cycles only | Does not express direction |
| Workspace package `exports` | Imports outside the public entry | Requires real packages |
| CI script over the graph | Project-specific rules | Must be kept fast and readable |

Example rule shape (adapt to the project's tool):

```js
// Forbid a feature from importing another feature's internals.
{
  target: "features/checkout",
  forbidden: [{ from: { path: "features/(?!checkout)" } }]
}
```

Enforcement is part of the change that introduces the boundary, not a later cleanup task. Re-run the graph check after any barrel or alias change.

## Migrate in slices

Use expand, move, contract:

1. **Expand.** Create the new public entry and make it delegate to the current implementation. Both paths work.
2. **Move one consumer.** Change one real import, run type-check, lint, tests and the graph check.
3. **Contract.** Remove the old path only after the consumer is verified and no other consumer remains.
4. **Repeat.** One consumer or one feature per slice. Do not combine the move with behavior changes.

Stop if a slice requires touching unrelated features. That is evidence the cut is wrong, not a reason to widen the change.

## Review checklist

- The graph was read, and the before/after edges are named.
- One slicing axis is stated with a reason.
- Every feature has one public entry and private internals.
- The allowed import direction is written and matches the code.
- Shared code has at least two real consumers and no feature names.
- A cycle check and a cross-boundary check run in CI.
- Exceptions have an owner and a removal condition.
- The migration is sliced and reversible.

## Sources

- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13. <https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries>
- Martin Fowler, *PresentationDomainDataLayering*, 26 August 2015. <https://martinfowler.com/bliki/PresentationDomainDataLayering.html>
- web.dev, *Rendering on the web*, last updated 2026-01-05. <https://web.dev/articles/rendering-on-the-web>
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. <https://html.spec.whatwg.org/>
