# Dependabot

Load when you are writing or reviewing `dependabot.yml`, or explaining why Dependabot did or did not open a PR. Verified against GitHub Docs on 2026-12-09. `dependabot-core` was v0.408.0 (2026-12-07), MIT. GitHub-hosted behavior can change without a core release.

## Two separate features

- **Version updates** are enabled by committing `.github/dependabot.yml`. They keep manifests current on a schedule, whether or not a vulnerability exists.
- **Security updates** are a repository/organization setting driven by Dependabot alerts and the dependency graph. When enabled, Dependabot tries to open a PR for every open alert that has a patch.

The two are not the same switch. The docs state there is no interaction between `dependabot.yml` settings and security alerts, other than that alerts close when a related security PR merges. A repository can have security updates without version updates, or the reverse. Check both settings.

Security updates only trigger for dependencies present in a manifest or lockfile, and they can update an indirect dependency depending on the ecosystem (npm may update the parent; other ecosystems may be unable to without a parent update).

## Minimal configuration

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

Required: top-level `version: 2`, an `updates` list, and per entry `package-ecosystem`, `directory` or `directories`, and `schedule.interval`. Optional top-level `registries` supplies private-registry credentials.

`schedule.interval` accepts `daily`, `weekly`, `monthly`, `quarterly`, `semiannually`, `yearly` or `cron`. Use `day`, `time`, `timezone` and `cronjob` for finer control where documented.

## Ecosystems and directories

- One entry per ecosystem-and-directory pair. Supported ecosystems include npm, pip, uv, cargo, gomod, bundler, composer, maven, gradle, docker, docker-compose, github-actions, terraform, helm, nuget and more; check the supported-ecosystems page for the current list and versions.
- Monorepos: use `directories` (plural) with a list, or repeat entries with `directory`. Scoping too broadly wastes runs; omitting a directory silently skips manifests.
- `github-actions` reads `.github/workflows` and also updates reusable-workflow references and a workflow dependency lockfile if one exists.

## Groups

- `groups` (per ecosystem entry) combines version updates into one PR by `patterns`, and optionally by `dependency-type` or `update-types`.
- Grouped security updates can be enabled in repository/organization Advanced Security settings, or with group rules in `dependabot.yml`. Dependabot will not group across package ecosystems, and will not group security updates with version updates.
- Grouping reduces noise but makes failure attribution harder. Keep groups small and homogeneous; exclude known-fragile packages.
- If group rules are configured in `dependabot.yml`, all available updates are grouped by those rules; grouping across other directories also needs the repository-level setting.

## Allow, ignore and dependency types

- `allow` and `ignore` accept `dependency-name`, `dependency-type` and `update-types`.
- `dependency-type` values include `direct`, `indirect`, `all`, `production` and `development`, but support varies by package manager (for example `indirect` is limited to bundler, pip, composer, cargo, gomod and uv).
- `update-types` accepts `version-update:semver-patch`, `version-update:semver-minor` and `version-update:semver-major`, and **only affects version updates, not security updates**.
- When a dependency matches both `allow` and `ignore`, `ignore` wins. Use `ignore` for majors or a specific package, and record why.

## Cooldown

Dependabot applies a **default 3-day cooldown to version updates**, even when `cooldown` is not configured: a new version is not considered until three days after release. The default cooldown does **not** apply to security updates. `cooldown` can set `default-days`, `semver-major-days`, `semver-minor-days`, `semver-patch-days`, plus `include`/`exclude` lists. This is a useful stability default; do not lengthen it so far that you sit on fixes.

## Other options that matter

- `open-pull-requests-limit` caps concurrent PRs per ecosystem. A low cap silently queues updates.
- `target-branch` directs updates to another branch; security-update behavior changes when it is set to a non-default branch.
- `commit-message` (`prefix`, `prefix-development`, `include: scope`) shapes PR titles and helps label automation.
- `assignees`, `reviewers`, `labels`, `milestone` route the work to an owner.
- `registries` + `private-registry` access is needed when a manifest resolves private packages; without it the update can fail.
- Dependabot signs its own commits by default.

## Operational facts

- When Dependabot is enabled, its workflows run on GitHub Actions even if Actions is disabled or policy would block them. This is documented and is a reason to review what bot-triggered workflows do.
- Workflows triggered by Dependabot PRs have restricted token/secrets access. Put values the automation needs in Dependabot secrets, not ordinary Actions secrets.
- Dependabot temporarily pauses updates when maintainers stop interacting with its PRs. Re-engage or close old PRs to resume.

## Verify

- Parse the YAML before committing; a schema error disables the entry.
- Check the repository's Insights → Dependency graph → Dependabot page for run status and errors.
- Confirm both version and security update settings, not just the file.
- Look for a PR from each configured ecosystem within one schedule period; absence is a finding.
