# Update policy

Load when you are deciding what should update, how it should be batched and when it should be allowed to merge. The policy is written before the bot config; the config is a translation of it.

## 1. Classify updates

| Class | Examples | Default handling |
|---|---|---|
| Security | A fixed advisory in a runtime dependency, OS package or action | Fast, small, off-schedule, off-cooldown, merge as soon as checks pass |
| Routine patch/minor | Bug fixes and features in a stable package | Grouped, scheduled, automerge when tests cover it |
| Major | Breaking API or runtime change | Separate PR, human or dashboard approval, migration plan |
| Pin/digest | Docker tags to digests, action SHAs, exact versions | Automerge when the reference is immutable |
| Lockfile maintenance | Full lock refresh within existing ranges | Scheduled, automerge after tests |
| Runtime/toolchain | Node, Python, Go, Java, package manager | Treated as a major unless the project publishes an LTS policy |

Write the classification down. If a package is ambiguous, say who decides.

## 2. Security-only or routine

- **Security-only** is a legitimate starting policy for an under-tested repository: enable alerts and security updates, leave routine version updates off. It reduces exposure without creating review load.
- **Routine updates** keep you off unsupported versions and make security PRs small. They are not optional forever; the longer you wait, the larger the eventual jump.
- Never let routine batching delay a security fix. In Dependabot, security updates are a separate feature from `dependabot.yml` version updates, with a separate trigger. In Renovate, `vulnerabilityAlerts` must be enabled and is not subject to the normal schedule unless you make it so.
- A security update that cannot be applied is an exception to record, not a reason to disable alerts.

## 3. Major-version policy

Decide one of:

1. **Separate and require approval** (recommended): majors get their own PR and a human or dashboard approval.
2. **Disable majors entirely**: quieter, but the pending update becomes invisible and can rot. Prefer approval if you use Renovate's dashboard.
3. **Automerged majors** for a narrowly named, well-tested package: state the package and the test evidence.

Whatever you choose, the migration itself is a `software-engineering-dependency-management` task, not an automation task.

## 4. Grouping

Group by *risk*, not by convenience.

- Good: all dev tooling for one ecosystem; all patches for one runtime; one monorepo package's lockfile.
- Bad: every dependency in the repository; majors with patches; security with routine.
- A group is a single branch and PR. One failing member fails the whole group and hides which member is bad. Keep groups small enough to bisect by looking at the diff.
- Group across directories only when they share a lockfile or runtime; otherwise a failure in one package blocks unrelated packages.
- Exclude known-problem packages from a group rather than deleting the group.

## 5. Scheduling

- Set a schedule and a timezone. A schedule without a timezone follows the host, which is rarely the team's intent.
- Prefer a daily or weekday window over "at any time" for noisy repositories; prefer "at any time" when updates are few and review is fast.
- Security updates should bypass the schedule.
- Merge scheduling is separate from branch creation. A branch can open during the window and merge after tests finish; decide which you want.
- Avoid scheduling everything for Monday morning: you create a queue that competes with the team's own work.

## 6. Pull-request limits

Limits protect reviewers, not the bot.

- Cap concurrent open PRs and new PRs per hour (Renovate `prConcurrentLimit`, `prHourlyLimit`; Dependabot's per-ecosystem open pull request limit).
- A limit that is reached silently looks like "no more updates". Check the dashboard or queue, not the absence of PRs.
- Raise limits only with review capacity. A hundred open update PRs is a de facto disablement with extra noise.
- Keep security PRs outside the routine limit where the tool allows it, or reserve capacity for them.

## 7. Ownership and exceptions

Every policy needs an owner and an escalation path.

- Record ignored packages with a reason, an owner and an expiry date.
- Review exceptions at the expiry; an expired exception is a finding.
- Put the policy in the repository so a reviewer sees it next to the config.
- Report the residual risk you accepted, not only the updates you enabled.

## Policy checklist

- [ ] Security vs routine is defined and implemented differently.
- [ ] Major policy is explicit.
- [ ] Groups are small and risk-homogeneous.
- [ ] Schedule has a timezone and security bypass.
- [ ] PR limits match review capacity and are visible.
- [ ] Pinning, digest and lockfile policy is decided.
- [ ] Every ignore has an owner and expiry.
- [ ] An owner is named for bot failures.
