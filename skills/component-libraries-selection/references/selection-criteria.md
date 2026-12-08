# Selection criteria

## When to load this reference

Load when turning a vague library request into requirements, building the interaction inventory, weighting should-haves, or writing the decision record.

## Requirement worksheet

| Category | Question | Must or should | Evidence |
|---|---|---|---|
| Widgets | Which of dialog, menu, combobox, tabs, table, grid, date picker, toast, nav, editor are needed? | Must | Product inventory |
| States | Loading, empty, error, disabled, read-only, selected, overflow, RTL, long text | Must | State matrix |
| Accessibility | Which WCAG level, APG patterns, browsers, screen readers? | Must | Policy and support matrix |
| Stack | Which React, framework, TypeScript, package manager? | Must | Manifest and lockfile |
| Rendering | SSR, streaming, RSC, static export, client-only? | Must | Framework config |
| Design | Material, brand, bespoke; how much override is acceptable? | Should | Design owner |
| Bundle | Route budget and mobile constraints? | Must | Performance budget |
| License | Allowed SPDX set; asset licenses? | Must | Legal policy |
| Maintenance | Release cadence, advisories, bus factor, patch access? | Should | Dated evidence |
| Migration | Call sites, tests, snapshots, deadline, coexistence window? | Should | Code search |
| Team | Who owns upgrades and the wrapper? | Must | Staffing decision |
| Longevity | How long must the choice last? | Should | Product plan |

If a must-have is unknown, the selection is blocked; do not substitute a default.

## Interaction inventory

For each widget record:

- variants and sizes;
- controlled and uncontrolled use;
- keyboard model and focus behavior;
- async, loading, empty, error, and disabled states;
- composition needs (nested dialogs, menus in popovers, tables with selection);
- responsive and RTL behavior;
- accessibility pattern (APG link);
- current implementation and known defects.

A library is only a candidate if it covers every "must" widget with the required states, or if the missing piece has a credible build plan that does not add a second library.

## Weighting should-haves

Use a small number of criteria and a visible weight:

| Criterion | Weight | 0 | 1 | 2 |
|---|---|---|---|---|
| Visual control | High | Fixed look, hard to override | Themeable with effort | Tokens and slots cover the design |
| Migration cost | High | Rewrite most screens | Wrapper plus call-site edits | Drop-in behind the existing wrapper |
| Maintenance signal | High | Stale or single maintainer | Steady releases | Active, documented policy |
| Bundle efficiency | Medium | Large route cost | Acceptable | Measured and within budget |
| Team familiarity | Medium | None | Some | Strong |

Scores without evidence are opinions. Put the evidence link or measurement next to each score. If two candidates tie, prefer the cheaper exit or the stronger maintenance signal and say why.

## Proof-of-concept brief

The spike must include:

1. The hardest widget, not the easiest.
2. Real content length, translation expansion, and RTL.
3. Keyboard-only operation and focus return.
4. Server render and hydration in the project's actual mode.
5. The project's tokens and one dark or high-contrast theme.
6. A measured bundle delta for the route.
7. One deliberately awkward composition (for example, a dialog triggered from a menu).

Time-box the spike. If the library cannot pass the spike, no amount of feature-matrix scoring should rescue it.

## Decision record template

```text
Title: <library> for <product surface>
Date: <ISO date>; review by: <date>
Context: <stack, constraints, deadline>
Requirements: <must-haves and weights>
Candidates: <list, including incumbent and native>
Evidence: <links, spike results, measurements, license list>
Decision: <chosen posture and library>
Rejected: <candidate and reason>
Consequences: <wrapper, tokens, bundle, SSR, migration>
Migration: <phases, owner, rollback>
Open risks: <unverified areas>
```

## Sources

- W3C WAI, *ARIA Authoring Practices Guide* — pattern selection and keyboard models; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
- React, *renderToString* — SSR constraints to include in the spike; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- Radix Primitives, *Introduction* — headless posture and incremental adoption; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- npm CLI v11.21.3, *package.json* — peer ranges and dependency metadata; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
