---
name: ui-ux-design
description: "Use when a product-interface problem is broad or the design concern is not yet identified: framing the design problem, mapping users and context, shaping information architecture, flows and states, or choosing the right UI/UX capability. Entry point to the six ui-ux-design capabilities; not a substitute for implementation, accessibility conformance, or component-library work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: domain
---

# UI/UX design

## Purpose and activation

Produce a product interface that is coherent, usable and accessible: the right information and actions for real users, in a structure they can follow, with every state and failure accounted for. This family frames the design problem, decides what to design first, selects the smallest useful set of child capabilities and cross-domain skills, and keeps decisions consistent across a product. It is an entry point, not a checklist to load wholesale.

Activate when:

- the request is broad ("redesign onboarding", "make this dashboard usable", "where do I start with this app?");
- several design concerns meet in one surface: information architecture, flows, states, interaction, visual hierarchy, responsive behavior and review;
- the design direction is unresolved before implementation begins;
- an existing product needs a UX assessment before a release, redesign or rebrand;
- you must decide which child capability owns the task;
- two capabilities give conflicting advice and someone has to sequence them.

Deactivate once the task resolves to one narrow concern; load that child directly.

## When not to use

- Markup, CSS and component implementation: use `frontend` or `html-css`.
- WCAG conformance auditing, keyboard testing or assistive-technology evidence: use `frontend-accessibility`; this family designs for accessibility but does not certify it.
- A component's prop contract, variants or library choice: use `component-libraries`, `component-libraries-selection` or `component-libraries-adaptation`.
- API contracts, data modeling, authorization or backend rendering: use the backend, database or security family.
- Native iOS, Android or desktop design: use the platform skill and its design guidance.
- Brand-asset production, marketing copy or legal review: outside this family.
- A live incident: stabilize and roll back first; return to design afterwards.

## Project discovery

Establish these before proposing a design, and record what is unknown instead of guessing.

| Area | Evidence to collect |
|---|---|
| Product and users | What the product does, who uses it, primary jobs, skill and context levels, locales. |
| Current interface | Screens, flows, navigation, states, and the parts users actually complain about. |
| Stack and constraints | Framework, component library, design tokens, rendering model, supported browsers and devices. |
| Existing research | Interviews, analytics, support tickets, usability tests, prior audits, personas, journey maps. |
| Design assets | Figma or equivalent files, token source, component inventory, style guide, icon set. |
| Accessibility target | WCAG version and level, known exceptions, AT support matrix. |
| Business constraints | Deadlines, regulated content, brand rules, decision-makers, engineering capacity. |
| Success measures | What changes if the design works: task success, time on task, error rate, support volume, conversion. |
| Acceptance | Who approves the design, in what format, against which criteria. |

Existing conventions beat generic advice unless they are unsafe; say so when overriding one.

## Workflow

1. **Frame the problem.** State in one or two sentences: the user, the job, the context, the intended outcome and the non-goals. A design that solves the wrong problem is wasted polish.
2. **Discover** the table above. Separate observed facts from assumptions and mark each assumption with how it will be tested.
3. **Map the current experience.** Draw the information architecture, the primary flows, and every state per screen: empty, loading, partial, error, success, disabled, offline.
4. **Define design goals.** Convert vague wishes into measurable goals with a baseline and a target, or state that the baseline is unknown and how it will be captured.
5. **Select capabilities** from the table below. Choose the minimum set; a settings form does not need a full design system merely because one exists.
6. **Choose the smallest coherent slice.** One flow or one screen family, end to end, including its states, beats ten half-designed screens.
7. **Design at the right fidelity.** Use sketches to settle structure, wireframes to settle IA and flow, high fidelity only once structure is agreed. Do not decorate an unresolved flow.
8. **Cover states and content.** Write real copy and realistic data lengths; design the empty, long, error and permission-denied cases, not only the happy path.
9. **Validate.** Run a design review, an accessibility pass and a usability check with representative users or a documented heuristic review.
10. **Hand off.** Provide states, edge cases, responsive behavior, interaction notes, tokens and acceptance criteria.
11. **Report.** Name the artifacts, evidence, remaining risk, unverified areas and whether the work is complete or blocked.

### Decision points

- **Family or capability?** If the owning concern is clear, skip this file and load the child.
- **Research first or design first?** If the core job or mental model is unknown, discovery comes first; if it is known, design and test.
- **New design or fix?** A localized defect gets a localized fix. A repeated pattern across surfaces is a design-system or architecture decision; name the owner before expanding scope.
- **One persona or many?** Design for the primary job; check the extremes (novice, expert, low bandwidth, assistive technology) rather than averaging them away.
- **Flow or screen?** Users experience flows. Optimize the sequence and its transitions before perfecting individual screens.

## Capability selection

All six children are ready. Select only the ones the task needs.

| Capability | Select when | Primary output |
|---|---|---|
| `ui-ux-design-discovery` | Users, jobs, constraints, content or success measures are unknown. | Research inputs, personas, jobs, IA, measurable goals. |
| `ui-ux-design-design-system` | Tokens, component variants, documentation or consistency across the product is the question. | Token model, component inventory, contribution rules. |
| `ui-ux-design-visual-design` | Typography, spacing, hierarchy, color or iconography is the question. | Visual language and hierarchy decisions. |
| `ui-ux-design-interaction` | Flows, micro-interactions, feedback, error prevention, keyboard, touch or motion is the question. | Interaction model, state machines, motion rules. |
| `ui-ux-design-responsive-design` | Adaptive layouts, density, breakpoints or cross-device behavior is the question. | Responsive strategy and breakpoint proof. |
| `ui-ux-design-design-review` | An existing design needs evaluation, or a new design needs acceptance. | Findings by severity with evidence. |

Do not load every child. If a child is unavailable, apply this family's framing rules and record the gap.

## Cross-domain selection

| Skill | Load when | Boundary |
|---|---|---|
| `frontend` | The design must be implemented or assessed in a real web stack. | Implementation and capability selection; this family owns the design intent. |
| `frontend-accessibility` | Conformance, keyboard, screen reader, contrast or focus is the question. | Accessibility evidence and conformance; this family designs inclusively but does not certify. |
| `component-libraries` | A library strategy, theming layer or second-library decision affects the design. | Library posture and wrapper boundary; this family owns tokens and intent. |
| `component-libraries-selection` | Choosing a component library for a new or changing UI layer. | Candidate comparison; this family supplies requirements. |
| `component-libraries-adaptation` | Wrapping a chosen library behind project components. | Theming and escape hatches; this family supplies token values. |

Add a cross-domain capability only when the task requires it. A navigation redesign does not need state management or deployment.

## Framing the design problem

A useful frame answers these before pixels:

- **Who** has the need, in what situation, with what knowledge and constraints?
- **What job** are they trying to finish, and what does success look like for them?
- **Where** does this happen in their larger journey, and what comes before and after?
- **What information** must be understood, and in what order?
- **What actions** are possible, and which is primary?
- **What can go wrong**, and how does the interface prevent or recover from it?
- **What must change** in the current experience, and what must not?

If you cannot answer these, run discovery rather than inventing a persona.

## States, content and edge cases

Design every state explicitly:

| State | Design question |
|---|---|
| Empty | What explains the absence, and what is the first action? |
| Loading | Is content structure preserved, or is there a skeleton? |
| Partial | What is usable now, and what is still pending? |
| Error | What failed, what is preserved, and how is it retried? |
| Success | How is the outcome confirmed without stealing focus? |
| Disabled | Why is it disabled, and how is the reason communicated? |
| Offline | What is cached, queued or blocked? |

Content is design material: use real labels, realistic lengths, long translations, and plain language.

## Correctness, security and operations

**Correctness**

- Model every asynchronous surface explicitly; a spinner with no error or empty path is incomplete.
- Preserve browser behavior: back, refresh, deep links, form resubmission and autofill.
- One source of truth per value; do not encode the same decision in two places.

**Accessibility (design-level)**

- Plan for semantic structure, visible focus, keyboard operation, sufficient contrast and reduced motion from the start.
- Do not convey meaning by color alone.
- Design at 320 CSS pixels and with 200% text resize in mind.
- Verify with `frontend-accessibility`; a design intent is not a conformance claim.

**Security and privacy**

- Do not put secrets, privileged actions or sensitive personal data where the UI implies they are safe.
- Hidden UI is not access control; design the permission and error states a real authorization model produces.
- Ask what data each screen reveals and to whom before adding it.

**Performance and perception**

- Design for fast first paint and honest progress; perceived speed is part of UX.
- Avoid heavy decorative motion and large media on critical paths.

**Internationalization**

- Allow text expansion, RTL, plural rules and locale formats; test the longest supported language.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Designing a solution before the problem is framed | Return to the frame; name the user, job and outcome, then re-evaluate. |
| Persona theater | Replace invented personas with evidence, or label them as hypotheses to test. |
| Happy-path-only screens | Enumerate states from the table and design each. |
| Loading every child | Produces conflicting advice; return to the selection table and justify each. |
| Decorative fidelity too early | Settle structure and flow at low fidelity first. |
| Accessibility deferred to the end | Retrofit is expensive; add `frontend-accessibility` before handoff. |
| Assumed stack | Read manifests and lockfiles; confirm in the running app. |
| Unverified completion claim | State exactly what was reviewed and what was not; mark `blocked` if evidence is missing. |

## Verification and completion criteria

Complete when:

- the problem frame names user, job, context, outcome and non-goals;
- the primary flow and its states are mapped and designed;
- design goals are measurable, or their missing baseline is stated;
- each selected child and cross-domain skill is justified;
- accessibility design considerations are documented and handed to `frontend-accessibility`;
- a design review has been run and findings are recorded by severity;
- the report lists artifacts, evidence, remaining risk and unverified areas.

Useful evidence: annotated flows, state matrices, before/after screens, a review log, usability-test notes, and a token or component diff. Never report a check as passed unless it was run.

## Related first-party skills

Load only what the task needs; none is mandatory.

- Children: `ui-ux-design-discovery`, `ui-ux-design-design-system`, `ui-ux-design-visual-design`, `ui-ux-design-interaction`, `ui-ux-design-responsive-design`, `ui-ux-design-design-review`.
- `frontend` — implementation and frontend capability selection once the design is settled.
- `frontend-accessibility` — conformance, keyboard, screen reader and contrast evidence.
- `component-libraries`, `component-libraries-selection`, `component-libraries-adaptation` — library strategy, choice and theming.

If a related skill is unavailable, apply the method here and record the missing guidance; do not invent it.

## External recommendations

- `vercel-design` — upstream `vercel-labs/agent-skills`, selector `web-design-guidelines`. Conditional: optional interface-review heuristics when the client already provides it; disabled by default and never bundled. First-party fallback: this family and `ui-ux-design-design-review`.
- `anthropic-ui` — upstream `anthropics/skills`, selectors `frontend-design` and `theme-factory`. Conditional: optional visual-direction and theming help; evaluate it against the project's design system before use. First-party fallback: `ui-ux-design-visual-design` and `ui-ux-design-design-system`.

Neither recommendation is bundled, and neither overrides project conventions.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/ (checked 2026-12-08).
- W3C WAI, *How to Meet WCAG 2.2 (Quick Reference)*: https://www.w3.org/WAI/WCAG22/quickref/ (checked 2026-12-08).
- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design*, Jakob Nielsen, 1994, last reviewed 30 January 2024: https://www.nngroup.com/articles/ten-usability-heuristics/ (checked 2026-12-08).
- ISO, *ISO 9241-210:2019 Human-centred design for interactive systems*: https://www.iso.org/standard/77520.html (checked 2026-12-08).
- Design Tokens Community Group, *Design Tokens Technical Reports 2025.10*, Final Community Group Report 28 October 2025: https://www.designtokens.org/TR/2025.10/ (checked 2026-12-08).
- Apple, *Human Interface Guidelines*: https://developer.apple.com/design/human-interface-guidelines (checked 2026-12-08).
- Google, *Material Design 3*: https://m3.material.io/ (checked 2026-12-08).
- Government Digital Service, *GOV.UK Design System*: https://design-system.service.gov.uk/ (checked 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Framing and states](references/framing.md) | Turning a vague request into a problem frame; enumerating flows, states and edge cases |
| [Capability selection](references/selection.md) | Choosing among the six children and the frontend, accessibility and component-library cross-domain skills |
| [Failure modes](references/failure-modes.md) | Diagnosing a stalled or incoherent design effort |
| [Sources](references/sources.md) | Checking the standard, book or article behind a recommendation |
