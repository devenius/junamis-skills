# Next.js interception sources

## When to load this reference

Load when checking which official page, version or date supports a naming, runtime, matcher, redirect or header claim; when recording evidence for a migration; or when deciding whether a statement is documented, observed in the project or an assumption. Prefer the installed Next.js version and the real response over this register.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [Next.js — proxy.js](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) | File convention, function export, matcher grammar, runtime, execution order, cookies, CORS, `waitUntil`, migration | Last updated 2026-12-01 | 2026-12-07 |
| [Next.js — Upgrading to version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | `middleware` → `proxy`, Node-only proxy, renamed flags, codemod | Last updated 2026-12-04 | 2026-12-07 |
| [Next.js — redirects](https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects) | Config redirects, 307/308, `has`/`missing`, path matching, ordering | Last updated 2026-12-04 | 2026-12-07 |
| [Next.js — rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites) | Internal/external rewrites, `beforeFiles`/`afterFiles`/`fallback`, path matching | Last updated 2026-12-04 | 2026-12-07 |
| [Next.js — headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers) | Response headers, override behaviour, security-header examples | Last updated 2026-12-04 | 2026-12-07 |
| [Next.js — NextResponse](https://nextjs.org/docs/app/api-reference/functions/next-response) | `redirect`, `rewrite`, `next`, cookies, request versus response headers | Last updated 2025-12-04 | 2026-12-07 |
| [Next.js — Redirecting](https://nextjs.org/docs/app/guides/redirecting) | Choosing `redirect`, `permanentRedirect`, `useRouter`, config redirects or proxy | Last updated 2026-11-23 | 2026-12-07 |
| [Next.js — Content Security Policy](https://nextjs.org/docs/app/guides/content-security-policy) | Nonce in proxy, dynamic rendering requirement, CSP without nonces, SRI status | Last updated 2026-11-16 | 2026-12-07 |
| [Next.js — Authentication](https://nextjs.org/docs/app/guides/authentication) | Optimistic proxy checks, matcher guidance, no database in proxy | Last updated 2026-12-03 | 2026-12-07 |
| [Next.js — Self-hosting](https://nextjs.org/docs/app/guides/self-hosting) | Proxy support when self-hosting; static-export alternatives | Last updated 2026-12-03 | 2026-12-07 |
| [OWASP — Unvalidated Redirects and Forwards](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html) | Open-redirect risks and allowlist validation | Living document | 2026-12-07 |
| [OWASP — HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) | Security-header baseline and caveats | Living document | 2026-12-07 |
| [MDN — Redirections in HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections) | 301/302/307/308 semantics and method preservation | Living documentation | 2026-12-07 |
| [MDN — HTTP headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers) | Header semantics, forwarded headers, caching | Living documentation | 2026-12-07 |

## Version statements used in this skill

- **Next.js 16** deprecates `middleware` and renames the convention to `proxy`. The `proxy` function runs on the Node.js runtime and cannot be configured to edge; `runtime` in the proxy file throws. Edge support requires keeping `middleware`.
- **Configuration flags were renamed.** `skipMiddlewareUrlNormalize` becomes `skipProxyUrlNormalize` in Next.js 16. Search for other `middleware`-named options in the installed version rather than applying a blanket rename.
- **Next.js 15** still uses `middleware`. Edge is the default; Node.js runtime support was experimental in 15.2 and stable in 15.5. Check the exact minor.
- **Next.js 13–14** use `middleware` with `experimental-edge`/`edge` and flags such as `skipMiddlewareUrlNormalize`. There is no `proxy` convention.
- **Static export has no proxy support.** Do not promise a redirect or header rule that depends on `proxy.ts`; use the host or a client route.
- **A matcher is not optional for correctness.** Without one, the function runs on every request, including `_next/static`, `_next/image` and public assets. Even when `_next/data` is excluded, Next.js may still invoke proxy for those routes.
- **Server Functions are POSTs to the route where they are used.** Excluding a path from the matcher also skips proxy for actions on that path; this is why authorization must live inside the action and DAL.
- **Config redirects use 307/308.** `permanent: true` is a `308`, `false` is a `307`; both preserve the method. `proxy` can return other statuses, but a permanent status is cached by clients.
- **Nonce-based CSP requires dynamic rendering.** Current docs state that PPR is incompatible with nonce-based CSP, and SRI/hash-based CSP is version- and bundler-dependent.
- **Header values can be overridden.** In `next.config`, the last matching key wins; `NextResponse.next({ headers })` targets the client and can override framework expectations, while `{ request: { headers } }` forwards upstream.

## How to use sources

1. **Prefer the installed version.** Read `next/package.json`, the actual file name and the effective config from the running app.
2. **Cite the page and date.** A claim about `proxy` is not evidence for a Next.js 14 project.
3. **Separate documented fact, project observation and assumption.** Label the third.
4. **Test the response.** A documented matcher or status code is not proof that the project's CDN, locale prefix or preview host behaves the same way.
5. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
6. **Record the access date.** Living docs and OWASP cheat sheets change.
7. **Prefer the primary source.** Next.js docs decide the framework convention; the hosting provider decides CDN ordering and forwarded headers; MDN decides HTTP semantics.

## What this skill does not source

- Session verification, roles, tenant membership or mutation authorization: use `nextjs-authentication`, the DAL and the auth library.
- Endpoint contracts, body validation, error shapes and domain JSON: use `nextjs-backend`.
- Route architecture, locale segment design and rendering strategy: use `nextjs-architecture` and `nextjs-rendering`.
- CDN, container, platform and runtime topology: use `nextjs-deployment` and the provider's primary docs.
- Threat modelling, penetration testing or incident response: use `security`, `security-auditing` or the reliability skills.

## Sources

- Next.js documentation, "proxy.js", last updated 2026-12-01. https://nextjs.org/docs/app/api-reference/file-conventions/proxy — accessed 2026-12-07.
- Next.js documentation, "How to upgrade to version 16", last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "redirects", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects — accessed 2026-12-07.
- Next.js documentation, "rewrites", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites — accessed 2026-12-07.
- Next.js documentation, "headers", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/headers — accessed 2026-12-07.
- Next.js documentation, "NextResponse", last updated 2025-12-04. https://nextjs.org/docs/app/api-reference/functions/next-response — accessed 2026-12-07.
- Next.js documentation, "How to handle redirects in Next.js", last updated 2026-11-23. https://nextjs.org/docs/app/guides/redirecting — accessed 2026-12-07.
- Next.js documentation, "How to set a Content Security Policy (CSP)", last updated 2026-11-16. https://nextjs.org/docs/app/guides/content-security-policy — accessed 2026-12-07.
- Next.js documentation, "How to implement authentication in Next.js", last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js documentation, "Self-hosting", last updated 2026-12-03. https://nextjs.org/docs/app/guides/self-hosting — accessed 2026-12-07.
- OWASP Cheat Sheet Series, "Unvalidated Redirects and Forwards" and "HTTP Headers", living documents. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- MDN Web Docs, "Redirections in HTTP" and "HTTP headers", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections — accessed 2026-12-07.
