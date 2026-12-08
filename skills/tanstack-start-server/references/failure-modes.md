# Failure modes and recovery

## Authorization

| Symptom | Cause | Recovery |
|---|---|---|
| Private data returned without a session | Guard only in `beforeLoad` or hidden UI | Add `authMiddleware` or an in-handler check; add a negative test |
| User can read another tenant's row | ID shape validated, membership not checked | Authorize the specific resource against the session principal |
| Admin action available to a normal user | Permission checked only in the client | Check permission server-side in the function or middleware |
| Client-sent context trusted | `sendContext` treated as identity | Load the session from a cookie plus lookup; validate client context |

## Validation and serialization

| Symptom | Cause | Recovery |
|---|---|---|
| Handler receives wrong shape | No validator or a cast | Add a schema validator; narrow `data` |
| Serialization type error | Returning a class instance, function or over-broad row | Return a plain DTO |
| Runtime serialization failure despite `strict: false` | Option only relaxes types | Make the value actually serializable |
| Excessive payload | Returning the whole row or list | Select only client-needed fields |

## Sessions and CSRF

| Symptom | Cause | Recovery |
|---|---|---|
| Cross-site request accepted | `src/start.ts` added without CSRF middleware | Re-add `createCsrfMiddleware` or equivalent origin checks |
| Cookie visible to JavaScript | Missing `HttpOnly` | Set `HttpOnly`, `Secure`, `SameSite`, `Path=/` |
| Session valid after logout or password change | No revocation/rotation | Revoke all sessions and reissue |
| Login reveals which emails exist | Different message, status or timing | Identical response and dummy hash verification |
| Brute-force succeeds | No rate limit | Add per-IP and per-account limits |
| Env undefined in production | Module-scope read on an edge runtime | Read `process.env` inside the handler |
| `Set-Cookie` overwritten | `setResponseHeader('Set-Cookie', ...)` | Use `setCookie` or `appendResponseHeader` |

## Caching

| Symptom | Cause | Recovery |
|---|---|---|
| One user's data served to another | `public` cache on a session response | Use `private`/`no-store`; add `Vary` |
| Stale personalized page | CDN caches SSR HTML | Vary by cookie or disable caching for that route |

## Build and runtime

| Symptom | Cause | Recovery |
|---|---|---|
| Server-only import in client bundle | Client module imports `.server.ts` | Move it behind a server function |
| Middleware does not run | Wrong type or not wired in `src/start.ts` | Check request vs function scope and the chain |
| API exists in docs but not locally | Older 1.x | Check resolved version; state the upgrade prerequisite |
| Known vulnerability | Old server core | Upgrade, confirm the resolved version, rebuild, redeploy |

## Reporting

Report the endpoint, the versions observed, the failing request and the expected authorization rule. When blocked, say what evidence or access is missing. Never claim a security test passed unless it ran.
