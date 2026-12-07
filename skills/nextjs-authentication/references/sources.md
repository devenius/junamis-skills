# Next.js authentication sources

## When to load this reference

Load when checking which official page, version or date supports a session, cookie, CSRF or cache claim, when recording evidence for a review, or when deciding whether a statement is documented, observed in the project or an assumption. Prefer the installed Next.js version and observed behaviour over this register.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [Next.js — Authentication](https://nextjs.org/docs/app/guides/authentication) | Session models, cookie options, optimistic proxy checks, DAL, layout caveats, Server Action and Route Handler checks | Last updated 2026-12-03 | 2026-12-07 |
| [Next.js — Data Security](https://nextjs.org/docs/app/guides/data-security) | DAL, DTOs, taint, direct-POST Server Actions, origin checks, IDOR, auditing | Last updated 2026-11-11 | 2026-12-07 |
| [Next.js — Authentication with Cache Components](https://nextjs.org/docs/app/guides/authentication-with-cache-components) | `use cache: private`, session-derived caching, cache keys and tags | Last updated 2026-12-01 | 2026-12-07 |
| [Next.js — cookies](https://nextjs.org/docs/app/api-reference/functions/cookies) | Async `cookies()`, read/write locations, options, deletion rules | Last updated 2026-11-23 | 2026-12-07 |
| [Next.js — Mutating data](https://nextjs.org/docs/app/getting-started/mutating-data) | Server Functions, direct POST reachability, cookie mutation behaviour | Last updated 2026-10-14 | 2026-12-07 |
| [Next.js — Upgrading to version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | Async request APIs, `middleware` → `proxy`, `cacheComponents`, `revalidateTag`/`updateTag` | Last updated 2026-12-04 | 2026-12-07 |
| [Next.js — Caching](https://nextjs.org/docs/app/getting-started/caching) | Cache scopes, `use cache`, runtime data and invalidation | Last updated 2026-12-03 | 2026-12-07 |
| [React — `cache`](https://react.dev/reference/react/cache) | Per-render memoization and its limits outside a render pass | Living documentation | 2026-12-07 |
| [OWASP — CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | SameSite, origin/Fetch Metadata, token patterns, client-side CSRF | Living document | 2026-12-07 |
| [OWASP — Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Session id entropy, rotation, timeout, logout and revocation | Living document | 2026-12-07 |
| [OWASP — Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | Deny-by-default, least privilege, server-side enforcement | Living document | 2026-12-07 |
| [OWASP — IDOR Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html) | Ownership and object-level authorization | Living document | 2026-12-07 |
| [MDN — Using HTTP cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies) | Cookie scope, lifetime, prefixes and browser behaviour | Living documentation | 2026-12-07 |
| [MDN — Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie) | `HttpOnly`, `Secure`, `SameSite`, `Path`, `Domain`, `Max-Age` | Living documentation | 2026-12-07 |

## Version statements used in this skill

- **Next.js 16** removes synchronous access to `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams`. The authentication examples assume `await cookies()` and async `params`.
- **Next.js 15** introduced async request APIs and kept a deprecated synchronous compatibility path. Do not infer the minor version from the major alone; check `next/package.json`.
- **Next.js 14 and earlier** use synchronous `cookies()` and do not have Server Components or Server Functions. A Pages Router session check belongs in `getServerSideProps`, an API route or a library helper.
- **`middleware` is renamed `proxy` in Next.js 16.** `proxy` runs on the Node.js runtime and its runtime is not configurable; edge middleware remains under the `middleware` convention. This skill treats both as optimistic checks only.
- **`cacheComponents`** replaces the experimental PPR, `dynamicIO` and `useCache` flags in Next.js 16, and `use cache: private` is the documented scope for reads that call `cookies()` or `headers()`. It is not a rename-only change; enabling it can surface build errors for uncached data.
- **`revalidateTag(tag, profile)`** requires a cache-life profile in Next.js 16; `updateTag(tag)` is Server Action-only and provides read-your-writes. Caching behaviour differs in Next.js 15.
- **`fetch` is not cached by default** in Next.js 15 and later, and a Route Handler `GET` is not cached by default. Do not apply older caching assumptions.
- **React `cache`** deduplicates only within a React render pass. Server Actions and Route Handlers are not render passes, so the wrapper does not provide cross-request caching or authorization.

## How to use sources

1. **Prefer the project.** Read the installed version, the lockfile, the actual `Set-Cookie` response and the rendered RSC payload before citing documentation.
2. **Cite the claim, not the topic.** Name the page and the section or date that supports the specific statement.
3. **Separate documented fact, project observation and assumption.** Label the third and do not present it as a framework guarantee.
4. **Do not launder an example.** A documentation snippet is not evidence that the project's flow, proxy topology or cookie policy works. Test it.
5. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
6. **Record the access date.** Living docs and OWASP cheat sheets change; an undated claim cannot be rechecked.
7. **Prefer primary guidance.** The auth library's own docs decide its API; Next.js docs decide framework boundaries; OWASP and MDN decide general web security semantics.

## What this skill does not source

- Password hashing parameters, OAuth/OIDC protocol details, MFA design or authorization-model policy: use `authentication-credentials`, `authentication-oauth-oidc`, `authentication-authorization` or the selected library.
- General threat modelling, penetration testing or incident response: use `security`, `security-auditing` or the reliability skills.
- Deployment-specific CDN, WAF and runtime topology: use `nextjs-deployment` and the hosting provider's primary docs.
- Legal or regulatory conclusions: the project's compliance owner.

## Sources

- Next.js documentation, "How to implement authentication in Next.js", last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js documentation, "How to think about data security in Next.js", last updated 2026-11-11. https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- Next.js documentation, "How to implement authentication with Cache Components", last updated 2026-12-01. https://nextjs.org/docs/app/guides/authentication-with-cache-components — accessed 2026-12-07.
- Next.js documentation, "cookies", last updated 2026-11-23. https://nextjs.org/docs/app/api-reference/functions/cookies — accessed 2026-12-07.
- Next.js documentation, "Mutating data", last updated 2026-10-14. https://nextjs.org/docs/app/getting-started/mutating-data — accessed 2026-12-07.
- Next.js documentation, "How to upgrade to version 16", last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Caching", last updated 2026-12-03. https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- React documentation, "`cache`", living documentation. https://react.dev/reference/react/cache — accessed 2026-12-07.
- OWASP Cheat Sheet Series, "Cross-Site Request Forgery Prevention", "Session Management", "Authorization" and "Insecure Direct Object Reference Prevention", living documents. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- MDN Web Docs, "Using HTTP cookies" and "Set-Cookie", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — accessed 2026-12-07.
