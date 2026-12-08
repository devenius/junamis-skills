---
name: ui-ux-design-discovery
description: "Use when a product decision needs user evidence before design: gathering research inputs, building personas and jobs-to-be-done, recording constraints, inventorying content, reviewing competitors and patterns, and turning vague wishes into measurable design goals. Produces a discovery brief that later design and review can test against."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX design discovery

## Purpose and activation

Turn unknowns into an evidence-backed brief before committing to a design. Discovery produces: a problem statement, the users and their jobs, constraints, a content inventory, a competitor and pattern review, and design goals with baselines and targets. The output is a decision aid, not a slide deck of stock photos.

Activate when:

- nobody can say who the users are or what job the product serves;
- a redesign is requested but the current problems are anecdotal;
- success criteria are vague ("make it intuitive", "modernize it");
- a new market, locale, role or platform changes the audience;
- stakeholders disagree about scope or priority;
- existing research is stale, contradictory or missing.

## When not to use

- The users, job and goals are already established and the task is interaction, visual or responsive design: load `ui-ux-design-interaction`, `ui-ux-design-visual-design` or `ui-ux-design-responsive-design`.
- The question is how to implement or test markup: use `frontend` or `frontend-accessibility`.
- The task is a conformance audit of an existing interface: use `frontend-accessibility` or `ui-ux-design-design-review`.
- Market sizing, pricing or business strategy: outside this capability.
- A live incident: stabilize first.

## Project discovery

Before planning research, establish what already exists.

| Area | Evidence to collect |
|---|---|
| Product | What it does, business model, stage, primary value proposition. |
| Users | Known segments, roles, skill levels, locales, accessibility needs. |
| Existing research | Interviews, surveys, analytics, support tickets, sales calls, usability tests, prior personas. |
| Data | Funnels, retention, error logs, search queries, task-completion metrics. |
| Constraints | Timeline, budget, access to users, legal and privacy limits, regulated content. |
| Stakeholders | Who wants what, who decides, who will act on the findings. |
| Current design | Screens, flows, design system, component inventory. |
| Success measures | What the organization already tracks and what it wishes it could. |

Record gaps explicitly. "No analytics" is a finding, not a reason to invent numbers.

## Workflow

1. **State the decision.** What will this discovery change? A brief that decides nothing is waste.
2. **Inventory existing evidence.** Collect what is already known from the table above before generating new research.
3. **Choose research inputs.** Prefer existing behavioral data and past interviews; add new methods only for the biggest unknowns.
4. **Define participants.** Recruit across the primary job plus the extremes: novice, expert, low bandwidth, assistive technology, and any locale that changes meaning.
5. **Build personas and jobs.** Describe behavioral clusters and the jobs they hire the product for, grounded in evidence.
6. **Record constraints.** Technical, legal, content, organizational and accessibility constraints that bound any solution.
7. **Inventory content and tasks.** List the content, data and actions users need, with volume, ownership and quality.
8. **Review competitors and patterns.** Compare how comparable products solve the same job; note conventions to follow and gaps to exploit.
9. **Synthesize.** Cluster findings into needs, pain points, opportunities and open questions.
10. **Set measurable goals.** For each goal: metric, baseline, target, method and owner.
11. **Write the brief** and review it with the people who will act on it.
12. **Report.** State what was learned, what is still unknown and what decision the evidence supports.

### Decision points

- **Existing data or new research?** Exhaust existing evidence first; new studies are slower and costlier.
- **Generative or evaluative?** Discover needs before testing solutions; do not mix them in one session without a plan.
- **Persona or job?** Use a job when the need is situational; use a persona when the audience is segmented by behavior and context.
- **How many participants?** Enough to reach saturation for the question, not a fixed magic number; state the limitation.
- **Qualitative or quantitative?** Qualitative answers "why", quantitative answers "how many"; most decisions need both eventually.

## Research inputs

| Method | Answers | Cost | Watch out for |
|---|---|---|---|
| Existing interviews / support tickets | Why users struggle | Low | Bias toward loud users |
| Analytics / logs | Where and how often | Low–medium | Tells what, not why |
| Surveys | How widespread a belief is | Medium | Leading questions, low depth |
| Contextual interviews | How work actually happens | Medium | Small samples |
| Usability tests | Whether a design works | Medium | Tasks must be realistic |
| Diary studies | Behavior over time | High | Attrition |
| A/B or feature tests | Causal effect of a change | High | Needs traffic and ethics review |

Prefer observation over opinion. Triangulate at least two sources for any important claim.

## Personas and jobs

- A persona is a behavioral cluster: goals, context, pain points, constraints, and a representative quote. It is not a demographic costume.
- Jobs-to-be-done describes the progress a user wants in a situation: "When [situation], I want to [motivation], so I can [expected outcome]."
- Keep the set small: one primary plus two to four secondary personas is usually enough.
- Label every persona as evidence-based or hypothesis, and date it.
- Include accessibility needs and technology context as part of the persona, not an afterthought.

## Content inventory

- List every content type, screen and data field with volume, owner, freshness and quality.
- Identify duplicate, outdated and missing content.
- Note which content is user-generated, regulated, translated or dynamic.
- Check realistic lengths and worst-case data (long names, many items, zero items).
- Content is design material; a layout that only works with tidy demo data is not done.

## Competitor and pattern review

- Choose competitors by shared job, not by industry.
- For each, capture the flow, the information shown, the interaction pattern and the visual hierarchy.
- Separate convention (users expect it) from differentiation (where to stand out).
- Check the accessibility and responsive behavior you can observe, not just the marketing screenshot.
- Do not copy; extract the principle and adapt it to the project's constraints.

## Measurable design goals

Each goal should be a row:

| Goal | Metric | Baseline | Target | Method | Owner |
|---|---|---|---|---|---|
| Faster checkout | Median time to complete | Unknown | Reduce after test | Analytics + usability | PM |

If a baseline is unknown, make capturing it the first task rather than inventing a number. Distinguish outcome metrics (user success) from proxy metrics (clicks, page views).

## Correctness, security and operations

**Ethics and privacy**

- Obtain informed consent; explain purpose, storage and withdrawal.
- Minimize and de-identify personal data; do not record sensitive content without need.
- Compensate participants fairly and avoid coercion.
- Include people with disabilities and low-bandwidth users rather than assuming them.

**Correctness**

- Do not generalize from an unrepresentative sample without saying so.
- Separate observation, interpretation and recommendation.
- Reconcile conflicting signals instead of picking the convenient one.

**Operations**

- Store research artifacts with owners, dates and access rules.
- Keep raw evidence so findings can be re-checked.
- Retire stale personas and goals rather than silently reusing them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Persona theater | Replace invented traits with behavioral evidence, or label as hypothesis. |
| Leading questions | Rewrite neutrally; pilot the script; ask about past behavior. |
| Sample of convenience | Recruit the extremes; state the limitation explicitly. |
| Confirmation bias | Assign someone to argue the opposite; seek disconfirming evidence. |
| Research without a decision | Restate the decision the brief must support. |
| Unmeasurable goals | Add metric, baseline method and target, or mark baseline unknown. |
| Privacy leak | Stop, delete unsafe data, record what was exposed. |
| Stale evidence | Date everything; re-check before reuse. |

Report blocked work honestly: no access to users, no data, no consent, or a stakeholder decision that must come first.

## Verification and completion criteria

Complete when:

- the decision the discovery supports is written down;
- users and jobs are described from evidence, with hypotheses labeled;
- constraints and content inventory are recorded;
- competitor and pattern review is summarized into principles;
- every goal has a metric, baseline (or a plan to get one), target and method;
- open questions and limitations are listed;
- the brief has been reviewed by the people who will act on it.

Never claim research was conducted or a metric measured unless it was.

## Related first-party skills

Load only what the task needs.

- `ui-ux-design` — family framing and capability selection.
- `ui-ux-design-interaction`, `ui-ux-design-visual-design`, `ui-ux-design-responsive-design` — follow-on design once discovery is done.
- `ui-ux-design-design-review` — evaluate a design against the goals.
- `frontend` and `frontend-accessibility` — implementation and accessibility context.

## External recommendations

None. Official standards, the project's own research and first-party guidance are authoritative. Recommendations are optional, disabled by default and never bundled.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/ (checked 2026-12-08).
- Nielsen Norman Group, *Personas*: https://www.nngroup.com/articles/persona/ (checked 2026-12-08).
- Nielsen Norman Group, *User Journey Mapping*: https://www.nngroup.com/articles/user-journey-mapping/ (checked 2026-12-08).
- Christensen, Hall, Dillon and Duncan, "Know Your Customers' Jobs to Be Done", *Harvard Business Review*, September 2016: https://hbr.org/2016/09/know-your-customers-jobs-to-be-done (checked 2026-12-08).
- Rosenfeld, Morville and Arango, *Information Architecture: For the Web and Beyond*, 4th ed., O'Reilly, 2015 (ISBN 978-1-491-91168-6).
- ISO, *ISO 9241-210:2019 Human-centred design for interactive systems*: https://www.iso.org/standard/77520.html (checked 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Research inputs](references/research-inputs.md) | Choosing and running research methods, recruiting, consent and synthesis |
| [Personas and jobs](references/personas-and-jobs.md) | Building evidence-based personas and jobs-to-be-done |
| [Information architecture](references/information-architecture.md) | Organizing content, labeling, navigation and findability |
| [Measurable goals](references/measurable-goals.md) | Turning vague wishes into metrics with baselines and targets |
| [Sources](references/sources.md) | Checking the standard, book or article behind a method |
