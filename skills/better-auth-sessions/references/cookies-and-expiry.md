# Better Auth cookies, expiry and cookie cache

## When to load this reference

Load when setting session lifetime, freshness or cookie attributes, choosing a cookie-cache strategy, or explaining why a revoked session still works on another device. It covers the Better Auth configuration surface and the observed behaviour. Protocol-neutral cookie theory is in `authentication-sessions/references/cookies.md`.

## Cookie inventory

| Cookie | Present when | Contents |
|---|---|---|
| `session_token` | Always | Opaque signed session identifier; the server-side record is the authority. |
| `session_data` | `session.cookieCache.enabled` is true | Cached session payload in the configured strategy. |
| `dont_remember` | Remember-me behavior | Flag recording that the user declined a persistent session. |
| `two_factor` | Two-factor plugin | Pending challenge state before the session is complete. |
| Plugin cookies | Multi-session, OAuth state, account cookie | Plugin-specific state; each needs its own scope review. |

The default name format is `${cookiePrefix}.${cookie_name}` with prefix `better-auth`. Changing the prefix or names changes the observed cookie and must be coordinated with any proxy or test that looks for it.

## Attribute checklist

- [ ] `HttpOnly` present on `session_token` and `session_data`.
- [ ] `Secure` present in production; confirmed through the real proxy or CDN.
- [ ] `SameSite` deliberate; `Lax` is the documented default, `None` requires `Secure` and a cross-site reason.
- [ ] `Domain` omitted for host-only; a parent domain is a trust decision over every subdomain.
- [ ] `Path` matches where the app and auth handler live.
- [ ] Expiry is consistent with `expiresIn`; the browser cookie does not outlive the server policy without a reason.
- [ ] Deletion uses the same name, path and domain as creation.
- [ ] Cookie prefix collision checked when several apps share a host.

If `crossSubDomainCookies` is enabled, list every host that will receive the cookie and confirm none is untrusted, preview-only or user-content. Safari may block a cross-domain auth API as a third-party cookie; a reverse proxy on the app's own domain or a shared parent domain is the documented remedy.

## Lifetime configuration

| Option | Meaning | Default to verify |
|---|---|---|
| `session.expiresIn` | Session record lifetime in seconds | 604800 (7 days) |
| `session.updateAge` | Interval after which use extends expiry | 86400 (1 day) |
| `session.freshAge` | Window in which a session counts as fresh | 86400 (1 day) |
| `session.disableSessionRefresh` | Stop sliding refresh | `false` |
| `session.deferSessionRefresh` | GET stays read-only and returns `needsRefresh` | `false` |

Write the policy as a sentence a reviewer can test:

> A session is valid for at most N days. Activity extends it by `expiresIn` at most once per `updateAge`. Sensitive actions require a session created within `freshAge`. A revoked session stops working within X seconds, where X is the larger of the store propagation delay and the cookie-cache `maxAge`.

A sliding session with no absolute cap is a decision, not an accident. If the product needs one, record it and the risk owner.

## Cookie cache

| Strategy | Encoding | Readable by client | Size | Use when |
|---|---|---|---|---|
| `compact` | Base64url + HMAC-SHA256 | Yes | Smallest | Default performance choice for internal use. |
| `jwt` | Standard JWT, HS256 by default | Yes | Medium | Interoperability with JWT tooling; can use JWKS with the JWT plugin option. |
| `jwe` | Encrypted, A256CBC-HS512 with HKDF | No | Largest | Sensitive payload or a requirement to hide session data. |

All three are tamper-proof; the differences are size, readability and interoperability. Enabling the cache is the risk decision, not the strategy.

```ts
session: {
  cookieCache: {
    enabled: true,
    maxAge: 5 * 60,        // seconds; the revocation window on other devices
    strategy: "compact",
  },
}
```

Rules:

- The cache is a performance optimization, not a second source of truth.
- A revoked session can remain accepted from a cached cookie until `maxAge` expires, because the server cannot delete another device's cookie.
- Bypass it for high-assurance reads with `disableCookieCache: true` on `getSession`, client or server.
- Some sensitive plugin operations check the database record even while the cache is valid; do not generalise that to your own application checks.
- Cache `maxAge` that exceeds the session lifetime is a configuration smell.
- In stateless mode, changing `cookieCache.version` invalidates all sessions on the next deploy. That is a blunt instrument, not routine rotation.

## Stateless and secondary storage interaction

| Setup | Session authority | Revocation |
|---|---|---|
| Database only | Database record | Immediate lookup |
| Stateless (no database) | Signed or encrypted cookie | Only by expiry or a version change |
| Secondary storage, database not stored | Store entry | Immediate at the store; eviction ends sessions |
| Secondary storage plus `storeSessionInDatabase` | Store first, database fallback | Immediate at the store; durable copy remains |
| Cache plus any of the above | Cookie cache first | Up to `maxAge` late on other devices |

Stateless mode is a deliberate trade for a database-less deployment. Most plugins require a database. Do not present it as the default for a multi-device product that needs revocation.

## Diagnosing lifetime bugs

1. Capture `Set-Cookie` and the session record's `expiresAt` at the same moment.
2. Compare the browser expiry, `expiresIn` and the record. A mismatch identifies which layer is wrong.
3. Wait past `updateAge` and make a request; confirm whether expiry moved and by how much.
4. Create a session, revoke it, and immediately read it from a second client. If it still works, the cache or store propagation is the cause.
5. Change the clock in a test environment, not production, to test absolute boundaries.
6. Confirm whether reads are served by a replica that cannot perform the refresh write.

Version note: cookie names, defaults and cache strategies change between releases. The observed response and the installed types outrank this page.

## Sources

- Better Auth, *Session management* — expiry, freshness, cookie cache strategies, stateless mode and secondary storage, https://www.better-auth.com/docs/concepts/session-management — accessed 2026-12-08.
- Better Auth, *Cookies* — names, prefix, attributes, cross-subdomain and Safari behaviour, https://www.better-auth.com/docs/concepts/cookies — accessed 2026-12-08.
- Better Auth, *Options reference* — `session`, `advanced.cookies`, `defaultCookieAttributes`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — accessed 2026-12-08.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011, https://www.rfc-editor.org/rfc/rfc6265 — accessed 2026-12-08.
