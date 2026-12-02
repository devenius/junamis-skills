# 0022 — Sandbox profile

**Status:** accepted
**Date:** 2026-12-01

## Context

The reviewed profile is deliberately restrictive: an ask baseline, a deny list
for secrets, and a hard-deny policy list for irreversible commands. Some work
needs the opposite: a disposable environment where the agent can run anything
without a prompt.

A permissive configuration is a security decision, not a convenience. It must
never be reachable by a typo on the install path, and it must not weaken the
reviewed profile.

## Decision

- Add `junamis-skills sandbox enable|status|disable`. This is the only new
  command; it supersedes decision 0006 for that command alone.
- `enable --dir <p>` writes exactly three files: `<p>/.junamis/sandbox.json`
  (marker), `<p>/.junamis/SANDBOX-RULES.md`, and `<p>/opencode.json` with
  `_junamis_profile: "sandbox"` and one rule:
  `[{ "action": "*", "resource": "*", "effect": "allow" }]`. It also installs
  the library project-scope unless `--no-library`.
- The marker is the guard. `enable` refuses a non-empty directory without
  `--adopt`, refuses to overwrite a non-sandbox `opencode.json`, and refuses
  the global OpenCode directory. `disable` removes only the generated files.
- `SANDBOX-RULES.md` waives every `SAFETY.md` approval gate and every hard-deny
  rule inside the marked root. It is never a shared doc and never matches the
  global instructions glob, so a normal session cannot inherit it.
- Remote and registry actions (default-branch push, pull-request merge, publish)
  stay gated even in a sandbox. They are irreversible and live outside the
  disposable root.
- `preflight` reports `approvals: waived` and downgrades the branch check to
  advisory when the marker is present.

## Residual risks

1. OpenCode permissions match tool arguments, not syscalls. A shell command runs
   with the user's rights; this profile is not a filesystem sandbox.
2. Secrets are readable by design. The marker must never live in a real
   checkout.
3. Isolation is the environment's job: container, VM, or disposable copy.

## Enforcement

`check:sandbox` verifies the marker, the profile key, and the single permission
rule, and refuses to validate the global config. `sandbox.test.js` covers the
refusals and the removal path.
