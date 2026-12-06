---
name: agent-permissions
version: "1.0.0"
idempotent: false
description: Use when the user wants to allow, ask, or deny a specific action for one agent, or change the project opencode.restrictions.json. Validates the change, shows the exact diff, requires one approval, applies it with the restrictions CLI, and verifies the winning rule. Never edits the global restrictions file.
---

# agent-permissions

Change project-level agent permissions. This is a meta skill owned by the orchestrator.

## Steps

1. Read `opencode.restrictions.json` and the current `opencode.json` agent rules.
2. Restate the requested change as a rule: `agent`, `action`, `resource`, `effect`.
3. Edit only the project `opencode.restrictions.json`. Never touch the global file.
4. Validate with `junamis-skills restrictions show --project <project> --json`.
5. Show the exact per-agent diff and the command that will run.
6. Ask for one single-use approval. A general "go ahead" is not approval.
7. Run:
   `junamis-skills restrictions apply --project <project> [--allow-dangerous]`
8. Verify with:
   `junamis-skills restrictions explain --project <project> --agent <id> --action <action> --resource <resource>`
9. Report the effective effect and stop.

## Rules

- The mandatory guard always wins: no restriction may grant edits to `opencode.json`, the global config, `.orchestrator/**`, or `.junamis/**`.
- A secret read, `shell *`, or `webfetch *` allow needs `--allow-dangerous` and a warning to the user.
- Never edit the global `opencode.restrictions.json`.
- If the user asks to weaken the guard, refuse and explain the invariant.
- Do not run an unrelated install or restart OpenCode.

## Finish

```yaml
agent: agent-permissions
job: change project agent permissions
status: complete | blocked | needs-decision
artifacts:
  - path: opencode.restrictions.json
    kind: updated
findings: []
decisions_owed: []
next: user
```
