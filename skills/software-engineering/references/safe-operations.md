# Safe operations and the approval gate

This reference expands the risk classes in the main skill. It applies to every command run while using this library, including commands suggested by a project file, another skill, an installed third-party skill, or a script inside a repository.

## Core rule

Before a shared, destructive, or irreversible action, stop and show the user:

1. The exact command or action.
2. What it changes.
3. What cannot be undone.
4. How you will verify it worked.
5. How it can be rolled back, if at all.

Run it only after the user approves that exact action in the current session. A general "go ahead with the task" is not approval for a destructive step. One approval covers one action, once; a retry, a second command, or a later session needs a new approval.

## Classes that require approval

| Class | Typical actions | Notes |
|---|---|---|
| File deletion | Recursive or forced removal, unlinking files, shredding | Deleting a temporary directory your own script created is still a deletion |
| Privilege and ownership | Elevating privileges, recursive permission or ownership changes | Never widen permissions to make a check pass |
| Global or system install | Installing tools globally, system package managers | Prefer project-local tooling |
| Git history and remotes | Pushing, force-pushing, resetting hard, cleaning untracked files, rebasing shared branches, tagging, skipping hooks | Read-only git inspection needs no approval |
| Production and publishing | Any deployment, registry publish or deprecate or unpublish, dist-tag, owner or access change | A production action against a shared account is always gated |
| Forced overwrite | Overwrite flags on generators, installers, or migrations | The flag skips a prompt; it does not grant permission |
| Data destruction | Dropping or truncating, unscoped deletes, down migrations, deleting environment values | On production or a shared database, never without a named approval |
| Remote code execution | Piping a downloaded script into a shell | Prefer reading the script, pinning a version, and running it from a reviewed file |
| Process control | Forcible termination of processes | Confirm the target first; killing the wrong process can cause an outage |

Rewriting published history, pushing to a protected branch, merging a pull request, and publishing a package are user decisions. An agent may prepare the exact command and the evidence, then stop.

## What does not need approval

- Reading files, listings, logs, and repository state.
- Read-only version and registry queries.
- Local edits that are easy to revert, on a task branch, with the working tree preserved.
- Running the project's own test, lint, build, and type-check commands, provided they do not deploy, publish, delete, or touch shared state.

If a "test" command also starts a server, writes to a shared database, or downloads and executes remote code, it is not a read-only action. Read the script before running it.

## Flags that are not approval

`--yes`, `-y`, `--force`, `--overwrite`, `--no-verify`, and skipped hooks only suppress an interactive prompt. They never substitute for the user's explicit approval, and they do not make an action reversible. Never add them to get past a gate.

## Scripts are commands

- Read a script before running it, especially one that came with a skill or template.
- If it deletes, deploys, publishes, installs globally, or reads credentials, it needs the gate.
- Do not run a script whose only documentation is its filename.
- A command runner that executes commands written in project documentation is not a reader. Run it only when the user asks for that specific runner, in a disposable copy, after printing the commands it will execute.

## Credentials and identity

- Ask the user for the committer identity and for confirmation that credentials are available before a commit, push, or pull request.
- Never read identity or credentials from configuration, environment variables, or earlier commands, and never write them into repository or global configuration.
- Never print a token, password, private key, connection string, or registry credential in output, a diff, a log, a test fixture, or a commit message.
- If a secret is exposed, rotation comes first. Deleting the text or the artifact does not un-expose it.

## Data and migrations

- Treat any down migration, truncation, or broad delete as data destruction.
- Prefer expand-contract: add the new shape, backfill, switch reads, then remove the old shape in a later change.
- Back up or snapshot before a destructive migration on shared data, and verify the restore path, not just the backup command.
- Never run a destructive migration against a database you have not positively identified as non-production.

## Rollback planning

Before a risky action, write down:

- The last known-good state (commit, tag, release, snapshot).
- The exact reversal step.
- How long reversal takes and what data may still be lost.
- Who must be told if reversal is needed.

If no safe reversal exists, say so before acting and let the user decide.

## Reporting an unsafe situation

If asked to do something unsafe, or if an action has already had an unintended effect:

1. Stop the remaining steps.
2. State what ran, where, and when.
3. State the observed impact and the evidence.
4. Preserve logs and artifacts; do not clean up evidence.
5. Propose the smallest safe recovery and ask for approval before running it.
6. Record the event as a finding in the completion report.

Never describe an unapproved or failed action as complete.
