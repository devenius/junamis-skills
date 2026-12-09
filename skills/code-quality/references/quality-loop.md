# The quality loop

The loop is `format -> lint -> dead code -> report`, run the same way locally and in CI. Its value comes from determinism and ownership, not from the number of tools.

## Command contract

Define three commands per repository and name them in the README:

| Command | Behavior | Used by |
|---|---|---|
| `quality:check` | Read-only; exits non-zero on any violation. | CI and the pre-push hook |
| `quality:fix` | Writes safe autofixes only; must be idempotent. | Developers, before review |
| `quality:changed` | Runs the fast subset on changed files. | Pre-commit hook |

Rules for the contract:

- `check` must never write. A check that mutates the tree makes CI and local results incomparable.
- `fix` must be safe to run twice. Run it twice in the rollout and diff the second run; any change is a bug.
- The changed-files subset must use the same config and versions as the full run, only a narrower file list.
- Pin versions in the lockfile. A floating `latest` changes the gate without a commit.

## Order and overlap

1. **Format.** Layout is deterministic; the formatter owns whitespace, quotes, semicolons and line width.
2. **Lint.** Rules that need syntax or types, with layout rules disabled because the formatter owns them.
3. **Dead code.** Removal candidates are computed after formatting and linting so the graph reflects the final source.
4. **Report.** Collect counts, not just pass/fail, so trends are visible.

When a linter and formatter both own a rule, the loop oscillates. Resolve it once: keep the rule in the formatter, disable it in the linter, and add a fixture that would fail if both were re-enabled.

## Autofix review

Autofix is a code change and gets the same review as a code change.

- Split mechanical fixes into their own commit, separate from behavior changes.
- Run the full test suite after `fix`; a "safe" fix can still change semantics in edge cases.
- Inspect the diff for deleted code, changed control flow and removed comments, not just whitespace.
- Do not let a bot push fixes directly to a protected branch. The fix should arrive as a reviewable commit.
- For a large adoption, fix by rule or directory so a regression is attributable.

## Editor parity

The editor is part of the loop. A save-on-format hook that uses a different formatter version than CI produces a diff on every push.

- Use the workspace-pinned binary, not a globally installed one.
- Keep one formatter extension enabled, not several that each claim the same languages.
- Document the expected on-save behavior.
- If the editor cannot run the pinned version, make the pre-commit hook the shared authority and treat the editor as convenience only.

## Idempotence and determinism checks

- Run `fix` twice; the second run must be a no-op.
- Run `check` on a clean checkout and in CI; the violation counts must match.
- Run with an empty cache once; a cached green result is not evidence that the rule works.
- Add a deliberate failing fixture for each high-value rule so a silently misconfigured rule is caught.
- Compare the resolved config for two directories when overrides exist.

## Scope boundaries

The loop stops at mechanical findings. It does not decide whether a function is correct, whether a boundary is right, or whether a dependency is safe. Hand those to `software-engineering-code-review`, the architecture skills and the security skills. A long lint report is not a substitute for reading the diff.
