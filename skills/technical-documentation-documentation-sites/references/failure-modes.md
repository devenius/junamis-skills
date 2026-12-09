# Failure modes and recovery

## When to load this reference

Load while diagnosing a failing build, a lost route, a stale deployment, a locale or version problem, or a regression after an upgrade.

## Triage order

1. Reproduce with the exact command and version from the report. Do not upgrade while reproducing.
2. Establish whether the failure is content, navigation, versioning, locale, build, deploy or dependency.
3. Change one variable, rebuild, record the result.
4. Compare the emitted route list with the last known good build.
5. Only then look for a cause in code or configuration.

## Symptom table

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Page loads unstyled, assets 404 | `baseUrl` does not match host path | Network tab paths versus configured `url`/`baseUrl` | Correct both values, rebuild, serve under the real path |
| Deep links 404, home works | Host serves only index; trailing slash mismatch | Request with and without slash, no redirect following | Set explicit `trailingSlash`, align host, purge cache |
| Redirect loop | Redirect target equals source after normalization | `curl -IL` the URL | Normalize the path, point to the final 200 URL |
| Build fails on a link that exists | Wrong relative path or anchor, or versioned copy missing the target | Full error with file and line | Fix path or anchor; prefer file-path links the generator rewrites |
| Old version shows new content | Page edited in `docs/` instead of `versioned_docs/<version>/` | Diff the versioned folder | Edit the versioned copy or cut a new version |
| Version dropdown empty or wrong | `versions.json`, `versioned_sidebars/`, `versioned_docs/` inconsistent, or `lastVersion` wrong | Compare the three artifacts | Restore consistency; never delete one alone |
| Locale build empty or English | Translation folder missing, `translate: false`, or fallback silently used | Inspect `i18n/<locale>/` and build log | Add the file or accept fallback explicitly |
| Layout broken in RTL locale | `direction` not set or CSS assumes LTR | `localeConfigs.<locale>.direction` | Set `rtl`, review layout |
| Search misses new pages | Index built before content, or not rebuilt | Query a page added in the last deploy | Rebuild and deploy the index with the site |
| Deploy says success, site stale | Long-cached HTML or CDN not purged | Response headers, deploy ID in page | Shorten HTML cache, purge, redeploy |
| Preview fine, production broken | Different `baseUrl` or host behavior | Compare configs and headers | Make environments explicit |
| Upgrade breaks the build | Major version change, removed option, swizzled component | Release notes, diff of config | Upgrade one package at a time; unsizzle or update the override |

## Version-dependent notes (Docusaurus 3.10.2)

- `onBrokenLinks` throws by default but only during a production build; a dev server can look healthy while the build fails.
- `onBrokenAnchors` warns by default, so anchor breakage can ship silently.
- `onBrokenMarkdownLinks` is deprecated since 3.9; use `markdown.hooks.onBrokenMarkdownLinks`.
- `trailingSlash` defaults to `undefined`, which defers behavior to the host; this is the usual cause of environment-only 404s.
- `future.v4` flags opt into upcoming breaking behavior. Enabling them on production is an upgrade decision with a rollback plan, not a quick fix.
- The 4.x line is canary-only at the 2026-12-09 check; do not present canary behavior as released.

## Unsafe actions and their safe alternatives

| Request | Why it is unsafe | Do instead |
|---|---|---|
| Delete `versioned_docs/` to speed the build | Removes published URLs and history | Use `onlyIncludeVersions` for previews; archive old versions |
| Put a deploy token in `docusaurus.config.js` | Committed and often bundled to the client | Inject a CI secret at build time; rotate if exposed |
| Force-push the deploy branch | Loses the last good artifact | Deploy a new commit; keep the old artifact |
| Lower link checking to `ignore` to make CI green | Hides real breakage | Keep `throw` and an allowlist with an owner and expiry |
| Rebuild an old commit during an incident | Slow and untested | Redeploy the previously verified artifact |

## Reporting a blocked or unverified result

If the environment cannot run the build or reach the host, say so with the exact command and error. Never report "deployed" or "links checked" without the output. Provide the route diff, the commands attempted, and the smallest next step someone with access can run.

## Upgrade regression checklist

- Generator and theme versions pinned and recorded.
- Config options still valid for the new version (deprecated keys identified).
- Swizzled or ejected components reviewed against upstream changes.
- Route list unchanged or intentionally changed.
- Search, versions, locales and redirects re-tested.
- Rollback artifact available.
