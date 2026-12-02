# Sandbox rules

This directory is a disposable sandbox. The opencode configuration next to it
grants every tool permission and answers every prompt automatically.

## What is suspended here

- Every approval gate in `SAFETY.md`.
- Every hard-deny policy in the reviewed configuration.

Inside this directory you do not need to ask before a gated command.

## What still applies

- The orchestrator protocol: preflight, boot, route, start and end, HANDOFF,
  and the suggested commit.
- One owner per file, and the allowed-file list in the delegation plan.
- Everything outside this directory: stop at the boundary.

## Remote and registry actions

Pushing to the default branch, merging a pull request, and publishing a package
or release remain user actions even here. They are irreversible and live
outside the disposable directory, so discarding the sandbox does not undo them.
