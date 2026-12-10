# ADR 0001: Repository governance baseline

- Status: accepted
- Date: 2026-12-10
- Owners: repository administrators

## Context

The monorepo has several packages and contributors. A workflow that combined
`pull_request_target`, a pull-request head checkout and `write-all` permissions
showed that review routing and CI authority were not enforced. `CODEOWNERS`
was partial and a broad `packages/` rule shadowed a specific one. Release tags
were moved by force.

## Decision

1. `main` is protected by policy: one review, code-owner review, the `ci`
   check, strict status checks, no force-push, no deletion, administrators
   included.
2. CI defaults to `contents: read`. Any write permission needs a separate job,
   a justification and review.
3. Every action is pinned to a 40-hex commit SHA. Workflows never check out
   untrusted head code in a privileged trigger.
4. `CODEOWNERS` has an explicit fallback and one specific owner per package,
   with no shadowing broad rule.
5. A server-side `pre-receive` hook enforces the branch and tag rules. Client
   hooks are feedback, not enforcement.
6. Release tags are annotated and immutable.
7. Secret scanning runs on every change.

## Consequences

- Contributors open pull requests for `main`; direct pushes fail.
- Action updates are explicit SHA changes reviewed like code.
- Moving a bad release tag requires a policy exception; the normal response is
  a new patch release.
- The local bare remote reproduces the push policy without a GitHub account.
  Real branch protection must still be configured in the hosting settings.

## Alternatives considered

- Documentation-only policy: rejected because it is not enforceable.
- Client-side hooks only: rejected because `--no-verify` bypasses them.
- Tag-based action pinning: rejected because tags move.
