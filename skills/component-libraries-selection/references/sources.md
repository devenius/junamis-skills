# Sources and version record

## When to load this reference

Load when checking a library version, license, peer range, SSR behavior, or accessibility claim used in a selection decision.

## Verification record

| Item | Value observed | How to observe |
|---|---|---|
| React / React DOM | `<versions>` | Manifest and lockfile |
| Framework | `<name and version>` | Manifest |
| Candidate libraries | `<name and version>` | Registry and lockfile |
| License | `<SPDX>` | Package metadata and LICENSE |
| Peer ranges | `<react range>` | Package metadata |
| SSR mode | `<string/stream/RSC>` | Framework config |
| Bundle baseline | `<route and size>` | Build output |
| Accessibility target | `<WCAG level>` | Policy |
| AT available | `<browser + screen reader>` | Test environment |
| Decision owner | `<name or role>` | Agreement |
| Evidence date | `<ISO date>` | Record |

## Version-dependent claims

- `@headlessui/react` 2.2.10 declares React 18 and 19 peers; the documentation site displayed v2.1 on the access date. Check the installed version's API.
- `@mui/material` 9.6.0 declares React 17, 18, and 19 plus Emotion 11 peers. Material Design 2 is the documented design language for this major.
- `@chakra-ui/react` 3.38.0 declares React >=18 and Emotion >=11 peers; the Next.js guide lists Node 20+ and Next.js 15/16.
- `radix-ui` 1.8.4 declares React 16.8 through 19 and is tree-shakeable; per-primitive packages version independently, so update them together.
- Accessibility support depends on the browser and assistive-technology combination, not only the library version.

## Limits

This record documents documentation and registry review, not execution. No package was installed, no spike was built, no bundle was measured, and no keyboard or screen-reader test was run while authoring this skill. The decision record must state which evidence was actually produced.
## Sources

- Radix Primitives, *Introduction* — unstyled, accessible, incremental adoption, tree-shakeable `radix-ui`; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Radix Primitives, *Composition* — `asChild`, child prop spreading, ref forwarding; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog* — renderless behavior, controlled `open`/`onClose`, portal, focus and inert background; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — styled Material Design library; v9.6.0 docs accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — Node 20+, React/Emotion setup, provider, streaming registry; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- React, *renderToString* — SSR and hydration limits; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4, `@headlessui/react` 2.2.10, `@mui/material` 9.6.0, `@chakra-ui/react` 3.38.0, `react` 19.3.1 — all MIT at the checked versions.

