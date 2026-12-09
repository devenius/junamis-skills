# Sources and version boundaries

## When to load this reference

Load when you need the exact document, version or date behind a claim, or when a statement depends on Renovate major, Dependabot behavior, platform edition or plan.

## Check date

All sources were checked on **2026-12-09**. Renovate releases several times a day and GitHub Docs are living; re-verify before repeating a version-specific claim.

## Dated register

| Source | Version / date | Used for | Boundary |
|---|---|---|---|
| Renovate docs, *Configuration Options* | Docs at 45.24.6; npm `latest` 45.24.6 at check | Config file locations, `extends`, `packageRules`, `automerge`, `platformAutomerge`, `lockFileMaintenance`, `prConcurrentLimit`, `prHourlyLimit`, `pinDigests`, `rangeStrategy`, `minimumReleaseAge`, `customManagers`, `dependencyDashboard`, `schedule` | Option names and defaults change between majors |
| Renovate docs, *Default Presets* | 45.24.6 | `:dependencyDashboard`, `:automergeMinor`, `:automergePatch`, `:maintainLockFilesWeekly/Monthly`, `:pinDigestsDisabled`, `:approveMajorUpdates`, `:disableMajorUpdates` | Preset contents are implementation, not a stable API |
| Renovate docs, *Dependency Dashboard* | 45.24.6 | Dashboard issue, approval workflow, deprecation/abandonment warnings | Requires a platform with dynamic Markdown checkboxes |
| Renovate docs, *Automerge* | 45.24.6 | Platform automerge default, merge queue, required checks, testing caveats | Behavior depends on platform and branch protection |
| Renovate docs, *Merge Confidence* | 45.24.6 | Age, Adoption, Passing, Confidence badges; Mend app vs self-hosted preset | Algorithm is proprietary |
| Renovate docs, *Self-Hosted configuration* | 45.24.6 | Admin config vs repository config; token and platform options | Applies only to self-hosted operation |
| Renovate docs, *How Renovate works* | 45.24.6 | Manager → datasource → versioning pipeline, default-branch config | Conceptual overview |
| GitHub Docs, *Dependabot options reference* | Living; checked 2026-12-09 | `dependabot.yml` keys, `allow`/`ignore`, `update-types`, `cooldown`, groups, `directories`, registries | Some options apply to version updates only, some to security updates too |
| GitHub Docs, *Dependabot version updates* | Living; checked 2026-12-09 | Version updates enabled by the config file; default 3-day cooldown; actions updates and lockfile regeneration | GitHub-hosted behavior |
| GitHub Docs, *Dependabot security updates* | Living; checked 2026-12-09 | Alert-driven security PRs, no interaction with `dependabot.yml`, grouped security updates, compatibility scores | Requires dependency graph and alerts |
| GitHub Docs, *Supported ecosystems and repositories* | Living; checked 2026-12-09 | Ecosystem YAML values, version support, private registries, vendoring | Support varies by package manager |
| GitHub Docs, *Automating Dependabot with GitHub Actions* | Living; checked 2026-12-09 | Dependabot runs on Actions despite policy; auto-merge examples; require status checks; merge queue token limits; Dependabot secrets | Examples are not certified by GitHub |
| `dependabot-core` releases | v0.408.0 (2026-12-07), MIT | Engine version anchor | Hosted service can change independently |

## Version and edition rules

1. **Pin the Renovate major when writing config guidance.** A key from 45.x may not exist in an older deployment, and defaults can change between majors.
2. **Identify the platform and edition before claiming a feature.** Dependency dashboards, merge queues, grouped security updates and private registries differ by platform, plan and edition.
3. **Distinguish version updates from security updates.** In Dependabot they are separate features with separate triggers; `update-types` and cooldown apply only to version updates.
4. **Do not state a Dependabot default that the docs do not state.** The 3-day version-update cooldown is documented; other defaults are implementation details.
5. **Treat hosted-service behavior as moving.** `dependabot-core` is open source, but GitHub.com's integration is not fully described by the core version.
6. **Do not present a badge or compatibility score as proof.** They are aggregate signals from other repositories' tests.

## Claim checklist

- The exact document and section were opened for this revision.
- The Renovate version or Dependabot context is known, or the claim is marked conditional.
- Security updates and version updates are not conflated.
- A default is quoted only when the documentation states it.
- The statement separates "documented" from "observed in this repository".
- No command, option, version or CVE is invented.

## Sources

- Renovate documentation: https://docs.renovatebot.com/
- Renovate configuration options: https://docs.renovatebot.com/configuration-options/
- Renovate default presets: https://docs.renovatebot.com/presets-default/
- Renovate Dependency Dashboard: https://docs.renovatebot.com/key-concepts/dashboard/
- Renovate automerge: https://docs.renovatebot.com/key-concepts/automerge/
- Renovate Merge Confidence: https://docs.renovatebot.com/merge-confidence/
- Renovate self-hosted configuration: https://docs.renovatebot.com/self-hosted-configuration/
- Renovate releases: https://github.com/renovatebot/renovate/releases
- GitHub Docs, Dependabot: https://docs.github.com/en/code-security/dependabot
- Dependabot options reference: https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file
- Dependabot version updates: https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/about-dependabot-version-updates
- Dependabot security updates: https://docs.github.com/en/code-security/dependabot/dependabot-security-updates/about-dependabot-security-updates
- Supported ecosystems: https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories
- Automating Dependabot with Actions: https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions
- `dependabot-core` releases: https://github.com/dependabot/dependabot-core/releases
