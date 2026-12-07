# Input-to-sink controls

## When to load this reference

Load this reference when you have identified untrusted input and need the correct control for a specific sink. It covers HTML, URL, JavaScript, CSS, SQL, NoSQL, shell, template, file, parser and log sinks, with the bypass that each control must survive.

## Source inventory

Validation at the boundary is not encoding at the sink. Inventory every source, then follow it; a value may be validated as an email and still be interpolated into HTML.

| Source | Examples | Typical mistake |
|---|---|---|
| Path and query | IDs, slugs, `returnUrl`, `callbackUrl`, filters, sort keys | Treating a path segment as numeric without parsing it. |
| Headers | `Host`, `Origin`, `Referer`, `X-Forwarded-*`, locale, user agent | Trusting a proxy header the client can set. |
| Cookies | Preferences, tenant hints, feature flags | Trusting a tenant or role cookie without a server-side check. |
| Body | JSON, form fields, GraphQL variables, nested objects | Allowing operator keys such as `$ne` or `__proto__` through. |
| Files | Multipart uploads, filenames, archive entries, image metadata | Trusting the extension, MIME type or dimensions. |
| Messages | Webhook payloads, queue events, imported CSV, email | Assuming the producer validated the data. |
| Third-party markup | Embed codes, SVG, HTML email, markdown | Sanitizing with a permissive allowlist. |

## Encoding by context

| Context | Control | What must not survive |
|---|---|---|
| HTML text | HTML-entity encode `& < > " '` or use the framework's auto-escape. | A tag opening, an entity that decodes into markup. |
| HTML attribute | Quote the attribute and encode for the attribute context. | An unquoted value, an event handler, a `javascript:` URL. |
| URL component | Percent-encode per component; allowlist the scheme and host for navigations. | `javascript:`, `data:`, `//host`, backslash, encoded separators. |
| JavaScript string | JavaScript-encode; avoid inline script and `eval`. | `</script>`, quote breakout, template literal interpolation. |
| JSON in HTML | `JSON.stringify`, escape `<`, `>`, `&`, and use a non-executable script type where possible. | `</script>` closing the block, U+2028/U+2029 handling. |
| CSS | Avoid user CSS; encode and restrict `url()`. | `expression()`, `url(javascript:...)`, escape sequences. |
| SQL | Bind parameters; allowlist identifiers and sort directions. | Concatenation, `ORDER BY` interpolation, comment markers. |
| NoSQL | Typed query objects; reject operator keys and dotted paths. | `$ne`, `$gt`, `$where`, prototype keys. |
| Shell | Argument array, fixed executable, no shell. | `sh -c`, metacharacters, leading `-` in filenames. |
| Template | Do not compile untrusted templates; use a logic-less engine or sandbox. | Template syntax evaluated as code. |
| File path | Canonicalize, resolve, verify a base prefix, reject traversal and symlinks. | `..`, encoded separators, null bytes, absolute paths. |
| Header or log | Reject CRLF, encode, use structured fields and redaction. | Newline injection, forged log lines, secret values. |

## HTML and XSS

1. Leave framework auto-escaping on. Find the escape hatches: raw HTML helpers, `dangerouslySetInnerHTML`, `innerHTML`, `v-html`, `|safe`, `{!! !!}` and template filters.
2. Encode at render time. Store the original value; escaping at write time breaks search, exports and other contexts.
3. For rich text, use a maintained sanitizer with an allowlist of tags, attributes and URL schemes. Remove `script`, `style`, `iframe`, `object`, `embed`, event handlers and `srcdoc` unless the feature genuinely needs them.
4. Sanitize wherever the content is rendered; sanitizing only on input is bypassed by direct API writes and later renderers.
5. Isolate untrusted documents: a separate origin or sandboxed frame, `Content-Disposition: attachment` for downloads, and a CSP that blocks script on the preview origin.
6. Review DOM sinks: `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `Function`, string timers, `location` assignment and framework wrappers around them.

## URL and redirect

- Parse with a maintained URL parser, then allowlist scheme and host. Do not decide with `startsWith("/")`: `//evil.example` and `/\evil.example` are interpreted as cross-origin by browsers.
- For internal return paths, accept only relative paths that resolve inside the application, or an exact host allowlist. Reject `javascript:`, `data:`, `vbscript:`, `file:` and unknown schemes.
- Encode query values as components; do not concatenate raw values into a URL.
- For `postMessage`, check `event.origin` exactly and `event.source`; validate the message shape and ignore unknown types. Set `rel="noopener"` on new windows.

## SQL, NoSQL and ORM

- Use prepared statements or bound parameters for values. Identifiers, table names, column names and sort directions cannot be bound; allowlist them.
- With an ORM, use the query-object API, not raw string fragments. Audit raw escape hatches and migrations separately.
- For NoSQL, reject keys beginning with `$` or containing `.` unless the schema explicitly allows them; disable server-side JavaScript evaluation such as `$where`.
- For LDAP filters and XPath, escape the library's metacharacters or avoid dynamic expressions; allowlist attributes, never concatenate user input.

## Shell and process execution

- Prefer an argument array with a fixed executable: `execFile`/`spawn` without a shell, or the language equivalent.
- Never interpolate a filename or user string into a shell command. If a shell is unavoidable, allowlist the arguments and reject metacharacters at the boundary.
- Pass options before user arguments where the CLI supports it, and reject values beginning with `-` when they are positional data.

## Templates and expression languages

- Do not compile or evaluate user-supplied templates. If a "custom format" feature needs it, use a logic-less template language with a restricted data model and no function access.
- Do not pass user input as the template source; pass it as data.
- Restrict expression languages in rules engines, spreadsheet imports and report builders; a formula is code.

## Files, paths and archives

- Decode once, normalize, resolve against a fixed base, and verify the resolved path is inside it with a separator-aware check.
- Reject absolute paths, `..`, null bytes and symlinks that escape the base. Do not trust a client-supplied filename.
- Generate a random storage name; keep the original name only as metadata for display.
- For archives, validate every entry name, reject absolute and parent paths, cap entry count, total uncompressed size, per-entry size and compression ratio, and reject symlinks or special files.

## Parsers and deserialization

- Prefer JSON or another data-only format with a schema. Do not deserialize native objects from untrusted input: pickle, Java serialization, .NET binary formatters, PHP `unserialize` and unsafe YAML loaders.
- Disable XML external entities and DTD processing; use a hardened parser and cap entity expansion.
- Reject prototype-pollution keys (`__proto__`, `constructor`, `prototype`) in object merges; use null-prototype objects or maps, and validate the schema.
- Set depth, token, size and time limits before parsing. A limit enforced after the full document is loaded is not a memory defence.

## Headers and logs

- Reject CRLF in any value that becomes a header; use the platform API rather than string concatenation.
- Encode filenames in `Content-Disposition` and prefer `attachment` for untrusted content.
- Use structured logging with fixed fields, encode newlines, and redact tokens, cookies, authorization headers and personal data.

## Review drill

- [ ] Every input source is listed, including headers, files, queue messages and deep links.
- [ ] Every sink has a named control and an owner; encoding happens at output, not at storage.
- [ ] Identifiers, sort keys, redirect targets and outbound URLs use allowlists.
- [ ] Archives and parsers cap work before parsing; every denied and allowed path has a test.

## Sources

- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Injection Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *DOM based XSS Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *File Upload Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Deserialization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html — accessed 2026-12-07.
- MITRE, *CWE-79*, *CWE-89* and *CWE-943* — current entries; accessed 2026-12-07.
