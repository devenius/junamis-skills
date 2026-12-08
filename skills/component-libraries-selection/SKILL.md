---
name: component-libraries-selection
description: "Choose a component library from requirements rather than reputation: interaction inventory, accessibility target, design freedom, React and SSR constraints, bundle budget, license and maintenance evidence, composition model, and migration cost. Compares Radix, Headless UI, MUI, Chakra UI and similar libraries without declaring a universal winner. Use when starting a design system, replacing a library, or evaluating a proposal. Does not own the wrapper layer or a single component's contract."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: component-libraries
  category: web-frontend
  kind: capability
---

# Component library selection

Selection is a requirements problem with a reversibility cost. The output is not "the best library"; it is a documented decision that names the constraints, the evidence, the rejected options, and the cost of changing course.

## Purpose and activation

Activate when a library choice is open or being reconsidered:

- a new product or design system needs a component foundation;
- a team proposes replacing a styled kit with headless primitives, or the reverse;
- two libraries are being compared on features without agreed criteria;
- React, SSR, bundle, license, or accessibility constraints may eliminate an option;
- a migration is proposed and its real cost is unknown;
- a dependency review asks why a particular library is present.

Outcome: a requirement matrix with must-haves and weights, a shortlist with dated evidence, a proof-of-concept result for the riskiest interaction, a decision record, and a migration and exit estimate.

## When not to use

- Wrapping or theming an already chosen library belongs to `component-libraries-adaptation`.
- Designing one component's API, states, or keyboard model belongs to `frontend-components` or `react-components`.
- A WCAG audit or assistive-technology test belongs to `frontend-accessibility`; this skill evaluates vendor claims and requires evidence.
- Brand, token values, and visual language belong to `ui-ux-design` (planned).
- License interpretation, procurement, or legal approval is not decided here; collect the facts and route the decision.
- A single widget with no system-wide implication does not justify a library selection process.
- A broad frontend architecture change belongs to `frontend-architecture` or `component-libraries`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Installed stack | React and React DOM versions, framework and major, TypeScript, package manager, lockfile, workspace layout. |
| Interaction inventory | Every widget the product needs: dialog, menu, combobox, tabs, table, date picker, toast, navigation, data grid, rich text. Count variants and states. |
| Accessibility target | WCAG version and level, internal policy, supported browsers and assistive technology, known barriers. |
| Design freedom | Whether the product must look like Material, a brand system, or a bespoke design; how much override work is acceptable. |
| SSR model | Server rendering, streaming, RSC or client components, static export, hydration constraints, CSS extraction. |
| Bundle budget | Current route size, performance budget, mobile constraints, third-party script load. |
| Team | Available maintenance capacity, familiarity, review process, on-call ownership. |
| License and trust | Library license, transitive licenses, provenance, advisory history, install scripts, maintainer concentration. |
| Migration | Number of components and call sites, test coverage, design debt, acceptable coexistence period, deadline. |
| Support expectations | Required longevity, vendor support, release cadence tolerance, ability to patch or fork. |

If the interaction inventory is unknown, do not compare libraries. A library that lacks the product's hardest widget is not a candidate regardless of its popularity.

## Workflow

1. **Write requirements before names.** Separate must-haves (eliminating) from should-haves (scoring). Typical must-haves: the widget set, React range, SSR mode, license policy, accessibility target, bundle ceiling, and team capacity.
2. **Inventory interactions and states.** List each widget, its variants, and the states that matter: loading, empty, error, disabled, read-only, selected, destructive. A library that covers the happy path but not the hard state is not coverage.
3. **Build a longlist.** Include native elements plus project CSS, one headless layer, one styled kit, and copied components if source ownership is plausible. Include the incumbent. Exclude options that fail a must-have and record why.
4. **Collect evidence per candidate.** Use the official docs, the installed or released package metadata, the changelog, the accessibility documentation, and the issue tracker. Date every claim. Do not score from memory or a blog post.
5. **Evaluate accessibility as capability plus proof.** Check whether the widget follows the relevant WAI-ARIA Authoring Practices pattern, whether names and focus are product-owned, and whether the library documents known gaps. A vendor accessibility statement is not evidence for your composition.
6. **Evaluate license and maintenance.** Record the SPDX license, peer ranges, release cadence, major-version history, open security advisories, and who can fix a blocking bug. Distinguish "widely used" from "maintained for your use case".
7. **Evaluate bundle and SSR.** Measure a representative import in a spike, not the marketing page. Check tree-shaking, per-component entry points, CSS extraction, portal behavior, and hydration requirements.
8. **Evaluate composition and exit.** How does the library express variants, slots, and escape hatches? How many vendor types would reach product code? What would a swap require: wrappers, tests, design review, codemods?
9. **Run a proof of concept on the riskiest interaction.** Build the hardest widget with real content, keyboard use, SSR, and the project's tokens. The spike is the tie-breaker; a feature matrix is not.
10. **Score transparently.** Use a small weighted matrix for should-haves. Show raw evidence and sensitivity: if two options are within noise, choose the one with the cheaper exit or the stronger maintenance signal, and say so.
11. **Write the decision record.** Context, requirements, candidates, evidence, decision, rejected options, consequences, migration plan, review date. Link the spike and the measurements.
12. **Hand off to adaptation.** Do not stop at "use Radix" or "use MUI"; name the wrapper boundary, the first components, and the owner.

### Requirement matrix template

| Requirement | Type | Weight | Why it matters | How it is tested |
|---|---|---|---|---|
| Dialog, menu, combobox, table | Must | — | Core product flows | Spike each widget |
| WCAG 2.2 AA keyboard and focus | Must | — | Legal and user impact | Keyboard and AT pass |
| React 19 and current framework | Must | — | Installed stack | Peer range and build |
| SSR with stable hydration | Must | — | Rendering model | Server render and hydrate |
| Brand-specific visual language | Should | High | Product identity | Token and override spike |
| Bundle under budget | Must | — | Mobile performance | Measured route delta |
| Permissive license | Must | — | Distribution | SPDX and transitive review |
| Low migration cost | Should | Medium | Delivery risk | Call-site and test estimate |
| Active maintenance | Should | High | Longevity | Release and advisory record |

Weights are a communication tool, not precision. A must-have is a gate, never a high score that compensates for failure.

### Candidate notes (verify installed versions)

| Library | Model | Verified anchor | Selection consequence |
|---|---|---|---|
| Radix Primitives | Unstyled, accessible primitives; `asChild`; incremental adoption | `radix-ui` 1.8.4, MIT, 2026-12-08 | Maximum visual control; you own styles, tokens, and every composed accessible name. |
| Headless UI | Renderless components with managed keyboard/focus behavior | `@headlessui/react` 2.2.10, MIT, React 18/19 peers, 2026-12-08 | Similar control with a smaller component set; check the exact widgets you need. |
| MUI | Styled Material Design kit with theme customization | `@mui/material` 9.6.0, MIT, React 17-19 and Emotion peers, 2026-12-08 | Fast coherent UI; Material look and theme/override coupling are part of the cost. |
| Chakra UI | Styled kit with provider, tokens, and composition | `@chakra-ui/react` 3.38.0, MIT, React >=18 and Emotion peers, 2026-12-08 | Fast styling and theming; CSS-in-JS/SSR setup and major-version migration matter. |
| Native + project CSS | Platform semantics, own styles | No package | Smallest dependency surface; complex widgets require custom keyboard and focus work. |
| Copied components | Source in the repository | Depends on source | Full ownership; upstream fixes and security patches become manual. |

The table is orientation, not a ranking. A library version recorded here may be superseded; re-check the registry and the project's lockfile.

## Correctness, security and performance

**Correctness**

- Verify the library covers the product's actual states, not only the demo states.
- Check peer ranges against the installed React and framework, not the latest release.
- Confirm SSR behavior before committing: portal output, CSS extraction, stable IDs, and client-only requirements.
- Treat a missing widget as a build-or-buy decision, not a reason to add a second library.

**Security and licensing**

- Collect the SPDX license for the library and its transitive dependencies; icons, fonts, and theme assets may have separate terms.
- Review install scripts and provenance; a library is a supply-chain input.
- Check advisory history and the project's disclosure process. Record the date checked.
- Do not present a license summary as legal advice. Route ambiguous terms to the owner.

**Performance**

- Measure a representative route with the proposed imports; a per-component import can be cheap while a barrel is expensive.
- Include CSS and hydration cost, not only JavaScript parse size.
- Set a budget before the spike and record whether each candidate meets it.
- Do not compare bundle sizes from different builds, React versions, or compression settings.

**Maintainability and operations**

- Estimate the number of call sites, tests, visual snapshots, and design reviews a migration would touch.
- Identify who will own upgrades, security patches, and the wrapper layer.
- Prefer a library whose major-version policy and migration guides are legible.
- Record a review date; a selection decision ages.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Choosing by popularity | Return to the requirement matrix; gate on must-haves and run a spike. |
| Comparing features without states | Add loading, empty, error, disabled, and overflow to the spike. |
| Ignoring SSR until after adoption | Render and hydrate the spike; if it fails, re-evaluate before migration. |
| Treating a vendor a11y claim as proof | Test the composed widget with keyboard and AT; record the gap. |
| License checked only at the top level | Audit transitive licenses and assets; route ambiguity to legal. |
| Bundle estimate from a blog | Measure the project's route with the real imports. |
| Two libraries chosen "temporarily" | Name one owner per role; cap coexistence with a removal date. |
| Migration cost guessed | Count call sites, tests, and snapshots; spike one real screen. |
| Decision record missing | Write context, evidence, rejected options, consequences, and review date. |
| Stakeholders disagree after the build | Re-open the must-haves, not the scores; decide or escalate explicitly. |

Report blocked work explicitly: unknown interaction inventory, no SSR environment, no access to the issue tracker or advisory data, no legal reviewer for a license question, or no budget baseline.

## Verification and completion criteria

Use the project's commands and the spike repository; record exact results. These are patterns, not claims that they were run here:

```bash
pnpm list react react-dom
pnpm why <candidate-library>
pnpm build
pnpm exec tsc --noEmit
```

Add:

- a spike for the hardest widget with real content, keyboard operation, and the project's tokens;
- a server-render and hydration check for that widget;
- a measured route bundle delta per candidate;
- a license list including transitive dependencies;
- an accessibility check against the relevant APG pattern;
- a migration estimate with call-site count and test impact.

Complete when:

- must-haves are explicit and every candidate is gated against them;
- evidence is dated and linked to official documentation or measured output;
- the riskiest interaction has a working spike, or the gap is stated;
- license, maintenance, bundle, SSR, and migration cost each have a recorded finding;
- the decision record names the winner, the rejected options, the consequences, and the review date;
- the handoff names the wrapper boundary, first components, and owner for adaptation.

## Related first-party skills

Load only what the task needs; genuinely planned IDs are marked `(planned)`.

- `component-libraries` — family entry point and posture selection.
- `component-libraries-adaptation` — wrapper, tokens, theming, and upgrade isolation after selection.
- `frontend-components` and `react-components` — component contract and framework mechanics.
- `frontend-accessibility` — WCAG, APG patterns, keyboard, focus, and AT evidence.
- `react` and `react-rendering` — React version behavior, SSR, and hydration.
- `nextjs-rendering` — framework-specific server and client boundaries.
- `security-supply-chain` and `software-engineering-dependency-management` — license, provenance, advisories, and upgrade policy.
- `performance` and `react-performance` — bundle and render measurement method.
- `ui-ux-design` (planned) — design language and token values; use existing tokens until available.

## External recommendations

None. Official library documentation, package metadata, the WAI-ARIA Authoring Practices, and measured project evidence are authoritative. Recommendations are optional, disabled by default, and never bundled. If the project already uses an external selection or design-system skill, cite its exact ID and version, review it, and fall back to this skill.

## Sources

- Radix Primitives, *Introduction* — accessible, unstyled, incremental adoption, tree-shakeable `radix-ui`; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- Headless UI, *Dialog* — renderless behavior, controlled state, focus and portal; docs header v2.1, accessed 2026-12-08: https://headlessui.com/react/dialog
- MUI, *Material UI Overview* — styled Material Design library and customization; v9.6.0 docs accessed 2026-12-08: https://mui.com/material-ui/getting-started/
- Chakra UI, *Next.js App* — provider, token/theming setup, SSR registry; v3.38.0 docs accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- W3C WAI, *ARIA Authoring Practices Guide — Patterns*; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/patterns/
- React, *renderToString* — SSR and hydration constraints; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- npm registry metadata, 2026-12-08: `radix-ui` 1.8.4, `@headlessui/react` 2.2.10, `@mui/material` 9.6.0, `@chakra-ui/react` 3.38.0, `react` 19.3.1 — all MIT at the checked versions.

## Reference map

| File | Load when |
|---|---|
| [Selection criteria](references/selection-criteria.md) | Writing must-haves, weights, the interaction inventory, or the decision record |
| [Library comparison](references/library-comparison.md) | Comparing Radix, Headless UI, MUI, Chakra, native, and copied models on evidence |
| [Migration and exit](references/migration-and-exit.md) | Estimating migration cost, coexistence, rollout, or an exit path |
| [Failure modes](references/failure-modes.md) | The selection is stalled, contested, or based on weak evidence |
| [Sources](references/sources.md) | Checking a library version, license, or standards claim |
