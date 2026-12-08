# Accessibility checks

Load this when reviewing an interface's accessibility at the design level. This is not a conformance audit; hand off to `frontend-accessibility` for keyboard scripts, AT evidence and formal WCAG claims.

## Check framework

Use WCAG 2.2's four principles as a scaffold and record which criterion each finding touches.

### Perceivable

- Text and images have alternatives; decorative images are ignorable.
- Structure (headings, lists, tables, landmarks) matches meaning.
- Text and non-text contrast meet the target.
- No meaning conveyed by color alone.
- Content reflows at 320 CSS pixels and survives 200% text resize and text-spacing overrides.

### Operable

- Everything is keyboard operable; no keyboard trap.
- Focus is visible, ordered and not obscured by sticky elements.
- Composite widgets follow their keyboard pattern.
- Touch targets are large enough.
- Dragging has an alternative.
- Motion can be reduced or paused; nothing flashes dangerously.

### Understandable

- Labels and instructions are clear and consistent.
- Errors are identified in text, described, and associated with fields.
- Navigation and help are consistent.
- Authentication does not rely on memory tests (with an accessible alternative).

### Robust

- Names, roles, states and values are correct.
- Status messages are programmatically available without stealing focus.

## Design-level evidence

| Check | How to assess at design stage |
|---|---|
| Names | Every control has a visible label or intended accessible name. |
| Focus order | The reading and tab order is drawn and matches the visual order. |
| Contrast | Token pairs are checked against the target ratio. |
| Target size | The design specifies adequate size and spacing. |
| Error handling | Error copy and field association are designed. |
| Reduced motion | A reduced-motion variant exists. |
| Zoom/reflow | The layout is designed for narrow width and large text. |

## What needs real testing

These cannot be settled from a design:

- actual keyboard operation and focus behavior;
- screen-reader output and reading order;
- contrast of rendered, anti-aliased, image, or gradient colors;
- performance of motion on real devices;
- assistive-technology compatibility.

State explicitly that they need `frontend-accessibility` plus a browser/AT combination.

## Severity for accessibility

Treat a barrier that blocks a core task for an input method as critical or high, even if it looks minor visually. Record who is affected: keyboard, screen reader, magnification, voice, switch, cognitive, vestibular, low vision.

## Common design-level failures

- Icon-only buttons with no label.
- Focus order that follows layout hacks rather than content.
- Color-only error or status.
- Placeholder used as label.
- Custom widget drawn without a keyboard model.
- Motion on the critical path with no reduced-motion option.
- Contrast chosen by eye.

## Handoff

When the review is done, give `frontend-accessibility` the scope, the target standard, the design-level findings, and the list of items needing AT testing. Do not claim a conformance level.
