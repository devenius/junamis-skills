# Sources and version record

## When to load this reference

Load when checking a library, React, SSR, or accessibility claim, or when recording the versions inspected for a component-library decision.

## Verification record

| Item | Value observed | How to observe |
|---|---|---|
| React / React DOM | `<versions>` | Manifest and lockfile |
| Framework | `<Next.js or other and version>` | Manifest |
| Library | `<name and version>` | Manifest and lockfile |
| Library license | `<SPDX>` | Package metadata and LICENSE |
| Peer range | `<react range>` | Package metadata |
| Install model | `<dependency/copied/fork>` | Import graph |
| Provider location | `<file>` | Source |
| Token source | `<file or package>` | Source |
| SSR method | `<renderToString/stream/RSC>` | Framework config |
| Bundle baseline | `<route and size>` | Build output |
| AT tested | `<browser + screen reader>` | Manual record |
| Upgrade owner | `<name or role>` | Team agreement |

## Version-dependent claims

- Radix `asChild` behavior and ref forwarding are documented for the current primitives; older per-package versions may differ.
- Headless UI's documentation header read v2.1 while npm reported 2.2.10 on 2026-12-08. Treat the installed version as authoritative and check its API.
- MUI v9 documents Material Design 2 and lists React 17, 18, and 19 plus Emotion peers. React 17 support does not imply every component behaves identically to newer majors.
- Chakra v3 requires React >=18 and Emotion >=11; its Next.js guide targets Node 20+ and Next.js 15/16. Older Chakra majors have a different theming API.
- React `renderToString` does not wait for suspended content; streaming or prerender APIs are preferred when the environment supports them.
- Accessibility behavior depends on the composed markup and browser/AT combination, not on the library version alone.

## Limits

This record documents documentation and registry review, not execution. No install, build, SSR render, hydration test, bundle measurement, keyboard pass, or screen-reader session was run while authoring this skill. The project's own commands and evidence are required before claiming any of those.
## Sources

- Radix Primitives, *Introduction* — low-level, accessible, unstyled, incremental adoption, `radix-ui` and per-primitive packages; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Radix Primitives, *Composition* — `asChild`, child props spreading, ref forwarding; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog* — controlled `open`/`onClose`, `DialogPanel`, `DialogTitle`, `Description`, `CloseButton`, portal, focus trap, inert background, `as`; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — styled Material Design library, v9 docs; accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — Node 20+, Next.js 15/16, Provider, snippets, `optimizePackageImports`, Emotion registry, Turbopack note; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- React, *renderToString* — string rendering, limited Suspense, `hydrateRoot`, `identifierPrefix`; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide — Patterns* and *Practices*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4, `@radix-ui/react-dialog` 1.3.4, `@headlessui/react` 2.2.10, `@mui/material` 9.6.0, `@chakra-ui/react` 3.38.0, `react` 19.3.1 — all MIT at the checked versions.

