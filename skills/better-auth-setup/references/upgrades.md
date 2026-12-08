# Version alignment and structural upgrades

## When to load this reference

Load when server, client, adapter or plugin versions disagree, when the build fails after an install, or when planning an upgrade that can change config keys, generated schema, cookie format or handler exports. Discovery commands are in `better-auth/references/versioning.md`; this file focuses on the structural change and the deploy.

## Alignment targets

| Package | Must align with | Common mistake |
|---|---|---|
| `better-auth` | Official packages in the same release train | Upgrading only the server package |
| Client entry | The server's plugin set and release line | Leaving a stale client in a separate workspace |
| `@better-auth/core` | Exactly one copy | Two copies from mixed dependency trees |
| Adapter | The ORM and driver majors actually installed | Adapter generated for another dialect |
| Plugin | The core contract it was built against | Plugin newer than the server |
| CLI | The library it generates for | `@latest` CLI generating for an older library |
| Runtime | The package `engines` floor | CI on an older Node than production |

## Pre-upgrade checklist

- [ ] Target versions written for server, client, core, adapter, CLI and every plugin.
- [ ] Changelog and migration notes read for the exact from/to range.
- [ ] Entries marked "action required" turned into tasks with an owner.
- [ ] Generated schema diff produced on a branch and classified.
- [ ] Cookie and session format changes identified; forced re-login impact accepted.
- [ ] Test database and synthetic accounts ready.
- [ ] Rollback artifact and database backup available.
- [ ] Deploy order decided: schema first when additive, code and client together.
- [ ] Communication drafted if users will be signed out.

## Classify the change

| Change | Risk | Handling |
|---|---|---|
| New optional option | Low | Adopt when needed; no migration. |
| Renamed or removed option | Build or runtime failure | Update config; search the codebase for the old key. |
| New table or nullable column | Low if additive | Migrate before deploying code that writes it. |
| New required column | High | Backfill, default, then enforce; never deploy code first. |
| Column type or ID change | High | Plan a data migration and preserve canonical IDs. |
| Cookie name, prefix or cache format | User-visible | Expect re-login; align server and client; verify `Set-Cookie`. |
| Secret usage or envelope format | High | Deploy all nodes together; restart in-flight OAuth/SAML state. |
| Plugin endpoint or method change | Build failure | Update server and client in one change. |
| Engine floor change | CI/deploy failure | Update images and CI before the library. |

## Upgrade sequence

1. **Branch.** Do not upgrade on a shared environment.
2. **Update manifests.** Pin exact targets; avoid floating ranges for auth packages.
3. **Install and inspect the tree.** Confirm one core copy and no unexpected peer warnings.
4. **Type-check and build.** Fix errors by reading the new types, not by casting.
5. **Generate schema.** Diff against the previous artifact.
6. **Migrate a copy.** Apply, then run the runtime schema check.
7. **Test the flows.** Sign-up, verification, login, session retrieval, refresh, revocation, one provider callback and one denied path.
8. **Rebuild the client.** Confirm plugin methods and session types exist.
9. **Deploy schema, server and client in the planned order.** Keep the old server artifact deployable.
10. **Observe.** Auth error rate, schema errors, cookie failures and support volume.
11. **Close.** Remove the previous secret version only after the documented window; delete the old artifact after the rollback window.

## Rollback rules

| Situation | Rollback |
|---|---|
| Additive schema, new code fails | Redeploy the previous server and client; leave the additive schema. |
| Destructive schema already applied | Restore the backup; redeploy the previous artifact; verify auth on a copy first. |
| Cookie format changed | Rolling back may sign out users again; state the impact before choosing. |
| Secret rotation incomplete | Keep both versions configured until every node is updated. |
| Plugin added but not migrated | Remove the plugin from config or apply its schema before serving traffic. |

Never "roll back" by editing production rows to match an old schema. Restore or forward-fix.

## Client and server deployment order

| Change | Order |
|---|---|
| Additive schema only | Migrate, then deploy server and client together. |
| New client plugin method | Deploy server first, then the client; old clients keep working if the endpoint is additive. |
| Removed or renamed endpoint | Deploy both together; an old client will call a missing path. |
| Cookie or session format | Deploy together; expect a re-login window. |
| Provider callback change | Update provider registration before or with the deploy, and keep the old URI during transition where the provider allows it. |

## Post-upgrade verification record

| Check | Evidence |
|---|---|
| Versions | Resolved tree output after install |
| Schema | Diff summary and runtime schema check result |
| Handler | Real request status and content type |
| Cookies | Observed `Set-Cookie` on the deployed-like origin |
| Session | Login, restart, revocation and second-device behaviour |
| Plugin | One endpoint per changed plugin |
| Errors | Auth route 5xx and schema-error counts after deploy |
| Rollback | Artifact and backup identified, not necessarily used |

Version note: release trains and "action required" items change with every tag. Read the notes for the exact versions in play; do not generalise from this page.

## Sources

- Better Auth, *Releases* — v1.7.30 stable and v1.8.0-beta.13 pre-release, both 2026-12-07; per-release "action required" notes, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth, *CLI* — `upgrade`, `generate`, `migrate` and `check schema`, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Database* — runtime validation and schema additions, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *Security reference* — secret rotation and multi-node cutover, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
