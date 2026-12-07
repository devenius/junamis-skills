---
id: ruby-tooling
status: planned
kind: capability
category: languages
family: ruby
title: "Bundler, gems, dependency isolation and testing"
updated: 2026-12-07
---

# `ruby-tooling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Bundler, gems, dependency isolation and testing. This capability is part of the `ruby` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: objects/modules/mixins; blocks/procs/lambdas; exceptions and retry semantics; Bundler and gemspec; Active Record boundaries; GC and memory profiling; RSpec/Minitest.

## Activation boundary

- Positive: in a ruby project, this task must produce “Bundler, gems, dependency isolation and testing”; inspect objects/modules/mixins and blocks/procs/lambdas first.
- Positive: an existing ruby project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ruby redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- Bundler
- gems
- dependency isolation
- testing
- objects/modules/mixins
- blocks/procs/lambdas
- exceptions and retry semantics
- Bundler and gemspec
- Active Record boundaries
- GC and memory profiling
- RSpec/Minitest
- Discovery: how to establish the current ruby version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which ruby sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Bundler, gems, dependency isolation and testing outcome.

## Likely workflow

1. **Discover.** Inspect objects/modules/mixins and blocks/procs/lambdas; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use exceptions and retry semantics and Bundler and gemspec to capture what exists before changing it.
3. **Bound.** Confirm the task is `ruby-tooling`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Bundler, gems, dependency isolation and testing”; preserve Active Record boundaries and keep unrelated refactoring out.
5. **Verify.** Use GC and memory profiling plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured objects/modules/mixins; unverified blocks/procs/lambdas; missing rollback for exceptions and retry semantics; unsafe production or shared-environment change affecting Bundler and gemspec.
- Verify Active Record boundaries before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ruby project, we need to Bundler, gems, dependency isolation and testing; here are the current objects/modules/mixins and blocks/procs/lambdas.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ruby project with exceptions and retry semantics; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Bundler and gemspec, leak Active Record boundaries, or affect production GC and memory profiling; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ruby anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`ruby`, `software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper ruby techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.ruby-lang.org/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
