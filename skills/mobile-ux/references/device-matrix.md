# Device matrix

A small, defensible matrix beats an exhaustive one you never run.

## Minimum matrix

| Axis | Cells | Why |
|---|---|---|
| Width | Smallest supported phone, common phone, tablet if claimed | Layout breakpoints and overflow |
| Font scale | 100%, largest supported (e.g. 200%) | Text clipping, overlap |
| Theme | Light, dark | Contrast and launch flash |
| Keyboard | Closed, open on a form | CTA coverage |
| Orientation | Portrait; landscape if supported | Fixed-height assumptions |
| Input | Touch; screen reader (VoiceOver/TalkBack) | Focus order and labels |
| Locale | Default; one long-expansion locale; RTL if supported | Truncation, mirroring |
| Network | Online; offline/error | State design |

Not every combination must be run. Choose a covering set and state what is untested.

## Recording a cell

For each run record:

- device or simulator and OS version
- screen size in points/dp and pixel density
- font scale and accessibility settings
- theme, orientation, keyboard and screen-reader state
- build number and locale
- screenshot or recording
- result: pass / fail / unverified

## Device classes

| Class | Typical width | Watch |
|---|---|---|
| Small phone | ~320–360 dp/pt | CTA under keyboard, wrapping |
| Large phone | ~390–430 | Mostly fine; still test large text |
| Tablet | 600+ | Stretched phone layouts, split view |
| Foldable | Varies with posture | Continuity across fold/unfold |
| Desktop-class window | Resizable | Hover, window controls, min size |

Breakpoints should respond to **available width**, not device model. A phone in landscape can be wider than a small tablet in portrait.

## Large text

Test at the largest scale the app claims to support, not only a mild bump. Check:

- headers and tab labels do not clip
- buttons grow instead of truncating their label
- rows do not overlap
- icons remain aligned
- scroll still reaches the last control

## Screen reader

Run at least one full task with the screen reader on: navigate, enter data, submit, read the result. Listen for unlabeled controls, missing state, and focus that jumps or gets trapped.

## Tablet and foldable

If the app claims support:

- test list-detail, not just a wider column
- test both postures if foldable is claimed
- test window resize and multi-window
- confirm state survives a configuration change

## Honest reporting

List the matrix cells that were run and those that were not. "Tested on one iPhone" is a data point, not coverage. Never imply a device or screen reader was used when it was not.
