# Better Auth revocation and multi-device sessions

## When to load this reference

Load when designing sign-out, "sign out everywhere", admin revocation, credential-change invalidation or a device list, or when a revoked session still works. Cache and storage mechanics are in `cookies-and-expiry.md`; plugin-specific session effects are in `plugins.md`.

## Revocation surface

| Need | Call | Scope |
|---|---|---|
| Sign out this browser | `authClient.signOut()` | Clears the cookie and revokes the current session |
| Revoke one session by token | `authClient.revokeSession({ token })` | A specific session the user owns |
| Revoke all except current | `authClient.revokeOtherSessions()` | Every other session for the user |
| Revoke all sessions | `authClient.revokeSessions()` | Every session for the user |
| List sessions | `authClient.listSessions()` | Active sessions with device metadata |
| Update custom session fields | `authClient.updateSession({ ... })` | Additional fields only, not core fields |
| Server-side equivalents | `auth.api.*` with request headers | Same operations from a route or job |

Core fields such as token, user ID, expiry, IP and user agent are not writable through the update endpoint. Do not build a device list that tries to rename a session through it unless the installed version documents a custom field for that purpose.

## Trigger matrix

| Event | Revoke current | Revoke others | Revoke all | Notify |
|---|---|---|---|---|
| User signs out | Yes | No | No | No |
| Password change | Keep current | Yes, when the option is set | — | Yes |
| Password reset | — | Yes | — | Yes |
| Email change | — | Yes | — | Yes, both addresses |
| MFA enabled or reset | — | Yes | — | Yes |
| Role downgrade or tenant removal | — | — | Yes | Yes |
| Admin disables account | — | — | Yes | Per policy |
| Suspected compromise | — | — | Yes | Yes, with support path |
| Session store incident | — | — | Per decision | Status page |

`changePassword` accepts `revokeOtherSessions`. Password reset does **not** revoke sessions by default; `emailAndPassword.revokeSessionsOnPasswordReset` enables it. Treat the default as a finding in a review.

## Credential-change revocation

- Password change with revocation enabled runs the password update and revocation in one transaction when the adapter supports transactions; with secondary storage, removal happens after commit on a best-effort basis.
- If revocation fails, the current password must not silently remain changed without the user knowing. Check the error path in the installed version.
- Password reset should revoke other sessions, invalidate reset tokens, and notify the account owner.
- Email change should revoke sessions that predate the change, or require re-authentication.
- MFA enrollment or reset should revoke other sessions so a stolen session cannot ride the weaker state.

## Cache and storage invalidation

| Layer | What revocation must do | Test |
|---|---|---|
| Database | Delete or mark the session ended | Read the row as the revoked user |
| Secondary storage | Delete the key; a failure must not report success | Read from a second instance |
| Cookie cache | Expire within `maxAge`, or bypass for sensitive reads | Revoke, then use the cached cookie on another client |
| Preserved records | Mark `expiresAt` at revocation; never restore as live | Attempt lookup on the preserved row |
| Multi-session cookie | Remove the revoked entry from the device list | List device sessions after revocation |

A revocation that returns success while the session survives is a defect. The 1.7.x changelog contains fixes in this area, which is a reminder to verify the installed patch rather than trust the call's return value.

## Multi-device and multi-account

| Feature | Plugin | Behaviour to verify |
|---|---|---|
| Device list with revoke-one | Core `listSessions`/`revokeSession` | Which fields identify a device, and whether IP/user-agent are retained. |
| Several accounts in one browser | `multiSession()` plus client plugin | Each login adds a session cookie; switching uses `setActive`; logout may revoke all. |
| Maximum sessions | `multiSession({ maximumSessions })` | The documented default is five per device; confirm for the installed version. |
| Admin impersonation | `admin()` | `impersonatedBy` marker, audit trail and how to stop impersonating. |
| Organization switch | `organization()` | Active organization is session state; membership changes may not refresh it. |

For user-facing security settings, show a minimal device list: created time, approximate location only if the product needs it, and a revoke action. Do not expose raw IP addresses or full user agents to other users, and set a retention period.

## Admin and support revocation

- Admin revocation must be authorized by an application check, not only by the plugin's role field.
- Impersonation is a privileged session: audit start and stop, bound its duration, and exclude it from sensitive actions where possible.
- Support staff should not share an admin credential. Use named accounts and a ticket reference.
- A bulk revocation for a tenant requires an explicit target list and a count before and after.

## Logout

1. Call the sign-out endpoint so the server record is revoked.
2. Confirm the response clears the cookie with the same name, path, domain and prefix.
3. If a social provider session should also end, follow the provider's logout capability; local sign-out does not end the provider session.
4. For "sign out everywhere", revoke all sessions and clear any multi-session state.
5. Verify a copied cookie is rejected after logout, not only that the browser no longer shows it.

## Library and API caveats

- Revocation by token requires the token; treat it as a secret in transport and logs.
- Server-side calls need the request headers so the library can resolve the current session.
- A direct `auth.api` call does not run the HTTP handler's CSRF and origin checks; your route must validate the caller.
- Cache invalidation on other devices is bounded by cookie `maxAge`; there is no server-side push to delete a foreign cookie.

Version note: method names, defaults and revocation semantics are release-specific. Confirm against the installed types and test the denial, not only the success response.

## Sources

- Better Auth, *Session management* — revoke session, revoke other sessions, revoke all, password-change revocation and cache caveats, https://www.better-auth.com/docs/concepts/session-management — accessed 2026-12-08.
- Better Auth, *Options reference* — `emailAndPassword.revokeSessionsOnPasswordReset`, `session` options, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Multi-session* — device sessions, switching and maximum sessions, https://www.better-auth.com/docs/plugins/multi-session — accessed 2026-12-08.
- Better Auth, *Admin* — impersonation and session marker, https://www.better-auth.com/docs/plugins/admin — accessed 2026-12-08.
- Better Auth, *Releases* — revocation fixes in the 1.7.x line, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
