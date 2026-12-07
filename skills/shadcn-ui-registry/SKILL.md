---
name: shadcn-ui-registry
description: "Use when discovering, inspecting, distributing or installing shadcn registry items: components.json registries, registry.json and registry-item schemas, private namespaces, authentication, version pinning, dependency review and overwrite safety. Covers the copy-in supply path without duplicating general supply-chain method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shadcn-ui
  category: web-frontend
  kind: capability
---

# shadcn/ui registry

## Purpose and activation

Move copied component code between a registry and a project without surprises: discover an item that matches the project's base, Tailwind major and style; inspect every file, dependency and environment variable before installation; install without silent overwrites; and preserve a version that can be reproduced later.

Activate when:

- adding a component, block, hook, page, theme or utility from a registry, URL, GitHub repository or local file;
- configuring `components.json` `registries`, a namespace, headers or version parameters;
- building or publishing a team, company or public registry with `registry.json` and `registry-item.json`;
- a registry install overwrote, skipped or conflicted with local component changes;
- an item's dependency list, environment variables or file targets need review before it enters the repository;
- pinning, upgrading or rolling back distributed components.

## When not to use

- General shadcn/ui setup, CLI selection or family architecture: use the `shadcn-ui` family.
- Visual theming of installed components: use `shadcn-ui-customization`.
- Test strategy, accessibility and upgrade regression for installed code: use `shadcn-ui-validation`.
- General dependency inventory, SBOM, provenance, signing and vulnerability triage: use `security-supply-chain`; this skill supplies the registry-specific payload review.
- Application authorization, secrets management or server hardening: use the security capabilities that own those controls.
- Publishing an npm package or a general-purpose artifact repository: use the packaging and release skills; a shadcn registry serves JSON and source files.

## Project discovery

| Area | Evidence to collect |
|---|---|
| CLI and install path | The exact command (`pnpm dlx shadcn@latest` versus a pinned version), CLI output, and whether components were added by CLI, preset or copy-paste. |
| Project config | `components.json`: `style`, `tailwind.css`, `tailwind.baseColor`, `tailwind.cssVariables`, `rsc`, `tsx`, aliases and the full `registries` map. |
| Compatibility | Tailwind major, primitive base (Base UI, Radix, React Aria), React/framework major, server/client boundary and package manager. |
| Registry contract | The registry catalog URL and item URL pattern; whether the source is shadcn/ui, a namespace, a GitHub `owner/repo/item` address or a local file. |
| Item payload | `type`, `files` with `path`/`type`/`target`, `registryDependencies`, `dependencies`, `devDependencies`, `cssVars`, `css`, `envVars`, `docs`, `author` and version/ref. |
| Local ownership | Existing files at the target paths, local modifications, prior installs, lockfile and branch state. |
| Trust and policy | Registry owner, HTTPS, authentication method, token scope, license, provenance/attestation, dependency policy and allowed licenses. |
| Versioning | Available tags, commit SHAs, query parameters or environment variables that select a version; whether the registry promises compatibility. |
| Acceptance | The item and behavior required, and the evidence that will prove the install did not break the project. |

Read the resolved item, not only its catalog description. A catalog entry can be healthy and still install a different base, Tailwind major or dependency set than the project uses.

## Workflow

1. **Record the baseline.** Work on a branch with a clean or understood working tree. Save the lockfile and the files at likely target paths. Note the CLI version and `components.json`.
2. **Resolve the item deliberately.** Prefer a namespace or GitHub address pinned to a tag or full commit SHA over a floating `latest`. Confirm the item type and that its base/style/Tailwind assumptions match discovery.
3. **Inspect before writing.** Run the CLI's read-only view path (`shadcn view <item>`) and a dry run where supported (`shadcn add <item> --dry-run`). Read every file body, target path, registry dependency and npm dependency.
4. **Review the dependency graph.** Walk `registryDependencies` transitively, including cross-registry references. Confirm each npm dependency is expected, correctly spelled, version-constrained and already permitted by policy. Treat unlisted transitive imports as a defect.
5. **Review non-code effects.** Check `cssVars`, `css`, `envVars`, `font`, `docs` and file targets. Reject production credentials, remote scripts, absolute paths outside the repository and targets that overwrite unrelated config. `envVars` is for development examples only.
6. **Choose overwrite policy.** Default to no overwrite. If a target exists, diff it first; install to a temporary path or apply `--overwrite` only after deciding that the local change is expendable or will be reapplied. Never let a bulk `--all` install decide for you.
7. **Install and review the diff.** Run the single-item add, then inspect `git status`, file diffs, lockfile changes and any generated CSS. Confirm the claimed components and dependencies are the only changes.
8. **Verify in the project.** Type-check, lint, build and run the component's tests or story. Exercise the installed behavior in the target theme and framework boundary.
9. **Record provenance.** Note the registry, item name, tag/SHA or version parameter, CLI version and date in the change description or an internal inventory. This is what makes a later upgrade or rollback possible.

When publishing or operating a registry, follow the same sequence from the other side: define a schema-valid item, build and serve it, test with `list`, `search`, `view` and `add`, and document the namespace, authentication and versioning contract.

### Install decision table

| Situation | Safe default | Avoid |
|---|---|---|
| Public shadcn/ui item | Install by name from the configured registry | Editing the resolved payload by hand |
| Team component | Namespace with HTTPS and a scoped token | Copying JSON between projects |
| Reproducible third-party item | Pin a tag or full commit SHA | Floating branch or `latest` |
| Target file exists | Diff, then wrap or merge | Blanket `--overwrite` |
| Item needs env vars | Add development values manually | Committing real secrets or production URLs |
| Cross-registry dependency | Inspect each registry's auth and version | Assuming one token covers all |
| Local experimental item | `add ./path/item.json` | Publishing before review |
| Bulk migration | One item at a time with verification | `add --all` on a shared branch |

## Correctness, security and performance

**Correctness**

- The registry schema describes data, not compatibility. The CLI validates structure; it cannot know that an item targets a different Tailwind major, primitive base, RSC mode or alias layout.
- Registry dependency names are addresses, not semver ranges. Bare names resolve to the built-in shadcn item; use the full GitHub address for same-repository dependencies, and pin refs because refs are not inherited across dependencies.
- `target` is authoritative for `registry:page` and `registry:file` and can redirect a file away from its declared type. Verify every target stays inside the intended directories.
- File deduplication is by target path and the last resolved item wins. A dependency can therefore override an earlier file; inspect the resolved order rather than assuming first-install wins.
- `shadcn build` flattens `include`; included items must have unique names and paths relative to the file that declares them.

**Security**

- Treat a registry as an untrusted code source. The CLI does not execute registry code, but the copied source, hooks, CSS and dependencies run in the project after installation.
- Use HTTPS, least-privilege read-only tokens, environment-variable expansion and a secret manager or local `.env` that is ignored by version control. A token in a query string can leak through logs, proxies and shell history.
- Review source for unexpected network calls, credential access, `eval`, dynamic imports, raw HTML sinks and postinstall behavior in added packages. Defer the full inventory, SBOM, provenance and vulnerability method to `security-supply-chain`.
- Check that dependencies are not typosquats or unexpected forks, that versions are constrained, and that the lockfile records integrity metadata. Do not let an item add a second library for a role the project already has.
- Reject `envVars` that request production secrets, and reject items that write outside the project or modify CI, shell profiles or credential files.
- Verify license and attribution before redistributing an item. Registry Health scores reliability and schema compliance, not code quality or security.

**Performance and operations**

- Prefer the smallest item that meets the need; blocks can bring large dependency trees and duplicate primitives.
- Keep a registry inventory with owner, source, pinned version and last review date. An unowned copied component is effectively unmaintained.
- Serve built JSON with caching and stable URLs; run health checks on the catalog and a sample of items. Private registries are not monitored by the public directory.
- Version by URL parameter, tag or commit and document the scheme; the CLI does not infer semantic compatibility from an item name.

Version-dependent advice: the registry schema, supported item types, `target` placeholders, CLI flags, authentication options and GitHub addressing have changed across shadcn/ui releases. This skill was checked against CLI 4.24.1 (2026-12-07); verify the installed command's help and the current schema before relying on a flag.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Unknown namespace | CLI says the registry is not configured | Add the namespace and URL template to `components.json`; verify `{name}` |
| Missing environment variable | Auth fails before the request | Set the named variable in the ignored env file; never commit it |
| 401 or 403 | Item is private or the token lacks scope | Check token expiry and item access; do not broaden to an admin token |
| 404 or wrong item | Wrong spelling, pattern or version | Fetch the catalog URL; verify `{name}` resolves to an item JSON file |
| Silent overwrite | Local edits disappear after install | Restore from git, move the change to a wrapper or token, and reinstall with diff review |
| Target outside project | File appears in an unexpected directory | Stop, inspect `target`, remove the file, correct or reject the item |
| Dependency conflict | Duplicate primitive or two styling helpers | Choose one library, remove the extra dependency, retest |
| Floating version drifted | The same command produces a different diff | Pin a tag, SHA or version parameter; record it |
| Unlisted dependency | Build fails on an import not declared in the item | Treat as an item defect; add only after review, or report upstream |
| Production secret requested | `envVars` asks for a live key or database URL | Refuse; use a local example value or a separate secret workflow |
| Bulk install surprise | Many unrelated files change | Revert the run, install one item at a time and review each diff |

If the registry payload cannot be fetched, authenticated or resolved, report the blocker with the exact URL, status and missing configuration. Do not substitute a copied file from an unknown source.

## Verification and completion criteria

Complete when:

- the item, registry source, version/ref and CLI invocation are recorded;
- the resolved payload was inspected before writing, including files, targets, dependencies, CSS and env vars;
- the install changed only the expected files and lockfile entries, and any overwrite was intentional and reviewed;
- type-check, lint, build and the relevant component test pass, or pre-existing failures are shown;
- the installed component runs in the project's actual framework, theme and primitive base;
- dependency and license review is complete, with general supply-chain checks delegated where required;
- a rollback path exists (revert commit, pinned previous version or regenerated file) and is stated.

For a published registry, also verify `list`, `search`, `view` and `add` against the deployed URLs, then test authentication failure and a pinned version.

## Related first-party skills

Load only what the task needs.

- `shadcn-ui` (family): copy-in model, CLI, primitive base and project setup.
- `shadcn-ui-customization`: theming and variant changes after installation.
- `shadcn-ui-validation`: behavior, accessibility and upgrade regression for installed code.
- `security-supply-chain`: dependency inventory, lockfiles, SBOM, provenance, signing and vulnerability triage.
- `security-secrets`: token storage, rotation and leak response when registry credentials are exposed.
- `tailwindcss-configuration`: Tailwind major, CSS entry and theme compatibility.
- `frontend-components`: component contract and composition, independent of how the code arrived.
- `nextjs` or `react`: framework-specific client/server and alias behavior.

## External recommendations

None. The parent `shadcn-ui` family records the two optional catalog recommendations (`shadcn-official` and `shadcn-community`); this capability adds none. They are optional, disabled by default and never bundled, and they do not replace reviewing the resolved registry payload.

## Sources

- shadcn/ui, *Registry: Introduction*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry>
- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *registry.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-json>
- shadcn/ui, *registry-item.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *Namespaces*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/namespace>
- shadcn/ui, *Authentication*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/authentication>
- shadcn/ui, *Registry Health*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/health>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>

## Reference map

| File | Load when |
|---|---|
| [Registry schema](references/registry-schema.md) | Writing or reviewing `registry.json` / registry items, item types, files, targets, includes or dependencies |
| [Private registry](references/private-registry.md) | Configuring namespaces, authentication, environment variables, hosting or access errors |
| [Distribution and versioning](references/distribution-and-versioning.md) | Publishing, pinning, upgrading, rolling back or overriding distributed items |
| [Failure modes](references/failure-modes.md) | An install, registry build, namespace, dependency or overwrite went wrong |
