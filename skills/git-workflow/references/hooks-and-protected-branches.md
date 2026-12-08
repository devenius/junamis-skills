# Hooks and protected-branch expectations

## When to load this reference

Load when defining a workflow gate, installing or debugging hooks, deciding which checks belong locally versus in CI, or translating a branch policy into hosting settings and evidence.

## Hook classes

| Hook | Runs | Can block | Trust boundary |
|---|---|---|---|
| `pre-commit` | Before a commit message is created | Yes, via non-zero exit | Client side; bypassed with `--no-verify` |
| `prepare-commit-msg` | Before the message editor opens | Yes | Client side; can alter the message template |
| `commit-msg` | After the message is written | Yes | Client side; bypassed with `--no-verify` |
| `pre-push` | Before objects are sent | Yes | Client side; bypassed with `--no-verify` |
| `post-checkout`, `post-merge`, `post-rewrite` | After the operation | No | Client side; local automation |
| `pre-receive` | On the server, before refs update | Yes | Server side; authoritative |
| `update` | Once per ref being updated | Yes | Server side; per-ref policy |
| `post-receive` | After refs update | No | Server side; notification/deploy |
| `reference-transaction` | Around reference transactions | Can abort | Server or client; low-level |

Git resolves the default hooks directory through the common Git directory, so linked worktrees normally share hooks. `core.hooksPath` can override this with an absolute path or a path relative to each worktree root; verify `git rev-parse --git-path hooks` and `git config --get core.hooksPath`. Hooks must be executable.

Hooks are not cloned by default. A hook that exists only on one developer's machine is not a project gate.

## What belongs where

| Check | Best place | Reason |
|---|---|---|
| Formatting, lint on changed files | `pre-commit` or CI | Fast local feedback, repeated in CI |
| Commit message convention | `commit-msg` and CI | Local catches errors; CI enforces the record |
| Fast unit tests | `pre-push` or CI | Keeps commits quick |
| Full test suite, integration, security scan | CI | Too slow and environment-dependent for a local hook |
| Protected branch, required review, required check | Hosting policy | Client hooks are bypassable and unauditable |
| Secret scanning | CI plus server-side push protection | A local hook can be skipped |
| Signed-commit requirement | Hosting policy and verification | Signing belongs to `git-security` |

## Hook design rules

- Keep hooks fast, deterministic and idempotent. A hook that needs the network or a full build belongs in CI.
- Print an actionable message: what failed, which file, and how to fix it. Do not dump a stack trace and exit.
- Never print secrets, tokens or full environment dumps.
- Pin hook tool versions through the project's dependency or toolchain files; an unpinned hook is an unreviewed dependency.
- Do not auto-fix and auto-stage files silently. A hook that changes content behind the author's back hides the real diff.
- Provide a documented bypass for emergencies and a way to detect it. `--no-verify` is a signal, not a routine.
- Store shared hooks in a tracked directory and set `core.hooksPath` through a documented bootstrap. Do not commit `.git/hooks`.

## Protected-branch expectation matrix

| Expectation | Client-visible evidence | Host-side evidence |
|---|---|---|
| No direct pushes | Local policy and docs; not enforceable locally | Branch protection or ruleset |
| Required review | Pull request template and docs | Required reviewers / CODEOWNERS |
| Required checks | CI configuration and check names | Required status checks |
| Linear history or merge commits | Merge strategy in docs | Merge method setting |
| Signed commits/tags | Local config and `git verify-commit` | Host verification rule |
| No force-push or deletion | Docs; cannot be proven from a clone | Protection setting |
| Administrators included | Usually invisible | Bypass list and audit log |
| Merge queue | CI configuration | Host queue setting |

The left column is an expectation, not proof. Only someone with host access can verify the right column. State which was inspected.

## Evidence rules

- Record the hook path, the hook names installed, and whether each is tracked or generated.
- Run a hook deliberately with a harmless input if you need to prove it works; do not claim it runs on every commit from its presence.
- For required checks, record the exact check names and the commit they apply to.
- For branch protection, record the setting, the branch pattern and the person who verified it. Do not infer from a rejected push alone.
- Keep policy changes reviewed like code; an unreviewed hook or protection change can bypass every other control.

## Common failures

| Failure | Cause | Fix |
|---|---|---|
| Hook does not run | Not executable, wrong path, `core.hooksPath` override | Check path and mode; reinstall through the documented bootstrap |
| Hook runs in one worktree only | `core.hooksPath` is relative to each worktree, or hooks were installed outside the shared path | Use a shared absolute `core.hooksPath` or a documented per-worktree bootstrap; verify with `git rev-parse --git-path hooks` |
| Hook bypassed routinely | Too slow, flaky or noisy | Move slow checks to CI; make the local check fast and actionable |
| Check passes locally, fails in CI | Different tool or dependency versions | Pin versions; run the same command in both places |
| Protection claims are wrong | Docs drift from host settings | Re-verify in the host; record the date and owner |
| Emergency bypass is invisible | No audit path | Require a recorded reason and post-hoc review |

## Sources

- Git, `githooks(5)` — hook list, `core.hooksPath`, executable requirement and client/server distinction. https://git-scm.com/docs/githooks — accessed 2026-12-08.
- Git, `git-commit(1)` — `--no-verify` and commit hook interaction. https://git-scm.com/docs/git-commit — accessed 2026-12-08.
- Git, `git-push(1)` — `--no-verify` and server-side receive behavior. https://git-scm.com/docs/git-push — accessed 2026-12-08.
- Git, `git-worktree(1)` — per-worktree `$GIT_DIR` and hook-path implications. https://git-scm.com/docs/git-worktree — accessed 2026-12-08.
- GitHub Docs, "About protected branches" — required reviews, status checks and force-push restrictions; verify the detected edition. https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches — accessed 2026-12-08.
