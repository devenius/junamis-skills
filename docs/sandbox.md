# Sandbox profile

`sandbox enable --dir <path>` creates a disposable directory whose OpenCode
config grants every permission and answers every prompt automatically.

```bash
junamis-skills sandbox enable --dir ./sandbox
junamis-skills sandbox status --dir ./sandbox
junamis-skills sandbox disable --dir ./sandbox
```

## What it writes

| File | Purpose |
|---|---|
| `.junamis/sandbox.json` | Marker: `{ schema_version: 1, profile: "sandbox", created_at, root }` |
| `.junamis/SANDBOX-RULES.md` | Waiver text, scoped to this directory |
| `opencode.json` | `_junamis_profile: "sandbox"` and one `allow` rule |

Unless `--no-library` is passed, it also installs the library project-scope into
the same directory so skills, agents, and shared docs are local.

## Guardrails

- Refuses a non-empty directory without `--adopt`. `--adopt` keeps every
  existing file.
- Refuses to overwrite an `opencode.json` that is not a sandbox config, unless
  `--force` is given.
- Refuses the global OpenCode directory. It never writes
  `~/.config/opencode/opencode.json`.
- `disable` removes only the three generated files, after confirmation.
- `check:sandbox` validates the marker, profile, and the single rule.

## What it does not do

OpenCode permissions match tool arguments, not syscalls. A shell command runs
with your user's rights, so this profile can read secrets and change anything
the user can. It is not a filesystem sandbox.

Use it only inside a disposable container, VM, or copy you can throw away. The
marker is intentionally required so a real checkout is not accidentally opened
in this mode.

Remote and registry actions (default-branch push, pull-request merge, publish)
remain gated by the sandbox rules even though local permissions are open. They
are irreversible and live outside the directory, so discarding the sandbox does
not undo them.
