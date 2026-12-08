# Better Auth failure modes and recovery

## When to load this reference

Load when a Better Auth integration misbehaves: a route returns HTML or 404, cookies are not set, types no longer compile after an install, the schema check fails, a plugin method is missing, or users are locked out after a deploy. It maps symptom to likely cause and a safe recovery. Intended configuration is in `configuration.md`; version discovery is in `versioning.md`.

## Failure catalogue

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Version drift | An option or export is missing or silently ignored | Code copied from another major or from the current docs site | Read installed types and the changelog for the exact range; align packages |
| Mixed client and server | Missing plugin methods, type errors, session mismatch | Client built against another release | Pin one line, rebuild the client, deploy together |
| Duplicate core package | Hooks do not run, schema check behaves oddly, plugin lookup fails | Two copies of `@better-auth/core` in a workspace | Deduplicate and pin; check the resolved tree |
| Route shadowed | Auth path returns app HTML, a redirect or 404 | Middleware, rewrite, catch-all route or static export | Exclude the auth path; verify with a real request |
| Route cached | Stale auth response, especially on GET | CDN or framework caching the handler | Force dynamic/no-store for the auth path |
| Body parse conflict | Sign-in hangs, or the body is empty | JSON parser consumed the stream before the handler | Mount body parsing after the handler; disable it on the route |
| Wrong base URL | Cookie not set, or callbacks go to the wrong host | `baseURL` inferred from a proxy or left at localhost | Set the canonical URL per environment; verify `Set-Cookie` |
| Secret missing or weak | Startup error in production, or undecryptable cookies after a change | Secret absent, rotated without overlap, or different per node | Provide a strong secret; use versioned `secrets`; deploy all nodes together |
| Secret exposed | Secret in a public variable, bundle or repository | Server module imported by client code | Rotate, move server-side, purge artifacts, review build output |
| Schema drift | Runtime schema check fails; writes reject unknown columns | Plugin added without generate/migrate, or hand-edited tables | Generate, diff, migrate through the ORM; do not patch production ad hoc |
| Destructive migration | Column or table dropped during an upgrade | Generated diff applied without review | Stop; restore from backup; stage a forward fix |
| Adapter/runtime mismatch | Build passes, runtime throws on the edge | Node-only dependency or unsupported adapter | Change runtime, adapter or split the auth service |
| Connection exhaustion | Intermittent auth failures under load or on serverless | Pool per instance, no pooler, long transactions | Use a pooler or HTTP driver; size and time out the pool |
| Trusted origin too broad | Any preview or parent domain can act as the app | Wildcard or shared parent origin | Exact origins per environment; separate preview secrets |
| Origin check disabled | Open redirect or CSRF reports | `disableOriginCheck` or `disableCSRFCheck` used to unblock a flow | Re-enable; fix the actual redirect or origin configuration |
| Plugin authorization assumed | Organization or admin features exist but resources are open | No application-side check | Add server-side authorization and denied tests; route to `better-auth-security` |
| Unverified snippet | A blog or generated example is treated as current API | No version check | Mark unverified; confirm against installed types; do not ship |

## Safe diagnosis

1. **Reproduce on a test database** with synthetic accounts and a non-production origin.
2. **Record the version set** before changing anything: server, client, core, adapter, plugins, runtime.
3. **Hit the handler directly** with a request to the configured base path. Confirm status, content type and whether the response is JSON, a redirect or HTML.
4. **Capture `Set-Cookie` and the next request cookie.** Compare name, prefix, `Path`, `Domain`, `Secure`, `SameSite` and expiry.
5. **Check the resolved module graph.** A server-only import in a client component or a duplicate core package explains many "impossible" errors.
6. **Run the schema check.** `npx auth@latest check schema` compares what the code writes with the configured schema; Drizzle and Prisma checks do not prove migrations were applied.
7. **Read the changelog for the exact range.** Look for schema, cookie and plugin entries, not only the headline feature.
8. **Preserve evidence.** Do not paste secrets, session tokens or cookies into a ticket, chat or report.

## Migration lockout

A failed auth schema migration can lock out every user. Treat it as an outage path:

| Step | Action |
|---|---|
| Stop | Do not re-run the migration blindly or edit rows to force a match. |
| Contain | Keep the old application version serving if the schema is backward compatible; otherwise take the auth path out of rotation with a clear error. |
| Restore | Restore the database from the pre-migration backup, or apply the reviewed forward fix. |
| Verify | Sign-up, login, session lookup, provider callback and a denied path on a copy. |
| Communicate | Forced re-login and support impact, with a named owner. |
| Review | Why the diff was not reviewed, and which gate will catch it next time. |

## Escalation boundaries

| Situation | Owner |
|---|---|
| Session lifetime, cookie cache staleness, revocation | `better-auth-sessions` |
| Origin policy, linking, MFA enforcement, plugin authorization | `better-auth-security` |
| Adapter, schema generation, handler mounting, version upgrade | `better-auth-setup` and this family |
| Credential algorithm, reset-token policy, TOTP mechanics | `authentication-credentials` |
| Provider protocol validation or issuer/audience checks | `authentication-oauth-oidc` |
| Database migration mechanics or query performance | `database-migrations`, the engine skill |
| Secret storage, rotation tooling, leak response | `security-secrets` |
| Production incident, rollback and communication | `reliability-incident-response`, `reliability-rollback` |

## Reporting blocked work

State the installed version, the exact command or request, the observed response, the step that could not be completed, and the risk that remains. Never claim a migration, cookie inspection or flow test passed when it was not run. If the project's environment is unavailable, deliver the reviewed change and the verification steps the user must execute.

## Sources

- Better Auth, *Database* — runtime schema validation and adapter failures, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *Installation* — handler, environment and client wiring, https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *Security reference* — secret rotation, origins, cookies and proxy headers, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
- Better Auth, *Releases* — action-required notes in the 1.7 and 1.8 lines, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth, *CLI* — `check schema` behaviour, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
