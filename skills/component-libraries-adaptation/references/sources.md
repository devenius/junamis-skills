# Sources and version record

## When to load this reference

Load when checking a library, React, SSR, or theming claim behind an adapter rule, or when recording the versions inspected for an adaptation review.

## Verification record

| Item | Value observed | How to observe |
|---|---|---|
| Library and version | `<name and version>` | Manifest and lockfile |
| Resolved copies | `<count>` | Package manager tree |
| React / React DOM | `<versions>` | Manifest |
| Framework | `<name and version>` | Manifest |
| Adapter location | `<path>` | Source |
| Public components | `<list>` | Adapter exports |
| Token source | `<path>` | Source |
| Provider location | `<path>` | Source |
| SSR mode | `<string/stream/RSC>` | Framework config |
| Escape hatches | `<count and owners>` | Register |
| Direct vendor imports | `<count>` | Code search |
| AT tested | `<browser + screen reader>` | Manual record |

## Version-dependent claims

- Radix `asChild` requires the child to spread props and forward a ref; older per-package versions may differ.
- Headless UI's docs header displayed v2.1 while npm reported 2.2.10 on 2026-12-08. Use the installed version's API.
- MUI v9 declares React 17, 18, and 19 plus Emotion 11 peers; theming keys and component props can change across majors.
- Chakra v3 requires React >=18 and Emotion >=11; the Next.js guide lists Node 20+ and Next.js 15/16. The v2 theming API is different.
- React 19 accepts `ref` as a prop for function components; React 18 and earlier commonly require `forwardRef`. Verify the installed major before changing ref code.
- CSS-in-JS server extraction and streaming behavior depend on the framework and library version.

## Limits

This record documents documentation and registry review, not execution. No package was installed, no adapter was built, and no SSR, hydration, bundle, keyboard, visual, or screen-reader test was run while authoring this skill. The project's checks and the handoff must state what was actually exercised.
## Sources

- Radix Primitives, *Composition* — `asChild` clones the child, which must spread props and forward a ref; accessibility remains the integrator's responsibility; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Radix Primitives, *Introduction* — unstyled, accessible, controlled/uncontrolled, incremental adoption; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Headless UI, *Dialog* — `open`/`onClose`, `DialogPanel`, `DialogTitle`, `Description`, `CloseButton`, portal, focus and inert behavior, `as`; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — styled Material Design library and theme customization; v9.6.0 docs accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — Provider, snippets, `optimizePackageImports`, Emotion registry, Turbopack note, Node 20+; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- React, *renderToString* — `hydrateRoot`, `identifierPrefix`, limited Suspense; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4, `@headlessui/react` 2.2.10, `@mui/material` 9.6.0, `@chakra-ui/react` 3.38.0, `react` 19.3.1 — all MIT at the checked versions.

