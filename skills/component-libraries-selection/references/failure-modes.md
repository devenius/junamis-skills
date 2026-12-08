# Selection failure modes

## When to load this reference

Load when a library decision is contested, stalled, based on weak evidence, or being reversed after adoption.

## Symptom table

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Debate circles without a decision | No must-haves or no owner | Write the gate criteria and name the decision-maker. |
| Choice based on a demo | Happy path only | Add hard states, SSR, and the project's tokens to the spike. |
| Two candidates "tie" | Criteria too vague | Separate must-haves from weights; prefer cheaper exit or stronger maintenance and record why. |
| Accessibility claim disputed | Vendor claim vs composed evidence | Run a keyboard and AT check on the spike; record the exact gap. |
| Bundle estimate challenged | Marketing or blog number | Measure the project's route with real imports and the same build settings. |
| SSR discovered late | Server rendering omitted from requirements | Add SSR to the gate; re-evaluate before migration. |
| License issue found after adoption | Only the top-level license checked | Audit transitive and asset licenses; route ambiguity to legal; plan replacement if blocked. |
| Maintenance risk ignored | Popularity used as a proxy | Check release, advisories, and bus factor with dates. |
| Migration estimate doubles | Call sites and tests undercounted | Recount by role; split the migration; add a coexistence budget. |
| Stakeholders reopen the choice | Decision record missing or consequences unstated | Publish context, evidence, rejected options, and review date. |
| Second library added for one widget | Missing widget treated as a selection failure | Build or wrap the widget; do not add a parallel system without a role owner. |
| Chosen library abandoned later | No review date or exit plan | Record triggers, isolate the boundary, and schedule a review. |

## Evidence-quality test

For each claim in the decision record, ask:

1. Is it about the installed version, or the latest?
2. Is it from official documentation, measured output, or a secondary summary?
3. Is the date recorded?
4. Does it test the composed widget or only the vendor component?
5. Would the conclusion change if the claim were false?

Claims that fail the test are assumptions. Mark them or remove them.

## Facilitation notes

- Ask each stakeholder to rank must-haves before seeing candidates.
- Separate "I prefer the look" from "the product requires this look".
- Put the migration cost in the same document as the feature comparison.
- If the decision is reversible at low cost, time-box it and move on.
- If it is expensive to reverse, require the spike and the exit plan.

## Blocked states

Report `blocked` when the interaction inventory, installed versions, SSR environment, performance budget, license policy, or decision owner is missing. Do not fabricate a recommendation to appear decisive.

## Sources

- W3C WAI, *ARIA Authoring Practices Guide* — evidence standard for widget behavior; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
- React, *renderToString* — SSR verification; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- Radix Primitives, *Introduction* — headless posture and adoption model; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- npm CLI v11.21.3, *package.json* — license, peer, and dependency metadata; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
