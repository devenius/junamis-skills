# Registry failure modes

## When to load this reference

Load when an install, registry build, namespace lookup, authentication attempt, dependency resolution or overwrite behaves unexpectedly. Start with the exact command and response, then work from the outermost cause inward: CLI and project config, registry reachability, item payload, then repository state.

## First response

1. **Capture the command and output.** Record the exact item address, CLI invocation and HTTP status if shown.
2. **Stop before writing.** If the failure happened mid-install, inspect `git status` before retrying.
3. **Separate read from write.** `list`, `search` and `view` should work without changing the project. Use them to isolate a fetch problem from a write problem.
4. **Preserve evidence.** Save the resolved item JSON, if available, and the file diff. Do not delete a half-installed target until it is understood.
5. **Check the baseline.** A clean branch and a known lockfile make recovery straightforward.

## Failure table

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Unknown registry | Namespace missing from `components.json` | Add the namespace and URL template | Keep registry config reviewed and committed |
| Missing environment variable | `${VAR}` not set in the current shell or CI | Set it in the ignored env or CI secret | Document required variables next to the namespace |
| `401 Unauthorized` | Missing, expired or wrong credential | Refresh or reissue the token | Short-lived, read-only tokens |
| `403 Forbidden` | Token valid but lacks item access | Request the correct scope | Per-item authorization and documented roles |
| `404 Not Found` | Wrong name, pattern, version or deleted item | Fetch the catalog and verify `{name}` | Immutable versions and a deprecation window |
| `429 Too Many Requests` | Rate limit | Back off and retry later | Cache and avoid repeated bulk installs |
| Catalog loads, item fails | Item path or build output is wrong | Rebuild and inspect the generated JSON | Build and test every item, not only the catalog |
| Item installs the wrong base | Item targets a different primitive or Tailwind major | Stop, remove the files, choose a compatible item | Check base/style/Tailwind before install |
| Files written outside the project | Malicious or mistaken `target` | Remove the files, reject the item, report it | Review `target` before applying |
| Existing file overwritten | Default overwrite or explicit `--overwrite` | Restore from git; reapply the local diff | Diff first; default to no overwrite |
| Local customization erased | Later `add` replaced a copied file | Reapply the minimal patch or move it to a wrapper/token | Record local modifications and upstream version |
| Duplicate primitive package | Item depends on a second library for the same role | Remove one, unify imports, retest | Inventory existing libraries before install |
| Build fails on an unlisted import | Item omitted a dependency | Add only after review, or reject the item | Treat the item as defective; report upstream |
| Registry dependency missing | Cross-registry item or auth not configured | Configure the dependency's registry and token | Inspect the full dependency graph |
| Version drift | Floating tag or `latest` | Pin a tag, SHA or fixed parameter | Reproducible installs only |
| `envVars` asks for production secrets | Unsafe item or careless example | Refuse; substitute a local example value | Review `envVars` before install |
| Global CSS changed unexpectedly | Item `css` includes broad rules | Remove or scope the rules; retest | Review `css` as source code |
| Lockfile churn | Item adds or changes dependencies | Review each package and version | Compare lockfile after a single-item install |

## Build-specific failures

- An included `registry.json` with a duplicate item name fails or produces ambiguous output. Names must be unique across the resolved catalog.
- A file path relative to the wrong `registry.json` produces a missing-file build error. Paths are relative to the file that declares the item.
- Folder shorthand in `include` is not supported; include explicit `registry.json` files.
- A page or file item without `target` is invalid. The CLI cannot infer where an arbitrary file belongs.
- A source file that imports from a path outside the published tree builds locally but fails for consumers. Prefer documented registry paths and verify from a clean project.

## Authentication-specific failures

- A token that works in `curl` but not in the CLI is often unexpanded in `components.json`, scoped to the wrong environment or attached to the wrong host.
- A `401` after a successful request usually means expiry or clock skew, not a wrong item name.
- A `403` on one item while the catalog loads means the catalog and item endpoints have different authorization. Check per-item policy.
- A query-string token appearing in logs is a leak even if the request succeeds. Move it to a header and rotate it.
- A certificate error is not a CLI bug. Do not disable verification; fix the certificate or trust path.

## Recovery patterns

**Half-installed item**

```bash
git status
git diff --stat
git restore -- <unexpected paths>
```

Then fetch the item with `view`, compare the intended targets and retry one item at a time. Do not re-run a bulk install to "fix" the state.

**Overwritten local change**

Restore the file from git, extract the local diff, and decide whether it belongs in a token, a wrapper or a small patch. Reapply only the necessary part and retest. If the change is large, the component may need a maintained fork with a recorded upstream version.

**Wrong version**

Identify the installed version from the change description, lockfile or file history. Reinstall the previous tag or SHA on a branch, then rerun the project checks. If no version was recorded, treat the file as an unreviewed copy and establish a baseline before upgrading.

## When to stop

Stop and report when:

- the registry source cannot be authenticated or resolved;
- an item writes outside the repository or requests production secrets;
- the payload contains unexpected code execution, credential access or obfuscation;
- the installed base/Tailwind/framework is incompatible and no compatible item exists;
- the overwrite destroyed uncommitted work;
- the lockfile or dependency change cannot be reviewed.

Report the item address, exact command, status, affected paths and the safe next action. Never claim an install succeeded because the CLI exited without printing an error; inspect the files.

## Sources

- shadcn/ui, *Registry: Namespaces*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/namespace>
- shadcn/ui, *Registry: Authentication*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/authentication>
- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *registry-item.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *Registry Health*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/health>
