# Accessibility

Mobile accessibility means the screen works with VoiceOver/TalkBack, large text, switch control, reduced motion and sufficient contrast.

## Semantics per control

Every interactive element needs:

- **Name** — what it is ("Remove item", not "X").
- **Role** — button, link, tab, switch, header, image, etc.
- **State** — selected, disabled, checked, busy, expanded.
- **Value** for range controls (slider, progress).
- **Hint** only when the result is not obvious from name and role.

Decorative images and spacing views are hidden from assistive technology. Group a card into one element when reading its children separately is noise.

## Focus order

- Follow visual order unless the layout has a strong reason.
- After opening a modal, move focus into it and trap it there; hide the background from the screen reader.
- After closing, return focus to the element that opened it.
- After a route change, move focus to the screen heading, not to the first random control.
- Do not leave focus on a removed element.

## Announcements

- Async results: announce success or failure politely; do not interrupt.
- Errors: associate the message with the field and move focus to it.
- Long operations: expose a busy state with a cancel path where possible.
- Avoid announcing every keystroke or spinner tick.

## Contrast and color

- Text meets the platform/WCAG contrast target; large text has a lower threshold.
- Non-text indicators (icons, borders, focus rings) remain distinguishable.
- Never convey state by color alone: pair with text, icon or shape.
- Disabled text still needs to be readable enough to understand why.

## Text scaling

- Use the platform's text-scaling units; do not disable scaling globally.
- Allow multiline labels; avoid fixed heights around text.
- Test the largest supported scale, not only 110%.

## Touch and motor

- Meet the platform's minimum target (HIG ~44 pt, Material ~48 dp) for the **hit area**, even when the icon is smaller.
- Space destructive actions away from primary ones.
- Provide alternatives to precision gestures (long-press, drag, swipe) where they carry essential actions.
- Support switch access and external keyboards for focus traversal.

## Motion and vestibular safety

- Respect the reduced-motion setting.
- Avoid autoplay, parallax and large transitions that ignore the preference.
- Ensure animation never blocks input or hides a state change with no static alternative.

## Media

- Captions for video with speech; transcripts where possible.
- Do not autoplay audio.
- Provide text alternatives for meaningful images.

## Testing method

1. Automated scanner (if available) for obvious issues.
2. Manual screen-reader run of a full task on a device.
3. Large-text and contrast checks.
4. Switch/keyboard traversal of a form.
5. Record the assistive technology version and OS.

An automated pass is not an accessibility audit. State what was tested manually and what was not.
