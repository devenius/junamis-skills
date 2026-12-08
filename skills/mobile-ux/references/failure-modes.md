# Failure modes

Visual and ergonomic defects: symptom, cause, diagnosis, recovery.

## Hard-coded insets

- **Symptom:** padding is wrong on another notch, in landscape, or when the status bar hides.
- **Cause:** magic numbers like `paddingTop: 44`.
- **Diagnosis:** rotate, hide bars, try a second device.
- **Recovery:** use the platform inset provider.

## Keyboard coverage

- **Symptom:** submit button hidden while typing on small screens.
- **Cause:** fixed footer or vertically centered form.
- **Diagnosis:** open the keyboard on the smallest device.
- **Recovery:** keyboard-aware scroll; CTA above the keyboard inset.

## Tiny or crowded targets

- **Symptom:** mis-taps, especially destructive actions.
- **Cause:** icon-size hit area, primary next to delete.
- **Diagnosis:** measure the hit area, not the glyph.
- **Recovery:** enlarge the touch target, separate destructive actions.

## Text overflow

- **Symptom:** clipped headers, overlapping price and CTA at large text.
- **Cause:** fixed heights, aggressive `numberOfLines`.
- **Diagnosis:** largest font scale plus a long translation.
- **Recovery:** allow growth; truncate only with access to the full text.

## Inaccessible custom control

- **Symptom:** screen reader says "button" with no name, or skips the control.
- **Cause:** pressable view without role/label/state.
- **Diagnosis:** screen reader on a device.
- **Recovery:** use an accessible primitive or add full semantics.

## Skeleton as a lie

- **Symptom:** perpetual skeleton or spinner.
- **Cause:** loading state has no error/timeout path.
- **Diagnosis:** force an error.
- **Recovery:** bound loading, show error with retry.

## Theme flash and contrast

- **Symptom:** white flash in dark mode at launch; unreadable disabled text.
- **Cause:** theme applied after first paint; weak tokens.
- **Diagnosis:** cold launch recording; contrast measurement.
- **Recovery:** initialize theme before render; fix tokens.

## Motion harm

- **Symptom:** parallax or autoplay ignores reduced-motion.
- **Cause:** animation always on.
- **Diagnosis:** enable the system preference.
- **Recovery:** provide a non-animated path.

## Privacy leak

- **Symptom:** a screenshot, clipboard entry or analytics event contains sensitive input.
- **Cause:** no secure-field handling, logging values.
- **Diagnosis:** inspect events and screenshots while entering data.
- **Recovery:** redact, disable capture, stop logging values; escalate to `mobile-security`.

## Focus loss

- **Symptom:** after a modal closes, focus jumps to the top or is lost.
- **Cause:** focus not restored.
- **Diagnosis:** screen reader traversal.
- **Recovery:** return focus to the opener; trap within modals.

## Unverified claim

- **Symptom:** "tested on device" without a device.
- **Recovery:** mark unverified, name the missing matrix cell, do not present a simulator screenshot as a device result.

## Reporting template

Screen, device/OS/build, font scale, theme, keyboard and screen-reader state, expected vs observed, screenshot, fix status, untested cells.
