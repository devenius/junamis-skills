# Renovate

Load when you are configuring Renovate or explaining its behavior. Verified against the Renovate 45 documentation on 2026-12-09 (docs correspond to 45.24.6; npm `latest` was 45.24.6). Renovate is AGPL-3.0-only. Option names and defaults move between majors; confirm the deployed version.

## Hosted or self-hosted

- **Mend-hosted app**: Renovate runs as a GitHub/GitLab app. Merge Confidence badges are enabled automatically. Commercial tiers exist; do not assume their features.
- **Self-hosted**: you run the Renovate CLI or container and supply a platform token. Administrative options live in the *self-hosted* configuration (env, CLI or `config.js`), not in the repository `renovate.json`. Repo-level options in the self-hosted page are ignored or produce a config-error issue.
- The repository config is always read from the default branch, even when `baseBranchPatterns` targets other branches.

## Configuration files

Renovate searches, in order, for `renovate.json`, `renovate.jsonc`, `renovate.json5`, `.github/renovate.*`, `.gitlab/renovate.*`, `.renovaterc`, `.renovaterc.json*`, then a `"renovate"` section in `package.json` (deprecated). It stops at the first match. Prefer one explicit file; JSONC is supported for comments.

## Presets and inheritance

- `extends` pulls in presets by name (`config:recommended`, `config:best-practices`, `:dependencyDashboard`) or from a shareable repository (`local>org/.github:renovate-config`, `github>org/repo`).
- Presets merge into the repository config; later and more specific rules win. To see the *resolved* config, use the config-migration or validation tooling rather than reading the file.
- A shared organization preset is powerful and dangerous: a change there affects every repository. Review it as code and override explicitly when a repo needs different behavior.
- `ignorePresets` removes a preset you inherited.
- `packageRules` are evaluated in order and matched by `matchManagers`, `matchDatasources`, `matchPackageNames`, `matchDepTypes`, `matchUpdateTypes`, `matchFileNames`, `matchCurrentVersion` and others. Use a narrow match and an explicit `description`.

## Managers and custom managers

- Built-in managers detect `package.json`, lockfiles, Dockerfiles, Helm, GitHub Actions, Terraform and many more. Check the manager list for the file types in the repository.
- `enabledManagers` restricts a run; `ignorePaths`/`includePaths` bound the scan.
- `customManagers` with `customType: "regex"` extracts dependencies from arbitrary text using `fileFormat`, `matchStrings`, named capture groups and templates such as `datasourceTemplate`, `depNameTemplate` and `versioningTemplate`. Use it for embedded versions; test the regex against a real file and expect false positives from unrelated numbers.
- `managerFilePatterns` scopes a manager to specific files.

## Grouping

- `groupName` in a `packageRule` puts matched packages in one branch/PR.
- `group:` and `monorepo:` presets exist for known package sets. Group presets are convenient but opaque; read what they match.
- `separateMajorMinor`, `separateMinorPatch`, `separateMultipleMajor` control whether types split. Keep majors separate from minors.

## Lockfiles and pinning

- Renovate regenerates lockfiles as part of an update using the project's package manager. If the manager is not available, the update can fail or leave a stale lockfile.
- `lockFileMaintenance` refreshes lockfiles within existing ranges without changing manifests. Configure it with `enabled: true` and a schedule (presets `:maintainLockFilesWeekly` / `:maintainLockFilesMonthly`).
- `pinDigests` pins Docker images and GitHub Actions to digests/SHAs; `rangeStrategy` (`pin`, `replace`, `widen`, `bump`) decides how version constraints are rewritten. Pinning reduces churn but concentrates upgrade decisions.
- `postUpdateOptions` such as `npmDedupe` or `gomodTidy` change the generated lockfile; review their effect.

## Dashboard and approval

- The Dependency Dashboard is an issue with checkboxes listing pending, open, closed and rate-limited updates. Enable it with the `:dependencyDashboard` preset or `dependencyDashboard.enabled: true`.
- It enables an approval workflow: `:dependencyDashboardApproval` for all updates, or `dependencyDashboardApproval: true` under a `major` object or a `packageRule` for selected ones.
- Approval is usually better than disabling a category, because a disabled update is invisible while an approval item is still listed.
- Warnings for deprecated or abandoned packages appear on the dashboard. `abandonmentThreshold` flags packages with no recent release.

## Automerge

- `automerge` defaults to `false`. It is set per update type or in `packageRules`, for example `matchUpdateTypes: ["minor","patch"]` with `matchCurrentVersion: "!/^0/"`.
- `platformAutomerge` defaults to true, so Renovate asks the platform to merge. On GitHub with branch protection that requires status checks, you must select at least one check, or GitHub may merge PRs with failing tests.
- Renovate will not merge in the same run that creates a PR, and merges at most one branch per target branch per run. Expect delay, not instant merges.
- By default it will not automerge until required status checks pass. `ignoreTests: true` removes that guard and should be rare.
- Required reviews, CODEOWNERS and committer restrictions can block automerge even when the config allows it.

## Release age and merge confidence

- `minimumReleaseAge` suppresses a branch/PR (and can hold automerge) until a release has existed for a duration. It protects against broken or malicious fresh releases.
- Merge Confidence badges (Age, Adoption, Passing, Confidence) are computed by Mend from Renovate users' data. Self-hosted users enable them with the `mergeConfidence:all-badges` preset. The algorithm is proprietary; treat a badge as evidence, not a guarantee.

## Vulnerability handling

`vulnerabilityAlerts` (with `osvVulnerabilityAlerts` for OSV data) creates PRs for known vulnerabilities, typically with a higher priority and its own labels. Enable it even under a security-only policy, and confirm it is not subject to a schedule that delays fixes.

## Limits and visibility

`prConcurrentLimit`, `prHourlyLimit`, `branchConcurrentLimit` and `commitHourlyLimit` bound work. `schedule` and `timezone` bound when branches appear. A dashboard plus labels is the minimum observability; a bot with no dashboard can stop without anyone noticing.

## Verify

- Validate the file with `renovate-config-validator` (for example `npx --yes renovate-config-validator renovate.json`).
- Confirm the resolved config, the detected managers and the dashboard output before trusting a change.
- Read the bot's run logs for config errors; a YAML-valid file can still reference an unknown preset or option.
