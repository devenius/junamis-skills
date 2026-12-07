# Frontend sources

## When to load this reference

Load when you need the exact standard, article or date behind a frontend recommendation, when recording the evidence for a review, or when checking whether a claim is a documented fact, a project observation or an assumption. Prefer the installed project and its observed behavior over any source here.

## Source register

### Standards and platform

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Success criteria for semantics, keyboard, focus, contrast, reflow, target size and authentication | W3C Recommendation, 12 December 2024 | 2026-12-07 |
| [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/) | Filterable success criteria, techniques and failures | Updated 22 September 2025 | 2026-12-07 |
| [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | Roles, states, properties and accessible-name computation | W3C Recommendation, 6 June 2023 | 2026-12-07 |
| [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) | Keyboard interaction and focus patterns for composite widgets | Living document | 2026-12-07 |
| [HTML Living Standard](https://html.spec.whatwg.org/multipage/) | Element semantics, forms, links, embedded content and parsing | Living Standard; no fixed version | 2026-12-07 |
| [MDN Learn web development](https://developer.mozilla.org/en-US/docs/Learn_web_development) | HTML, CSS, layout and accessibility fundamentals | Living documentation | 2026-12-07 |
| [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility) | Accessible names, semantics, keyboard and assistive technology concepts | Living documentation | 2026-12-07 |
| [MDN CSS Grid Layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout) | Two-dimensional layout, tracks, alignment and overflow behavior | Living documentation | 2026-12-07 |
| [MDN Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout) | One-dimensional layout, flex sizing and `min-width` behavior | Living documentation | 2026-12-07 |
| [MDN Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries) | Component-local responsiveness with containment | Living documentation | 2026-12-07 |
| [MDN Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP) | CSP directives, reporting and browser behavior | Living documentation | 2026-12-07 |

### Performance and security guidance

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [web.dev Web Vitals](https://web.dev/articles/vitals) | LCP, INP and CLS definitions, measurement and thresholds | Last updated 2024-10-31 | 2026-12-07 |
| [web.dev Largest Contentful Paint](https://web.dev/articles/lcp) | What LCP measures and how to diagnose it | Living article | 2026-12-07 |
| [web.dev Interaction to Next Paint](https://web.dev/articles/inp) | Responsiveness measurement and interaction diagnosis | Living article | 2026-12-07 |
| [web.dev Cumulative Layout Shift](https://web.dev/articles/cls) | Visual stability, shift sources and layout reservation | Living article | 2026-12-07 |
| [web.dev Rendering on the web](https://web.dev/articles/rendering-on-the-web) | Client, server, static, streaming and hydration trade-offs | Last updated 2026-01-05 | 2026-12-07 |
| [web.dev Content Security Policy](https://web.dev/articles/csp) | CSP adoption, nonces, hashes and reporting | Living article | 2026-12-07 |
| [web.dev Trusted Types](https://web.dev/articles/trusted-types) | DOM XSS sinks and Trusted Types enforcement | Living article | 2026-12-07 |
| [web.dev Responsive images](https://web.dev/articles/serve-responsive-images) | `srcset`, `sizes` and image selection | Living article | 2026-12-07 |
| [web.dev Font best practices](https://web.dev/articles/font-best-practices) | Font loading, `font-display` and layout shift | Living article | 2026-12-07 |

### Architecture context

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [MDN JavaScript frameworks and libraries](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries) | Framework roles and the boundary between framework and platform | Living documentation | 2026-12-07 |
| [Martin Fowler, PresentationDomainDataLayering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html) | Separating presentation, domain and data responsibilities | 26 August 2015 | 2026-12-07 |
| [React docs: Server Components](https://react.dev/reference/rsc/server-components) | One concrete server/client boundary model; not a universal requirement | Living documentation | 2026-12-07 |

## Version statements used in this skill

- **WCAG 2.2** is the current W3C Recommendation for this skill's accessibility advice. It adds criteria including focus not obscured (2.4.11), dragging movements (2.5.7), target size (2.5.8), consistent help (3.2.6), redundant entry (3.3.7) and accessible authentication (3.3.8), and removes 4.1.1 Parsing. A project that targets WCAG 2.1 must state that target; do not silently mix editions.
- **Conformance is level-specific.** "WCAG 2.2 AA" is a claim about a defined scope and evidence. It is not implied by semantic markup, a scanner score or this skill.
- **Core Web Vitals guidance** on web.dev uses the 75th percentile of page loads, segmented by mobile and desktop. The published "good" boundaries are LCP at or below 2.5 s, INP at or below 200 ms and CLS at or below 0.1. These are external guidance, not measurements of any project; the project owns its budget and must record its own field or lab evidence.
- **INP replaced First Input Delay** as a Core Web Vital in March 2024. Older material that reports FID is not current for responsiveness.
- **Reflow** is evaluated at 320 CSS px width without two-dimensional scrolling, with the exceptions defined by WCAG 1.4.10. **Resize text** is a separate criterion (1.4.4) evaluated at 200% text size.
- **CSP, Trusted Types, SRI and dependency review are defense in depth.** None replaces output escaping, a sanitizer at a DOM sink, or server-side authorization.
- **Browser and framework support is version-dependent.** Check the installed version and the compatibility table before using an API; a documentation example is not evidence that the project supports it.

## How to use sources

1. **Prefer the project.** Installed versions, lockfiles, build output and observed behavior outrank documentation.
2. **Cite the claim, not the vibe.** Name the page and the version or date that supports the specific statement.
3. **Separate three kinds of statement.** Documented standard, project observation, and assumption. Label the third.
4. **Do not launder numbers.** A published threshold, benchmark or Lighthouse score is not a result for this page. Only a measurement you ran, with its environment, is evidence.
5. **Do not cite a page you did not open.** If a source cannot be reached, say so and keep the claim unverified.
6. **Record the date.** Living documents change; an undated claim cannot be re-checked.

## What this skill does not source

- Framework-specific APIs, routing, rendering directives and build configuration: use the framework's own documentation and the matching framework skill.
- Backend contracts, authorization design and secret management: use `security`, `authentication-authorization` and the backend family.
- Visual language, brand and interaction design decisions: use `ui-ux-design` when available.
- Test strategy and coverage targets: use `testing` when available.
- Legal conformance or procurement attestation: use the project's compliance owner; this skill supplies technical evidence, not a legal opinion.

## Maintenance note

Re-check WCAG when a new edition is published, the Web Vitals article when thresholds change, and the MDN compatibility tables when the project's support matrix moves. Record the date and the edition checked. Do not update a claim from memory or from a search-result snippet.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. https://www.w3.org/TR/WCAG22/ — accessed 2026-12-07.
- W3C WAI, *How to Meet WCAG (Quick Reference)*, updated 22 September 2025. https://www.w3.org/WAI/WCAG22/quickref/ — accessed 2026-12-07.
- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023. https://www.w3.org/TR/wai-aria-1.2/ — accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, living document. https://www.w3.org/WAI/ARIA/apg/ — accessed 2026-12-07.
- WHATWG, *HTML Living Standard*, living standard. https://html.spec.whatwg.org/multipage/ — accessed 2026-12-07.
- MDN, *Learn web development*, *Accessibility*, *CSS Grid Layout*, *Flexbox*, *Container queries* and *Content Security Policy*, living documentation. https://developer.mozilla.org/ — accessed 2026-12-07.
- web.dev, *Web Vitals* (last updated 2024-10-31), *Largest Contentful Paint*, *Interaction to Next Paint*, *Cumulative Layout Shift*, *Rendering on the web* (last updated 2026-01-05), *Content Security Policy*, *Trusted Types*, *Responsive images* and *Font best practices*. https://web.dev/ — accessed 2026-12-07.
- Martin Fowler, *PresentationDomainDataLayering*, 26 August 2015. https://martinfowler.com/bliki/PresentationDomainDataLayering.html — accessed 2026-12-07.
- React documentation, *Server Components*, living documentation. https://react.dev/reference/rsc/server-components — accessed 2026-12-07.
