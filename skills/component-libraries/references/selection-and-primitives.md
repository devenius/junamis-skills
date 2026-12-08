# Selection and primitives

## When to load this reference

Load when comparing a headless primitive layer with a styled kit or copied components, or when evaluating whether a library's accessibility claim survives integration. Load before a new library is proposed.

## Posture comparison

| Criterion | Native + project CSS | Headless primitives | Styled kit | Copied source |
|---|---|---|---|---|
| Visual control | Full | Full | Theme-constrained | Full |
| Behavior ownership | You | Vendor | Vendor | You |
| Accessibility starting point | Platform semantics | Vendor roles/focus/keyboard | Vendor implementation | Depends on the copy |
| Upgrade model | Browser/platform | Package upgrades | Package upgrades plus theme migration | Manual sync |
| Time to first screen | Slow for complex widgets | Medium | Fast | Fast for the copied set |
| Lock-in | None | Low to medium | Medium to high | Low code-level, high maintenance |
| SSR complexity | Low | Depends on portals/IDs | Depends on CSS engine | Depends on the copy |

There is no universally correct posture. Choose against requirements, not fashion.

## Headless primitives

Radix Primitives describes itself as unstyled, accessible, open for customization, uncontrolled by default with controlled options, and incrementally adoptable. The `radix-ui` package is tree-shakeable, and individual `@radix-ui/react-*` packages are also published. Its `asChild` prop clones the child and passes behavior through, which requires the child to spread props and forward a ref.

Implications:

- You own every visual state, token mapping, and responsive behavior.
- You still own accessible names, descriptions, error text, and product-specific announcements.
- Composition through `asChild` is powerful but can silently drop semantics if the child is not a focusable, correct element.
- Installing separate primitives can duplicate shared dependencies; update the family together.

Headless UI describes its components as renderless and fully managed for accessibility and keyboard behavior. Its React dialog is controlled through `open` and `onClose`, renders in a portal, traps focus while open, and marks the rest of the application inert. That behavior still does not supply your title, description, or destructive-action copy.

## Styled kits

MUI is a styled React component library implementing Material Design, with theme-based customization. Chakra UI is a styled React component library with a provider and token system, and its Next.js guide documents a Provider composition, package-import optimization, an Emotion registry for streaming, and a Turbopack hydration workaround.

Implications:

- Faster to a coherent screen, but the design language and theme model are part of the dependency.
- Overrides can be deep; every override is a maintenance liability at the next major.
- CSS-in-JS or generated styles may need server extraction and a provider at the root.
- Bundle cost is usually higher than a per-primitive import, but measure rather than assume.

## Accessibility evaluation

| Question | Evidence |
|---|---|
| Does the widget follow the APG pattern for its role? | Keyboard table, focus behavior, ARIA state names |
| Is the accessible name supplied by the product? | Rendered accessibility tree, not props alone |
| Does focus return to the trigger? | Keyboard test through open and close |
| Is the background inert while a modal is open? | Tab cycle and screen-reader reading order |
| Are errors and status announced? | Live-region test with a real message |
| Does it work at zoom, RTL, and reduced motion? | Manual and visual checks |

A vendor's accessibility page is a claim about the vendor's component. Your composition is what users encounter.

## License and maintenance signals

- License of the library and its transitive dependencies; icons, fonts, and themes may differ.
- Release cadence and whether majors ship migration guides.
- Open security advisories and how quickly they are addressed.
- Bus factor, corporate sponsorship, and whether the project accepts outside fixes.
- Peer-range policy: a library that supports only the newest React major may force upgrades.
- Whether the package ships types, ESM, and a tree-shakeable entry.

Record the evidence date. "Actively maintained" without a date and a source is an opinion.

## Sources

- Radix Primitives, *Introduction* and *Composition*; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction, https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog*; accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview*; accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App*; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
