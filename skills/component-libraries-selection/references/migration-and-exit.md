# Migration and exit

## When to load this reference

Load when estimating the cost of replacing a library, planning coexistence, sequencing a migration, or documenting an exit path for a library that stays.

## Migration shapes

| Shape | Use when | Cost | Risk |
|---|---|---|---|
| In-place upgrade | Same library, new major, wrapper covers most usage | Low to medium | Wrapper and escape hatches break together |
| Behind-the-wrapper swap | Product imports project components only | Medium | Wrapper must cover every prop and behavior |
| Screen-by-screen replacement | The wrapper cannot hide the difference | High | Two systems coexist and drift |
| Big-bang rewrite | Almost never justified | Highest | No safe rollback |
| Stay and isolate | Exit cost exceeds value now | Low ongoing | Lock-in remains |

Prefer the smallest shape that achieves the goal. "Replace the library" is not a goal; "remove the second dialog implementation" or "get off an unmaintained major" is.

## Cost model

| Work item | Estimate method |
|---|---|
| Component roles | Count distinct roles and map old to new |
| Call sites | Search imports and JSX usage |
| Wrapper changes | Diff the public prop surface |
| Accessibility re-verification | Keyboard and AT cases per role |
| Visual review | Screens and themes affected |
| Tests | Unit, integration, visual, and SSR tests touching the roles |
| Coexistence | Time, bundle cost, and duplication while both exist |
| Rollback | Deployment and data-compatibility steps |
| Documentation | Migration note, deprecation warnings, support script |

Multiply by the team's actual throughput, not an optimistic sprint. A role that lacks tests is more expensive, not less.

## Coexistence rules

- Name one owner per component role. Two libraries may coexist only with an explicit mapping and a removal date.
- Do not nest modal systems. If the old and new dialogs can open each other, fix the boundary before migrating more screens.
- Keep tokens shared across both systems so the visual language does not split.
- Track bundle cost of carrying both, and set a date to remove the old dependency.
- Put new work on the target system; do not add features to the system being removed unless required for parity.
- Add a lint rule or review checklist that blocks new imports of the retiring library.

## Cutover and rollback

1. Ship the target behind a flag or route boundary.
2. Verify the riskiest roles first.
3. Compare keyboard, focus, and SSR behavior, not only screenshots.
4. Keep the old path deployable until the target passes the agreed checks.
5. Remove the old dependency only after the call-site count is zero and the bundle is measured.
6. Record the removal in the changelog and the decision record.

If persisted UI state (column layout, draft, theme preference) is stored in a library-specific shape, define whether the new system can read it. A migration that silently resets user preferences is a regression.

## Exit plan for a library that stays

Even when the decision is to keep a library, record:

- which project modules import it;
- which vendor-specific behaviors product code depends on;
- which tokens and components are portable;
- what a replacement would cost by role;
- what event would trigger reconsideration (license change, abandoned major, security response failure);
- the review date.

An exit plan is insurance, not a commitment to leave.

## Sources

- Radix Primitives, *Composition* — wrapper and `asChild` considerations during migration; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/guides/composition
- React, *renderToString* — SSR and hydration checks during cutover; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- W3C WAI, *ARIA Authoring Practices Guide* — behavior to re-verify per role; accessed 2026-12-08: https://www.w3.org/WAI/ARIA/apg/
- npm CLI v11.21.3, *package.json* — dependency removal and peer ranges; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
