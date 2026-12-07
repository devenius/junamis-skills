# Frontend failure modes

## When to load this reference

Load when an interface is broken but the symptom does not name the cause, when a change behaves differently across viewports, inputs or async states, or when a release needs a safe recovery path. Use it to move from observation to mechanism to a regression check.

## Triage table

| Symptom | Likely cause | Diagnostic | Recovery | Regression evidence |
|---|---|---|---|---|
| Horizontal page scroll at a narrow width | Fixed width, `min-width`, an unbreakable string, an absolutely positioned decoration or a grid/flex child that cannot shrink | Compare `document.documentElement.scrollWidth` with `document.documentElement.clientWidth`; inspect the widest element and its computed width | Use fluid widths, `max-width: 100%`, `min-width: 0` on flex/grid children, `overflow-wrap`; keep intentional overflow inside a labelled scroll container | Screenshot at 320 CSS px plus a scroll-width assertion |
| Content clipped at 200% zoom or large text | Fixed heights, `overflow: hidden`, pixel breakpoints tied to text size | Apply 200% text size and 400% page zoom at 1280 px; find clipped nodes | Replace fixed heights with `min-height`; allow wrapping; use relative units and content-driven breakpoints | Re-run the zoom scenario and the keyboard path |
| Focus disappears after a dialog closes or a route changes | Focus not moved into the new context or not restored to the trigger | Read `document.activeElement` before and after; tab from the top | Move focus to the dialog or page heading, contain it where required, restore the trigger on close | Keyboard-only scripted traversal |
| Keyboard trap in a custom widget | No Escape handling, no focus containment rules, hidden focusable nodes | Tab and Shift+Tab through the widget; check `aria-hidden` on focusable elements | Prefer a native element; otherwise follow the APG pattern with Escape, containment and restoration | Traversal with no pointer input |
| Icon-only control has no name | SVG without a label; `title` used as the only name | Inspect the accessibility tree | Add visible text or `aria-label`; hide decorative SVG from the tree | Accessibility-tree inspection |
| Text or boundary contrast fails | Low-contrast token, opacity on disabled state, thin borders | Compute foreground/background contrast in each state | Adjust the token; keep disabled content legible or clearly non-essential; verify 4.5:1 text and 3:1 non-text | Contrast check on default, hover, focus and disabled |
| Status conveyed only by color | Error, selection or availability styled with color alone | View in grayscale and with a screen reader | Add text, icon, shape or programmatic state | Grayscale screenshot and announced state |
| Blank region or permanent spinner | Error and empty paths missing; request has no timeout; promise rejection swallowed | Throttle or force a failure; read console and network | Implement loading, empty, error, retry and timeout; rethrow with cause | Forced-failure scenario and retry |
| An older response overwrites a newer one | No cancellation or request identity; responses resolve out of order | Delay the first request and resolve it after the second | Abort the previous request or ignore results whose key is stale | Test with reversed resolution order |
| Duplicate submission or duplicate records | Pending state not applied; server mutation is not idempotent | Double-click or replay the request | Disable or debounce the action and add a server-side idempotency key | Replay test and one-record assertion |
| Back or forward loses filters or tabs | View state owned only by component state | Navigate away, then use browser back | Make the URL the owner of shareable view state; derive the UI from it | Reload, deep-link and back/forward scenario |
| Refresh resubmits a form | POST response rendered directly; no post/redirect/get or equivalent | Submit, then refresh | Redirect after success or define an explicit resubmission path; keep native form behavior | Refresh scenario after a successful submit |
| Hydration mismatch warning | Time, randomness, locale, viewport or stored state changes the first client render | Diff server HTML against the first client render | Make the first render deterministic; move browser-only values behind a client boundary | Production-like SSR smoke test with console check |
| Layout jumps while images or fonts load | Missing dimensions, late font swap, injected banner | Record CLS and identify shifted elements | Reserve space with `width`/`height` or `aspect-ratio`; use `font-display` deliberately | CLS trace before and after |
| Large contentful paint is slow | Oversized hero image, render-blocking CSS/JS, late discovery | Profile the production build on a throttled profile | Size and prioritize the LCP resource; defer non-critical work | Measured LCP with environment recorded |
| Entry bundle grows after a refactor | Broad barrel import, whole-library import, feature pulled into the shell | Compare production build output and inspect the module graph | Use explicit imports and route-level splitting; re-measure | Bundle report before and after |
| Script executes where HTML should render | `innerHTML`, raw HTML prop or rich-text renderer receives untrusted data | Trace every sink and its input | Escape by default; sanitize with a maintained sanitizer; add CSP as defense in depth | Payload test proves the script does not execute |
| User-supplied link runs script | `javascript:` or unexpected `data:` URL accepted | Inspect the rendered `href` after input | Allowlist schemes and destinations; reject or neutralize the rest | Negative URL test |
| Secret appears in client output | Private value placed in a public environment variable, prop or serialized state | Search the built artifact for the value; inspect the bundle | Remove it, rotate it, and move the decision to a server proxy or endpoint | Artifact scan proves absence |
| Third-party script breaks the page | Blocking load, unhandled exception or CSP mismatch | Disable the script and compare; read the console and CSP report | Load asynchronously, isolate failures, pin and verify integrity; update CSP deliberately | Page works with the vendor unavailable |

## Safe recovery order

1. **Stop the unsafe action.** Do not retry a destructive or non-idempotent operation to test it. If a secret may be exposed, treat it as exposed.
2. **Preserve evidence.** Capture the exact symptom, viewport, zoom, input method, browser version, console output and smallest reproduction. Remove secrets and personal data.
3. **Reduce the case.** Remove unrelated layout, third-party scripts and data until one mechanism remains.
4. **Name the mechanism.** Overflow, ownership, focus, async state, trust boundary, rendering mismatch, resource cost or dependency direction. If you cannot name it, do not edit yet.
5. **Fix at the owning layer.** Do not add `overflow-x: hidden` to hide a layout defect, a global handler to hide an unowned rejection, or a timeout to hide a race.
6. **Add the regression check at the failing layer.** The check must fail before the fix and pass after. Prefer a deterministic scenario over a screenshot alone.
7. **Re-run the wider gates.** Check the other viewports, keyboard path and async states that share the component.

## Recovery anti-patterns

| Shortcut | Why it fails |
|---|---|
| `overflow-x: hidden` on the page | Hides content and focus targets; the layout still overflows |
| Removing the accessibility scanner rule | Hides the finding, not the barrier |
| Suppressing a hydration warning | Leaves divergent markup and event behavior |
| Increasing a timeout to fix a race | Makes the race rarer and harder to reproduce |
| Disabling a boundary or cycle check | Converts a structural defect into an undocumented exception |
| Marking a flaky UI test as skipped | Removes the only evidence for an async path |
| Adding `!important` to win a cascade fight | Signals an ownership or specificity defect that remains |

## Stop conditions

Report `blocked` when:

- the target browser, viewport, assistive technology or locale cannot be exercised;
- the failure requires production data, credentials or a shared environment that is unavailable;
- authorization context is missing for a security-sensitive change;
- a third-party script, component or API cannot be inspected and is the likely cause;
- the fix requires an owner decision on design, API or data ownership.

State what was attempted, the exact command or scenario, the missing evidence, the smallest decision needed, and what remains unverified. Do not present a conditional diagnosis as confirmed.

## Blocked report template

```text
Status: blocked
Surface: <route or component>
Observed: <symptom, viewport, browser, input method>
Attempted: <commands and scenarios>
Missing: <browser, data, credential, owner decision>
Hypothesis: <named mechanism, marked unconfirmed>
Safe next step: <smallest action that produces evidence>
Unverified: <what was not checked>
```

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07.
- MDN, *Accessibility on the web*, accessed 2026-12-07.
- MDN, *Content Security Policy (CSP)*, accessed 2026-12-07.
- web.dev, *Web Vitals*, last updated 2024-10-31. Accessed 2026-12-07.
- web.dev, *Rendering on the web*, last updated 2026-01-05. Accessed 2026-12-07.
