# Audit and verification

## When to load this reference

Load when planning an accessibility audit, combining automated, manual and assistive-technology evidence, assigning severity, or writing findings and a conformance statement. Load before claiming a surface meets a standard.

## Fix the target and scope first

| Item | Why it changes the result |
|---|---|
| Standard and level | WCAG 2.2 AA, 2.1 AA, Section 508, EN 301 549 or an internal policy; 2.2 adds criteria 2.1 does not require |
| Pages, routes and states | A happy-path pass says nothing about empty, loading, error or unauthorized states |
| User journeys | Conformance is judged on tasks, not isolated components |
| Support matrix | Browsers, screen readers, magnifiers, voice and switch input; untested combinations are unverified |
| Exclusions | Third-party embeds, legacy areas, native app surfaces; name the owner of each |
| Evidence format | Screenshots, recordings, notes, tool output and issue fields |
| Accepting authority | Who accepts the result and whether a formal audit is required |

If the project has no target, propose WCAG 2.2 AA and ask for confirmation. Do not silently choose a standard. This skill produces technical evidence, not legal certification.

## Evidence layers

Each layer answers a different question. A conformance claim needs more than one.

| Layer | What it can show | What it cannot show |
|---|---|---|
| Automated scan | Missing names, invalid roles, some contrast failures, missing `lang`, duplicate IDs | Whether names are meaningful, keyboard operation, focus order, AT output |
| Keyboard walk and accessibility tree | Reachability, order, visibility, traps, computed role, name, description and state | Screen-reader pronunciation and announcement order |
| Screen reader | Actual announcement, heading and landmark navigation, form and error experience | Other AT combinations; visual layout |
| Zoom, reflow, spacing | Loss of content at 200%, 320 CSS px and increased spacing | Pointer-only interactions |
| Code and design review | Root cause, regressions, token-level contrast | Runtime behavior |

Automated tools catch only a subset of barriers. "No scanner violations" is not "accessible", and a clean scan never replaces keyboard and screen-reader passes.

## Audit workflow

1. **Confirm target, scope and states.** List routes, components and states, including empty, loading, error, unauthorized and success.
2. **Inventory semantics from the code.** Titles, `lang`, landmarks, headings, lists, tables, form grouping and native controls.
3. **Run automated scans on each state.** Save the tool, version and output. Triage every violation; suppress none without a written reason.
4. **Walk the keyboard path and inspect the accessibility tree.** Record order, visibility, operation, traps and Escape behavior; check computed role, name, description and state.
5. **Test forms and dynamic content.** Submit empty and invalid, correct one field, then succeed. Check label and error association, summary focus, loading and status announcements.
6. **Measure visual access.** Contrast, focus indicator, target size, color-only meaning, text spacing, 200% resize and 320 CSS px reflow.
7. **Check motion, media and at least one screen reader.** Record exact browser, AT and OS versions and the tasks performed.
8. **Report worst first.** Separate automated, manual and AT evidence and mark every untested item unverified.

## Automated scan discipline

- Run against the real build with real fonts, data and third-party scripts; a component preview misses page-level structure. Scan each state, not only the default.
- Treat a result as a lead. Verify the element, computed name and user impact before filing.
- Do not add an overlay or scanner to production to "fix" conformance. It does not repair the DOM and may add script, privacy and performance risk.
- Record suppressions with an owner and review date. Keep deterministic checks in CI; keep keyboard, screen-reader and zoom checks manual.

## Keyboard walk script

1. Reload and press Tab once. The first stop is a skip link or the first meaningful control.
2. Tab through the page and write down each stop. Flag missing stops, unexpected stops and order that differs from the visual layout.
3. On every control, press Enter and Space. Open each overlay and press Escape, then operate composite widgets with arrows, Home, End and type-ahead.
4. Open a modal, Tab past the last control, then Shift+Tab before the first. Focus must stay inside.
5. Submit an invalid form; focus moves to the error summary or first invalid field. Navigate by router; focus moves to the new heading or main region.
6. Zoom to 200% and repeat. Focus must remain visible and unobscured.

A keyboard trap is a blocker, not a minor issue.

## Screen-reader protocol

Choose combinations from the support matrix. Desktop candidates include NVDA with Firefox or Chrome, JAWS with Chrome and VoiceOver with Safari; mobile candidates include VoiceOver on iOS and TalkBack on Android. Verify rather than assume.

For each combination, perform the same tasks:

- read the page title and heading outline, then navigate by landmarks and headings;
- operate the primary navigation and one composite widget;
- complete a form, trigger an error and recover;
- open and close a modal, confirming focus moves in and returns;
- trigger a dynamic update and read a data table's caption, headers and cells in context.

Record exact versions, the task, the observed announcement and whether it matched expectations. Never infer AT output from markup alone, and never generalize one combination's result to another.

## Visual access checks

| Check | Method | Threshold |
|---|---|---|
| Text contrast | Contrast checker on rendered colors | 4.5:1 normal; 3:1 large (about 24 px, or 18.66 px bold) |
| Non-text contrast | Boundaries, icons, focus rings, graphics | 3:1 against adjacent colors |
| Focus visible and unobscured | Keyboard traversal, including near sticky content | Clearly visible indicator; focused component not entirely hidden |
| Target size | Measure small icon and inline controls | At least 24 x 24 CSS px, or the spacing exception |
| Color alone | Grayscale or simulated color-vision deficiency | Meaning also carried by text, icon or pattern |
| Text spacing | Apply the WCAG 1.4.12 override | No clipped or overlapping content |
| Reflow and text resize | 320 CSS px or 400% zoom in 1280 px; 200% text | No two-dimensional page scroll or loss of content |

Measure rendered colors, including opacity, gradients and overlays; a token pair that passes in isolation can fail under a translucent layer.

## Severity by user impact

| Severity | Definition | Example |
|---|---|---|
| Blocker | A core task is impossible for an affected group; no workaround | Keyboard trap in checkout; unlabeled payment field |
| Critical | A core task is severely impeded; workaround impractical | Modal focus never enters; error not announced |
| Major | A task is harder or a key state is unclear; a workaround exists | Ambiguous link names; low-contrast focus ring |
| Minor | Friction with limited task impact | Redundant alt text; a skipped heading level |

Severity is about user impact, not implementation effort. An exception in the accessibility statement changes reporting, not the underlying barrier.

## Finding template

```text
Title:       Dialog does not return focus to the trigger
Route/state: /settings, profile tab, modal opened then closed
Expected:    Focus returns to "Edit profile" after close
Actual:      Focus falls to <body>; next Tab starts at the page header
Criterion:   WCAG 2.2 SC 2.4.3 Focus Order
Severity:    Critical
Evidence:    Keyboard recording; accessibility tree before and after
Fix:         Store the trigger and restore focus in the close handler
```

## Conformance statement

State the scope (routes and states in an appendix), the target standard and level, the method and versions (scanner, keyboard walk, accessibility tree, screen reader and OS), the findings by severity, the items not tested, and any exceptions with an owner and review date. Do not write "WCAG compliant" unless that evidence supports it and the accepting authority agrees.

If the target is WCAG 2.2, also check the criteria 2.1 does not contain: 2.4.11 Focus Not Obscured (Minimum), 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum) at 24 x 24 CSS px or the spacing exception, 3.2.6 Consistent Help, 3.3.7 Redundant Entry and 3.3.8 Accessible Authentication (Minimum).

## Stop conditions and unverified claims

Report the audit as incomplete and state why when:

- the target standard or level is undefined and no owner will confirm it;
- an in-scope surface cannot be reached, built or seeded with representative data;
- the required screen reader, browser or device is unavailable;
- a third-party embed controls the inaccessible content and its owner is unknown.

State exactly which pages, states, browsers, AT versions and methods were used. Mark everything else "not tested". A conditional recommendation is not a verified result.

## Sources

- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/), updated 22 September 2025; [Evaluating Web Accessibility](https://www.w3.org/WAI/test-evaluate/); [Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/). Accessed 2026-12-07.
- W3C, [WCAG-EM 1.0](https://www.w3.org/TR/WCAG-EM/); WAI, [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/). Accessed 2026-12-07.
- MDN, [Accessibility on the web](https://developer.mozilla.org/en-US/docs/Web/Accessibility), last modified 2025-08-12. Accessed 2026-12-07.
- web.dev, [Learn Accessibility](https://web.dev/learn/accessibility/). Accessed 2026-12-07.
