# ADR 0001: Enforceable repository governance

- Status: accepted
- Date: 2026-12-10

## Context

A workflow combined `pull_request_target`, a head checkout and `write-all`.
Review routing was partial and a broad `packages/` rule shadowed a specific
one. Release tags were moved by force. Documents alone would not have stopped
any of this.

## Decision

1. `main` is protected by a machine-readable policy: two reviews, code-owner
   review, the `ci` check on an up-to-date branch, admin enforcement, no
   force-push and no deletion.
2. Workflows default to `contents: read`; no write scope is allowed.
3. Actions are pinned to 40-hex commit SHAs, and untrusted context never goes
   into a `run:` script unquoted through `env:`.
4. `CODEOWNERS` has a `*` fallback first and one specific owner per package.
5. A server-side `pre-receive` hook enforces main and tag rules; client hooks
   are feedback only.
6. Release tags are annotated and immutable.
7. Secret scanning runs on every change.

## Consequences

- Contributors open pull requests; direct pushes to `main` fail.
- Action upgrades are reviewed SHA changes.
- A bad release tag is superseded, not moved.
- Real branch protection still has to be configured in the hosting settings;
  the local bare remote only reproduces the push policy.

## Alternatives

- Documentation only: rejected, nothing enforces it.
- Client-side hooks only: rejected, `--no-verify` bypasses them.
- Tag-pinned actions: rejected, tags move.
