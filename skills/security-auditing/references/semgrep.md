# Semgrep for security audits

## When to load this reference

Load when you run Semgrep as automated evidence in an audit, write or review a rule, or decide whether a Semgrep result is a finding. This file records tool behavior and its limits. The owning skill decides severity and interpretation: read `SKILL.md`, [severity and evidence](severity-and-evidence.md) and [source review checklist](source-review-checklist.md) for the actual judgment.

## Boundary: OSS engine vs commercial platform

| Surface | What it is | Audit consequence |
|---|---|---|
| Semgrep OSS engine / Community Edition | CLI, local pattern and taint matching, local rules, registry rules. LGPL-2.1-or-later. | Reproducible offline if rules are vendored. No central triage, policy or diff-aware state. |
| Semgrep AppSec Platform | Hosted policy, triage, PR comments, `semgrep ci` diff-aware scans, plus separate Code, Secrets and Supply Chain products. Commercial service. | Findings and suppressions live outside the repository; export evidence into the report. |
| Semgrep Pro Engine | Proprietary cross-file and cross-function analysis, some languages, and features such as `metavariable-name`. | A rule that needs Pro features under-performs when run with `--oss-only`; results are not comparable. |

Version at check date: Semgrep CLI **1.188.0**, released 2026-12-02 (GitHub releases). The license and edition facts were checked 2026-12-09.

Record which engine and edition produced each result: `semgrep --version`, whether `--oss-only` was used, and whether the platform was involved. Never merge OSS and platform results into one number without saying so.

## Rule sources and pinning

- `-c`/`--config` accepts a local file or directory, a registry ruleset such as `p/owasp-top-ten`, or `auto`.
- `auto` resolves rules server-side. The ruleset can change between runs with no commit. For an audit or a release gate, vendor the rules into the repository or pin an exact registry reference, and record it.
- Rules are code. Review them: an over-broad rule creates false confidence, a missing rule creates false negatives, and a rule that needs a newer engine is silently skipped via `min-version`/`max-version`.
- Telemetry is a policy decision. If the organization forbids it, disable metrics explicitly (`--metrics off`) and note it.

## Taint mode

- A taint rule sets `mode: taint` and uses `pattern-sources`, `pattern-sinks`, `pattern-sanitizers` and `pattern-propagators`.
- Quality is bounded by those lists. A missing sanitizer yields false positives; a missing source yields false negatives; a missing propagator breaks the flow.
- OSS taint analysis is primarily intraprocedural. Cross-function and cross-file behavior (`options: interfile: true`) depends on Pro analysis. State which you used.
- Test every taint rule with a true positive and a true negative (the sanitized path).

## Custom rule testing

- Run `semgrep --test` over a rule and its annotated test files.
- Annotations: `# ruleid: <rule-id>` marks an expected match; `# ok: <rule-id>` marks an expected non-match.
- Keep tests in the repository and run them in CI. Do not trust a new rule until a test fails before the rule and passes after.
- Cover at least: a vulnerable case, a safe or escaped case, and a known miss that documents the rule's limitation.

## Severity mapping

Semgrep severity is assigned by the rule author (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`; legacy `INFO`/`WARNING`/`ERROR` map to `LOW`/`MEDIUM`/`HIGH`). It is not your audit severity.

| Semgrep label | Audit treatment |
|---|---|
| CRITICAL / HIGH | Candidate High or Critical. Must reproduce reachability and impact before rating. |
| MEDIUM | Candidate Medium. Check preconditions and compensating controls. |
| LOW | Candidate Low or Informational. |
| INFO | Observation only, not a finding. |

Re-rate with the audit rubric. A Semgrep HIGH in unreachable code is not a High finding, and a scanner MEDIUM on a sensitive data path can be raised. The scanner label is an input, never the rating.

## `nosemgrep` suppression policy

Facts: `nosemgrep` is an inline comment on the first or preceding line of a match (`# nosemgrep`, `// nosemgrep`). `nosemgrep: <rule-id>` scopes it to one rule; multiple ids are comma-separated and must be namespaced. On the platform, a suppressed match still creates a finding that is auto-triaged as Ignored, and an organization toggle controls whether inline suppression is allowed at all. In OSS, the comment simply removes the match from output.

Policy:

- Never use a bare `nosemgrep`. Always name the rule id.
- Each suppression carries an owner, a reason, a ticket, and an expiry date, written next to the comment or in a tracked record.
- No suppression without a linked decision, and no self-service blanket suppression.
- Report the count and list of suppressions as part of coverage. A growing suppression list is a signal, not housekeeping.
- The tool does not expire comments. Expiry is enforced by a scheduled search and review, not by Semgrep.

## Diff-aware CI

- `semgrep ci` integrates with the platform to report only new findings on a change and to keep triage state. This is a scoping convenience, not proof the branch is clean: pre-existing issues are hidden by design.
- In OSS-only CI, scope the scan to changed paths yourself and state the scope. Do not claim diff-awareness when you only filtered the output.
- Fail the job deliberately on the chosen severities (for example with `--error`) and record the exact command.
- Retain the SARIF or JSON artifact, the ruleset identity, the engine version and the commit. A gate with no artifact cannot be retested.

## What a clean scan does not prove

Semgrep is pattern and taint matching, not a proof of absence.

- It proves only that the loaded ruleset did not match. It says nothing about rules you did not load.
- It does not cover business logic, authorization decisions, tenant isolation or design flaws.
- Default ignores skip `vendor/`, `tests/`, `test/`, `dist/`, `build/`, `node_modules/`, `*.min.js` and similar paths; files over the size limit are skipped and binary files are never scanned. A clean result can mean "not scanned".
- It is not dependency or SBOM scanning. Use `security-supply-chain`.
- Secret detection is a separate product or scanner. Use `security-secrets`.
- Taint without Pro analysis is limited, and framework behavior produces both false positives and negatives.
- Findings are candidates. Reachability, runtime configuration and compensating controls decide.

## Verification checklist

- [ ] Engine, edition and version recorded.
- [ ] Ruleset identity pinned or vendored.
- [ ] Rule tests pass for a positive and a negative case.
- [ ] Every suppression has a rule id, owner, reason and expiry.
- [ ] CI scope (diff-aware or explicit) is stated.
- [ ] SARIF/JSON artifact retained.
- [ ] Each reported finding was re-rated and its reachability checked.
- [ ] Unscanned paths are listed in coverage.

## Sources and versions

- Semgrep releases: <https://github.com/semgrep/semgrep/releases>; repository <https://github.com/semgrep/semgrep>.
- Semgrep CLI 1.188.0, released 2026-12-02. Checked 2026-12-09.
- OSS engine license LGPL-2.1-or-later.
- Rule syntax: <https://semgrep.dev/docs/writing-rules/rule-syntax> (opened 2026-12-09).
- Ignoring files, folders and code: <https://semgrep.dev/docs/ignoring-files-folders-code> (opened 2026-12-09).
- Documentation: <https://semgrep.dev/docs>.

Flags, severity vocabulary and platform features change between versions. Confirm against `semgrep --help` and the docs for the installed version before quoting a command as current.
