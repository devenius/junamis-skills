# Rendering, XSS and safe URLs

## When to load this reference

Load when untrusted data reaches the DOM, a URL, a style or a rich-text renderer, or when choosing between framework escaping, sanitization and isolation.

## The client sink map

| Sink | Safe default | Escape hatch to review | Evidence of correctness |
|---|---|---|---|
| Element text | Framework text binding or `textContent` | Manual HTML string | Marker renders as text, no element created |
| Attribute | Framework-bound attribute, quoted | Raw attribute string, event handler attribute | Payload stays inside the value |
| URL (`href`, `src`, `action`) | URL API plus scheme/host allowlist | String concatenation | `javascript:` and `data:` rejected, legitimate URL works |
| Raw HTML | Avoid; render text | `dangerouslySetInnerHTML`, `v-html`, `[innerHTML]`, `{@html}` | Only sanitized output, allowlist verified |
| Markdown | Parser with HTML disabled or sanitized | Raw HTML passthrough | Disallowed tag and link scheme removed |
| SVG | Render as an image or sanitize | Inline SVG from users | Script and event attributes removed |
| Style | Fixed classes | User-controlled CSS | No `url()`, `expression()` or escape abuse |
| Script or JSON | Server data, safe serialization | Interpolation into a `<script>` | `<` escaped, no breakout |
| Frame | Allowlisted source, `sandbox` | User-supplied `srcdoc` or URL | Sandbox blocks scripts and top navigation |
| Storage | Non-sensitive UI state | Token or personal data | Sensitive data absent, cleared on logout |

Framework auto-escaping protects text and quoted attributes, not URLs, raw HTML, `srcdoc` or inline script. Find the escape hatches with a code search before assuming the app is safe.

## Choosing a control

1. **Render text as text.** This is the only control with no parser bypass.
2. **Bind attributes through the framework.** Do not assemble HTML strings for convenience.
3. **Parse URLs with the platform.** Construct with `new URL`, then allowlist the scheme and, when relevant, the host. Reject credentials in the URL, unexpected ports and protocol-relative forms where they are not intended.
4. **Sanitize only what must be HTML.** Use a maintained allowlist sanitizer configured for the content model, not a blocklist or a regular expression.
5. **Isolate the hostile case.** For email HTML, uploaded documents or arbitrary web content, use a separate origin or a sandboxed frame with no same-origin privileges.
6. **Keep a server-side boundary.** If the server stores rich HTML, sanitize before storage or at render with one tested implementation; never trust a client-only filter.

## Rich text policy

Define the content model before choosing a library.

| Decision | Safe default | Reason |
|---|---|---|
| Allowed tags | Paragraphs, headings, lists, links, emphasis, code, blockquote | Covers most editorial content |
| Disallowed tags | `script`, `style`, `iframe`, `object`, `embed`, `form`, `input`, `svg`, `math` | Script, navigation and parser edge cases |
| Attributes | `href`, `title`, `alt`, `src` only where needed, `class` from an allowlist | Event handlers and style are injection surfaces |
| URL schemes | `https`, `http`, `mailto`, relative | Blocks `javascript:`, `data:` and `blob:` abuse |
| Links | Add `rel="noopener noreferrer"` on new tabs | Prevents opener access |
| Images | Proxy or allowlist hosts; re-encode | Prevents tracking and parser tricks |
| CSS | Not user-controlled | CSS can exfiltrate and overlay |

Sanitizer output must be inserted as HTML only once. Re-sanitizing already-sanitized output can corrupt content; rendering sanitized HTML as text shows markup to users.

## URL handling

Unsafe URL patterns survive naive prefix checks:

- `javascript:alert(1)` with mixed case or embedded whitespace.
- `data:text/html,...` where a download or frame is expected.
- `//evil.example` protocol-relative URLs.
- Backslashes and encoded separators that the browser normalizes.
- `https://trusted.example@evil.example` userinfo confusion.
- Open redirects through `returnUrl`, `next`, `continue` or locale parameters.

Control: parse, normalize, then compare the scheme and host against an allowlist. Prefer relative paths for internal navigation. Do not echo the rejected value into an error page as HTML.

## Dangerous DOM APIs

| API | Risk | Alternative |
|---|---|---|
| `innerHTML` | Parses and executes markup | `textContent` or a sanitized fragment |
| `outerHTML` | Replaces the element and parses markup | DOM methods |
| `insertAdjacentHTML` | Parses markup at a position | Build nodes explicitly |
| `document.write` | Parser and injection hazards | Render in the framework |
| `eval`, `new Function` | Executes strings | Parse data, dispatch on a map |
| `setTimeout(string)` | Executes strings | Pass a function |
| `srcdoc` | Full document injection | Sandbox and sanitize, or use a separate origin |
| Inline event attributes | String execution context | Add listeners in code |

Trusted Types can make these sinks fail closed where supported. It does not sanitize; it forces the code through a reviewed policy.

## Positive tests

Every security fix needs a legitimate case that still works:

- A display name with an apostrophe, ampersand and non-Latin script renders correctly.
- A rich-text article keeps paragraphs, lists, links and emphasis.
- A URL with query parameters and a fragment survives normalization.
- An embedded payment or SSO frame still loads under the frame policy.
- A markdown code block is not interpreted as HTML.

A control that breaks these will be weakened later. Fix the control, not the content.

## Sources

- OWASP, *Cross Site Scripting Prevention Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP, *HTML5 Security Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
- MDN, *Trusted Types API* (last modified 2026-12-03): https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API
- W3C, *Trusted Types* Working Draft 7 October 2026: https://www.w3.org/TR/trusted-types/
- WHATWG, *URL Living Standard* (living standard, checked 2026-12-08): https://url.spec.whatwg.org/
