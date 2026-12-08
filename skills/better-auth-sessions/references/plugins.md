# Plugin effects on the Better Auth session

## When to load this reference

Load when a plugin changes login, organization context, impersonation or device sessions, and the session appears stale or incomplete. It lists what each common plugin adds and the checks to run. Plugin installation and schema are in `better-auth-setup/references/adapters-and-schema.md`; authorization policy is in `better-auth-security`.

## Effect summary

| Plugin | Session effect | Requires a database | Main risk |
|---|---|---|---|
| `twoFactor()` | Pending challenge discards the new session until the second factor verifies | Yes | Passwordless sign-in is not challenged by default |
| `organization()` | Adds an active organization to session state; membership and roles live in plugin tables | Yes | Session role can lag a membership change |
| `admin()` | Impersonation sets a session marker identifying the admin | Yes | Impersonated session can reach sensitive actions |
| `multiSession()` | Adds a cookie and a device-session list for several accounts in one browser | Yes | Logout scope and session cap |
| `passkey()` | Adds passkey accounts and registration state | Yes | Recovery when the authenticator is lost |
| `apiKey()` | Adds key authentication as a separate path | Yes | A key request may not have a user session |
| `customSession()` | Extends the session response with computed fields | No | Custom fields are not part of the cookie cache |
| `jwt()` | Issues JWTs derived from the session | Yes for keys | Revocation does not reach an already-issued JWT |

## Two-factor

- A credential sign-in for a 2FA user returns `twoFactorRedirect` instead of a completed session; the pending session is discarded.
- The session exists only after TOTP, OTP or a backup code verifies.
- Passwordless methods — email OTP, magic link, social, passkey, anonymous — are not challenged by default; add explicit handling if the product needs it.
- Trusted devices are remembered for a documented period (the plugin page states 30 days) and refreshed on sign-in.
- Enabling, disabling or resetting 2FA should revoke other sessions and require a fresh session.
- Do not read `ctx.context.newSession` in an after hook without a null check during a pending challenge.

## Organization

- The plugin adds membership, invitation and role tables, and stores the active organization in session state.
- A membership or role change does not automatically rewrite another device's cached session or cookie.
- For sensitive operations, re-read membership and role from the database rather than trusting the session payload.
- Switching the active organization is an explicit call; test that it changes what the UI and server see.
- The plugin's role field is not application authorization. Map it to policy and enforce at the resource.

```ts
// Only where the installed version supports session.create.before and a resolver exists.
databaseHooks: {
  session: {
    create: {
      before: async (session) => ({
        data: { ...session, activeOrganizationId: await resolveInitialOrg(session.userId) },
      }),
    },
  },
},
```

Verify the hook name and field against the installed plugin before using this sketch.

## Admin and impersonation

- `impersonateUser` creates a session that acts as the target user; `stopImpersonating` returns to the admin.
- The session carries an `impersonatedBy` marker. Use it to exclude impersonated sessions from destructive or billing actions.
- Audit start and stop with the admin identity, target identity and time.
- Bound the duration and require a reason or ticket reference.
- Test that application authorization still applies while impersonating.

## Multi-session

- Each login can add a session cookie; `listDeviceSessions`, `setActive` and `revoke` manage them.
- `maximumSessions` caps sessions per device; the documented default is five, which is a product decision, not a security boundary.
- Logout behaviour with the plugin may revoke all active sessions; confirm before promising "sign out this account only".
- Device listing should expose the minimum metadata and a revoke action.

## Passkey and API key

| Path | Session question |
|---|---|
| Passkey sign-in | Does it create a normal session, and what is the recovery path when the authenticator is lost? |
| Passkey registration | Does it require a fresh session, and does it check the database record despite cookie caching? |
| API key request | Is there a user session at all, or only a key identity? Authorization must handle both. |
| Key revocation | Does it take effect immediately for in-flight requests, or only on the next lookup? |

## Custom session and JWT

- `customSession` computes fields on each session fetch. Session caching, including cookie cache and secondary storage, does not include custom fields; the function runs again.
- Reading custom fields on the client requires the matching client plugin and type inference.
- The JWT plugin issues tokens that outlive a revocation unless the verifier checks a short expiry or a revocation list. Do not treat a JWT as a revocable session.
- Cookie-cache JWTs and JWT-plugin tokens are different profiles; they are not interchangeable.

## Review checklist

- [ ] Every installed plugin listed with its tables, session fields and endpoints.
- [ ] Server and client halves of each plugin are both installed.
- [ ] Schema regenerated and migrated for the plugin set.
- [ ] Two-factor challenge tested, including a passwordless path if used.
- [ ] Organization switch and role change tested against a sensitive action.
- [ ] Impersonation audited and excluded from high-risk actions.
- [ ] Multi-session cap and logout scope confirmed with the product.
- [ ] Passkey and API-key paths tested for session presence and denial.
- [ ] Custom session fields not relied on for fresh authorization.
- [ ] JWT consumers validate expiry, audience and issuer; revocation is not assumed.

Version note: plugin session fields and endpoints are release-specific and sometimes beta-only. Confirm the installed plugin version and test the effect before documenting it as behaviour.

## Sources

- Better Auth, *Two-Factor Authentication* — challenge behaviour, passwordless caveat, trusted devices, https://www.better-auth.com/docs/plugins/2fa — accessed 2026-12-08.
- Better Auth, *Organization* — active organization, roles and session hook, https://www.better-auth.com/docs/plugins/organization — accessed 2026-12-08.
- Better Auth, *Admin* — impersonation, `impersonatedBy` and stop impersonating, https://www.better-auth.com/docs/plugins/admin — accessed 2026-12-08.
- Better Auth, *Multi-session* — device sessions, switching, revoke and maximum sessions, https://www.better-auth.com/docs/plugins/multi-session — accessed 2026-12-08.
- Better Auth, *Session management* — custom session caching caveat, https://www.better-auth.com/docs/concepts/session-management — accessed 2026-12-08.
