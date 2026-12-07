# Distribution and versioning

## When to load this reference

Load when publishing a registry, deciding how consumers should pin an item, planning an upgrade or rollback, or overriding a third-party item without losing the ability to update. Load before promising a compatibility or versioning contract.

## Distribution paths

| Path | Best for | Version control |
|---|---|---|
| Static JSON built by `shadcn build` | Public or internal registry served from a CDN | URL path or query parameter; deploy immutable filenames |
| Dynamic route using `shadcn/registry` loaders | A registry backed by a live catalog or CMS | Same, plus response caching keyed by version |
| Public GitHub repository with root `registry.json` | Open-source components installed by `owner/repo/item` | Tag or full commit SHA (`owner/repo/item#v1.2.0`) |
| Namespace pointing at any HTTPS host | Private, authenticated or white-label registries | URL template params and pinned tags |
| Local item file | A change under review before publication | The file's commit |

The registry is JSON over HTTP plus source files. It is not an npm package and does not get npm's semver resolution, dist-tags or integrity metadata automatically.

## Publishing sequence

1. **Validate the source catalog.** Build it and load every generated item. A catalog that lists an item whose file path is wrong fails at install, not at build.
2. **Test as a consumer.** From a clean project, run `list`, `search`, `view` and `add` against the deployed URLs. Test the namespace form if you publish one.
3. **Pin and document.** Publish immutable item URLs or version parameters. Write the namespace snippet, authentication requirement, supported base/Tailwind major and the version scheme.
4. **Add a changelog.** State item renames, removals, dependency bumps and migration steps. A registry item name is a public API even though the code is copied.
5. **Deprecate, do not silently replace.** Keep the old item available for a stated window, mark it deprecated in `title`/`description` or `docs`, and point to the replacement.
6. **Monitor.** Check the catalog and a rotating sample of items. Public directory health is external monitoring, not your release gate.

## Versioning options

| Mechanism | Example | Reproducible | Notes |
|---|---|---|---|
| Tag in a GitHub address | `acme/ui/button#v1.2.0` | Yes, if the tag is immutable | Prefer a full commit SHA for strict reproducibility |
| Commit SHA | `acme/ui/button#<40-char-sha>` | Yes | Less readable; best for audit and rollback |
| Fixed query parameter | `?version=v2` | Depends on server | The server must keep old versions addressable |
| Environment-selected version | `?version=${REGISTRY_VERSION}` | Depends on environment | Useful across dev/staging/prod; record the value used |
| Semver parameter | `?semver=^2.0.0` | Only if the server resolves and records it | The CLI passes it through; the registry owns resolution |
| Floating `latest` | No pin | No | Convenient for experiments; unsuitable for releases |

Pinning the dependency inside an item is separate from pinning the item itself. A pinned item can still declare a floating npm dependency. Review both.

## Upgrade workflow

1. Read the registry changelog and the item's current metadata.
2. Record the installed version, local modifications and test baseline.
3. Fetch the candidate item with `view`; compare files, dependencies, CSS and targets.
4. Run `add --dry-run` where the CLI supports it, then `add --diff` for specific files.
5. Apply on a branch. Keep local customizations; do not bulk `--overwrite`.
6. Rerun behavior, accessibility, form and visual checks.
7. Inspect the lockfile and dependency diff.
8. Commit the upgrade with the old and new versions in the message.

If the item's version cannot be identified, treat the upgrade as a fresh review rather than a patch.

## Override patterns

Registry resolution is ordered and deduplicated by target path. A later item can override an earlier file, and a dependency's config is deep-merged. Use this deliberately.

**Extend without replacing**

```json
{
  "name": "extended-table",
  "type": "registry:block",
  "registryDependencies": ["@vendor/table"],
  "files": [
    {
      "path": "components/ui/table-extended.tsx",
      "type": "registry:component"
    }
  ]
}
```

**Override a token or a specific file**

```json
{
  "name": "custom-button",
  "type": "registry:ui",
  "registryDependencies": ["@vendor/button"],
  "cssVars": {
    "light": { "button-bg": "oklch(0.5 0.2 260)" }
  }
}
```

Rules:

- Prefer tokens and wrappers over replacing a whole file.
- A partial override must not silently drop upstream security or accessibility fixes.
- Record the upstream item and version being overridden.
- Test the resolved order, because a later dependency can override your file.
- Keep a diff against the vendor item so a future upgrade is reviewable.

## Consumer inventory

Maintain a small record per installed third-party item:

| Field | Why |
|---|---|
| Registry and item | Identifies the source and stable address |
| Pinned tag/SHA/version | Reproduces the install |
| Date and installer | Supports audit and incident response |
| Local modifications | Explains why a diff is expected |
| Owner | Prevents an unmaintained copy |
| Last review | Triggers dependency and security review |
| Rollback version | Makes recovery a known operation |

Without this record, the project has copied code with no upgrade path.

## Rollback

- Revert the upgrade commit; do not hand-edit a partially upgraded tree.
- If the previous version was not pinned, restore the file from git or from a recorded registry tag.
- Reinstall dependencies from the previous lockfile before retesting.
- If a registry item was removed or its URL changed, use the recorded item file or vendor mirror only after review.
- Verify the rollback with the same matrix used for the upgrade.

## Failure modes

| Symptom | Cause | Fix |
|---|---|---|
| Same command, different result | Floating branch or `latest` | Pin a tag, SHA or fixed version parameter |
| Upgrade erases local work | `--overwrite` or a whole-file replacement | Reapply minimal diff; move stable changes to tokens/wrappers |
| Old version no longer resolvable | Registry deleted or overwrote versions | Serve immutable versions; keep an archive |
| Dependency drift after a pinned item | Item declares floating npm deps | Review and constrain `dependencies`; lockfile still governs the project |
| Cross-registry dependency breaks | That registry changed or requires auth | Pin its item and configure its auth separately |
| Changelog missing | No release discipline | Add item-level change notes before publishing |
| Override hides a security fix | Partial file replacement | Track upstream and diff on every upgrade |

## Sources

- shadcn/ui, *Registry: Introduction*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry>
- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *Registry: Namespaces*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/namespace>
- shadcn/ui, *registry-item.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- npm, *shadcn 4.24.1 package metadata*, published package inspected 2026-12-07. <https://registry.npmjs.org/shadcn/latest>
