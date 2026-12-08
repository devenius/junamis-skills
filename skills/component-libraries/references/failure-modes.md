# Component library failure modes

## When to load this reference

Load when two libraries coexist, a wrapper leaks vendor details, SSR produces mismatched markup, a theme override breaks accessibility, or an upgrade or exit is stalling.

## Symptom table

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Two dialogs open at once | Nested libraries each own a portal and focus trap | Choose one owner; compose inside it; remove the second dependency. |
| Focus escapes a modal | Library focus trap disabled or background not inert | Restore the library's modal behavior; remove custom focus code; test Tab and Shift+Tab. |
| Accessible name missing | Wrapper forgot the label/title association | Add a required name path; inspect the accessibility tree; test with AT. |
| `aria-hidden` on focused content | Manual overlay hiding instead of inert/portal behavior | Remove the attribute; use the library's modal primitive or native dialog. |
| Vendor types appear in feature code | Wrapper re-exports vendor props | Define project types; map at the boundary; deprecate vendor-shaped props. |
| Ref is null in the wrapper | Ref not forwarded or merged | Forward or merge the ref; test measurement and focus calls. |
| Theme works in light mode, fails in dark | Raw palette used instead of semantic tokens | Map semantic tokens; check contrast in every theme. |
| Focus ring disappears | Token override sets outline to none or low contrast | Restore a visible `:focus-visible` indicator; measure contrast. |
| Hydration mismatch | Random IDs, time, locale, or `window` access during render | Use stable IDs and deterministic first render; move browser reads to effects. |
| Styles missing from server HTML | CSS-in-JS not extracted | Add the documented server registry; verify view-source and first paint. |
| Flash of wrong theme | Theme read after hydration | Persist and apply before hydration; verify with cache disabled. |
| Two copies of the library | Version skew or duplicate workspace dependency | Deduplicate the resolved tree; align majors; remove overrides that split versions. |
| Bundle jumps after one import | Barrel import or non-tree-shaken entry | Use direct imports; measure per route; remove the barrel. |
| Major upgrade breaks many call sites | Vendor props or DOM assumptions leaked | Upgrade the wrapper first, codemod call sites, keep a canary, stage the rollout. |
| Escape hatch used everywhere | No policy or ownership | Inventory, require review and owner, replace with supported slots, schedule removal. |
| Exit requires a full rewrite | Product logic coupled to vendor types and behavior | Isolate the boundary further, migrate one role at a time, record the cost honestly. |

## Diagnosis order

1. Identify the library, version, and whether more than one copy is resolved.
2. Inspect the rendered DOM and accessibility tree, not only the source props.
3. Reproduce the server HTML and the hydrated result separately.
4. Check tokens, provider placement, and portal roots.
5. Measure the route bundle before changing imports.
6. Read the changelog only after the local composition is understood.

## Recovery principles

- Prefer removing a duplicate library over teaching two libraries to cooperate.
- Prefer the vendor's supported composition point over a CSS override.
- Prefer a deterministic render over a client-only workaround, unless the interaction truly requires the client.
- Prefer a small, typed wrapper over a broad re-export.
- Prefer a staged migration with a canary over a big-bang replacement.

## Reporting blocked work

State `blocked` when the installed version is unknown, no server-rendering environment exists, no assistive technology is available, the bundle baseline is missing, or a license question needs legal review. Do not claim an upgrade, SSR test, bundle measurement, or AT pass that was not run.

## Sources

- React, *renderToString* — hydration and `useId` prefix; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide* — keyboard and focus patterns; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
- Radix Primitives, *Composition* — `asChild`, props, refs; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Chakra UI, *Next.js App* — provider, streaming and hydration notes; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
