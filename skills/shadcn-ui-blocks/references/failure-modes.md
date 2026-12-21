# Block failure modes

## When to load this reference

Load when an install, dry run, build, theme or runtime behavior of a registry block
goes wrong. Capture the exact command and output first; then work from the outermost
cause inward: project config, registry reachability, item payload, placement,
dependencies, then the block's own code.

## First response

1. **Capture evidence.** Item address, command, CLI version, HTTP status and output.
2. **Stop writing.** Inspect `git status` before retrying or deleting anything.
3. **Separate read from write.** `view`, `search` and `--dry-run` should work without
   changing the project; use them to isolate fetch from write failures.
4. **Preserve the half-installed state** until the target files are understood.
5. **Return to a known baseline** if the branch is dirty in an unrelated way.

## Failure table

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| Missing primitive module | Block authored for a different base library | Revert; install the base-matched build or port imports | Check base before install |
| `@/components/<vendor>/...` not found | Item assumes its own repository layout | Repoint to the real project module | Read every import in the payload |
| `@/assets/...` not found | Asset was not shipped | Copy the asset with source/license, or drop the feature | Inspect asset imports before install |
| Existing theme changed | `cssVars` overwrote tokens | Restore the stylesheet, add only missing vars | Diff CSS before accepting |
| Duplicate sidebar or header | Block ships its own shell | Remove the block; use as reference | Reject shell-bearing blocks |
| File written outside the project | Malicious or mistaken `target` | Delete it, reject the item, report it | Review targets in dry run |
| Owned primitive replaced | Target collided with local source | Restore from git, reapply local fixes | Default to no overwrite |
| Raw colors everywhere | Block ignores the token system | Convert to semantic tokens before merging | Review source for palette classes |
| Two motion libraries | Block brings `framer-motion` alongside `motion` | Keep one, update imports, retest | Inventory existing shared deps |
| Two primitive libraries | Block imports Radix into a Base UI project | Port or reject; never mix | Check manifest and imports |
| Tailwind utilities missing | Item written for another Tailwind major | Port the classes or reject | Detect the installed major |
| Build fails on an unlisted import | Item omitted a dependency | Add only after review, or report upstream | Treat as an item defect |
| Hydration or server error | `next/*` imports or RSC assumptions in a SPA | Replace with framework equivalents or move the boundary | Inspect directives and framework imports |
| Theme flicker or wrong theme | Theme boot or dark variant mismatch | Fix the provider and the dark selector | Verify first paint in both themes |
| Focus trapped or lost | Composition broke the primitive's focus management | Delegate to the primitive; remove the wrapper that hides props | Test the keyboard path |
| Invisible focus ring | Token or class removed the outline | Add a ring token with contrast; test both themes | Check focus-visible state |
| Dialog has no name | Primitive behavior without a title | Add a visible or screen-reader title and description | Inspect the accessibility tree |
| Version drift | Floating `latest` or untagged namespace | Pin a tag/SHA and record it | Reproducible installs only |
| Namespace not configured | `@vendor` missing from `components.json` | Add the URL template and any token | Commit reviewed registry config |
| `401`/`403` | Missing, expired or insufficient token | Refresh the token; use least privilege | Keep tokens in ignored env files |
| `404` | Wrong name, style or version | Fetch the catalog and verify `{name}` and `{style}` | Test the exact resolved URL |
| `envVars` asks for secrets | Careless or malicious item | Refuse; use local placeholders | Review envVars before install |
| Global CSS unexpectedly broad | Item `css` injects base rules | Remove or scope them; retest | Treat `css` as source code |

## Recovery patterns

**Half-installed block**

```bash
git status
git diff --stat
git restore -- <unexpected paths>
```

Then `shadcn view` the item, confirm the intended targets and retry one item at a
time. Do not re-run a bulk install to "fix" the state.

**Wrong primitive base**

Revert the install. Determine the project base from `components.json` and imports.
Look for a style-aware build of the same item, or port one primitive at a time with
the project's own primitive API. Test the keyboard and overlay behavior after each.

**Overwritten local change**

Restore from git, extract the local diff, and decide whether it belongs in a token, a
wrapper or a small patch. Reapply only what is needed. If the change is large, keep a
fork with a recorded upstream version.

**CSS variable collision**

Diff the stylesheet against the previous commit. Restore every existing token, keep
only genuinely new variables, and check components that used the old values in both
themes.

**Duplicate dependency**

Identify which import each file uses. Choose the project's existing package, update
imports, remove the other dependency, reinstall and retest the block.

## When to stop

Stop and report when:

- the item cannot be fetched or authenticated;
- it writes outside the repository or into the shell;
- it requests production secrets;
- it adds a second primitive library and no compatible build exists;
- an overwrite destroyed uncommitted work;
- the dependency or lockfile diff cannot be reviewed;
- the block's license is unclear for the intended use.

Report the item address, command, status, affected paths and the safe next action.
Never claim success because the CLI exited without an error.

## Sources

- shadcn/ui, *Registry: Namespaces*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/namespace>
- shadcn/ui, *Registry: Authentication*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/authentication>
- shadcn/ui, *registry-item.json*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/registry-item-json>
- shadcn/ui, *CLI*, accessed 2026-12-21. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *Registry Health*, accessed 2026-12-21.
  <https://ui.shadcn.com/docs/registry/health>
