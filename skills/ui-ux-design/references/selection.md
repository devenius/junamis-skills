# Selecting capabilities and cross-domain skills

Load this when several UI/UX concerns meet in one request, when two children give conflicting advice, or when you must decide whether to involve frontend, accessibility or component-library skills.

## Selection procedure

1. **Name the owning concern.** Write one sentence describing the deliverable. If it contains two verbs ("research and redesign"), it is probably two capabilities.
2. **Check the family children first.** The six `ui-ux-design-*` capabilities cover the design process.
3. **Add cross-domain skills only for mechanics.** Implementation, conformance and library plumbing live outside this family.
4. **Stop at the minimum set.** Every added skill costs context and can introduce conflicting defaults.

## Child decision table

| Signal in the request | Load | Why |
|---|---|---|
| "Who are our users?", "we have no research", "what should we measure?" | `ui-ux-design-discovery` | Turns unknowns into evidence and goals. |
| "Our buttons/colors/spacing are inconsistent", "we need tokens" | `ui-ux-design-design-system` | Owns tokens, variants, documentation and consistency. |
| "The hierarchy is flat", "type and color feel off" | `ui-ux-design-visual-design` | Owns typography, spacing, hierarchy, color, iconography. |
| "This flow is confusing", "the error handling is bad", "it needs a better transition" | `ui-ux-design-interaction` | Owns flows, feedback, error prevention, keyboard, touch, motion. |
| "It breaks on mobile", "we need responsive density" | `ui-ux-design-responsive-design` | Owns adaptive layouts, density, breakpoints. |
| "Review this before release", "is this usable/accessible/consistent?" | `ui-ux-design-design-review` | Owns heuristic, accessibility, consistency and acceptance review. |

If two children both apply, sequence them: discovery before design, design before review. Do not merge their outputs into one undifferentiated list.

## Cross-domain decision table

| Signal | Load | Boundary |
|---|---|---|
| The design must be built or validated in a real web app | `frontend` | Implementation and frontend capability selection. |
| WCAG, keyboard, screen reader, contrast, focus | `frontend-accessibility` | Conformance and AT evidence; the family designs inclusively but does not certify. |
| Library strategy, theming layer, second library, upgrade | `component-libraries` | Posture and wrapper boundary. |
| Choosing a library | `component-libraries-selection` | Requirement-driven comparison. |
| Wrapping a chosen library | `component-libraries-adaptation` | Tokens, theming, slots, escape hatches. |

A navigation redesign needs `frontend-navigation` and `frontend-accessibility`, not a state manager or a deployment skill.

## Conflicts between skills

- **Accessibility versus visual intent:** accessibility wins; adjust the visual treatment, not the requirement.
- **Design intent versus library defaults:** the design system's semantic tokens win; the library theme is an adapter.
- **Family framing versus child specificity:** the child owns its narrow concern; the family only sequences and reconciles.
- **Project convention versus generic advice:** convention wins unless it is unsafe, and then record the reason for overriding it.

## Unavailable child

If a child is not ready or not shipped, apply the family's framing rules, state the gap explicitly, and do not present the missing guidance as implemented. Prefer the smallest adjacent ready skill over inventing a process.

## Anti-patterns

- Loading all six children "to be safe".
- Treating a `related` link as a transitive dependency.
- Using a component-library skill to settle a visual-language question.
- Using an accessibility audit as the only design review.
- Choosing a capability because its name matches a keyword rather than the actual deliverable.
