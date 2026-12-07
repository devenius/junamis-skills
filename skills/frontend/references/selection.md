# Frontend capability selection

## When to load this reference

Load when a frontend request is broad, when several concerns meet in one surface, when it is unclear which child capability owns the work, or when a named child is planned or unavailable. Do not load it to justify loading the whole family.

## Selection procedure

1. **Name the surface and outcome.** One route, flow or component; one observable result. "Settings saves profile and notification preferences without losing unsaved edits" is scoped. "Improve the frontend" is not.
2. **Extract questions, not nouns.** A page with a form, table and modal may still have one dominant question: state ownership, layout or component contract.
3. **Map each question to one owner.** Use the table below. A concern without an owner is a gap; two owners is a conflict to resolve before editing.
4. **Cap the set.** Three to five capabilities is typical for a page-level task. Every addition needs a reason.
5. **Check availability.** Ready children are `frontend-architecture`, `frontend-components`, `frontend-layout`, `frontend-accessibility`, `frontend-feedback`, `frontend-forms`, `frontend-state` and `frontend-data-fetching`. `frontend-navigation`, `frontend-internationalization`, `frontend-performance`, `frontend-testing`, `frontend-seo` and `frontend-security` remain planned; never present one as implemented.
6. **Sequence the work.** Structure, then layout, then component contracts, then behavior, then cross-cutting review. Accessibility is designed in, not appended.
7. **Deactivate once narrow.** If discovery resolves to one concern, stop using the family and load that child directly.

| Question | Rule |
|---|---|
| Family or child? | If one concern owns most of the work, skip the family. Stay only to sequence interacting concerns. |
| One child or several? | Add a child only when its concern changes an artifact you will edit or a check you will run. |
| Ready or planned? | A planned child cannot supply a procedure. Apply the family rule, name the gap, use the closest ready sibling or cross-domain skill. |
| Framework involved? | The framework skill owns API and convention adaptations; the frontend child owns the concern. |
| Review or build? | A review selects the same capabilities and adds evidence collection, not every child. |

## Capability map

| Capability | Select when the question is | Output |
|---|---|---|
| `frontend-architecture` | Where code lives, import direction, rendering ownership, server/client placement | Module map, dependency rules, migration slice |
| `frontend-components` | Reusable primitive, variants, composition API, controlled input contract | Component contract and implementation |
| `frontend-layout` | Grid, flex, containers, breakpoints, overflow, reflow, RTL layout | Responsive layout with viewport proof |
| `frontend-state` | Ownership, derivation, URL state, stores, cross-component sync | State model and ownership boundaries |
| `frontend-data-fetching` | Caching, cancellation, retries, races, invalidation, waterfalls | Fetching and invalidation policy |
| `frontend-forms` | Field structure, validation, errors, pending submission, multi-step flow | Form behavior and validation contract |
| `frontend-navigation` (planned) | Routes, breadcrumbs, deep links, guards, active state, route-change focus | Navigation model and route behavior |
| `frontend-feedback` | Skeletons, empty, error, offline, toasts, optimistic updates | State matrix and user-facing feedback |
| `frontend-accessibility` | Keyboard, focus, semantics, names, contrast, screen readers, WCAG | Findings, fixes and accessibility evidence |
| `frontend-internationalization` (planned) | Translation, plurals, locale formatting, RTL, language switching | Localized UI with locale tests |
| `frontend-performance` (planned) | Web Vitals, bundles, images, fonts, hydration, profiling | Measured budget and optimization |
| `frontend-testing` (planned) | User flows, browser compatibility, visual regression, test strategy | Risk-based UI test plan |
| `frontend-seo` (planned) | Metadata, canonical URLs, robots, sitemaps, structured data | Crawlable, shareable metadata |
| `frontend-security` (planned) | XSS, unsafe URLs, CSP, third-party scripts, client secret boundaries | Threat-aware browser boundary |

## Scoping a mixed task

1. **Draw the surface boundary.** Name the route or component tree, its entry point and what is outside it. "Checkout review step; payment provider integration excluded."
2. **Split by state before component.** Loading, empty, partial, error, success, disabled and offline often reveal the needed capabilities.
3. **Separate structural from local work.** A new feature folder or shared contract is architecture. A variant or grid fix inside it is not.
4. **Write the scope contract.** In scope, out of scope, deferred with owner. Share it before implementation.
5. **Assign one owner per concern.** "Layout: frontend-layout. Keyboard path: frontend-accessibility. Persistence: frontend-state."
6. **Choose the first vertical slice.** One consumer, one state path, one verification. Do not start with the shared abstraction.

### Planned-child fallback

| Planned concern | Family fallback | Related skill to name |
|---|---|---|
| Navigation | Semantic links, deep-link and back/forward behavior, focus after route change | Framework router docs; `frontend-accessibility` |
| Internationalization | Avoid fixed widths, test long text and RTL, use locale-aware formatting | `frontend-layout` |
| Performance | Measure the production build; use project budgets; do not invent thresholds | `performance`, `frontend-testing` (planned) |
| Testing | Risk-based manual matrix plus the project's existing commands | `testing` (planned), `software-engineering` |
| SEO | Server-rendered metadata, canonical URL, semantic headings | Framework metadata docs |
| Security | Server authorization, output escaping, URL allowlist, CSP as defense in depth | `security`, `frontend-accessibility` |

Record the gap: "`frontend-security` is planned; this review applied the family rules and did not perform a full threat model."

## Composition patterns

| Surface | Select | Leave out | Reason |
|---|---|---|---|
| Accessible responsive navigation | `frontend-layout`, `frontend-accessibility`, framework skill; navigation planned | State, data fetching, SEO | Layout, focus and semantics dominate; routes are framework-owned |
| Data table with filters and pagination | `frontend-components`, `frontend-layout`, `frontend-accessibility`, `frontend-state`, `frontend-data-fetching` | Architecture unless boundaries are wrong | Contract, overflow and keyboard behavior are the work |
| Checkout form | `frontend-components`, `frontend-accessibility`, `frontend-forms`, `frontend-feedback`; security planned | SEO, i18n unless localized | Validation, pending states and trust boundary dominate |
| Marketing landing page | `frontend-layout`, `frontend-accessibility`; performance and SEO planned | State, data fetching, forms | Content, responsiveness and metadata are the work |
| Rendering migration | `frontend-architecture`; security planned | Components, layout | Boundary and server/client placement are the decision |

## Worked examples

**"Build the account settings page."** Questions: module placement (architecture only if unresolved), section layout, control contracts, draft-state ownership, validation and pending states, keyboard path. Select `frontend-components`, `frontend-layout`, `frontend-accessibility`, `frontend-forms` and `frontend-feedback`. Do not load navigation or SEO because the page already has them.

**"Why does the UI break on mobile?"** Reproduce at the narrowest supported width and at 200% zoom first. If overflow, fixed widths or breakpoints are the cause, select `frontend-layout` and stop. Add accessibility only if content is clipped, focus is lost or reflow fails. Performance is irrelevant without a measurement.

**"Add a filterable table."** Select `frontend-components` for the table contract, `frontend-layout` for overflow and narrow-screen behavior, `frontend-accessibility` for headers, sort state and keyboard navigation. Add `frontend-state` for ownership and `frontend-data-fetching` for cache and request policy.

## Anti-patterns

- Loading all fourteen children because the page is "full-stack".
- Presenting a planned child's generic family advice as its procedure.
- Selecting performance without a measurement or requested budget.
- Selecting SEO for an authenticated surface crawlers cannot reach.
- Treating a framework skill as a substitute for the concern owner, or the reverse.
- Expanding a localized defect into an architecture change without an owner.

## Selection checklist

- [ ] Surface, outcome and exclusions are written.
- [ ] Each concern has exactly one owner.
- [ ] Every selected capability changes an artifact or a check.
- [ ] Ready and planned children are distinguished.
- [ ] Planned concerns have a fallback and a recorded gap.
- [ ] The first slice is vertical and verifiable; rejected children have a reason.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07.
- MDN, *Learn web development* and *JavaScript frameworks and libraries*, accessed 2026-12-07.
- web.dev, *Rendering on the web*, last updated 2026-01-05. Accessed 2026-12-07.
- Repository composition model, `docs/composition.md`, read 2026-12-07.
