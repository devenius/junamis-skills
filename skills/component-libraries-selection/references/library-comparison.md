# Library comparison

## When to load this reference

Load when comparing specific libraries on evidence. Keep the comparison tied to the project's requirement matrix; this file records documented characteristics, not a ranking.

## Model comparison

| Dimension | Radix Primitives | Headless UI | MUI | Chakra UI |
|---|---|---|---|---|
| Visual layer | Unstyled | Renderless | Styled Material Design | Styled, token-based system |
| Behavior | Accessible primitives; uncontrolled by default with controlled options | Managed keyboard/focus; controlled dialog state | Component implementation plus theme | Component implementation plus provider/theme |
| Composition | `asChild` clones child; child spreads props and forwards ref | `as`, render props where documented | Theme overrides, slots, component props | Provider, recipes/tokens, composition |
| Install model | `radix-ui` or per-primitive packages | `@headlessui/react` | `@mui/material` plus Emotion peers | `@chakra-ui/react` plus Emotion peer |
| Verified version | 1.8.4 | 2.2.10 | 9.6.0 | 3.38.0 |
| License | MIT | MIT | MIT | MIT |
| React peer (verified) | 16.8-19 | 18-19 | 17-19 | >=18 |
| Design fit | Fully bespoke | Fully bespoke | Material or heavily themed | Product theme on a ready system |

These are documented characteristics, not scores. A project that needs a data grid, date picker, or rich text editor must check that widget specifically; the base library may not include it.

## Accessibility evidence

| Evidence | What it proves | What it does not |
|---|---|---|
| Vendor docs describe ARIA and keyboard behavior | Intent and documented pattern | Your composed widget passes |
| APG pattern match | The expected roles and keys are known | Names, content, and focus return are correct |
| Automated scan | Some detectable violations | Keyboard operation or screen-reader output |
| Manual keyboard pass | Operability and focus order | Announcement quality |
| Screen-reader session | Real announcement behavior in one combination | All combinations |

Record the exact library version, browser, AT, and task. A vendor accessibility page is a starting point for the audit, not the audit.

## License and dependency review

1. Read the library's `license` field and LICENSE file.
2. List transitive dependencies and their licenses.
3. Check icons, fonts, illustrations, and theme assets separately.
4. Check install scripts and native binaries.
5. Check advisory history and the disclosure contact.
6. Record the date and the reviewer.

MIT at the top level does not automatically mean every bundled asset is MIT. Do not summarize a license as "safe" without the owner's policy.

## Maintenance signals

| Signal | Where to look | Why it matters |
|---|---|---|
| Release cadence | Registry, changelog | Stagnation or churn |
| Major-version policy | Migration guides | Upgrade cost |
| Open critical issues | Issue tracker | Blocking bugs |
| Security advisories | Advisory database, repo | Patch responsiveness |
| Maintainer concentration | Repository history | Bus factor |
| Corporate or foundation support | Project site | Longevity |
| Peer-range support | Package metadata | Compatibility with the installed stack |

Use dated observations. "Active" without a date is not evidence.

## Bundle and SSR comparison

- Build the same representative screen with each candidate in the same app and React version.
- Record JavaScript, CSS, and hydration cost separately.
- Check whether imports are per component or barrel-only.
- Check server style extraction and portal behavior.
- Check whether the library requires a provider at the root and whether it works in a server component boundary.
- Do not compare a production build of one candidate with a development build of another.

## Migration-cost estimate

| Cost | How to estimate |
|---|---|
| Call sites | Count imports and usages per component role |
| Tests | Count component, integration, and visual tests touching those roles |
| Design | Count screens needing visual review |
| Behavior | List keyboard/focus cases that must be re-verified |
| Coexistence | Define how long two systems may run and who guards the boundary |
| Rollback | Confirm the old dependency and wrapper remain deployable |

A migration that touches most screens is a program, not a dependency bump. Say so before the decision is made.

## Sources

- Radix Primitives, *Introduction* and *Composition*; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction, https://www.radix-ui.com/primitives/docs/guides/composition
- Headless UI, *Dialog*; accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview*; accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App*; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
- npm registry metadata, 2026-12-08, versions and licenses listed above.
