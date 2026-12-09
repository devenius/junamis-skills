# Trust, verification and failure

Load when deciding who may write and merge update branches, whether automerge is safe, or why a bot stopped. This is the part that turns update automation from a convenience into a controlled change path.

## Who can write update branches

- The bot identity (GitHub App, Renovate app, Dependabot) writes branches and commits. Know which identity it is and what repository scope its token has.
- Bot tokens are credentials. A broad personal access token with `repo` and workflow scope is a much larger blast radius than a scoped app token. Prefer short-lived installation tokens.
- Branch protection determines whether the bot can push directly or must open a PR. A bot on a bypass list can push to a protected branch; that is a deliberate privilege, not a default.
- CODEOWNERS and required reviews apply to bot PRs like any other. If the bot can bypass them, say so explicitly.
- Who can *edit* the bot config is also part of the trust model: a contributor who can change `renovate.json` or `dependabot.yml` can change what executes in CI.

## Automerge versus required checks

Automerge is only as safe as the checks it waits for.

- **Renovate:** `platformAutomerge` defaults to true. On GitHub with branch protection that requires status checks, at least one check must be selected or GitHub may merge a PR with failing tests. Renovate does not merge in the same run that created a PR, and merges one branch per target branch per run.
- **Dependabot:** enabling auto-merge through `gh pr merge --auto` still honors branch protection; without "Require status checks to pass" there is nothing to wait for.
- **Empty check sets are the trap.** A workflow that is skipped on bot branches, or a required check that never reports, looks green because nothing ran.
- Automerge is appropriate for low-risk classes with real coverage: digests, lockfile maintenance, patches in well-tested packages, dev tooling. It is not appropriate for majors or for packages with no tests.
- A merge queue changes the mechanics; the PR must be able to enter it, and `GITHUB_TOKEN` may be insufficient for that step.

## Token scope and secrets

- Grant the minimum repository permissions: contents write to push branches, pull-requests write to open PRs, and nothing else unless required.
- Bot-triggered workflows usually run with a restricted token and no ordinary secrets. Store anything the automation needs as Dependabot secrets or the equivalent, and never print it.
- Do not give a bot access to production deployment credentials. An update PR should be tested, not deployed.
- Rotate the token on a schedule and after any suspicion; a leaked bot token is a supply-chain incident.

## Verifying an update before merge

For each non-trivial PR:

1. Read the lockfile diff, not only the manifest. Confirm only the intended package and its required transitives moved.
2. Confirm the changelog or release notes cover the versions crossed, especially for a major.
3. Confirm CI ran on the actual update commit with the required checks, and that the checks are the ones you trust.
4. For a grouped PR, check which member is responsible for any failure before splitting.
5. For a security update, confirm the advisory's affected range and fixed version, not just the package name.
6. Confirm the merge method and that the branch is up to date with the target.

## Failure modes

| Failure | Cause | Recovery |
|---|---|---|
| Grouped PR hides a bad bump | One group, many packages, single red check | Revert the group, bisect by removing members, re-group without the offender |
| Automerge before CI | No required check, skipped workflow, or `ignoreTests` | Turn off automerge, add required checks, audit recent merges, revert |
| Churn | Wide ranges, frequent rebases, many open PRs | Pin or narrow ranges, reduce groups, lower concurrency |
| Stale lockfile | Manifest edited without reinstall, or maintenance disabled | Run lockfile maintenance, review the diff, enforce frozen installs in CI |
| Silent bot failure | Expired token, lost access, config error, dashboard disabled, auto-deactivation | Check dashboard, run logs, token and repository access; re-enable and re-engage |
| Duplicate bots | Renovate and Dependabot on the same ecosystem | Disable one or separate their scopes |
| Preset surprise | Shared org preset overrides local rules | Inspect resolved config; override explicitly |
| Ignored forever | `ignore` with no expiry | Add owner, reason and expiry; review on the dashboard |
| Bad major automerged | Majors not separated | Separate majors, require approval, revert and redeploy |
| Secrets in bot logs | Debug logging or token in URL | Rotate, remove, re-run with redaction |

## Diagnosing a stalled bot

Work in order:

1. Is the bot enabled and is the config on the default branch?
2. Does the config parse and validate? Check for unknown presets or options.
3. Is the token valid and does the identity still have repository access?
4. Is a schedule, cooldown, PR limit or group backlog holding updates?
5. Did maintainers stop interacting with PRs, triggering a pause?
6. Do the manifests resolve? Private registries or unsupported files can fail the run.
7. Read the run logs and the dashboard; absence of PRs is not evidence of no updates.

Report which step failed and what you could not inspect. Do not call a bot healthy because it is quiet.
