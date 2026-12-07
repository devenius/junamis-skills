---
id: php-composer
status: planned
kind: capability
category: languages
family: php
title: "autoloading, dependency constraints, lockfiles and upgrades"
updated: 2026-12-07
---

# `php-composer` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

autoloading, dependency constraints, lockfiles and upgrades. This capability belongs to the `php` family in the `languages` category. It is independently selectable; it does not require the whole `php` family.



Technology anchors to verify against the installed version: strict_types and type declarations; namespaces and PSR-4 autoloading; exceptions and attributes; Composer constraints and lockfiles; PHP-FPM request lifecycle; opcache and JIT; prepared statements and output escaping.

## Activation boundary

- Positive: a task whose concrete outcome is “autoloading, dependency constraints, lockfiles and upgrades”.
- Positive: an existing project that needs this capability and has a discoverable php implementation.
- Negative: a broad php redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `software-engineering`.

## Topics to author

- autoloading
- dependency constraints
- lockfiles
- upgrades
- strict_types and type declarations
- namespaces and PSR-4 autoloading
- exceptions and attributes
- Composer constraints and lockfiles
- PHP-FPM request lifecycle
- opcache and JIT
- prepared statements and output escaping
- Discovery: how to establish the current php version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which php sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the autoloading, dependency constraints, lockfiles and upgrades outcome.

## Likely workflow

1. **Discover.** Detect the language/runtime version and build tool; follow existing module and error conventions; make a small change; run the formatter, type checker and relevant tests; verify runtime behavior. For this plan, verify the concrete anchors: strict_types and type declarations; namespaces and PSR-4 autoloading; exceptions and attributes; Composer constraints and lockfiles.
2. **Bound.** Confirm the task is `php-composer` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Version mismatch; ignored compiler/linter diagnostics; error paths that lose context; unsafe concurrency or resource cleanup; unverified runtime behavior.
- Specific anchors to verify before changing anything: PHP-FPM request lifecycle; opcache and JIT; prepared statements and output escaping.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “autoloading, dependency constraints, lockfiles and upgrades” in a project that uses php; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `software-engineering`; expect this skill not to activate.
- Compatibility: an older or mixed-version php project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to php, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`php`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper php techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://www.php.net/docs.php (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
