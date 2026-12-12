# ADR 0001: Repository governance baseline

- Status: accepted
- Date: 2026-12-10

## Context

An incident workflow used `pull_request_target` with a head checkout and
`write-all`. CODEOWNERS had a shadowing broad rule, main was unprotected, tags
were force-moved and no secret scan existed.

## Decision

- Protect `main` with a policy and schema: review, code-owner review, the `ci`
  check on an up-to-date branch, admin enforcement, no force-push or deletion.
- Keep CI at `contents: read`, pin every action to a commit SHA and never
  interpolate event data into `run:`.
- Route every package through CODEOWNERS with a `*` fallback and no shadowing.
- Enforce branch and tag rules server-side with a self-contained pre-receive
  hook, exercised against a disposable bare repository.
- Make release tags annotated and immutable.
- Scan every change for credentials.

## Consequences

Direct pushes to `main` fail, action updates are reviewed SHA changes and a bad
tag is replaced by a new patch release instead of being moved. GitHub settings must still be configured in
the hosting product; the local remote only simulates the push policy.

## Alternatives

Documentation-only policy and client-side hooks were rejected because neither
is enforceable.
