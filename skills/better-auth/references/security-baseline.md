# Better Auth security baseline

## When to load this reference

Load when a new Better Auth integration needs a safe starting posture, or when reviewing an existing one for secrets, origins, cookies, rate limiting and plugin guardrails. It lists the Better Auth-specific settings and the evidence to observe; it is a baseline, not the full policy. Origin, linking, MFA and plugin-authorization depth belongs to `better-auth-security`. Session lifetime and revocation depth belongs to `better-auth-sessions`; credential algorithms, OAuth validation and authorization models belong to the `authentication-*` skills.

## Baseline settings

| Setting | Safe baseline | Why |
|---|---|---|
| `secret` | Environment-provided, at least 32 high-entropy characters | Signs and encrypts cookies and tokens; a weak or committed value breaks everything. |
| `secrets` / `BETTER_AUTH_SECRETS` | Versioned list during rotation | New data uses the current key; old data stays decryptable. |
| `baseURL` | Explicit canonical HTTPS origin per environment | Drives cookie origin, callbacks and email links. |
| `trustedOrigins` | Exact production and staging origins | Origin checks block CSRF and open redirects. |
| `advanced.useSecureCookies` | Leave the production default; force only with a reason | Secure cookies must travel over HTTPS. |
| `advanced.crossSubDomainCookies` | Disabled unless several trusted hosts need one session | A parent-domain cookie reaches every subdomain. |
| `advanced.disableCSRFCheck` | Never `true` | Removes origin and Fetch Metadata protection. |
| `advanced.disableOriginCheck` | Never `true` | Removes redirect validation and also CSRF protection. |
| `rateLimit` | Enabled in production with stricter rules on sign-in, reset and OTP | Built-in defaults are the floor, not a tuning. |
| `advanced.ipAddress` | Only headers your proxy sets and replaces | Client-supplied forwarding headers make limits spoofable. |
| `advanced.trustedProxyHeaders` | Only behind a trusted proxy | Forged headers can change the derived base URL. |

## Trusted origins

- List exact scheme and host: `https://app.example.com`, `https://staging.example.com`.
- Do not leave `http://localhost:*` in a production configuration.
- Do not use `*.example.com` to cover preview deployments; each preview becomes a trusted origin and can drive authenticated requests.
- If previews must work, give them a dedicated auth instance, database and secret, or an explicit per-preview allowlist.
- Remember that `allowedHosts` in a dynamic `baseURL` is automatically added to trusted origins.
- Relative callback and redirect paths must start with a single `/`; protocol-relative and encoded-separator paths are rejected for a reason.

## Cookies

| Property | Better Auth behaviour to verify | Check |
|---|---|---|
| Name | `${cookiePrefix}.${cookie_name}`; default prefix `better-auth`; core names `session_token`, `session_data`, `dont_remember` | Observed `Set-Cookie`, and whether a custom prefix collides. |
| `HttpOnly` | Set on auth cookies | Not readable by script. |
| `Secure` | Set in production, or when the base URL is HTTPS | Present on the deployed response. |
| `SameSite` | `Lax` is the documented default | Confirm a cross-site flow actually needs `None`. |
| `Domain` | Host-only unless cross-subdomain is enabled | No parent-domain leak to untrusted hosts. |
| Lifetime | Session cookie plus server-side `expiresIn` | No indefinite browser cookie hiding an expired server session. |

Inspect the real response through the actual proxy or CDN. A local `next dev` response is not evidence for production flags.

## Rate limiting and abuse

- Keep the built-in limiter on in production; it is off by default in development.
- Add stricter custom rules for sign-in, sign-up, password reset, OTP and verification resend.
- Store counters in secondary storage or the database when several instances serve traffic; in-memory counters do not coordinate.
- Ensure the client IP comes from a header the proxy overwrites, or list the proxy CIDRs in `trustedProxies`.
- Treat a rate-limit hit as an auth event to monitor, not only a `429` to return.

## Secrets and rotation

1. Generate a new secret with a CSPRNG (`openssl rand -base64 32`).
2. Add it as the current version through `secrets` or `BETTER_AUTH_SECRETS`, keeping the previous version for decryption.
3. Deploy every node that shares auth data together.
4. Verify new sessions and encrypted values use the new key.
5. Remove the old version only after the documented window.
6. For a leaked secret, treat it as disclosed: rotate first, then investigate and clean artifacts.

Pending OAuth or SAML state started before a key cutover may need to be restarted; read the release-specific guidance rather than assuming continuity.

## OAuth and account linking guardrails

- Register exact provider callback URLs per environment.
- Keep provider client secrets server-side; they are not `NEXT_PUBLIC_*` values.
- Review `accountLinking`: implicit linking on a matching email is a takeover path when the email is unverified. Prefer verified email plus an explicit link action, and consider `disableImplicitLinking`.
- Review `trustedProviders`; a broad list widens the linking surface.
- Map provider profiles only into fields that are safe for provider input. Mark server-owned fields such as `role` with `input: false`.

## Plugin guardrails

| Plugin | Security question before enabling |
|---|---|
| `twoFactor()` | Which sign-in methods are challenged, and what is the recovery path? Passwordless sign-in is not gated by default. |
| `organization()` | Are roles enforced on application resources, or only stored in the membership table? |
| `admin()` | Who may impersonate, is it audited, and can the impersonated session reach sensitive actions? |
| `passkey()` | Runtime floor, algorithm allowlist and recovery when the authenticator is lost. |
| `apiKey()` | Scopes, expiry, storage and revocation; not a substitute for user authorization. |
| `jwt()` | Key custody, algorithm and audience validation by the verifier. |
| `customSession()` | Custom fields may bypass cookie caching; do not use it to inject authorization that must be fresh. |

Installing a plugin adds capability, not application authorization. Every protected resource still needs an explicit server-side check.

## Review checklist

- [ ] Secret from the environment, production startup fails when missing, no secret in the client bundle.
- [ ] `baseURL` canonical and HTTPS; handler path agrees with client and provider registration.
- [ ] Exact trusted origins; no production localhost, no shared preview wildcard.
- [ ] `Set-Cookie` observed with `HttpOnly`, `Secure`, deliberate `SameSite` and narrow domain.
- [ ] CSRF and origin checks enabled; no compensating "temporary" bypass.
- [ ] Rate limits enabled and stricter on credential, reset and OTP routes.
- [ ] Client IP derived from a trusted header or proxy chain.
- [ ] Account linking requires verification or explicit action.
- [ ] Plugin list reviewed for who can sign in, elevate, impersonate or call an API.
- [ ] Rotation and leak procedure named, with the user as the executor.

Version note: cookie defaults, CSRF implementation and plugin behaviour change between releases. Observe the deployed response and read the changelog for the installed version before asserting a flag or default.

## Sources

- Better Auth, *Security reference* — secret rotation, session revocation, CSRF, cookies, trusted origins and email enumeration, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
- Better Auth, *Options reference* — `trustedOrigins`, `rateLimit`, `advanced`, `account.accountLinking`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Cookies* — prefixes, custom attributes, cross-subdomain behaviour and secure cookies, https://www.better-auth.com/docs/concepts/cookies — accessed 2026-12-08.
- Better Auth, *Two-Factor Authentication* — challenge scope and trusted devices, https://www.better-auth.com/docs/plugins/2fa — accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet* and *Cross-Site Request Forgery Prevention Cheat Sheet*, living documents, https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
