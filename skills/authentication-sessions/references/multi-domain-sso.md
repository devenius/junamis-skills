# Multi-domain SSO cookies

## When to load this reference

Load when one login must cover several hostnames or registrable domains, when a session cookie is set on a parent domain, when an SSO portal's cookie does not reach an application, or when you are configuring Authelia's `session.cookies` and Redis-backed sessions.

## The design problem

A cookie is shared across hosts only when its `Domain` attribute covers them. Sharing is a trust decision: every host that receives the cookie can read it unless it is `HttpOnly`, and every host that can set it can overwrite it.

| Scope | Reaches | Trade-off |
|---|---|---|
| Host-only (no `Domain`) | Exactly one host | Safest; use `__Host-` where possible. |
| Parent domain (`Domain=example.com`) | Every subdomain, including marketing, previews and user content | Convenient SSO, broad exposure. |
| Separate cookie per domain | Only the configured domains | More moving parts, explicit trust boundary. |

Rules that apply regardless of product:

- A parent-domain cookie crosses every subdomain trust boundary. Isolate untrusted subdomains on another registrable domain, or do not share the session.
- Two cookies with the same name on different scopes are both sent; the server may read the wrong one ("cookie tossing"). Pick distinct names or a single deliberate scope.
- Logout must delete every scope that login created: same name, `Path`, `Domain` and prefix. Deleting only `/` leaves a live cookie elsewhere.
- `__Host-` requires `Secure`, `Path=/` and no `Domain`, so it cannot be used for cross-subdomain SSO.
- `SameSite=None` is required for some cross-site flows but widens CSRF exposure; keep origin checks and CSRF tokens.

## Authelia session cookies

Authelia authorizes access to protected sites with session cookies. `session.cookies` is a list of cookie-domain entries, each with its own settings. A domain that is not configured is denied. (Authelia 4.39.28, released 2026-09-17; session docs updated 2026-09-25.)

```yaml
session:
  secret: '<64+ random characters>'
  cookies:
    - domain: 'example.com'
      authelia_url: 'https://auth.example.com'
      default_redirection_url: 'https://www.example.com'
```

| Option | Requirement |
|---|---|
| `domain` | A standard-use hostname (no port) for which a public CA will issue a certificate. It must be a suffix of, or exactly match, the `authelia_url` hostname, contain at least one dot, and not be a public suffix (`duckdns.org`) or a special-use name (`localhost`). Browsers refuse cookies for public suffixes. |
| `authelia_url` | Required per domain. The root URL of Authelia for that cookie domain, using `https://`. It must be able to read and write the cookie for `domain`; include the path when the portal is served under a subpath. |
| `default_redirection_url` | Optional landing page when visiting Authelia directly; must be able to read the cookie and must differ from `authelia_url`. |
| `same_site` | Defaults to `lax`. `none` is not recommended unless you trust every protected app; `strict` breaks many inbound-link flows. |
| `inactivity`, `expiration`, `remember_me` | Per-domain idle, absolute and remember-me lifetimes; inherit the global values unless set. |

If Authelia is at `https://auth.example.com`, a valid `domain` is `auth.example.com` or `example.com`. Two hosts under a public suffix such as `app.example.duckdns.org` cannot share a cookie, because `duckdns.org` is on the Public Suffix List.

## Redis and session encryption

- `session.secret` encrypts session data stored in Redis. Use a random value of 64 or more characters and keep it out of the repository.
- The in-memory provider is the default and is stateful; it is not suitable for high availability or multiple replicas. Redis is recommended for production and required for a stateless HA deployment. Redis Sentinel is supported for HA.
- Changing `session.secret` makes existing encrypted session records unreadable. Treat rotation as a planned global logout (engineering inference from the encryption role, not a documented migration command).
- `authelia_url` and `domain` affect where the browser sends the cookie; Redis affects whether the server can still resolve it. Diagnose them separately.
- Protect Redis: it holds bearer-equivalent session material. Require authentication, restrict network access, and use TLS where the connection crosses a trust boundary.

## Failure modes

| Symptom | Likely cause | Check |
|---|---|---|
| Login loop on one subdomain | Cookie domain does not cover it, or `authelia_url` is wrong for that domain | `Set-Cookie` scope; configured `session.cookies` entry |
| Works on `app.example.com`, not `admin.example.com` | Only one domain configured, or a host-only cookie | Add the domain deliberately and review trust |
| Cookie rejected entirely | `domain` is a public suffix or `localhost` | Public Suffix List; browser devtools |
| Random logouts across replicas | Memory session provider, or Redis unavailable | Provider config, Redis health, `session.secret` consistency |
| Everyone logged out after deploy | `session.secret` changed | Secret history; re-login required |
| Logout leaves a usable session | Cookie scope deleted does not match creation | Delete each `Domain`/`Path`; revoke server state |

## Verification

- Inspect `Set-Cookie` on login and logout for every configured domain.
- Confirm the cookie is not sent to an untrusted sibling subdomain.
- Stop one replica or the Redis instance and confirm the documented failure behaviour, not an accidental silent login.
- Confirm that a changed `session.secret` invalidates old sessions in a test environment before rotating it in production.

## Sources

- Authelia, *Session* configuration, https://www.authelia.com/configuration/session/introduction/ — page updated 2026-09-25; accessed 2026-12-09.
- Authelia, *Session Redis* configuration, https://www.authelia.com/configuration/session/redis/ — accessed 2026-12-09.
- Authelia releases, https://github.com/authelia/authelia/releases — 4.39.28 released 2026-09-17; accessed 2026-12-09.
- Public Suffix List, https://publicsuffix.org/list/ — accessed 2026-12-09.
- MDN, *Set-Cookie* and *Cookies*, https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — living documentation; accessed 2026-12-09.
