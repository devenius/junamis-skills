---
name: ui-ux-design-design-review
description: "Use when evaluating an existing or proposed interface: running heuristic and usability review, checking accessibility at the design level, judging consistency across surfaces, assessing content clarity, classifying findings by severity, and producing an evidence-based review that a team can act on."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX design review

## Purpose and activation

Evaluate an interface against usability heuristics, accessibility expectations, internal consistency and content clarity, then report findings ordered by user impact with evidence and a severity. A review is an argument backed by observation, not a list of personal preferences.

Activate when:

- a design or build needs evaluation before release;
- a team asks "is this usable / accessible / consistent?";
- a heuristic evaluation, expert review or design critique is requested;
- a redesign needs an acceptance check against earlier goals;
- a usability test produced findings that must be triaged.

## When not to use

- The task is to create or change the design: use `ui-ux-design-interaction`, `ui-ux-design-visual-design`, `ui-ux-design-responsive-design` or `ui-ux-design-design-system`.
- You need formal WCAG conformance testing, keyboard scripting or screen-reader evidence: use `frontend-accessibility`; this capability reviews accessibility at the design level and hands off for conformance.
- The question is research design or user evidence: use `ui-ux-design-discovery`.
- The question is implementation, testing strategy or security: use `frontend`, `testing` or `security`.
- A live incident: stabilize first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Target and context | User, job, environment, device, locale, assistive technology. |
| Standard | WCAG version and level, internal design principles, brand and content guidelines. |
| Design system | Tokens, component inventory, documented patterns and exceptions. |
| Baseline | Prior reviews, known defects, usability-test findings, support complaints. |
| Artifacts | What is reviewed: static comps, prototype, running build, and which states. |
| Scope | Screens, flows, states and roles in scope; exclusions. |
| Acceptance | Who acts on the review, what format they need, what decision it informs. |

Read the project's own principles first; a review that ignores them is noise.

## Workflow

1. **Fix scope and standard.** What is reviewed, in which states, against which criteria, for whom.
2. **Build context.** Learn the job and the flow before judging any screen.
3. **Walk the primary flow** as a real user, at the right device and input method, including error and empty states.
4. **Apply heuristics** systematically (see below) and note concrete evidence for each issue.
5. **Check accessibility at the design level**: structure, names, contrast, focus, keyboard, target size, motion, error identification.
6. **Check consistency**: within the screen, across screens, against the design system, and against platform convention.
7. **Check content clarity**: labels, instructions, errors, tone, reading level, translation.
8. **Check responsive and state coverage**: narrow width, zoom, long content, loading, error, offline.
9. **Consolidate duplicates** and classify severity.
10. **Report** with evidence, impact and recommendation, ordered by severity.
11. **Verify fixes** when asked, against the same evidence.

### Decision points

- **Expert review or usability test?** Expert review is fast and broad; a usability test proves real behavior. Use both for high-stakes work.
- **Is this a defect or a preference?** Tie every finding to a criterion, a user impact or an observed failure; otherwise label it as an opinion.
- **Design-level or conformance-level accessibility?** Design-level issues you can reason about; conformance evidence belongs to `frontend-accessibility`.
- **One reviewer or several?** Independent reviewers find more; reconcile in a calibration pass.

## Heuristics

Use Nielsen's ten as a baseline and add domain-specific ones as needed:

1. Visibility of system status.
2. Match between system and real world.
3. User control and freedom.
4. Consistency and standards.
5. Error prevention.
6. Recognition rather than recall.
7. Flexibility and efficiency of use.
8. Aesthetic and minimalist design.
9. Help users recognize, diagnose and recover from errors.
10. Help and documentation.

For each heuristic, ask a concrete question of the actual screen and record what you observed.

## Accessibility checks (design level)

- Semantic structure and heading order are planned.
- Every control has a visible label or accessible name.
- Focus order and focus visibility are defined.
- Text and non-text contrast meet the target.
- No meaning by color alone.
- Touch targets are large enough.
- Motion respects reduced-motion.
- Errors are identified in text and tied to fields.
- Content works at 320 CSS pixels and 200% text resize.
- Time limits, captchas and authentication have accessible alternatives.

These are design-level checks, not a conformance claim. Record what needs AT testing.

## Consistency

- Terminology: one concept, one word.
- Components: same pattern for the same job.
- Layout: consistent grid, spacing and alignment.
- Interaction: same gesture does the same thing.
- Visual: tokens used rather than one-offs.
- Platform: follows OS and browser conventions unless there is a reason.

Distinguish internal consistency (within the product) from external consistency (with the platform and the wider web).

## Content clarity

- Is the primary task obvious from the copy?
- Are labels specific and in the user's language?
- Do errors explain what happened and what to do?
- Is the reading level appropriate?
- Is the tone consistent?
- Does it survive translation and long content?

## Severity classification

| Severity | Definition | Response |
|---|---|---|
| Critical | Blocks a core task, causes data loss, or is a serious accessibility barrier for many users. | Fix before release. |
| High | Significant difficulty or frequent error on an important task. | Fix before release or explicitly accept risk. |
| Medium | Noticeable friction or inconsistency with a workaround. | Fix soon. |
| Low | Minor polish or edge-case weakness. | Backlog. |
| Positive | Something that works well and should be preserved. | Record it. |

Severity depends on frequency, impact and persistence, not on how much the reviewer dislikes it.

## Evidence-based findings

Each finding should contain:

- **ID and title.**
- **Location:** screen, state, element.
- **What happens:** observed behavior, with a screenshot or steps.
- **Who is affected:** user group, input method, assistive technology.
- **Criterion:** heuristic, WCAG criterion, design principle or consistency rule.
- **Impact:** why it matters to the user.
- **Severity.**
- **Recommendation:** specific, feasible, and a design-level alternative.
- **Evidence type:** automated, manual, expert inference, or user test.

Separate confirmed evidence from inference.

## Correctness, security and operations

- Do not claim a conformance level you did not test.
- Redact personal data from screenshots and recordings.
- Treat a review of a live system carefully: do not trigger destructive actions or real transactions.
- Record the version or commit reviewed so findings can be traced.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Preference dressed as a defect | Tie findings to a criterion and user impact. |
| Checklist without context | Learn the job and flow first. |
| Only the happy path reviewed | Walk empty, error, loading and edge states. |
| Accessibility claimed from visuals | Hand off to frontend-accessibility for conformance. |
| Severity inflation | Calibrate against frequency, impact, persistence. |
| Duplicate findings | Consolidate and cross-reference. |
| Unverifiable claim | Mark as inference or remove. |

Report blocked work: no running build, no AT available, missing states, inaccessible environment.

## Verification and completion criteria

Complete when:

- scope, standard and artifacts reviewed are recorded;
- each primary flow and its key states were walked;
- heuristics, accessibility, consistency and content were each addressed;
- every finding has evidence, impact, severity and a recommendation;
- confirmed evidence is separated from inference;
- positives are recorded, not only problems;
- the report states what was not reviewed and what needs AT or user testing.

A re-review verifies each fixed finding against the same evidence and checks for regressions.

## Related first-party skills

- `ui-ux-design` — family framing and capability selection.
- `ui-ux-design-discovery` — goals and user evidence to review against.
- `ui-ux-design-interaction`, `ui-ux-design-visual-design`, `ui-ux-design-responsive-design`, `ui-ux-design-design-system` — the design areas under review.
- `frontend-accessibility` — conformance, keyboard and AT evidence.
- `frontend` and `component-libraries` — implementation and component context.

## External recommendations

None. The review uses WCAG, the WAI-ARIA Authoring Practices, the project's design principles and the design system. Recommendations are optional, disabled by default and never bundled.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/ (checked 2026-12-08).
- W3C WAI, *How to Meet WCAG 2.2 (Quick Reference)*: https://www.w3.org/WAI/WCAG22/quickref/ (checked 2026-12-08).
- W3C WAI, *ARIA Authoring Practices Guide (APG)*: https://www.w3.org/WAI/ARIA/apg/ (checked 2026-12-08).
- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design*, 1994, last reviewed 30 January 2024: https://www.nngroup.com/articles/ten-usability-heuristics/ (checked 2026-12-08).
- Design Tokens Community Group, *Design Tokens Technical Reports 2025.10*, 28 October 2025: https://www.designtokens.org/TR/2025.10/ (checked 2026-12-08).
- Government Digital Service, *GOV.UK Design System*: https://design-system.service.gov.uk/ (checked 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Heuristics and usability](references/heuristics-and-usability.md) | Running a heuristic evaluation and judging usability findings |
| [Accessibility checks](references/accessibility-checks.md) | Design-level accessibility review and handoff to conformance testing |
| [Consistency and content](references/consistency-and-content.md) | Auditing terminology, patterns, visual consistency and copy clarity |
| [Severity and reporting](references/severity-and-reporting.md) | Classifying findings and writing an actionable review |
| [Sources](references/sources.md) | Checking the standard or guideline behind a finding |
