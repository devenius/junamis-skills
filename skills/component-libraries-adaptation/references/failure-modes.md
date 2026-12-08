# Adaptation failure modes

## When to load this reference

Load when the adapter leaks vendor details, theming is inconsistent, SSR or hydration fails, an upgrade breaks call sites, or a fork is drifting.

## Symptom table

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Feature imports the vendor package | No boundary or no enforcement | Add the lint rule, allowlist the adapter, migrate imports, report the count. |
| Vendor prop type in a public signature | Thin re-export or leaked type | Define project props, map inside, deprecate the vendor-shaped prop. |
| Wrapper drops a label or name | Props spread selectively | Forward the label path, inspect the accessibility tree, add a contract test. |
| Ref is null | Not forwarded or merged | Forward/merge the ref for the installed React major; test focus and measure. |
| Variant combinations contradict | Independent booleans | Replace with a discriminated union or closed variant/size set. |
| Two themes or two providers | Nested provider for one widget | Choose one root; scope the exception with a documented reason. |
| Dark mode flashes | Theme applied after hydration | Resolve before first paint; verify with cache disabled. |
| Focus ring invisible | Token override or reset removed it | Restore a visible `:focus-visible` style; measure contrast on every surface. |
| Portal loses theme or direction | Portal root outside the theme scope | Move the root or pass theme/direction explicitly; test font and focus. |
| Overlay behind content | Ad-hoc z-index | Define a role-based z-index scale; test real stacking contexts. |
| Hydration mismatch | Random IDs, time, locale, or browser API in render | Stable IDs, deterministic first render, effects for browser reads. |
| Styles missing on first paint | No server style extraction | Add the documented registry once at the root; test streaming. |
| Bundle grows after wrapping | Barrel import or extra dependency | Direct imports, smaller index, measure the route. |
| Major upgrade breaks many screens | Vendor props or DOM assumptions leaked | Upgrade adapter first, canary, codemod call sites, keep rollback. |
| Escape hatches everywhere | No register or review | Inventory, owner, removal condition, replace with variants or tokens. |
| Fork silently diverges | No patch log or advisory watch | Record patches, assign owner, set review date, plan re-base. |

## Triage order

1. Confirm the library version and whether duplicates are resolved.
2. Check the adapter boundary: which file imports the vendor?
3. Inspect the rendered DOM and accessibility tree.
4. Reproduce server HTML and hydrated output separately.
5. Check the provider, token mapping, and portal root.
6. Measure the route bundle before changing imports.
7. Read the vendor changelog after the local composition is understood.

## Recovery principles

- Restore the public contract before changing vendor internals.
- Prefer a supported vendor extension point over a CSS override.
- Prefer one provider and one token source over scoped exceptions.
- Prefer a deterministic render over a client-only workaround unless the interaction requires the client.
- Prefer a small typed adapter over a broad re-export.
- Prefer a canary and rollback over a big-bang upgrade.

## Reporting blocked work

State `blocked` when the installed version is unknown, no SSR environment exists, no visual baseline or assistive technology is available, the vendor has no supported extension point, or a fork needs an owner and security process. Never claim an upgrade, SSR test, bundle measurement, keyboard pass, or AT session that was not run.

## Sources

- Radix Primitives, *Composition* — props and refs required by `asChild`; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- React, *renderToString* — hydration and ID prefix; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- Chakra UI, *Next.js App* — provider, style registry, hydration note; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide* — keyboard and focus expectations; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
