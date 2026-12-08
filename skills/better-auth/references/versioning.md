# Better Auth versioning and upgrades

## When to load this reference

Load when discovering which Better Auth release a project actually runs, when a snippet does not match the installed types, when server, client and plugin packages disagree, or when planning an upgrade across a minor or major boundary. It covers the package set, the evidence to collect, the changelog review and the upgrade sequence. Schema mechanics are in `configuration.md`; incident symptoms are in `failure-modes.md`.

## Package set

Better Auth is not one package. Record every row that exists in the project.

| Component | Typical package or entry point | Why it can drift |
|---|---|---|
| Server | `better-auth` (or `better-auth/minimal`) | Patch releases add options, schema and behaviour. |
| Client | `better-auth/client`, `/react`, `/vue`, `/svelte`, `/solid` | The client is typed against the server plugin set; a stale client loses methods and inference. |
| Core internals | `@better-auth/core` | Independently published; duplicate copies break hooks and schema checks. |
| Adapter | `better-auth/adapters/drizzle`, `/prisma`, `/mongodb`, or the built-in Kysely adapter | Adapter fixes track ORM and driver releases, not only the auth package. |
| Plugins | `better-auth/plugins` and `@better-auth/*` packages | Official plugins participate in the release train unevenly; some are versioned separately. |
| Storage integration | `@better-auth/redis-storage`, `@better-auth/utils` | Independent versioning; check peer ranges. |
| CLI | `auth` (run through `npx`, `pnpm dlx`, `yarn dlx` or `bun x`) | The CLI version must match the library it generates for. |

## Version discovery

Run read-only commands and record the output, not a value from memory:

```bash
# Resolved version and duplicate copies
npm ls better-auth @better-auth/core
pnpm why better-auth

# Installed manifest range versus resolved version
grep -n '"better-auth"' package.json pnpm-lock.yaml

# What the installed package actually exports
node -e "console.log(Object.keys(require('better-auth')))"
```

Then check:

1. **Server and client resolve to the same release line.** A major gap means session format, plugin methods or type inference can differ.
2. **One copy of `@better-auth/core`.** Two copies produce hook and schema-check failures that look like application bugs.
3. **Each plugin's own changelog.** A plugin may require a newer library or runtime than the server package.
4. **The runtime floor.** Passkey and cryptography dependencies have raised Node and Deno floors in past betas; confirm the installed package's engine field.
5. **The documentation version.** Use the version selector or the tag matching the installed release, not the current default page.

## Compatibility matrix

| Situation | Safe default | Do not do |
|---|---|---|
| Stable 1.7.x in production | Stay on the newest 1.7 patch and matching official packages | Jump to 1.8 beta for a feature without a rollback plan |
| Evaluating 1.8 beta | One beta line, one environment, synthetic data | Mix beta server with stable client or plugins |
| Server newer than client | Upgrade the client and rebuild | Rely on type casts to hide missing plugin methods |
| Plugin newer than server | Read the plugin changelog; align both | Assume a peer warning is harmless |
| Monorepo with two apps | One hoisted version, or explicit aligned versions per app | Let each workspace resolve its own copy silently |
| Edge runtime | Confirm adapter and plugin runtime support | Import a Node-only dependency into the handler graph |

## Changelog review

For the exact from/to range, extract and classify every entry:

| Class | Question | Action |
|---|---|---|
| Breaking | Is an option renamed, removed or given a new default? | Change config; test the affected flow. |
| Schema | Is a column or table added, renamed or made required? | Generate, diff and migrate before deploying code. |
| Cookie or token format | Does the session cookie, cache format or secret usage change? | Plan forced re-login or dual-read; test the effective `Set-Cookie`. |
| Plugin API | Did an endpoint, client method or hook signature change? | Update server and client together. |
| Runtime | Did the engine floor or a dependency change? | Verify CI, build and deployment images. |
| Behaviour | Did account linking, verification, rate limiting or revocation change? | Re-test the security path, not only login. |

Entries marked "action required" in a release note are migration gates, not suggestions.

## Upgrade sequence

1. **Freeze the target.** Write the exact target version for the library, client, core, adapter and every plugin.
2. **Read the range.** Collect changelog entries and migration notes from the installed version to the target, inclusive.
3. **Branch and install.** Update manifests on a branch; do not run an upgrade command against a shared environment.
4. **Rebuild and type-check.** Fix every error rather than casting it away; the types usually name the renamed option.
5. **Generate and diff the schema.** Expected additions are fine; unexpected drops or type changes are a stop signal.
6. **Migrate a copy.** Apply to a disposable database, then exercise sign-up, login, refresh, revocation and a plugin flow.
7. **Align the client.** Rebuild the frontend and confirm plugin methods and session types exist.
8. **Deploy server and client together.** A window where one side runs the old format is the usual cause of mass logout or broken callbacks.
9. **Verify in staging.** Inspect cookies, callbacks, session persistence across restart and a denied path.
10. **Keep rollback.** Preserve the previous artifact and a schema rollback or forward-fix. A downgrade after a destructive migration may not be possible.

## Version-specific claims

| Claim | How to verify |
|---|---|
| An option exists and its default | Installed TypeScript types and the versioned options page. |
| A CLI command exists | `npx auth@latest --help` output and the matching CLI page. |
| A plugin adds a table or field | Generated schema diff for the installed plugin set. |
| Cookie names and flags | Observed `Set-Cookie` from the running app. |
| A release date or breaking change | The GitHub release or changelog for that exact tag. |
| Runtime support | The package `engines` field and the adapter documentation. |

If a page and the installed types disagree, the installed types win for that project; report the discrepancy with both versions.

## Checklist

- [ ] Resolved server, client, core, adapter and plugin versions recorded with the command used.
- [ ] Exactly one copy of the core package in the resolved tree.
- [ ] Documentation read at the matching version or tag.
- [ ] Changelog entries classified by breaking, schema, cookie, plugin, runtime and behaviour.
- [ ] Generated schema diff reviewed; no unexplained drop.
- [ ] Migration rehearsed on a disposable database.
- [ ] Client rebuilt and server/client deployed together.
- [ ] Rollback or forward-fix documented.
- [ ] Production upgrade executed by the user, not the agent.

Version note: release process, package split and engine floors change. Re-check the tags and the installed `engines` field before quoting a floor or a date.

## Sources

- Better Auth, *Releases* — v1.7.30 and v1.8.0-beta.13 both released 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth, *CLI* — `upgrade`, `generate`, `migrate` and `check schema` behaviour, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Options reference* — option names and defaults for the current documentation version, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Database* — schema additions and runtime validation, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *Repository* — changelogs under `packages/*/CHANGELOG.md`, https://github.com/better-auth/better-auth — accessed 2026-12-08.
