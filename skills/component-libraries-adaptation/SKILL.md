---
name: component-libraries-adaptation
description: "Adapt a chosen component library behind project-owned components: a narrow wrapper boundary, semantic design tokens mapped to the library theme, provider and dark-mode setup, slots and compound composition, a governed escape-hatch policy, SSR-safe styling, and upgrade isolation through contract tests. Use when vendor imports leak into feature code, theming is inconsistent, overrides are unmaintainable, or a library major upgrade threatens every screen. Does not choose the library or design the brand."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: component-libraries
  category: web-frontend
  kind: capability
---

# Component library adaptation

Adaptation turns a vendor dependency into a project-owned interface. Product code should express intent (`<Dialog>`, `<Button tone="danger">`) and the adapter should own vendor props, theme keys, refs, and upgrade quirks.

## Purpose and activation

Activate when the library is already chosen and the integration is the problem:

- feature code imports vendor primitives directly and the boundary is eroding;
- design tokens exist but the library uses a parallel palette or spacing scale;
- dark mode, high contrast, RTL, or density is inconsistent across components;
- wrappers re-export every vendor prop, so an upgrade breaks call sites;
- slots, compound components, or `asChild`/`as` are used without a policy;
- a major upgrade is coming and there is no contract test or canary;
- a fork or copied component needs an owner and an exit path.

Outcome: a documented wrapper boundary, a semantic token-to-theme mapping, provider and SSR setup, an approved composition and escape-hatch list, contract tests for the public components, and an upgrade and rollback procedure.

## When not to use

- The library is not chosen yet; use `component-libraries-selection`.
- The question is whether to use headless primitives, a styled kit, or copied components; use `component-libraries`.
- A single component's prop contract, controlled state, or keyboard model is the subject; use `frontend-components` or `react-components`.
- A WCAG audit, contrast measurement, or screen-reader session is required; use `frontend-accessibility`.
- Brand values and visual language are undecided; use `ui-ux-design` (planned) and keep the existing tokens.
- The task is application architecture or route structure; use `frontend-architecture` or the framework skill.
- The task is a vendor bug with no workaround; that is an upstream issue or a fork decision with its own maintenance plan.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Library and version | Exact package, version, peer range, license, install model, resolved copies. |
| Import graph | Every direct vendor import, grouped by feature, wrapper, and test. Count call sites per primitive. |
| Wrapper layer | Existing files, exports, props, refs, types, tests, and ownership. |
| Tokens | Semantic token names, primitive palette, spacing, radius, typography, motion, focus ring, dark and high-contrast themes. |
| Theming | Provider location, theme object or config, CSS variables, CSS-in-JS engine, class strategy, SSR extraction. |
| Composition | Children, compound parts, slots, render props, `asChild`/`as`, vendor overrides in use. |
| Rendering | SSR method, streaming, client boundaries, portals, stable IDs, hydration behavior. |
| Tests | Contract, keyboard, visual regression, SSR, and accessibility coverage. |
| Upgrade history | Previous majors, breaking changes, codemods, escape hatches that failed. |
| Constraints | Migration deadline, design freeze, supported browsers, performance budget, team capacity. |

Read two or three wrappers and one feature that uses them. If the wrapper is a thin re-export, treat it as absent; the upgrade surface is the vendor API.

## Workflow

1. **Draw the boundary.** Decide which paths may import the vendor. A common shape is a single UI module that owns primitives, theme, and provider; features import only that module. Enforce the rule with lint, review, or a dependency-cruiser rule, and keep an explicit allowlist for the adapter itself.
2. **Inventory direct imports.** List each vendor import, its file, and the component role it serves. Group duplicates: three dialog wrappers, two button styles, one direct menu. The inventory is the migration backlog and the upgrade risk map.
3. **Design the public contract.** Project-owned prop names, variants, sizes, tones, and states. Do not expose vendor prop types in public signatures. Map at the boundary: `tone="danger"` to the vendor's color/role, `size="sm"` to the spacing token. Reject impossible combinations in types or at runtime.
4. **Map tokens to the theme.** Semantic tokens are the source of truth. Build one adapter that maps them to the vendor theme keys or CSS variables. Keep the primitive palette private. Verify foreground/background pairs, focus ring, disabled, error, and selected states in every theme.
5. **Set up one provider.** Place the theme/provider at the root, or at the boundary the framework requires. Make it SSR-safe: no `window`, `localStorage`, or `matchMedia` during the first render. Apply the persisted theme before hydration to avoid a flash. Do not create a second provider for one widget.
6. **Decide composition explicitly.** Prefer children and compound parts. Use slots or render props only when the caller controls a region. Treat `asChild`/`as` as a reviewed hatch: the child must spread props, forward a ref, and remain a semantically correct, focusable element. Document which parts support it.
7. **Govern escape hatches.** Create an allowlist for vendor overrides (`components`, `slots`, `sx`, `unstable_*`, direct CSS). Each entry needs a reason, an owner, and a removal condition. Replace recurring overrides with a wrapper variant or a token; if the vendor has no supported extension point, record the gap and consider an upstream issue before a fork.
8. **Isolate styling.** Use the library's theming surface, then project CSS in a documented layer order. Scope global resets. Verify portals still receive theme, direction, and font context. Define z-index by role (modal, popover, tooltip, toast) rather than per component.
9. **Make SSR deterministic.** Render the wrapper on the server and hydrate it. Check stable IDs, extracted CSS, portal behavior, and the closed state of overlays. If the library needs a style registry, add it once at the root and test streaming if used.
10. **Protect upgrades with contract tests.** Test the public props, rendered role and name, keyboard path, controlled/uncontrolled behavior, ref forwarding, and SSR output. Test the wrapper, not vendor internals. Run the next major in a canary route before a broad bump.
11. **Plan the exit.** Keep vendor-specific behavior in the adapter, not in features. Record which wrappers would need rewriting and which tokens are portable. A wrapper that hides no vendor detail is not isolation.
12. **Report evidence.** State the boundary rule, direct-import count before and after, token mapping, escape hatches, SSR result, contract-test coverage, and unverified themes or browsers.

### Wrapper contract

| Element | Rule | Failure if skipped |
|---|---|---|
| Props | Project-owned names and types | Vendor rename breaks every caller |
| Variants | Closed set mapped to tokens | Boolean explosion and inconsistent visuals |
| Refs | Forward or merge where needed | Focus and measurement break |
| Attributes | Forward `id`, `name`, `aria-*`, `data-*` deliberately | Labels, forms, and tests lose hooks |
| Children/slots | Document order, allowed content, fallback | Layout collapses when content is absent |
| States | Default, hover, focus, disabled, loading, invalid, empty | Missing state ships as a visual bug |
| Accessibility | Role, name path, keyboard model, focus return | Vendor behavior is assumed, not verified |
| Escape hatch | Named, owned, reviewed | Permanent fork by accident |

## Correctness, security and performance

**Correctness**

- One vendor copy and one provider. Duplicate versions create duplicate contexts and conflicting overlays.
- Do not copy a prop into local state and ignore later changes. Derive during render or make the component explicitly uncontrolled.
- Forward refs correctly for the installed React major. React 19 accepts `ref` as a prop; older majors commonly use `forwardRef`. A vendor that measures or focuses the child will break without a ref.
- Preserve native semantics. `asChild` on a link must still navigate; a button rendered as a heading is not a heading.
- Keep the wrapper's controlled/uncontrolled contract identical before and after an upgrade.

**Security**

- Do not pass untrusted content through `dangerouslySetInnerHTML` or a vendor HTML slot. Sanitize with an allowlist at the trust boundary or render structured content.
- Validate URL-valued props (`href`, `src`, `action`) against allowed schemes. A wrapper that spreads all props can forward `javascript:`.
- Do not spread arbitrary caller props onto a DOM node when they can override event handlers or styles unexpectedly.
- Keep tokens, theme files, stories, and tests free of secrets and real personal data.
- Treat a new vendor dependency or a fork as a supply-chain decision; review install scripts, provenance, and advisories.

**Performance and SSR**

- The adapter should not add a render pass or a context subscription per keystroke. Measure before optimizing.
- Import only the primitives used. A wrapper barrel can pull the whole library into a route.
- CSS-in-JS adds runtime and server extraction cost; static CSS adds build and specificity considerations. Measure the actual route.
- SSR must produce the same closed state and stable IDs as the client. Portals may render only after hydration; test the first paint and the opened state.

**Maintainability and operations**

- Keep the adapter small and typed. A wrapper per vendor part is fine; a wrapper per feature is not.
- Deprecate public props with a warning and a migration note. Do not remove them in a patch.
- Record the supported vendor range and the upgrade owner.
- Run a canary route for each major; keep the previous wrapper and dependency deployable.
- Review the escape-hatch list on a schedule; stale hatches are future breakage.

Version-dependent advice: ref conventions, provider APIs, theme keys, CSS extraction, and peer ranges differ by React and library major. The installed manifest and lockfile are authoritative.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Feature imports the vendor directly | Add the boundary check, move imports behind the wrapper, allowlist the adapter, migrate incrementally. |
| Wrapper is a thin re-export | Define project props, hide vendor types, map variants, add contract tests before the next upgrade. |
| Wrapper drops a label, name, or ref | Restore the attribute or ref merge; test the rendered accessibility tree and focus behavior. |
| Two providers or two themes | Choose one root provider; remove the nested one or scope it deliberately with a documented reason. |
| Token override breaks contrast | Replace raw palette with semantic pairs; measure contrast in every theme; restore the focus ring. |
| Escape hatches spread | Inventory, assign owners, replace with variants or tokens, schedule removal, block new ones in review. |
| Hydration mismatch | Use stable IDs, deterministic first render, the documented style registry, and client-only boundaries for browser-only behavior. |
| Overlay renders behind content | Fix the z-index scale and portal root; test with the app's real stacking contexts. |
| Upgrade breaks call sites | Upgrade the wrapper first, keep the old dependency deployable, codemod call sites, canary the riskiest screens. |
| Fork drifts from upstream | Record the patch set, watch advisories, set a review date, and plan re-base or replacement. |

Report blocked work explicitly: unknown installed version, no SSR environment, no visual regression baseline, no assistive technology, or a vendor limitation with no supported extension point.

## Verification and completion criteria

Use the project's commands and preserve output. These are patterns, not claims that they were run here:

```bash
pnpm list react react-dom <library>
pnpm exec tsc --noEmit
pnpm test -- <wrapper-pattern>
pnpm build
```

Add:

- a lint or dependency check that fails on a direct vendor import outside the adapter;
- contract tests for props, variants, refs, and rendered role/name;
- a keyboard and focus test for every interactive wrapper;
- an SSR render and hydration test for overlays and styled components;
- a visual regression check in each supported theme;
- a route-level bundle comparison before and after adoption or upgrade;
- a canary or dry run for the next library major.

Complete when:

- the boundary is documented and enforced, with an explicit adapter allowlist;
- product code uses project-owned props, and vendor types do not appear in public signatures;
- semantic tokens map to the vendor theme and pass contrast in every supported theme;
- one provider serves the app, is SSR-safe, and does not flash the wrong theme;
- composition and escape hatches have a policy, owner, and review condition;
- contract, keyboard, SSR, and visual checks pass, or gaps are stated;
- the supported vendor range, upgrade procedure, and rollback are recorded;
- the direct-import inventory before and after the change is reported.

## Related first-party skills

Load only what the task needs; genuinely planned IDs are marked `(planned)`.

- `component-libraries` — family posture and ownership model.
- `component-libraries-selection` — requirement-driven choice before adaptation.
- `frontend-components` — generic component contract, states, and composition.
- `react-components` — React props, refs, identity, and controlled/uncontrolled mechanics.
- `react-rendering` and `nextjs-rendering` — SSR, hydration, streaming, and client boundaries.
- `frontend-accessibility` — keyboard, focus, contrast, and AT verification.
- `typescript` and `typescript-contracts` — public prop types, discriminated unions, and ref typing.
- `testing-visual` and `testing` — visual regression and test strategy for wrappers.
- `security-supply-chain` — vendor dependency, fork, and provenance review.
- `ui-ux-design` (planned) — token values and visual language; use existing tokens until available.

## External recommendations

None. Official library documentation, the WAI-ARIA Authoring Practices, and the project's installed versions are authoritative. Recommendations are optional, disabled by default, and never bundled. If the project already uses an external design-system skill, cite its exact ID and version, review it, and fall back to this capability.

## Sources

- Radix Primitives, *Composition* — `asChild` clones the child; the child must spread props and forward a ref; accessibility remains the integrator's responsibility; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Radix Primitives, *Introduction* — unstyled primitives, controlled/uncontrolled behavior, incremental adoption; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Headless UI, *Dialog* — `open`/`onClose`, `DialogPanel`, `DialogTitle`, `CloseButton`, `as`, portal and focus behavior; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — theme-based customization and the styled component model; v9.6.0 docs accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — Provider composition, snippets, `optimizePackageImports`, Emotion registry, Turbopack hydration note; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- React, *renderToString* — `hydrateRoot`, `identifierPrefix`, and Suspense limits; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4, `@headlessui/react` 2.2.10, `@mui/material` 9.6.0, `@chakra-ui/react` 3.38.0, `react` 19.3.1.

## Reference map

| File | Load when |
|---|---|
| [Wrapper and tokens](references/wrapper-and-tokens.md) | Defining the adapter boundary, public props, token mapping, or provider setup |
| [Theming and slots](references/theming-and-slots.md) | Dark mode, contrast, portals, slots, compound composition, or escape-hatch policy |
| [Upgrade isolation](references/upgrade-isolation.md) | Planning a major upgrade, contract tests, canary, rollback, or fork governance |
| [Failure modes](references/failure-modes.md) | A wrapper leaks, theming breaks, SSR mismatches, or an upgrade stalls |
| [Sources](references/sources.md) | Checking the library or React version behind an adaptation rule |
