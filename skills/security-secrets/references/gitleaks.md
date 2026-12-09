# Gitleaks for secret detection

## When to load this reference

Load when you configure secret scanning, triage a Gitleaks finding, or decide between history and working-tree coverage. This file records detector behavior. `security-secrets` owns the response: read `SKILL.md`, [rotation](rotation.md), [redaction](redaction.md) and [failure modes](failure-modes.md) for what to do with a finding.

Detector facts, checked 2026-12-09: **Gitleaks 8.30.1**, released 2026-03-21, MIT license. The README declares the project feature complete, receiving security patches only, with the author shifting focus to Betterleaks. Betterleaks was not assessed here.

## `gitleaks.toml` rule and allowlist design

Configuration precedence: `-c/--config`, then `GITLEAKS_CONFIG` (path), then `GITLEAKS_CONFIG_TOML` (content), then `.gitleaks.toml` in the target path, then the built-in default.

- Extend rather than fork: `[extend] useDefault = true` (or `path`, not both) and `disabledRules = [...]` for rules you do not want.
- A `[[rules]]` entry has `id`, `description`, `regex` (Go regexp; no lookahead), and optional `secretGroup`, `entropy`, `path`, `keywords`, `tags`.
- Per-rule allowlists: `[[rules.allowlists]]` (v8.21+, replacing `[rules.allowlist]`, which still works). Fields include `condition` (`OR`/`AND`), `commits`, `paths`, `regexes`, `regexTarget` (`secret`, `match`, `line`) and `stopwords`.
- Global allowlists: `[[allowlists]]` (v8.25+, replacing `[allowlist]`), with `targetRules` to scope an allowlist to specific rules.

Design rules:

- Prefer path- or rule-scoped allowlists over a global regex. A broad global regex hides a whole class of future leaks.
- `generic-api-key` plus entropy is noisy. Require a specific prefix regex before relying on entropy.
- Every allowlist entry has a reason and an owner, and is reviewed. Add a canary that must still be detected after allowlisting.
- Do not allowlist an entire production directory or all commits.
- Keep the config in the repository and review its diffs like code.

## History vs working tree

- Since v8.19.0 the scan modes are `git`, `dir` and `stdin`; `detect` and `protect` are deprecated but still present.
- `gitleaks git` scans git history patches (`git log -p`). It finds secrets that were committed and later deleted.
- `gitleaks dir` scans current files only. It cannot see history.
- `gitleaks stdin` handles piped content.
- Run both for coverage: `dir` for the working tree, `git` for history. Pre-commit runs on staged changes.
- A clean working tree is not a clean history, and a clean history scan is not a clean working tree.

## Baselines

- Produce a report with `--report-path`, then suppress known findings with `--baseline-path`.
- `.gitleaksignore` suppresses by fingerprint (the README marks this experimental).
- A baseline is debt, not a fix. It hides old secrets that may still be live.
- Every baseline entry needs an owner and a rotation status. Regenerate and shrink the baseline; never let it grow silently.
- Never baseline a production credential without rotating it first.

## Pre-commit and CI placement

- Pre-commit: fast feedback, staged changes only, trivially skipped (`SKIP=gitleaks git commit ...`). Treat it as a speed bump, not enforcement.
- CI: full history scan on push and pull request, as a required check, with SARIF uploaded to code scanning and output masked.
- Provider push protection, where available, complements both.
- Pin the action or binary version. The scanner is itself a dependency to review under `security-supply-chain`.
- Pre-commit catches a secret before it enters history; CI catches what bypassed the hook.

## Masking findings

- `--redact` masks secrets in logs and stdout (default 100%); `--redact=20` masks a percentage.
- Always redact in CI. A finding is a location, a rule and a type, never a value.
- JSON and SARIF reports can contain the secret. Restrict artifact access, treat them as sensitive, or redact.
- Never paste a matched value into a ticket, chat or prompt.

## Rotation-first response

1. Treat any detected value as compromised, even if it looks like a test value until proven otherwise.
2. Revoke or rotate at the provider, and verify that the old value is denied.
3. Check access logs for misuse and preserve non-secret evidence.
4. Only then clean history, the baseline and allowlists.
5. Notify the owner and record the rotation.

Rewriting history does not un-leak a secret: forks, caches, CI artifacts and logs keep copies. Revocation is the only action that removes the capability.

## Feature-complete / Betterleaks risk

- Gitleaks is in security-patch-only mode. New rules and features may not arrive.
- Betterleaks is the author's successor, but it was not assessed. Do not recommend a migration without a separate check of its configuration compatibility, rule coverage, license and maintenance.
- Keep detection effective: review rule coverage, update the pinned version, and treat the scanner as replaceable.
- Do not describe the project as abandoned. It is maintained for security fixes.

## Verification checklist

- [ ] Scanner version recorded and pinned.
- [ ] Config reviewed; allowlists are narrow, justified and owned.
- [ ] A seeded canary is detected and a canary in an allowlisted path is intentionally suppressed.
- [ ] Both history (`git`) and working tree (`dir`) were scanned.
- [ ] Baseline entries have owners and rotation status.
- [ ] CI output is redacted; reports have restricted access.
- [ ] Each finding was rotated or explicitly accepted, not merely baselined.
- [ ] Pre-commit and CI are both configured, with CI as the enforcement point.

## Sources and versions

- Gitleaks repository and README: <https://github.com/gitleaks/gitleaks> (opened 2026-12-09).
- Releases: <https://github.com/gitleaks/gitleaks/releases>. Version 8.30.1, released 2026-03-21.
- Default configuration: <https://github.com/gitleaks/gitleaks/blob/master/config/gitleaks.toml>.
- pre-commit: <https://pre-commit.com>.
- Betterleaks: <https://github.com/betterleaks/betterleaks> (linked from the Gitleaks README; not assessed).

Command syntax, config keys and allowlist behavior changed across 8.x releases. Confirm against `gitleaks --help` and the README for the installed version.
