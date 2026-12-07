# Page-level quality checklist

## When to load this reference

Load before declaring a page or component complete, or when reviewing a change that touches markup, CSS, layout and motion together. Use it as evidence collection, not as a substitute for testing the actual user flow.

## Document and semantics

- [ ] `<!doctype html>`, `<html lang="...">` and a unique `<title>` describe the page.
- [ ] `<meta name="viewport" content="width=device-width, initial-scale=1">` is present; zoom is not disabled.
- [ ] One `<main>`; `<header>`, `<nav>`, `<aside>` and `<footer>` are used for their actual roles, not as styling hooks.
- [ ] The heading outline is logical; visual size is controlled by CSS, not by choosing `h4` for its look.
- [ ] A skip link is the first focusable element and becomes visible on focus.
- [ ] Repeated landmarks have distinct accessible names; `aria-current="page"` marks the current navigation item.
- [ ] Native elements are used for controls: `<button>` for actions, `<a href>` for navigation, `<input>`/`<select>`/`<textarea>` for data entry.
- [ ] Lists, tables, figures and media use their native structure (`<caption>`, `<th scope>`, `<figure>`/`<figcaption>`, `<picture>`, captions/subtitles).
- [ ] Decorative images use empty `alt`; informative images have an equivalent alternative; icon-only buttons have an accessible name.

## Forms

- [ ] Every control has a persistent visible label associated with `for`/`id` or a wrapping `<label>`.
- [ ] Placeholder text is not the only label.
- [ ] Related controls are grouped with `<fieldset>` and `<legend>`.
- [ ] `autocomplete` uses the correct token for the field purpose; password managers are not blocked.
- [ ] Required fields are marked in text, not by color or an asterisk alone.
- [ ] Errors identify the field, describe the problem and suggest a correction; the first invalid field receives focus.
- [ ] Error messages are associated with `aria-describedby`; `aria-invalid` reflects the current state.
- [ ] The form works with Enter, Space and standard browser validation; custom validation does not trap focus.

## CSS architecture

- [ ] Risks are contained: no new unlayered global rule without a reason; layer order is declared once.
- [ ] Specificity stays low; `:where()` is used for zero-specificity overrides; `!important` is limited and explained.
- [ ] Design tokens are custom properties with documented fallbacks; raw colors and spacing are not scattered.
- [ ] Logical properties are used for inline/block spacing and sizing where writing modes can vary.
- [ ] Unused CSS and dead selectors are removed only when their ownership is clear.
- [ ] Dark mode, forced colors and high-contrast modes are checked where supported.
- [ ] Third-party CSS is imported into a named layer or scoped, not allowed to win by source order.

## Responsive and zoom

- [ ] Layout works at 320, 768 and 1280 CSS pixels without horizontal scrolling for reflowable content.
- [ ] 200% text size and 400% browser zoom preserve content and function.
- [ ] No fixed heights clip translated or enlarged text.
- [ ] Touch targets are at least 24×24 CSS pixels, or spacing provides an equivalent target.
- [ ] Images reserve space with `width`/`height` or `aspect-ratio`; media does not overflow its container.
- [ ] Long words, URLs and user content are handled with `overflow-wrap` or an intentional scroll container.
- [ ] RTL and long translations are smoke-tested when the product supports them.
- [ ] Sticky headers and anchor links account for `scroll-margin-top`/`scroll-padding-top`.

## Motion and interaction

- [ ] Non-essential motion is gated behind `prefers-reduced-motion: no-preference`.
- [ ] `scroll-behavior: smooth` is disabled under reduced motion.
- [ ] Movement longer than five seconds can be paused, stopped or hidden.
- [ ] Nothing flashes more than three times per second.
- [ ] Hover-only content also appears on focus and is dismissible, hoverable and persistent.
- [ ] Focus is visible, has sufficient contrast and is not obscured by sticky or overlay content.
- [ ] Animation does not delay access to content or block input.

## Performance and security

- [ ] Fonts have a loading strategy and fallback metrics; text is readable before the web font arrives.
- [ ] Critical CSS is not blocked by a long `@import` chain.
- [ ] Animated properties are limited to `transform` and `opacity` where possible.
- [ ] No secret, token, personal data or internal URL appears in HTML, class names, CSS custom properties or source maps.
- [ ] Untrusted HTML is sanitized before insertion; untrusted CSS is never injected into the page.
- [ ] New-tab links use `rel="noopener"`; third-party scripts and styles are reviewed.
- [ ] Content security policy and `integrity` attributes are respected where the project uses them.

## Evidence to report

List the exact commands or manual steps, the viewport/browser/assistive technology used, and the result. Distinguish automated coverage from manual observation. State any item that could not be checked and why.

## Sources

- WCAG 2.2, Recommendation 12 December 2024, success criteria 1.3.1, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 2.1.1, 2.2.2, 2.3.1, 2.4.7, 2.4.11, 2.5.8, 3.3.1–3.3.3.
- WHATWG HTML Living Standard, last updated 5 December 2026.
- MDN Web Docs, accessed 2026-12-07.
