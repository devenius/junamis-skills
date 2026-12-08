# Content and headers

## When to load this reference

Load when user-controlled data reaches a subject, header, HTML body, URL or attachment, or when a template engine, link builder or attachment pipeline is under review. Token lifecycle and tenant isolation are separate references.

## Escape by context

| Sink | Correct treatment | Common mistake |
|---|---|---|
| HTML text | HTML-entity encode `& < > " '` | Using URL encoding in body text |
| HTML attribute | Attribute-encode and quote the value | Unquoted attributes |
| URL path segment | Percent-encode the segment | Concatenating a raw name into a path |
| URL query value | Percent-encode the value, build with a URL API | String concatenation with `&` and `=` |
| CSS value | Avoid user input; if unavoidable, allowlist tokens | Injecting into `style` |
| JavaScript in email | Do not use; email clients block or strip it | Assuming a script runs |
| Plain text | No HTML escaping; keep line structure | Rendering HTML tags into text |
| Header value | Reject CR/LF/NUL; encode per RFC 2047 where needed | Newline from a display name |
| JSON | JSON-encode the whole value | Building JSON with templates |
| Log/analytics field | Structured field, redacted, bounded length | Free-text concatenation |

Use the template engine's contextual autoescaping. If the engine has a raw-output helper, inventory every use and require a reviewer who understands the sink.

## Header injection

A header is a line-oriented protocol. Any CR (`\r`), LF (`\n`) or NUL in a value that becomes a header can create a new header or a new message.

Rules:

- Reject, do not strip silently, in security-sensitive fields so the failure is visible.
- Validate the display name against a conservative character policy; encode the rest.
- Never build `To`, `Cc`, `Bcc`, `From`, `Reply-To`, `Subject` or custom headers by concatenating raw user input.
- Prefer the provider's structured JSON fields over prebuilt header strings.
- Bound header length; an enormous subject is both a rendering and a filtering problem.
- Do not echo a user-supplied `Message-ID` or `References` value without validation.
- Treat newline-like Unicode characters according to the downstream parser; normalize input before validation.

## Template injection

Template injection occurs when user data is interpreted as template syntax.

- Do not compile a template from user input.
- Do not pass user data through a second render pass.
- Keep loops, conditionals and URL construction in code, not in template strings supplied by users.
- For tenant-editable templates, expose a restricted variable model and a sandboxed renderer; never give raw engine access.
- Disable includes, file reads, network access and arbitrary function calls in a tenant template sandbox.
- Render in an isolated context with a timeout and an output size limit.
- Store the rendered output or its hash for dispute resolution, subject to retention.

## Links

| Rule | Reason |
|---|---|
| Absolute HTTPS for calls to action | Relative links break in mail clients |
| Host and scheme from an allowlist | Prevents `javascript:`, `data:` and attacker hosts |
| No open redirect | Your domain must not forward anywhere arbitrary |
| Token links opaque and single-use | Limits replay and enumeration |
| Tracking domain isolated from app cookies | Prevents session leakage |
| No credentials or sensitive data in query strings | URLs leak through referrers, logs and proxies |
| Unsubscribe works without login | Required for a usable opt-out and lower complaints |
| Link text matches destination | Reduces phishing confusion |

When a redirect is unavoidable, sign the destination or store it server-side under an opaque id. Validate at redemption, not only at generation.

## Attachments

| Stage | Control |
|---|---|
| Source | Generate from trusted templates or stored files; never attach a path supplied by a user |
| Type | Allowlist by business need; verify magic bytes, not only extension |
| Name | ASCII-safe, bounded, no separators or traversal sequences |
| Size | Bound per file and total; check the provider's current limit |
| Scan | Malware scan untrusted content; fail closed if the scanner is unavailable |
| Disposition | `attachment` for files; `inline` only for reviewed images with a content id |
| Archive | Do not send encrypted archives; nested archives need a documented policy |
| Executable | Block executables, scripts and macro-enabled documents |
| Retention | Store under the data policy; do not duplicate into event logs |
| Revocation | Prefer a short-lived link when the file may need to be withdrawn |

## Test payloads

Use these in an isolated environment, never against real recipients:

| Field | Payloads |
|---|---|
| Subject | `Hello\r\nBcc: victim@example.com`, Unicode line separator, very long string |
| Display name | `"Brand <script>"`, quote, backslash, CRLF, homoglyph |
| HTML variable | `<img src=x onerror=...>`, `</div><a href=...>`, template syntax `{{...}}`, `${...}` |
| URL parameter | `../`, `%0d%0a`, `//evil.example`, `javascript:`, `data:`, `https://good.example@evil.example` |
| Filename | `../../etc/passwd`, `.exe` with `.pdf` name, right-to-left override, very long name |
| Recipient | Alias with comma, quoted local part, IDN domain, plus tag |
| Locale | Missing translation, RTL text, plural edge case |

Expected: rejected, escaped, or rendered inert. A payload that changes the header set, executes markup, or reaches an unintended host is a failure.

## Output review

- Render HTML and plain text; compare the factual content.
- Inspect raw headers, not only the rendered preview.
- Check every link, including tracking and unsubscribe.
- Confirm the display name and `From` domain are the intended ones.
- Confirm no token or secret appears in the body, headers or URL.
- Confirm attachments have the expected type, name and size.

## Sources

- RFC 5322, *Internet Message Format*, October 2008 — header field syntax and folding. https://www.rfc-editor.org/rfc/rfc5322.html — accessed 2026-12-08.
- RFC 2047, *MIME Part Three: Message Header Extensions for Non-ASCII Text*, November 1996 — encoded words for display names and subjects. https://www.rfc-editor.org/rfc/rfc2047.html — accessed 2026-12-08.
- RFC 3986, *Uniform Resource Identifier (URI): Generic Syntax*, January 2005 — components and percent-encoding. https://www.rfc-editor.org/rfc/rfc3986.html — accessed 2026-12-08.
- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, living page — contextual output encoding. https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Injection Prevention Cheat Sheet*, living page — data versus command separation. https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Unvalidated Redirects and Forwards Cheat Sheet*, living page — redirect allowlists. https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *File Upload Cheat Sheet*, living page — type, name, size and storage controls. https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — accessed 2026-12-08.
