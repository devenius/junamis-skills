---
name: frontend
description: "Use when a web interface task is broad or the frontend stack is not yet fixed: building or reviewing an accessible, responsive, maintainable UI, choosing the right frontend capability, or coordinating rendering, layout, components and accessibility across a page or feature. Entry point to the fourteen frontend capabilities; not a substitute for a framework, design or testing skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: domain
---

# Frontend

## Purpose and activation

Produce a web interface that works for real users: semantic and keyboard-operable, responsive from small screens through zoom and reflow, explicit about loading and failure, secure at the browser boundary, and maintainable in the project's own stack. This family frames the task, selects the smallest set of frontend capabilities, and keeps cross-cutting rules consistent. It is an entry point, not a checklist to load wholesale.

Activate when:

- the request is broad ("build the settings page", "review this dashboard", "why does the UI break on mobile?");
- several concerns meet in one surface: layout, components, state, data, forms, feedback and accessibility;
- the framework or component library is known but the owning capability is not;
- an existing interface needs an assessment before a release, redesign or framework upgrade;
- a task names a framework but no specific frontend concern.

Deactivate once the task resolves to one narrow concern; load that capability directly.

## When not to use

- Markup and CSS fundamentals with no application structure: use `html-css`.
- Product flows, information architecture, visual language or design-system decisions: use `ui-ux-design` (planned).
- Framework-specific APIs and conventions: load `react` alongside the relevant capability; `vue`, `angular`, `svelte` and `solidjs` are planned.
- Backend rendering infrastructure, API contracts or database work: use the backend, API or database family.
- Native iOS, Android or desktop UI: use the platform skill.
- Test strategy, load testing or security assessment as the primary question: use `testing` (planned), `testing-load` (planned) or `security`.
- A live production incident: stabilize and roll back first; return to interface design afterwards.

## Project discovery

Establish these before proposing changes, and record what is unknown instead of guessing.

| Area | Evidence to collect |
|---|---|
| Stack and versions | Framework and major version, language, package manager, build tool, UI library, CSS strategy. Read manifests and lockfiles. |
| Rendering model | Client-rendered, server-rendered, static, streaming, islands or hybrid. Which routes use which model. |
| Routing and entry points | Router and version, route tree, layouts, error and loading boundaries, deep-link behavior. |
| State and data | Local, shared, URL and server state; data client and cache; revalidation and cancellation behavior. |
| Design system | Tokens, theme, breakpoints, spacing, typography, icon set, component primitives and their ownership. |
| Accessibility baseline | Target standard and level, known exceptions, supported browsers and assistive technology, existing audits. |
| Browser and device support | Support matrix, minimum viewport, zoom and reflow requirement, RTL locales, offline behavior. |
| Quality gates | Build, type-check, lint, unit, component, end-to-end, visual and accessibility commands that actually exist. |
| Constraints | Performance budget, CSP, third-party scripts, regulated data, release freeze, ownership. |
| Acceptance | Observable behavior for the requested surface, at which viewports, locales, roles and states. |

Also read the project's conventions. Existing patterns beat generic advice unless they are unsafe; say so when overriding one.

## Workflow

1. **State the surface and outcome.** One or two sentences: which page, flow or component changes, for whom, and how success is observed.
2. **Discover** the table above. Separate observed facts from assumptions.
3. **Map the surface.** Name its route, data dependencies, states (loading, empty, error, success, disabled, offline), interactive controls, and responsive regions.
4. **Select capabilities** from the table below. Choose the minimum set; a settings form does not need navigation or SEO guidance merely because they exist.
5. **Capture a baseline.** Reproduce the current behavior at the smallest and largest target widths, with keyboard only, and in each async state. Record console errors, layout overflow and accessibility failures before editing.
6. **Implement in one coherent slice.** Start from semantic structure, then layout, then component contracts, then behavior and feedback. Keep unrelated refactors out.
7. **Verify across the matrix.** Use the project's real commands plus manual keyboard, viewport and state checks. Do not infer a pass from a successful build.
8. **Report.** Name changed artifacts, evidence, remaining risk, unverified areas and whether the work is complete or blocked.

### Decision points

- **Family or capability?** If the owning concern is clear, skip this file and load the capability. If two or more capabilities genuinely interact, stay here to sequence them.
- **Fix or redesign?** A localized defect gets a localized fix. A repeated pattern across several surfaces is an architecture or design-system decision; name the owner before expanding scope.
- **Native element or custom widget?** Prefer the native element. Custom behavior needs a keyboard model, focus management and an accessibility test, not just ARIA attributes.
- **Client or server?** Put data access and secrets on the server; put interaction and browser-only APIs on the client. Confirm the framework's boundary rules for the installed version.
- **One viewport or a matrix?** Any layout change is verified at the narrowest supported width, at 200% text resize and at 400% zoom; a component used in several contexts also needs container-level checks.

## Capability selection

| Capability | Select when | Primary output |
|---|---|---|
| `frontend-architecture` | Boundaries, feature folders, rendering mode, dependency direction or shared-code policy is the question. | Module map, dependency rules, rendering decision. |
| `frontend-components` | Reusable primitives, variants, composition APIs or controlled inputs are the question. | Component contract and implementation. |
| `frontend-layout` | Grid, flex, containers, breakpoints, overflow, reflow or RTL layout is the question. | Responsive layout with a viewport proof. |
| `frontend-state` | State ownership, derivation, URL state, stores or cross-component synchronization is the question. | State model and ownership boundaries. |
| `frontend-data-fetching` | Caching, cancellation, retries, races, invalidation or request waterfalls are the question. | Fetching and invalidation policy. |
| `frontend-forms` | Field structure, validation, errors, pending submission or multi-step flows are the question. | Form behavior and validation contract. |
| `frontend-navigation` (planned) | Routes, breadcrumbs, deep links, guards, active state or route-change focus is the question. | Navigation model and route behavior. |
| `frontend-feedback` | Skeletons, empty states, errors, offline behavior, toasts or optimistic updates are the question. | State matrix and user-facing feedback. |
| `frontend-accessibility` | Keyboard, focus, semantics, names, contrast, screen readers or WCAG conformance is the question. | Findings, fixes and accessibility evidence. |
| `frontend-internationalization` (planned) | Translation, plurals, locale formatting, RTL or language switching is the question. | Localized UI with locale tests. |
| `frontend-performance` (planned) | Web Vitals, bundles, images, fonts, hydration or runtime profiling is the question. | Measured budget and optimization. |
| `frontend-testing` (planned) | User flows, browser compatibility, visual regression or component test strategy is the question. | Risk-based UI test plan. |
| `frontend-seo` (planned) | Metadata, canonical URLs, robots, sitemaps or structured data is the question. | Crawlable, shareable page metadata. |
| `frontend-security` (planned) | XSS, unsafe URLs, CSP, third-party scripts or client secret boundaries is the question. | Threat-aware browser boundary. |

Do not load every child. Never present a planned child as implemented; apply this family's rules and record the gap.

### Composition examples

- Accessible responsive navigation: this family, `frontend-navigation` (planned), `frontend-layout`, `frontend-accessibility`, plus the detected framework skill.
- Data table with filters and pagination: `frontend-components`, `frontend-layout`, `frontend-state`, `frontend-data-fetching`, `frontend-accessibility`.
- Checkout form: `frontend-forms`, `frontend-feedback`, `frontend-accessibility`, `frontend-security` (planned), plus the framework skill.
- Marketing landing page: `frontend-layout`, `frontend-performance` (planned), `frontend-seo` (planned), `frontend-accessibility`; add `ui-ux-design` (planned) when the visual direction is unresolved.

## Cross-cutting requirements

**Correctness**

- Model every asynchronous surface explicitly: idle, loading, empty, partial, error, success and disabled. A spinner without an error or empty path is incomplete.
- Preserve browser behavior: back and forward, refresh, deep links, form resubmission, autofill and password managers.
- Keep one source of truth for each value. Derived display state must not be stored twice.
- Do not hide content with CSS while leaving it focusable or exposed to assistive technology.

**Accessibility**

- Use semantic HTML first: landmarks, headings, lists, tables, buttons for actions and links for navigation.
- Every interactive control is reachable and operable by keyboard, has a visible focus indicator and an accessible name.
- Text contrast is at least 4.5:1 (3:1 for large text); non-text indicators and boundaries are at least 3:1.
- Content reflows at 320 CSS pixels without two-dimensional page scrolling, and remains usable at 200% text resize and 400% zoom.
- Respect `prefers-reduced-motion`; do not convey state by color alone.

**Responsive behavior**

- Start from content and the narrowest supported viewport, not from a desktop comp.
- Prefer normal flow, then flexbox for one dimension, grid for two, and container queries for component-local adaptation.
- Test long translations, large text, zoom, RTL and missing images; these break fixed widths faster than device widths do.

**Security**

- Never ship secrets, private API keys or privileged tokens to the browser. Server-side authorization is mandatory; hidden UI is not access control.
- Escape untrusted data by default. Treat `innerHTML`, raw HTML props and rich-text renderers as sinks requiring sanitization.
- Allowlist URL schemes for user-supplied links; reject `javascript:` and unexpected `data:` URLs.
- Use CSP, trusted types, Subresource Integrity and dependency review as defense in depth, not as substitutes for correct code.

**Performance**

- Measure the production build. Lab tools estimate; field data at the 75th percentile decides whether users are affected.
- Treat LCP, INP and CLS as user-facing signals with project-owned budgets. Do not invent thresholds or claim a pass without measurement.
- Keep the initial bundle proportional to the first interaction; defer non-critical scripts and images.

**Maintainability and operations**

- Follow existing naming, folder, styling and test conventions. A new pattern needs a reason and an owner.
- Keep components free of hidden global dependencies; pass data and callbacks explicitly.
- Record browser support and graceful degradation for version-dependent APIs.

## Failure modes and recovery

- **Loading every child.** Produces conflicting advice and wasted context. Return to the selection table and justify each capability.
- **Assuming the stack.** Wrong-version APIs cause broken builds. Read manifests and lockfiles, then confirm in the running app.
- **Desktop-only verification.** A page that looks correct at 1440 px can be unusable at 320 px, at 200% text resize or at 400% zoom. Re-run the narrow, text-resize and zoom checks.
- **Automated accessibility treated as complete.** A scanner catches only a subset. Add keyboard and assistive-technology checks, or report the gap.
- **Async states omitted.** Users see a blank region or a permanent spinner. Add empty, error and retry paths before calling the surface finished.
- **Client-side secret or authorization.** Stop, remove the secret, rotate it if exposed, and move the decision to the server.
- **Unverified completion claim.** State exactly what was run and what was not. If the environment blocks verification, report `blocked` with the missing evidence.

## Verification and completion criteria

Complete when:

- the surface renders at the narrowest supported width, a common desktop width, 200% text resize and 400% zoom without clipped content or horizontal page scroll;
- every interactive control is keyboard reachable, visibly focused and named;
- loading, empty, error and success states are implemented and observed;
- the project's build, type-check, lint and relevant tests pass, or each failure is shown to predate the change;
- no secret or privileged decision is present in client code;
- the report lists commands, viewport and input coverage, findings and unverified areas.

Useful evidence: the project's own scripts; browser DevTools responsive mode; `document.documentElement.scrollWidth <= document.documentElement.clientWidth`; keyboard-only traversal; accessibility-tree inspection; an automated scanner plus a manual checklist; screenshots at the stated widths. Never report a check as passed unless it was run.

## Related first-party skills

Load only what the task needs; none is mandatory.

- Children: the fourteen capabilities in the selection table. Ready now are `frontend-architecture`, `frontend-components`, `frontend-layout`, `frontend-accessibility`, `frontend-feedback`, `frontend-forms`, `frontend-state` and `frontend-data-fetching`; `frontend-navigation`, `frontend-internationalization`, `frontend-performance`, `frontend-security`, `frontend-seo` and `frontend-testing` are marked planned above.
- `html-css`: document structure and CSS fundamentals when the task is below application architecture.
- `ui-ux-design` (planned): flows, visual hierarchy, design tokens and interaction design.
- `testing` (planned): test strategy, level selection and coverage decisions beyond running existing checks.
- `performance`: measurement discipline and budgets when frontend performance is the primary question.
- `security`: broader application security, authorization, secrets and supply chain.
- `react`: framework adaptations once the stack is known. `vue`, `angular`, `svelte` and `solidjs` (planned): the same concerns for those frameworks.
- `software-engineering`: risk classification, baseline capture, scoped change and reporting discipline.

If a related skill is unavailable, apply the method here and record the missing guidance; do not invent it.

## External recommendations

- `vercel-design` — upstream `vercel-labs/agent-skills`, selector `web-design-guidelines`. Optional interface-review guidance when the client already provides it; disabled by default and never required. First-party fallback: this family and `frontend-accessibility`.
- `anthropic-ui` — upstream `anthropics/skills`, selectors `frontend-design` and `theme-factory`. Optional visual direction and theming help; evaluate it against the project's design system before use. First-party fallback: `ui-ux-design` (planned) and this family.

Neither recommendation is bundled, and neither overrides project conventions.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, *How to Meet WCAG (Quick Reference)*, updated 22 September 2025. Accessed 2026-12-07.
- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023; *ARIA in HTML*, W3C Recommendation 11 August 2026. Accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07.
- MDN, *Learn web development*, last updated August 2025; *Structuring content with HTML*, last modified 2026-11-30. Accessed 2026-12-07.
- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13; *Accessibility on the web*, last modified 2025-08-12. Accessed 2026-12-07.
- web.dev, *Rendering on the web*, last updated 2026-01-05; *Web Vitals*, last updated 2024-10-31. Accessed 2026-12-07.
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. Living standard; no fixed version.

## Reference map

| File | Load when |
|---|---|
| [Capability selection](references/selection.md) | Choosing between children, handling an unavailable child, or composing several capabilities for one surface |
| [Cross-cutting quality gates](references/quality-gates.md) | Reviewing a page or feature before release across semantics, responsiveness, async states, security and performance |
| [Failure modes](references/failure-modes.md) | Diagnosing a broken interface or recovering from a bad UI change |
| [Sources](references/sources.md) | Checking the exact standard, article and date behind a recommendation |
