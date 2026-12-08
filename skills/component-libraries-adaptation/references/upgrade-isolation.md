# Upgrade isolation

## When to load this reference

Load when planning a library upgrade, writing wrapper contract tests, setting up a canary, or deciding whether to fork.

## Isolation layers

| Layer | What it absorbs | Test |
|---|---|---|
| Package range | Minor/patch churn within a supported range | Lockfile and peer check |
| Adapter mapping | Renamed props, changed defaults, new enum values | Contract tests |
| Token mapping | Theme key changes, new color scale | Visual and contrast checks |
| Composition policy | Slot and compound API changes | Wrapper stories and keyboard tests |
| Render boundary | Provider, portal, or SSR changes | Server render and hydration |
| Canary route | Behavior not covered by tests | Real interaction and metrics |

A wrapper that only forwards props absorbs nothing. The mapping is the isolation.

## Contract test checklist

For each public component:

- renders the expected role and accessible name;
- accepts the documented variants and rejects invalid combinations;
- forwards `id`, `name`, `aria-*`, `data-*`, and `className`;
- forwards or merges a ref when the underlying control needs it;
- supports controlled and uncontrolled modes if both are public;
- preserves keyboard behavior and focus return;
- renders deterministically on the server and hydrates without warnings;
- matches the visual baseline in each supported theme;
- fails loudly when a required compound part is missing.

Test the public contract, not the vendor's internal class names or DOM structure.

## Upgrade sequence

1. Read the vendor changelog and migration guide; list breaking changes that touch the adapter.
2. Confirm React, framework, and peer-range compatibility.
3. Upgrade the adapter and its types; keep feature code unchanged.
4. Run contract, keyboard, SSR, and visual tests.
5. Deploy a canary route or cohort.
6. Codemod or edit feature call sites for changed public props only.
7. Measure bundle and hydration cost.
8. Remove obsolete escape hatches and compatibility shims.
9. Update the supported range and the decision record.
10. Keep the previous version deployable until the canary is accepted.

If the upgrade requires changing public props, treat it as a project-level breaking change: deprecate, document, and provide a migration note. The vendor's major does not automatically justify a product major, but it often forces one.

## Version skew and duplicates

- Inspect the resolved dependency tree for two copies of the library or two React majors.
- Align peer ranges; do not suppress a peer warning without understanding it.
- A workspace package can hoist a second copy through its own lockfile. Test the built application, not only the package.
- Duplicate CSS-in-JS instances can create two style caches and inconsistent SSR output.

## Canary design

- One route or a small cohort with the riskiest components.
- Compare error rate, hydration warnings, interaction failures, and bundle size.
- Include a modal, a menu, a form control, and a data-heavy table if the product uses them.
- Keep the flag or route switch reversible without a redeploy.
- Define the acceptance criteria before the canary starts.

## Fork governance

Fork only when:

- a vendor bug blocks production and upstream has no accepted fix or timeline;
- the patch is small and isolated;
- an owner accepts security patching and re-basing;
- the patch set is recorded and tested;
- an exit or upstream-merge condition is written down.

Record the upstream commit, patch files, reason, owner, review date, and advisory watch. A fork without a patch log is an unmaintained dependency.

## Rollback

Keep the previous dependency version, adapter revision, and theme mapping. If the new version persists UI state in a new shape, document whether rollback can read it. Test rollback on the canary route, not only in theory.

## Sources

- Radix Primitives, *Introduction* — update shared packages together and avoid duplicated dependencies; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- React, *renderToString* — hydration and `useId` prefix; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- Chakra UI, *Next.js App* — provider and style-registry implications for upgrades; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- npm CLI v11.21.3, *package.json* — peer ranges, overrides and deduplication; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
