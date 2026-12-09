# Dead-code failure modes

## When to load this reference

Load when a Knip report is noisy, a cleanup broke something, or the baseline stopped being enforced.

## Diagnostic order

1. Knip version (`knip --version`) and Node version against the engine range.
2. Workspace detection (`knip --debug`).
3. Enabled plugins and their config paths.
4. Entry and project patterns for the relevant workspace.
5. Mode (default, `--production`, `--strict`) and filters.
6. For each report, the reachability evidence gathered in `triage-and-adoption.md`.

## Failures

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Phantom unused dependency | Package clearly imported by a tool | Plugin missing or config path wrong | Enable the plugin or add the config to `entry` |
| False unused file | File loaded at runtime | Computed import, worker, string path, convention | Add an entry pattern; document if suppressed |
| Root config ignored | `entry` change has no effect | Monorepo: top-level is ignored | Move under `workspaces["."]` |
| Wrong workspace graph | Issues appear in the wrong package | Workspace not declared or filtered | Declare it in `package.json`/`pnpm-workspace.yaml` or Knip config |
| Production noise | Many runtime deps reported | Tests are the only users; deps misplaced | Move to `devDependencies`; run both modes |
| Test code keeps dead exports alive | Default run reports nothing | Comprehensive mode counts tests as usage | Use `--production` for shipped code |
| Bulk delete breaks build | Build or tests fail | Cascade removed a reachable file | Revert; remove one type at a time |
| Public export removed | Downstream consumer breaks | Export was API, not dead | Restore; version and deprecate deliberately |
| Lockfile mismatch | Install or CI fails after removal | `package.json` edited without reinstall | Run the package manager install |
| Peer dependency removed | Consumer install breaks | Peer required by consumers | Keep and document, or update the contract |
| Baseline regrows | Issue count climbs | No CI gate or budget | Promote cleaned types to `error`; set `--max-issues` |
| Ignore creep | Report is ignored by the team | Many blanket ignores | Replace with specific suppressions and fix reach |
| Version surprise | New issue type after upgrade | Knip minor changed defaults | Pin; read changelog; migrate deliberately |
| Dynamic config not loaded | Regex ignores not applied | Used JSON instead of dynamic config | Move to `knip.ts`/`knip.js` |

## Recovery for a bad removal

1. Revert the removal commit; do not hand-repair deleted exports.
2. Re-run the build and tests to confirm recovery.
3. Re-check the entry point that was missed.
4. Add the entry or suppression, then retry the removal in a smaller step.

## Reporting a blocked item

When reachability cannot be proven, keep the code and report:

- the item and its path,
- why it appears unused,
- the references searched and what was found,
- what would be needed to decide (a runtime trace, an external consumer check, an owner),
- the fact that no deletion was made.

Never delete code on the assumption that the build will catch it. Builds do not exercise every runtime path.
