# Architecture sources

## When to load this reference

Load when you need to confirm which official page supports a rendering, boundary, hydration or layering claim, or when recording the evidence behind a review. Read the source register before repeating a version-dependent statement.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [MDN, JavaScript frameworks and libraries](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries) | Framework roles, component model, when a framework is appropriate | Last modified 2026-08-13; accessed 2026-12-07 |
| [web.dev, Rendering on the web](https://web.dev/articles/rendering-on-the-web) | SSR, static rendering, hydration, streaming and hybrid trade-offs | Last updated 2026-01-05; accessed 2026-12-07 |
| [Martin Fowler, PresentationDomainDataLayering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html) | Separating presentation, domain and data responsibilities | 26 August 2015; accessed 2026-12-07 |
| [WHATWG, HTML Living Standard](https://html.spec.whatwg.org/) | Document structure, parsing, native elements and hydration-relevant markup | Accessed 2026-12-07 |
| [W3C, WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessibility constraints that survive structural change | W3C Recommendation 12 December 2024; accessed 2026-12-07 |
| [WAI, WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/) | Locating the specific success criterion behind a review finding | Updated 22 September 2025; accessed 2026-12-07 |
| [React, hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot) | Hydration contract and mismatch behavior in React | Accessed 2026-12-07 |

## Version statements used in this skill

- Rendering APIs, server/client directives, route conventions and hydration behavior differ by framework and major version. This skill states intent; the framework skill owns the exact API.
- The rendering table is per route. A framework's default does not prove the mode of a specific route.
- Hydration requires matching initial markup. Any value that differs by time, locale, viewport, randomness or stored state must be moved out of the first render.
- WCAG 2.2 is the current W3C Recommendation cited here (12 December 2024). It constrains focus, names and structure regardless of rendering mode.
- These are documentation facts, not claims about any project. The installed version and observed behavior win.

## How to use sources

1. Prefer the installed framework version and the project's own behavior over the latest documentation.
2. When a source describes a feature, record the minimum version and whether the project has it.
3. Do not turn a documentation example into a claim that the project implements it.
4. Do not cite a benchmark, bundle size, Web Vitals value or adoption number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behavior disagree, report both and treat the project's tested behavior as the working constraint.

## What this skill does not source

- Framework-specific routing, rendering directives, caching and deployment: use the framework's documentation and the matching framework skill.
- Component contracts, keyboard models and ARIA wiring: use `frontend-components` and `frontend-accessibility`.
- State ownership and data-fetching mechanics inside a boundary: use `frontend-state` and `frontend-data-fetching`.
- Backend service boundaries and API contracts: use `software-architecture` and `api-design`.
- Security policy beyond the client trust boundary: use `security`.

## Maintenance note

Re-check this register when a framework major changes its rendering or hydration model, when the project upgrades, or when a W3C Recommendation is revised. Record the date of the check and the installed version; do not update a claim from memory.

## Sources

- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13.
- web.dev, *Rendering on the web*, last updated 2026-01-05.
- Martin Fowler, *PresentationDomainDataLayering*, 26 August 2015.
- WHATWG, *HTML Living Standard*, accessed 2026-12-07.
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024; WAI, *Quick Reference*, updated 22 September 2025.
- React documentation, *hydrateRoot*, accessed 2026-12-07.
