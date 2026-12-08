# Terminal UX and accessibility

## When to load this reference

Load this when a CLI prompts, confirms, colors, animates, pages or lays out text for a terminal, or when it must remain usable with a screen reader, a narrow window, a pipe or CI. The goal is a terminal experience that degrades cleanly.

## TTY and environment checks

| Check | Use | Behavior |
|---|---|---|
| `stdin.isTTY` | Prompting and confirmations | Prompt only when true; otherwise require flags |
| `stdout.isTTY` | Color, tables, paging, animation | Plain output when false |
| `stderr.isTTY` | Color for errors and progress | Can differ from stdout |
| `process.stdout.columns` | Wrapping and table width | Use a safe fallback when absent |
| `NO_COLOR` | User preference | Set and non-empty disables color |
| `FORCE_COLOR` | Explicit color request | Respect where the runtime and project support it |
| `TERM=dumb` | Minimal terminal | No color or advanced formatting |

Node's TTY documentation describes `isTTY`, color depth, `columns`, `rows` and the `resize` event. Do not read terminal size once and assume it never changes.

## Prompts

- Prompt only when the value is missing and stdin is a TTY.
- Always provide a flag or argument path for the same value; never make a prompt the only way.
- Provide `--no-input` to disable every interactive element. If input is still required, fail and name the flag.
- For passwords, disable echo where the platform supports it. Never print the value back.
- Make the default visible and safe. A bare Enter should not trigger a destructive action.
- Let the user escape. `Ctrl-C` must remain responsive, and a wrapped child process must explain how to quit.
- In CI, skip prompts entirely. A closed stdin should produce a clear error, not a hang.

## Confirmations and destructive actions

| Risk | Confirmation |
|---|---|
| Mild, local, explicitly named action | May proceed, but show the target |
| Moderate or hard to undo | Prompt with the target, or require `--yes` in scripts |
| Severe or broad | Require typing the resource name or `--confirm=<name>` |
| Bulk or cascading | Offer `--dry-run` and show the affected count |

- Show what will change before asking.
- `--force` or `--yes` is not a substitute for a dry run or a clear target.
- Do not treat a general "go ahead" as approval for an unrelated destructive command.
- If the user declines, exit non-zero or exit cleanly according to the documented contract; do not half-apply.

## Color, symbols and motion

- Use color to emphasize, not to encode the only difference between success and failure.
- Pair color with a word or symbol that survives a monochrome terminal and a screen reader.
- Disable animation, spinners and progress bars when the stream is not a TTY.
- Avoid raw escape sequences when output is redirected.
- Respect `NO_COLOR` and a project-specific no-color variable if one is documented.
- Keep emoji optional and meaningful; never make an emoji the only label.

## Layout and readability

- Wrap to the terminal width when interactive; use a conservative width when not.
- Keep one record per line in plain mode so `grep`, `awk` and `cut` work.
- Use stable ordering and aligned columns for scannability.
- Avoid dense prose in error output; lead with the failure, then the cause and the next step.
- Keep progress and status on stderr so stdout remains parseable.
- Provide a pager only for long interactive output and bypass it when not a TTY.

## Accessibility checklist

- [ ] Color is never the sole carrier of meaning.
- [ ] Output is understandable as plain text without ANSI formatting.
- [ ] Prompts are keyboard-only and escapable.
- [ ] Screen-reader output is not polluted by spinners or cursor movement.
- [ ] Narrow terminals do not truncate critical values such as paths or error codes.
- [ ] `--no-input` and non-TTY behavior are tested.
- [ ] A plain or machine mode exists for assistive tooling and scripts.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: interactivity, color, symbols, pagers, output and destructive confirmations.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY`, raw mode, color depth, `columns`, `rows`, `resize` and `setRawMode`.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: `SIGINT` and terminal-mode reset behavior.
- Node.js v26.14.0, Command-line API — https://nodejs.org/api/cli.html — accessed 2026-12-08: `NO_COLOR`, `FORCE_COLOR` and `NODE_DISABLE_COLORS`.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `bin` entrypoint context for terminal behavior.
