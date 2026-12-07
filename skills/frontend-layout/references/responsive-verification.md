# Responsive verification

## When to load this reference

Load when building the test matrix for a layout change, reproducing a width- or zoom-dependent defect, or producing evidence that a page survives 320 CSS px, 200% text resize, long content and RTL. Load before claiming the layout is complete.

## Build the matrix before testing

A viewport record is evidence only if it names the width, the browser engine, the zoom and the content used. "Checked mobile" is not evidence.

| Axis | Minimum to check | Why it catches defects |
|---|---|---|
| Narrow viewport | 320 CSS px, plus the product's smallest supported width | Reflow limit and the tightest gutters |
| Mid viewport | One width where the layout changes columns | Breakpoint boundaries and stranded items |
| Desktop viewport | The widest supported width, including 1920 CSS px | Over-stretched lines, oversized media, container caps |
| Browser zoom | 200% at a desktop window | Fixed pixel widths and clipped text |
| Reflow | 400% zoom in a 1280 CSS px window (equivalent to 320 CSS px) | Two-dimensional page scrolling |
| Text resize | 200% text-only where the platform allows it | Overflow from enlarged labels and controls |
| Text spacing | WCAG text-spacing overrides | Clipped headings, buttons and table cells |
| Long content | Longest label, unbroken URL, code token, number | Grid and flex blowout, truncation |
| Locale | A real RTL locale and the longest translated locale | Logical-property and expansion failures |
| States | Empty, loading, error, partial data | Layouts designed only for full data |

Test in the project's real build, not only a component preview. A preview may have a different container, font and reset.

## Reproduce and record the defect

Before changing CSS, capture:

1. Route or component, state and the smallest content that reproduces it.
2. Browser and version, engine, operating system.
3. Viewport width and height in CSS px, plus zoom and whether it is browser or text-only.
4. The observed symptom: page scroll, clipped text, overlap or obscured focus.

Use a short record so it can be repeated:

```text
route: /orders
state: populated, 40 rows, longest customer name
browser: Chromium 1xx, Linux
viewport: 360 x 800 CSS px, zoom 100%
symptom: page scrolls horizontally by 84 px; table pushes the shell
```

## Detect horizontal page overflow

```js
const doc = document.documentElement;
const viewport = doc.clientWidth;
console.log({
  viewport,
  scrollWidth: doc.scrollWidth,
  overflow: doc.scrollWidth > viewport,
  bodyScrollWidth: document.body.scrollWidth,
});
```

- Compare against `documentElement.clientWidth`, not `window.innerWidth`: `innerWidth` includes the scrollbar and can hide a small overflow on desktop.
- Run it after fonts, images and async content settle. A pass during loading proves nothing.
- Do not accept a pass produced by `overflow-x: hidden` on `html` or `body`. That masks the defect and can break sticky positioning and scroll behavior.

## Locate the offending element

When the page overflows, find the boxes that extend past the viewport:

```js
const limit = document.documentElement.clientWidth;
const offenders = [...document.querySelectorAll("body *")]
  .map((el) => ({ el, rect: el.getBoundingClientRect() }))
  .filter(({ rect }) => rect.right > limit + 1 || rect.left < -1)
  .slice(0, 20)
  .map(({ el, rect }) => ({
    tag: el.tagName.toLowerCase(),
    id: el.id,
    className: typeof el.className === "string" ? el.className : "",
    left: Math.round(rect.left),
    right: Math.round(rect.right),
    width: Math.round(rect.width),
  }));
console.table(offenders);
```

This is a diagnostic, not a test. It reports the symptom's location; the cause is usually a fixed width, a `min-width`, a long unbroken string, a negative margin, a `100vw` element or an absolutely positioned decoration.

## Separate zoom from responsive mode

- DevTools responsive mode changes the layout viewport only: it verifies breakpoints, wrapping and stacking.
- Browser zoom changes the CSS pixel size and effective viewport: it verifies fixed widths, clipping and reflow under magnification.
- Text-only zoom or a larger base font changes font size without layout width: it verifies labels, buttons and line boxes that cannot grow.

Responsive mode at 320 px does not prove 200% zoom, and 200% zoom does not prove 320 px reflow. Run both.

## Apply the text-spacing override

WCAG 2.2 SC 1.4.12 requires no loss of content or functionality when the user sets line height to 1.5 times the font size, paragraph spacing to 2 times, letter spacing to 0.12 times and word spacing to 0.16 times.

Inject the override in DevTools and re-check headings, buttons, table cells, badges and navigation:

```css
* {
  line-height: 1.5 !important;
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
}
p { margin-block-end: 2em !important; }
```

Fixed-height buttons, single-line table cells and `white-space: nowrap` labels are the usual failures.

## Test reflow at 320 CSS px

- A 1280 CSS px window at 400% zoom yields a 320 CSS px layout viewport. Use either method, but state which one.
- Content must be usable without two-dimensional page scrolling. Vertical scrolling is expected; horizontal page scrolling is not.
- Exceptions are content that genuinely requires two dimensions, such as maps, data tables, video and diagrams. Those may scroll inside their own region, with a visible affordance and keyboard access.
- Sticky headers must not consume most of a short viewport. At 320 x 568, a tall sticky header can leave almost no content area.

## Check sticky and fixed elements against the keyboard

1. Tab to an in-page anchor target, a validation error or a focused control near the top.
2. Confirm the focused element is fully visible below the sticky header.
3. If it is obscured, add `scroll-padding-block-start` to the scroll container equal to the header height, or reduce the header.
4. Check the bottom edge on mobile: browser chrome and a fixed action bar can cover the last field or the modal's close button.
5. Open a modal at the shortest supported height and confirm the close action and primary action remain reachable.

```css
html { scroll-padding-block-start: var(--header-height); }
```

## Check RTL with real content

- Set the document `dir` and `lang` to the real locale, then load translated strings, not English text reversed.
- Look for physical properties in computed styles: `margin-left`, `padding-right`, `left`, `right`, `text-align: left`.
- Check icons and progress indicators that imply direction; mirror only those whose meaning is directional. Confirm the scrollbar, sticky sidebar and drawer open from the correct edge.
- Numbers, dates, currency, phone numbers and code often stay LTR inside an RTL page. Use `dir="ltr"` on the specific element where required.

## Verify long and variable content

Use realistic worst cases rather than lorem ipsum:

- an unbroken URL of 120 characters and a long code token;
- a compound word in German or Finnish, and a long organization name;
- the largest number the field accepts, with separators;
- an empty collection, a single item and many items;
- error text longer than the success text;
- a table with the widest column and the most columns.

For each, check that text wraps or truncates with an accessible full value. Truncation without a way to read the value is a content loss.

## Evidence record

| Check | Method | Result | Evidence |
|---|---|---|---|
| 320 px reflow or 400% zoom | Responsive mode or 1280 px window at 400% | Pass / fail | Screenshot, scrollWidth |
| 200% text resize | Text-only zoom or base font change | Pass / fail | Screenshot |
| Text spacing | Injected override | Pass / fail | Screenshot |
| Long content | Long URL, name and number | Pass / fail | Screenshot |
| RTL | Real locale | Pass / fail / not supported | Screenshot |
| Focus visibility | Keyboard traversal | Pass / fail | Note or recording |
| Horizontal scroll | `scrollWidth` check | Pass / fail | Console output |

Mark any row not run as "not tested". Do not convert an untested target into a pass.

## Stop conditions

Stop and report rather than guessing when:

- the minimum supported viewport or zoom requirement is undefined;
- the target browser or device is unavailable and the behavior is version-dependent;
- the reproduction needs production data or credentials that are not permitted in testing;
- the failure comes from an uninspectable third-party embed, or the only proposed fix is to hide overflow or disable zoom.

State the widths, engines and zoom levels actually checked, the content used, and what remains unverified.

## Sources

- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Recommendation 12 December 2024: SC 1.4.4 Resize Text, 1.4.10 Reflow, 1.4.12 Text Spacing, 2.4.11 Focus Not Obscured (Minimum), 2.5.8 Target Size (Minimum). Accessed 2026-12-07.
- W3C WAI, [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/), updated 22 September 2025. Accessed 2026-12-07.
- MDN, [Using media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries), last modified 2026-09-08; [scroll-padding-top](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-padding-top). Accessed 2026-12-07.
- MDN, [Element.scrollWidth](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollWidth); [Window.innerWidth](https://developer.mozilla.org/en-US/docs/Web/API/Window/innerWidth). Accessed 2026-12-07.
- web.dev, [Cumulative Layout Shift (CLS)](https://web.dev/articles/cls), last updated 2023-04-12. Accessed 2026-12-07.
