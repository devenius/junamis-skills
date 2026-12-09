---
name: software-engineering-dependency-automation
description: "Set and operate continuous dependency update policy with Renovate or Dependabot. Use when configuring update bots, separating security from routine updates, grouping, scheduling, PR limits, presets, custom managers, lockfile maintenance, digest pinning, the dependency dashboard, automerge, monorepo directories, or investigating updates that stalled or silently stopped. Verifies trust and checks before any merge is automated."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: dependency automation

## Purpose and activation

Outcome: a continuous update policy that keeps dependencies current without turning every upstream release into an unreviewed production change. The deliverable is a written policy, a reviewed bot configuration, a trust model for who can push and merge update branches, and evidence that updates are actually running.

Activate when:

- Setting up or changing Renovate or Dependabot.
- Deciding security-only versus routine updates, major-version policy, grouping, schedule or PR limits.
- Configuring presets, config inheritance, custom managers, lockfile maintenance, digest pinning, the dashboard or automerge.
- A bot stopped opening pull requests, opens too many, or keeps rebasing stale ones.
- Reviewing who can write update branches and whether automerge can bypass required checks.

Do not activate for one deliberate package upgrade; that is `software-engineering-dependency-management`.

## When not to use

- **One package, one named target version, one advisory.** Use `software-engineering-dependency-management`; this skill owns the recurring policy, not the single change.
- **Workflow permissions, action pinning and untrusted execution.** Use `github-actions-security`; this skill covers update automation, not the security of a workflow file.
- **Package trust, provenance, SBOM or malicious-package response.** Use `security-supply-chain`.
- **Advisory impact, reachability or exploitability.** Use `security-auditing`.
- **Package-manager internals, workspaces or release ordering.** Use `package-managers` and `monorepo`.
- **Editing the bot configuration or merging updates on the user's behalf.** Out of scope: produce the exact config and the verification plan, and let the owner apply it.

## Project discovery

Inspect repository files read-only and record:

| Area | Evidence to collect |
|---|---|
| Host and plan | GitHub.com, GitHub Enterprise Server, GitLab or another platform; version and plan, because features differ. |
| Bots present | `renovate.json`/`.renovaterc`, `.github/dependabot.yml`, a Dependency Dashboard issue, existing bot branches and PRs. |
| Ecosystems | Manifests and lockfiles, plus Dockerfiles, Helm charts, GitHub Actions, Terraform and other non-package sources. |
| Monorepo layout | Workspace roots and every directory a bot must scan; whether `directories` or presets are needed. |
| Current config | Presets extended, `packageRules`, groups, schedule, limits, automerge, dashboard settings. |
| Identity and token | Which account or app writes branches, its repository permissions, and whether it can bypass branch protection. |
| Merge controls | Required status checks, required reviews, CODEOWNERS, merge queue and who may approve. |
| CI on update PRs | Which workflows run for bot branches, and whether they receive secrets. |
| Baseline | Count of open update PRs, age of the oldest, recent merges and any closed-unmerged noise. |
| Acceptance | The policy the owner wants and who accepts residual risk. |

If the platform edition, bot version or effective permissions cannot be established, record the gap instead of assuming.

## Workflow

1. **Write the policy before the config.** State: what is a security update, what is routine, which majors need a human, what may merge automatically, and what the review SLA is. A config with no policy encodes accidents.
2. **Separate security from routine.** Security updates should be fast, small and exempt from schedule and cooldown where the tool allows; routine updates may be batched, delayed and scheduled. Never make an advisory wait for a weekly window.
3. **Choose one primary bot per repository.** Running Renovate and Dependabot on the same manifests produces duplicate branches and races. If both exist, give each a distinct purpose or disable one.
4. **Map every source.** Confirm the bot's managers detect each manifest, lockfile and non-package file. Use Renovate `customManagers` (regex) for versions embedded in scripts or config that no built-in manager reads.
5. **Set grouping deliberately.** Group by ecosystem, runtime or monorepo package, never one giant group. Keep majors and security fixes separate from routine minors. A group is one PR, so one bad bump can hide behind good ones.
6. **Set schedule and limits.** Use a schedule plus timezone, and cap concurrent and hourly PRs so review does not collapse. A backlog limit that silently stops new PRs is worse than a visible queue.
7. **Decide pinning and lockfile policy.** Pin digests for containers and actions, choose a `rangeStrategy`, and schedule `lockFileMaintenance` so lockfiles do not rot between manifest changes.
8. **Gate automerge on evidence.** Automerge only what your required checks actually cover: patch/minor for well-tested packages, digests, lockfile maintenance and dev tooling. Require at least one status check when using platform automerge on GitHub.
9. **Bound the token.** Give the bot the minimum repository scope, prefer a short-lived app token over a broad personal token, and do not grant bypass of required reviews without a named approver.
10. **Make failure visible.** Keep the dashboard enabled, label bot PRs, route failures to an owner, and monitor for a bot that stops running rather than assuming silence means nothing to update.
11. **Validate read-only.** Parse the config, check preset and manager names, and confirm the bot's dry-run or dashboard output. Record each command and result.
12. **Report and stop.** Return the policy, config diff, trust findings, verification evidence and the exact changes the user must apply.

### Policy decisions

| Decision | Safe default | Change when |
|---|---|---|
| Security updates | Immediate, ungrouped or tightly grouped, automerge only with passing checks | Advisory is not reachable; document the exception |
| Routine patches/minors | Grouped per ecosystem, scheduled, automerge with tests | High-churn or poorly tested package |
| Majors | Separate PR, human approval, often dashboard approval | Owner explicitly accepts the major and the migration |
| Grouping | Small, same-risk groups | Too many tiny PRs; split again if one member fails |
| Schedule | Business-hours window with timezone | Global team; then use a daily window, not none |
| PR limits | A few concurrent, a bounded hourly rate | Large backlog; raise gradually and watch review load |

## Correctness, security and operations

- **Correctness:** the bot must read the real manifest and regenerate the real lockfile. A PR that edits only the manifest leaves the lockfile stale.
- **Security:** an update branch is code that will execute in CI. Treat bot-authored diffs as untrusted until reviewed; an attacker who can influence a package or the bot token can ship code under a trusted author name.
- **Automerge is a merge permission, not a test result.** It is only as safe as the required checks and the branch protection behind it.
- **Performance:** broad grouping and aggressive rebasing create queue churn and hide which bump caused a failure. Prefer bisectable groups.
- **Maintainability:** keep config in one reviewed file, use presets for shared policy, and document every ignored package with an owner and expiry.
- **Operations:** a bot is production automation. It needs an owner, an alert when it fails, and a runbook for a bad merge.
- **Version-dependent:** Renovate and Dependabot option names, defaults and platform support change. Confirm the deployed version before recommending a key.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Grouped PR hides a bad bump | A group of ten passes except one package; the cause is unclear | Split the group, bisect by reverting one member, then re-group with the offender excluded |
| Automerge before CI | A PR merges with failing or missing checks | Disable automerge, require at least one status check, audit recent merges, revert and redeploy |
| Unpinned ranges cause churn | Constant rebases and unrelated lockfile moves | Pin or narrow ranges, adopt a range strategy, reduce group size |
| Stale lockfile | Manifest and lock disagree; CI installs something else | Run lockfile maintenance, verify the regenerated diff, fix frozen-install CI |
| Silent bot failure | No PRs for weeks and nobody noticed | Check dashboard issue, bot run logs, token expiry, repository access, config errors and auto-deactivation |
| Duplicate bots | Two PRs per dependency, conflicting branches | Disable one bot or split their scopes |
| Config inheritance surprise | A shared preset overrides a local rule | Inspect the resolved config, not just the local file; override explicitly |
| Over-broad token | Bot can push anywhere and bypass reviews | Reduce scope, rotate the token, review recent bot writes |
| Ignored package forever | A known-bad dependency never moves | Record an ignore with owner, reason and expiry on the dashboard |
| Major update treated as routine | A breaking major automerges | Separate majors, require approval, read the changelog |

If a bot's state cannot be inspected, report `unverified` for that claim. Do not describe a config as working because it parses.

## Verification and completion criteria

Read-only checks, run only when the tool exists:

```bash
npx --yes renovate-config-validator renovate.json   # if using Renovate
node -e "require('yaml').parse(require('fs').readFileSync('.github/dependabot.yml','utf8'))"  # YAML parses
```

Inspect and record:

- The policy exists and every config rule maps to a policy line.
- Security updates are not blocked by a routine schedule or cooldown.
- Grouping is small and risk-homogeneous; majors and security are separate.
- Automerge is limited and every automerge path has required checks.
- The bot token scope and bypass rights are stated.
- Lockfile maintenance and digest pinning are decided, not defaulted by accident.
- The dashboard or equivalent visibility is enabled and owned.
- Every unverified item is listed; no bot run or merge is claimed.

Complete when a reviewer can read the policy, the resolved config and the trust model, and reproduce the same update behavior.

## Related first-party skills

- `software-engineering-dependency-management` — the single deliberate upgrade once a bot PR needs real work.
- `github-actions-security` — permissions, pinning and untrusted execution in the workflows that test update PRs.
- `security-supply-chain` — package trust, provenance and the wider dependency-risk programme.
- `security-auditing` — advisory impact when a bot flags a vulnerability.
- `devops-ci-cd` — where update checks run and how failures are reported.
- `monorepo` and `package-managers` — workspace layout and lockfile mechanics.
- `git` and `software-engineering-code-review` — reviewing bot diffs and reverting a bad merge.

## External recommendations

None. No reviewed external agent skill replaces repository-specific update policy, and Renovate and Dependabot are themselves the tooling this skill configures. The first-party fallback is this skill and its references.

## Sources

- Renovate documentation, 45.24.6 (docs) / 45.24.0 (npm latest at check) — configuration options, presets, dashboard, automerge, merge confidence, self-hosted configuration. https://docs.renovatebot.com/ — checked 2026-12-09.
- GitHub Docs, *Dependabot options reference*, *Dependabot version updates*, *Dependabot security updates*, *Supported ecosystems and repositories*, *Automating Dependabot with GitHub Actions* — living docs. https://docs.github.com/en/code-security/dependabot — checked 2026-12-09.
- `dependabot-core` v0.408.0 (2026-12-07), MIT. https://github.com/dependabot/dependabot-core/releases

## Reference map

| File | Load when |
|---|---|
| [Update policy](references/update-policy.md) | Deciding security vs routine, major policy, grouping, schedule and PR limits. |
| [Renovate](references/renovate.md) | Configuring presets, inheritance, managers, lockfiles, dashboard, pinning, automerge or hosting. |
| [Dependabot](references/dependabot.md) | Writing `dependabot.yml`, choosing ecosystems, monorepo directories, groups, allow/ignore or security updates. |
| [Trust and failure](references/trust-and-failure.md) | Reviewing who can write and merge updates, token scope, verification, or diagnosing a stalled bot. |
| [Sources](references/sources.md) | You need the exact document, version or date behind a claim. |
