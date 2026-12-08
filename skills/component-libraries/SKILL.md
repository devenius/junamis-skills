---
name: component-libraries
description: "Choose and integrate a React or web component library without tying product logic to a vendor: headless primitives versus styled kits, accessible behavior, design tokens and theming, composition and escape hatches, SSR and bundle constraints, upgrade compatibility, and lock-in boundaries. Use for library strategy, a new design system layer, a second-library proposal, or a major upgrade. Does not own a single component's prop contract, a WCAG audit, or brand design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: component-libraries
  category: web-frontend
  kind: domain
---

# Component libraries

A component library is an implementation dependency, not a design system. This family keeps the product's component contract, tokens, and accessibility obligations owned by the project while using a vendor for behavior, styling, or both.

## Purpose and activation

Activate when the decision or problem crosses more than one component or affects the whole UI layer:

- choosing between headless primitives, a styled kit, copied components, or native elements;
- introducing Radix, Headless UI, MUI, Chakra UI, or another library into an existing app;
- deciding where the project's wrapper layer, tokens, and theme live;
- a second library is proposed or two libraries already coexist;
- a major library upgrade threatens component APIs, SSR, or bundle size;
- business logic, routing, or data access has started to depend on vendor types;
- an exit or migration path is needed before lock-in becomes expensive.

Outcome: a documented library posture, a project-owned component boundary, a token and theming strategy, an escape-hatch policy, an upgrade and exit plan, and evidence for accessibility, SSR, and bundle impact.

## When not to use

- Designing one component's props, states, slots, or controlled/uncontrolled behavior belongs to `frontend-components` or `react-components`.
- A WCAG audit, keyboard walkthrough, or assistive-technology evidence belongs to `frontend-accessibility`; this family verifies that the library does not erase those guarantees.
- Brand, visual language, and token values before a system exists belong to `ui-ux-design` (planned). Use the project's existing tokens in the meantime.
- Application module boundaries, routing, and data flow belong to `frontend-architecture`, `nextjs-architecture`, or the detected framework skill.
- Bundle measurement and render profiling belong to `react-performance`, `nextjs-performance`, or `performance`; this family decides what the result means for the library choice.
- License interpretation, procurement, or export control is a legal decision, not a component decision.
- A single copied button with no reuse does not need a library strategy.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework and runtime | React and React DOM versions, framework major (Next.js or other), server/client boundary model, TypeScript strictness. React 19.3.1 was current in the registry on 2026-12-08; discover the installed version. |
| Existing library | Package names, exact versions, license, peer ranges, install model (dependency, copied source, internal fork), direct-import count. |
| Styling | Tokens, CSS modules, Tailwind, CSS-in-JS, theme provider, dark and high-contrast modes, class-merging utility. |
| Accessibility | Target standard, current violations, keyboard patterns in use, component-library accessibility claims, AT support matrix. |
| SSR and rendering | Server rendering method, streaming, hydration, portals, `useId` usage, CSS extraction, RSC or client-only boundaries. |
| Bundle | Current budget, measured baseline, tree-shaking behavior, package-import optimization, duplicate versions. |
| Composition | Slots, compound components, `asChild`/`as`, render props, theming overrides, escape hatches already used. |
| Governance | Who owns the wrapper layer, release cadence, upgrade policy, deprecation window, review path for new library dependencies. |
| Constraints | Migration deadline, design freeze, supported browsers, offline or regulated environments, existing visual tests. |

Count the actual direct imports of the library before recommending a wrapper. A "single library" policy that is violated in twenty files is not a policy.

## Workflow

1. **Classify the decision.** A new library, a replacement, a wrapper layer, a theming change, an upgrade, or an exit plan. Each has a different reversibility cost; do not answer a strategy question with a component-level fix.
2. **Inventory what exists.** List libraries, versions, licenses, direct imports, copied components, tokens, and providers. Identify duplicate roles: two dialog systems, two date pickers, two theme providers.
3. **Write requirements before candidates.** Interaction inventory, accessibility target, design freedom, SSR model, bundle budget, React range, license constraints, team capacity, migration window, and support expectations. A candidate that wins on features but fails a must-have is not a candidate.
4. **Choose the posture.** Prefer native elements, then one headless primitive layer, then one styled system. Adding a second library for one widget is almost always more expensive than wrapping or composing the existing one.

   | Posture | Choose when | Cost |
   |---|---|---|
   | Native elements plus project CSS | The interaction exists in HTML and styling is the main need | Custom keyboard and focus work for complex widgets |
   | Headless primitives | You want accessible behavior and full visual control | You own every style, token mapping, and composition detail |
   | Styled kit | Speed and a coherent default look matter more than bespoke design | Overrides, theme coupling, larger surface, harder exit |
   | Copied components | You want source ownership and a small, auditable set | Upstream fixes are manual; divergence is permanent unless tracked |
   | Internal fork | A vendor bug blocks production and upstream is unresponsive | Maintenance burden, security patching, upgrade debt |

5. **Set the ownership boundary.** Product code imports project-owned components, not vendor parts. Define which vendor imports are allowed (for example, only inside `components/ui`), and enforce it with lint or review. Business logic, routing, and data fetching stay outside the boundary.
6. **Map tokens to the theme.** Semantic tokens (`background`, `foreground`, `muted`, `danger`, `ring`) are the contract; the library theme is an adapter. Do not let raw palette values or vendor color names leak into product code. Verify contrast in every theme.
7. **Design composition and escape hatches.** Prefer children, compound subcomponents, and documented render slots. Treat `asChild`, `as`, `components`, `slots`, and `unstable_*` overrides as reviewed escape hatches with a named owner, not as the default integration path.
8. **Validate accessibility at the boundary.** A library can supply roles, focus management, and keyboard behavior; it cannot supply a correct accessible name, meaningful content, or a product-specific error announcement. Verify the composed result with the WAI-ARIA Authoring Practices pattern for the widget, not the vendor's marketing claim.
9. **Check SSR and bundle before committing.** Render the composed component on the server, hydrate it, and inspect the HTML for stable IDs and extracted styles. Measure the bundle delta against the existing budget. CSS-in-JS libraries may need a server-side style registry; portal-based overlays may behave differently before hydration.
10. **Define the upgrade and exit plan.** Pin a supported range, read the changelog and migration guide, keep a canary route, and test the wrapper contract rather than vendor internals. Record what would trigger an exit and roughly what it would cost.
11. **Verify and report.** State the posture, the boundary, the tokens, the escape hatches, the measured bundle and SSR results, the accessibility evidence, and what was not tested.

### Child selection

| Need | Load | Why |
|---|---|---|
| Decide which library fits the requirements | `component-libraries-selection` | Requirement matrix, license, maintenance, bundle/SSR, migration cost |
| Wrap an already chosen library behind project components | `component-libraries-adaptation` | Tokens, theming, slots, escape hatches, upgrade isolation |
| Design one component's API or fix its behavior | `frontend-components` or `react-components` | Prop contract, states, controlled/uncontrolled, refs |
| Audit keyboard, focus, contrast, or screen-reader behavior | `frontend-accessibility` | WCAG and APG evidence |
| Set up Next.js SSR, streaming, or client boundaries | `nextjs-rendering` or `react-rendering` | Framework-specific rendering rules |

Do not load both children by default. The family is an entry point, not a bundle.

## Correctness, security and performance

**Correctness**

- One role, one library. A dialog from library A inside a popover from library B often produces two focus traps, two scroll locks, and conflicting `aria-hidden` handling.
- The wrapper must not drop `name`, `id`, `autoComplete`, `aria-*`, `data-*`, or refs that the underlying control needs. Test the composed DOM, not only the wrapper's props.
- Stable IDs are a server/client contract. React's `useId` produces matching IDs when the same tree is rendered and hydrated; `identifierPrefix` must match between `renderToString` and `hydrateRoot` when multiple roots share a page.
- Portals and overlays must be rendered where the framework expects; SSR output may not contain them until hydration. Do not assume the server HTML includes a dialog that only opens on the client.
- Controlled and uncontrolled modes come from the library; the wrapper must not silently convert one into the other.

**Accessibility**

- Verify names, roles, states, keyboard operation, focus return, and Escape behavior for every wrapped interactive component. A headless library is a starting point, not a conformance claim.
- Keep visible focus and reduced-motion behavior when applying themes. A token override can erase a focus ring or contrast.
- Do not put `aria-hidden` on focusable content or rely on a visual overlay to hide the background.
- Test at least one screen reader and browser combination from the project's support matrix; a scanner does not prove keyboard or reading order.

**Security**

- Treat the library and its transitive dependencies as supply-chain inputs: check license, provenance, install scripts, advisories, and ownership.
- Do not pass untrusted HTML through a vendor escape hatch or `dangerouslySetInnerHTML`. Sanitize at the trust boundary or render structured content.
- Validate URL-valued props at the wrapper boundary; a library that forwards `href` will happily forward `javascript:`.
- Keep tokens, themes, and examples free of secrets and real personal data.

**Performance**

- Measure the baseline before adding a library: route bundle, hydration cost, and startup. Then measure the delta.
- Prefer per-component imports or the package's documented tree-shaking entry; avoid a barrel that pulls the whole library into a route.
- Watch duplicate copies caused by version skew. Two React contexts or two copies of a stateful primitive can double behavior and bundle.
- CSS-in-JS has a runtime and SSR extraction cost; a static CSS approach has a different cost. Neither is universally faster.

**Maintainability and operations**

- Keep the wrapper layer small and typed. A wrapper that re-exposes every vendor prop is not an abstraction; a wrapper that hides needed behavior forces forks.
- Deprecate wrapper props with a warning and a migration note. Keep a contract test per public component.
- Track the vendor's release cadence and major-version policy. Record the supported range and the upgrade owner.
- Document the exit path: which project components would need rewriting, which tokens are portable, and which vendor-specific behaviors would be lost.
- Run the library's upgrade in a canary route before a broad rollout.

Version-dependent advice: package versions, peer ranges, React major behavior, SSR APIs, and styling engines differ. The registry versions recorded here are orientation only; the installed manifest and lockfile are authoritative.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Two libraries for the same role | Pick the existing owner, wrap the outlier, migrate call sites, remove the duplicate dependency. |
| Product code imports vendor internals directly | Add a lint boundary, move imports behind the wrapper, migrate incrementally, keep an allowlist for the wrapper. |
| Wrapper leaks vendor types into public props | Define project-owned prop types, map at the boundary, deprecate vendor-shaped props. |
| Library accessibility assumed but broken | Test the composed widget against the APG pattern, fix names/focus/keyboard, record AT evidence. |
| Hydration mismatch or style flash | Align server/client trees, use stable IDs, add the CSS registry, isolate client-only overlays. |
| Bundle grows after adoption | Measure per route, switch to direct imports, remove barrels, split routes, reconsider the posture. |
| Major upgrade breaks many components | Pin, read the migration guide, upgrade the wrapper first, keep a canary, codemod call sites. |
| Escape hatches spread everywhere | Inventory them, require an owner and review, replace with supported slots or tokens, schedule removal. |
| Copied components silently diverge | Track upstream revision, add a sync note, test local changes, or move to a maintained dependency. |
| Exit is impossible without a rewrite | Record the lock-in honestly, isolate the boundary further, and plan a staged migration rather than a big bang. |

Report blocked work explicitly: unknown installed version, no server-rendering environment, no assistive technology available, no bundle baseline, or a license question that requires legal review.

## Verification and completion criteria

Use the project's commands and record results. These are patterns, not claims that they were run here:

```bash
pnpm list react react-dom <library>
pnpm exec tsc --noEmit
pnpm test -- <component-pattern>
pnpm build
```

Add:

- an SSR render and hydration smoke test for each wrapped interactive component;
- a keyboard and focus pass, plus one screen-reader check where available;
- a route-level bundle comparison before and after adoption;
- a license and advisory review of the library and its transitive dependencies;
- a wrapper contract test that fails if a required prop, ref, or accessible name is dropped;
- an upgrade canary or a documented dry run against the next major.

Complete when:

- the posture and the single owner for each component role are documented;
- product code imports only project-owned components, enforced by a check;
- tokens are semantic, mapped to the library theme, and contrast-checked in every theme;
- composition and escape hatches have a policy and named owner;
- SSR output and hydration are verified, or the gap is stated;
- bundle impact is measured against a baseline;
- accessibility evidence covers keyboard, names, focus, and at least one AT combination;
- the supported version range, upgrade plan, and exit cost are recorded.

## Related first-party skills

Load only what the task needs; genuinely planned IDs are marked `(planned)`.

- `component-libraries-selection` — requirement-driven choice among Radix, Headless UI, MUI, Chakra, and similar.
- `component-libraries-adaptation` — wrapper layer, tokens, theming, slots, escape hatches, upgrade isolation.
- `frontend-components` — generic component contract, states, composition, and semantics.
- `react-components` — React prop, ref, identity, and boundary mechanics.
- `vue`, `angular`, `svelte` and `solidjs` (planned) — equivalent framework mechanics when the project is not React; record the gap until available.
- `react-rendering` and `nextjs-rendering` — SSR, hydration, streaming, and client boundaries.
- `frontend-accessibility` — WCAG, APG keyboard patterns, focus, and AT verification.
- `frontend-architecture` — where the wrapper layer sits and which module may import it.
- `react-performance` and `performance` — bundle and render measurement.
- `security-supply-chain` and `software-engineering-dependency-management` — dependency trust, license, and upgrade policy.
- `ui-ux-design` (planned) — token values, brand, and visual language; use existing tokens until it is available.

## External recommendations

None. Official library documentation, the WAI-ARIA Authoring Practices, and the project's installed versions are authoritative. Recommendations are optional, disabled by default, and never bundled. If the project already uses an external design-system skill, cite its exact ID and version, review it, and fall back to this family.

## Sources

- Radix Primitives, *Introduction* — accessible, unstyled, open, uncontrolled-by-default, `asChild`, incremental adoption, `radix-ui` package; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Radix Primitives, *Composition* — `asChild` clones the child, which must spread props and forward a ref; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog* — controlled `open`/`onClose`, `DialogPanel`, `DialogTitle`, `CloseButton`, portal, focus trap and inert background; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — styled Material Design component library, v9.6.0 docs, customization via theme; accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — Provider composition, snippets, bundle optimization, Emotion streaming registry, Node 20+; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- React, *renderToString* — limited Suspense, `hydrateRoot`, `identifierPrefix` matching `useId`; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4 (MIT), `@headlessui/react` 2.2.10 (MIT, React 18/19 peer), `@mui/material` 9.6.0 (MIT, React 17-19 and Emotion peers), `@chakra-ui/react` 3.38.0 (MIT, React >=18 peer), `react` 19.3.1.

## Reference map

| File | Load when |
|---|---|
| [Selection and primitives](references/selection-and-primitives.md) | Comparing headless, styled, copied, and native approaches; assessing accessibility claims |
| [Theming and composition](references/theming-and-composition.md) | Mapping tokens, choosing a provider, designing slots, or governing escape hatches |
| [Upgrades and SSR](references/upgrades-and-ssr.md) | Planning a major upgrade, measuring bundle impact, or diagnosing SSR and hydration |
| [Failure modes](references/failure-modes.md) | Two libraries, a leaky wrapper, a hydration mismatch, or an unplannable exit |
| [Sources](references/sources.md) | Checking the library or standard behind a claim |
