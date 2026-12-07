# Frontend quality gates

## When to load this reference

Load before a review, release or handoff of a page or feature, or when a change touches semantics, responsiveness, accessibility, async behavior, security or performance. A gate passes only when its evidence was produced for this change.

## Gate model

Each gate returns **pass**, **fail**, **not run** or **not applicable**. "Looks fine" and a successful build are not evidence. Run in order; a blocking failure stops release until fixed or explicitly accepted by the owner.

| Order | Gate | Blocking | Minimum evidence |
|---|---|---|---|
| 0 | Scope and baseline | Yes | Surface, target matrix, current defects and commands |
| 1 | Semantics | Yes | Accessibility tree or DOM inspection |
| 2 | Accessibility | Yes | Keyboard, focus, names, contrast, one screen-reader smoke test |
| 3 | Responsiveness and reflow | Yes | Narrowest width, desktop width, 200% text resize and 400% zoom |
| 4 | Async states | Yes for async surfaces | Loading, empty, partial, error, success and retry |
| 5 | Security | Yes | Client output scan, authorization check, sink handling |
| 6 | Performance | Conditional | Production-build measurement against a project budget |

### Scope and baseline (gate 0)

- Name the surface, states, browser/device matrix, minimum viewport, zoom requirement and locales.
- Capture current behavior at the narrowest and a common desktop width, by keyboard, in each async state; record the exact existing build, type-check, lint and test commands.

## Semantics gate

| Check | Pass condition |
|---|---|
| Document structure | One `main`, meaningful landmarks, one `h1`, heading levels not skipped for styling |
| Controls | Native `button` for actions, `a` with `href` for navigation, native inputs for input |
| Grouping | Lists marked up as lists; tabular data as a table with headers; fields grouped with `fieldset`/`legend` where needed |
| Forms | Every field has a programmatic label; errors are associated and announced; required state is exposed |
| Language and direction | `lang` is correct; `dir` set for RTL; language changes marked |
| Names and hidden content | Every control has an accessible name; content hidden from sight is removed from focus and the accessibility tree when appropriate |

Inspect the accessibility tree, not only rendered pixels. ARIA repairs missing semantics; it does not replace native elements.

## Accessibility gate

| Check | Pass condition | Reference |
|---|---|---|
| Keyboard and focus | Every control reachable and operable in DOM order; no trap except an intentional, escapable modal; focus visible, not obscured, and returned to the trigger | WCAG 2.1.1, 2.1.2, 2.4.7, 2.4.11 |
| Names and roles | Accessible name, role, state and value are exposed and correct | WCAG 4.1.2 |
| Contrast | Text at least 4.5:1; large text and non-text boundaries or indicators at least 3:1; state not conveyed by color alone | WCAG 1.4.3, 1.4.11, 1.4.1 |
| Target size | Pointer targets at least 24×24 CSS px or adequately spaced; any drag interaction has a single-pointer alternative; exceptions documented | WCAG 2.5.8, 2.5.7 |
| Motion | `prefers-reduced-motion` respected; no essential information only in animation | WCAG 2.3.3 as project policy |
| Authentication and entry | No cognitive-function test; paste and password managers supported; previously entered information is not requested again | WCAG 3.3.8, 3.3.7 |
| Consistent help | Help mechanisms appear in a consistent order across pages | WCAG 3.2.6 |
| Screen reader | One representative flow exercised with the project's supported assistive technology | Manual evidence |

An automated scanner is a supplement. Report "scanner run; manual keyboard and screen-reader checks not run" when that is the truth. A scanner score is not a conformance claim.

## Responsiveness and reflow gate

| Check | Pass condition |
|---|---|
| Narrow viewport | No horizontal page scroll and no clipped content at 320 CSS px, except content where two-dimensional layout is essential (for example a data table or map), which must remain reachable |
| Desktop viewport | Layout remains intentional at the project's common width; no stretched line lengths or orphaned controls |
| Zoom and text size | At 200% text size and 400% page zoom (1280 px equivalent), content reflows without loss of information; long translations, labels, large text and missing images do not overlap or truncate essential information |
| RTL | Logical properties or mirrored layout; directional icons flipped deliberately; numbers and inline code readable |
| Container and pointer | Reused components adapt to narrow sidebars, not only the viewport; hover-only affordances have focus and touch paths |

Useful measurements: `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at the target width, plus a screenshot at each stated width. These prove overflow, not usability; pair them with a keyboard pass.

## Async state gate

| State | Required behavior | Evidence |
|---|---|---|
| Idle | No request started; primary action available | Render before interaction |
| Loading | Progress visible and tied to the request; layout does not jump wildly | Slow or throttled network |
| Empty | Valid zero-result state with a next action, distinct from loading and error | Empty fixture or filtered query |
| Partial | Available data renders; missing parts are labelled rather than silently blank | Partial response |
| Error | Human-readable message, preserved cause for logs, retry path | Forced failure |
| Success | Result and confirmation; focus or announcement where the change is not visible | Normal path |
| Disabled | Control unavailable with a reason; not a substitute for validation | Permission or precondition |
| Offline | Cached or queued behavior explicit; no infinite spinner | Network disabled |

Also verify cancellation, stale-response handling, duplicate-submission prevention, retry limits and back/forward or refresh behavior. A permanent spinner is a failure, not a loading state.

## Security gate

| Check | Pass condition |
|---|---|
| Secrets and data exposure | No private key, token, privileged credential or internal URL in client code, props, HTML or public environment variables; server-to-client payloads contain only fields the UI needs |
| Authorization | Every privileged read and mutation enforced on the server; hidden UI is not access control |
| Output encoding | Untrusted data escaped by default; `innerHTML`, raw HTML props and rich-text renderers treated as sinks and sanitized with a maintained sanitizer |
| URLs | User-supplied links and redirects use a scheme and destination allowlist; `javascript:` and unexpected `data:` URLs rejected |
| CSP and third parties | CSP present and tested, with `unsafe-inline`/`unsafe-eval` justified or removed; scripts reviewed, pinned where possible, covered by SRI where supported |
| Supply chain | New dependencies and lockfile changes are explained; abandoned packages are flagged |

Security is blocking. If a secret reached a built artifact or shared environment, stop, remove it, rotate it, and record the exposure before continuing.

## Performance gate

Measure the production build in a realistic environment. Lab tools estimate; field data at the 75th percentile decides whether users are affected.

| Signal | What it observes | Evidence |
|---|---|---|
| LCP | Largest above-the-fold element | Value, page, device/network profile, build |
| INP | Responsiveness across interactions | Interaction, value, tool |
| CLS | Unexpected layout shift | Value and the elements that shifted |
| Bundle | Initial JS/CSS proportional to first interaction | Production output before and after |
| Images, fonts, hydration | Reserved space and matching first render | Build/network report; console and SSR smoke test |

Use project-owned budgets; do not invent thresholds or copy an article number into a claim about the project. A cleaner architecture that enlarges the entry bundle is a regression. Report "not measured" rather than inferring a pass from a green build.

## Release rule

Pass when every applicable blocking gate has evidence. A conditional release needs a non-blocking gap with an owner and user impact. Blocked means a blocking gate failed or could not run. Never convert "not run" into "pass", and never release an authorization failure as conditional. Evidence names the scenario, environment, result and artifact; keep secrets and customer data out of it.

## Quality-gate checklist

- [ ] Baseline captured at narrow, desktop, 200% text resize and 400% zoom; semantics inspected in the accessibility tree.
- [ ] Keyboard-only path completed; focus visible and restored; contrast and non-text indicators checked.
- [ ] Async states implemented and observed, including error and retry.
- [ ] No secret or privileged decision in client output; untrusted data escaped and URLs allowlisted.
- [ ] Production build measured if performance is in scope; commands and results recorded, unrun checks marked.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, *How to Meet WCAG (Quick Reference)*, updated 22 September 2025. Accessed 2026-12-07.
- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023; WAI, *ARIA Authoring Practices Guide*, accessed 2026-12-07.
- MDN, *Accessibility on the web* and *Content Security Policy (CSP)*, accessed 2026-12-07.
- web.dev, *Web Vitals*, last updated 2024-10-31; *Content Security Policy (CSP)*, accessed 2026-12-07.
