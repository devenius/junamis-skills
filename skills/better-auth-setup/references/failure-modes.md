# Setup failure modes and recovery

## When to load this reference

Load when an installation, adapter change, schema migration, handler mount or client build is failing. It maps the setup symptom to a cause and a safe recovery. Session and security policy failures are handled by their own capabilities.

## Failure catalogue

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Server/client skew | Missing plugin methods, type errors, session mismatch | Client resolved a different release | Pin one line, rebuild, deploy together |
| Duplicate core copy | Hooks skipped, inconsistent schema checks | Mixed dependency trees in a workspace | Deduplicate, pin, reinstall |
| Peer mismatch | Install warning, runtime error in a plugin | Plugin needs a newer core or runtime | Align both, or delay the plugin |
| Secret missing | Production startup error | Variable absent from the deploy environment | Add it through the secret path; never add a fallback |
| Secret in client | Secret or DB URL in a bundle | Server module imported by a client component | Treat as disclosed, rotate, move server-side, purge artifacts |
| Wrong base URL | Cookies on another host; callback mismatch | Inference from proxy headers or leftover localhost | Set the canonical URL per environment; verify the response |
| Handler 404 | Auth path returns the app shell or 404 | Route missing, wrong path, static export | Add the catch-all at `basePath`; disable static export for it |
| Handler redirected | Login loop or HTML response | Middleware or rewrite intercepts the auth path | Exclude the path; test with a real request |
| Empty body | Sign-in hangs or rejects | Body parser consumed the stream | Disable parsing on the route or mount it after the handler |
| Schema check fails | First request explains missing tables or columns | Plugin added without generate/migrate | Generate, diff and migrate |
| Wrong dialect | Generated types or SQL incompatible | Provider string does not match the database | Correct the provider; regenerate |
| Destructive diff | Existing column or table removed | Generated schema replaced a custom mapping | Stop; restore backup; reconcile the mapping |
| Migration applied twice | Duplicate table or constraint errors | Manual SQL plus CLI migrate | Use one owner; reconcile state before retrying |
| Connection exhaustion | Intermittent auth failures | Pool per serverless instance | Pooler or HTTP driver; cap and time out the pool |
| Edge runtime error | Build passes, request fails | Node-only dependency or unsupported adapter | Change runtime/adapter or split the auth service |
| Preview trusted broadly | Any preview can act as the origin | Wildcard origin or shared secret | Separate preview config, exact origins |
| Production data in trial | Real accounts changed by a test | Migration or flow run against production | Restore, move to a copy, use synthetic accounts |
| Silent downgrade | Old client works locally, fails after deploy | Client not rebuilt with the server change | Rebuild and redeploy the client |

## Safe diagnosis order

1. **Versions first.** Resolve server, client, core, adapter, CLI and plugins. Do not debug behaviour against an unknown install.
2. **Resolved tree second.** Duplicate packages explain hook, type and schema-check anomalies.
3. **Route third.** Send a request to the auth base path and record status, content type and body shape.
4. **Cookies fourth.** Capture `Set-Cookie` and the next request; compare name, `Path`, `Domain`, `Secure`, `SameSite` and lifetime.
5. **Schema fifth.** Run `npx auth@latest check schema`; remember Drizzle and Prisma checks validate definitions, not applied migrations.
6. **Configuration sixth.** Confirm the secret and base URL actually present in the running process, without printing values.
7. **Changelog seventh.** Look for the exact option, schema or cookie change in the from/to range.

## Destructive action protocol

| Action | Required before proceeding |
|---|---|
| Apply a schema drop or rewrite | Backup, reviewed diff, named target, rollback, user approval |
| Switch the production adapter | Rehearsed data migration, dual-run or maintenance window, ID preservation plan |
| Rotate the auth secret | Versioned secrets configured, all nodes ready, rollback window agreed |
| Change the canonical base URL | Provider callback registration updated, cookie impact understood |
| Delete or reset users | Explicit authorization, named accounts, audit and support plan |

The agent prepares and reviews; the user executes and confirms. Never claim a migration ran when it was handed over.

## Recovery patterns

| Pattern | Use when | Steps |
|---|---|---|
| Forward fix | Additive schema, code defect | Patch code, keep schema, redeploy, verify |
| Restore | Destructive schema or corrupted data | Stop writes, restore backup, redeploy previous artifact, verify on a copy |
| Compatible rollback | Cookie or client format changed | Redeploy previous server and client together; accept a second re-login |
| Rebuild and align | Version skew | Pin versions, clean install, rebuild client, redeploy together |
| Isolate | Edge or adapter incompatibility | Move auth to a supported runtime, keep the rest of the app unchanged |

## Reporting template

| Field | Content |
|---|---|
| Installed versions | Resolved server/client/core/adapter/plugin |
| Environment | Runtime, framework, database, deployment target |
| Observed | Command, request or response that failed |
| Cause | Confirmed or suspected, labelled as such |
| Recovery | Prepared change and the user action required |
| Not verified | What the environment did not allow |

If the cause is not confirmed, say so. A plausible explanation is not a diagnosis.

Version note: symptoms and fixes are tied to the 1.7 stable line and the 1.8 beta notes as read on 2026-12-08. Re-check the installed version before applying a fix copied from here.

## Sources

- Better Auth, *Database* — runtime schema validation and adapter behaviour, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *Installation* — handler and environment requirements, https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *Security reference* — secret rotation, cookies and origins, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
- Better Auth, *Releases* — action-required migration notes, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
