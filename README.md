# junamis-skills

An orchestrated set of Agent Skills and agents for AI coding tools. The package ships:

- **The library** (`library/`): the orchestrator, nine specialist agents, and the skills they use.
- **The manifest** (`skills-lock.json`): external skill sources, immutable commits, per-skill tree SHAs, and licenses.
- **A scan record** (`SECURITY.md`): per-skill kind, source, license, scan status, and last scan month.
- **An installer** (`junamis-skills`): one `init` command installs the library for all five targets and, for OpenCode and Claude Code, every pinned external skill, and writes a setup guide into your project.

## Quick start

Run these in the project that will use the skills. Use `--dry-run` first to see what will change. Requires Node.js 26+; external installs also require Git.

The package name is `@devenius/junamis-skills`. The command-line binary it installs is `junamis-skills`. `npx @devenius/junamis-skills ...` runs the binary without a separate install.

### Option A: Install from npmjs (primary)

```bash
# 1. Preview the whole install, then apply it.
npx @devenius/junamis-skills@latest init --dry-run
npx @devenius/junamis-skills@latest init

# Or install the CLI globally and use the junamis-skills binary.
npm install -g @devenius/junamis-skills@latest

# 2. Check state.
npx @devenius/junamis-skills@latest status
```

### npmjs status

npmjs is the primary public registry. The current release is **`1.2.0`**. The `latest` tag moves to `1.2.0` when the staged release is approved on npmjs.com.

- **Before `1.2.0` is live**, use the GitHub direct install in Option B, or install the latest published version (`1.1.0`).
- **After `1.2.0` is live**, the npmjs commands in Option A are primary and `latest` is `1.2.0`.

The old placeholder was staged from a separate release branch; it is not a banner on `main`. If `latest` still resolves to an older placeholder, use Option B until the release is approved. Once `1.2.0` is approved, every published version below it is deprecated.

### Option B: Run directly from GitHub (works before npm publication)

```bash
# 1. Preview the whole install, then apply it.
npx github:devenius/junamis-skills init --dry-run
npx github:devenius/junamis-skills init

# For Claude Code instead of OpenCode:
npx github:devenius/junamis-skills init --agent claude

# Install into the project instead of globally:
npx github:devenius/junamis-skills init --scope project

# 2. Check state.
npx github:devenius/junamis-skills status
```

`init` writes the setup guide, writes or merges `opencode.json` (always for a project install; global for OpenCode), installs the library, and installs every pinned external skill. An existing config keeps your keys and gets the managed agents block and config guard; use `--force` to replace it.

### Option C: Install from GitHub Packages (mirror)

GitHub Packages is the mirror of npmjs. Configure `~/.npmrc` once (see [Installing from GitHub Packages](#installing-from-github-packages)), then use the normal npx form:

```bash
npx @devenius/junamis-skills init --dry-run
npx @devenius/junamis-skills init
npx @devenius/junamis-skills status
```

Then open the project in your agent and send your first request to `orchestrator`.

## Commands

The CLI has six working commands and `help`.

| Command | What it does |
|---|---|
| `init [--agent opencode\|claude\|cursor\|windsurf\|cline] [--scope global\|project] [--dir <path>] [--force] [--dry-run]` | In order: writes `junamis-skills-guide.md` and its marker; writes or merges `opencode.json` (project scope for every target; global for OpenCode); installs the library for the selected target; installs every pinned external skill non-interactively for OpenCode and Claude Code. Cursor, Windsurf, and Cline report `external: skipped`. Exits 1 on a library conflict or a failed external install. |
| `status [--dir <path>] [--scope global\|project\|all]` | Reports the guide, marker, per-target internal/external skill counts, canonical agents and link state, legacy leftovers (informational), library manifest validity, `opencode.json` validity, external skill coverage, and the `SECURITY.md` scan record. Exits 1 when a required piece is missing, a detected target's manifest or config is invalid, or project JSON is malformed. Default scope: `global` (matching `init`). |
| `sandbox enable\|status\|disable --dir <path> [--adopt] [--force]` | Writes or removes a marker-gated unrestricted profile. Never touches the global config. |
| `restrictions apply\|show\|explain\|check --dir <path>` | Compiles `opencode.restrictions.json` into per-agent permissions. Project wins over global; the mandatory guard cannot be weakened. |
| `records index\|check\|backfill\|new --dir <path>` | Maintains the standard `docs/records/` registry and deterministic `INDEX.md`. |
| `agents list\|explain\|check --dir <path>` | Discovers library, OpenCode built-in, global/project, and inline agents into `.junamis/agents-inventory.json`. |
| `help` | Prints usage. |

## Supported agents

| Agent (`--agent`) | External skills directory | Internal (library) skills directory | Agent definitions (canonical → link) | External install support |
|---|---|---|---|---|
| `opencode` | `~/.agents/skills` | `~/.config/junamis/skills/skills` | `~/.config/junamis/skills/agents` → `~/.config/opencode/agents` | `skillsio` |
| `claude` | `~/.claude/skills` | `~/.claude/skills` | `~/.config/junamis/skills/agents` → `~/.claude/agents` | `skillsio` |
| `cursor` | `~/.cursor/skills` | `~/.cursor/skills` | `~/.config/junamis/skills/agents` → `~/.cursor/agents` | Library only |
| `windsurf` | `~/.codeium/windsurf/skills` | `~/.codeium/windsurf/skills` | `~/.config/junamis/skills/agents` → `~/.config/devin/agents` | Library only |
| `cline` | `~/.cline/skills` | `~/.cline/skills` | `~/.config/junamis/skills/agents` → `~/.cline/agents` | Library only |

Agent definitions are written once to the canonical directory and symlinked into the target's agents directory. If a link cannot be created (for example Windows without developer mode), the file is copied instead and a warning is printed.

For OpenCode, the shipped `opencode.json` registers both skill roots, so internal and external skills resolve side by side. Other targets keep a single skills directory shared by both kinds.

The shipped `opencode.json` uses OpenCode V2 keys. It enables the built-in file tools and local skills, keeps shell and network fetches behind `ask`, denies secret paths and `external_directory`, hard-denies destructive shell verbs, and ships the reviewed `upstash` remote MCP server and the `@ghilteras/opencode-model-fallback` plugin. Add any other MCP server or plugin only after a reviewed decision.

All five targets can install the library. `init` runs the scanned external installer (`skillsio`) only for OpenCode and Claude Code; Cursor, Windsurf, and Cline report the external step as skipped, because scanned external installation is verified for those two only.
The Windsurf target keeps project skills in the legacy `.windsurf/skills` directory and installs subagents using Devin's current `.devin/agents` format and locations.

Other agents are added on request, one target file each under `src/targets/`.

## Agent settings, conformance, and sandbox

### Optional agent settings

Every designated agent reads its defaults from `library/agents/<name>.md`. A
user can override model and fallback chain, disable an agent, add a custom
agent, or remap a path to a different owner. Precedence is package default,
then the global file, then the project file:

- global: `~/.config/junamis/skills/agents.json`
- project: `<project>/.junamis/agents.json`

```json
{
  "schema_version": 1,
  "agents": {
    "reviewer": {
      "model": { "opencode": "opencode-go/deepseek-v4.1-flash", "claude": "sonnet" },
      "fallback_models": ["opencode-go/glm-5.3-flash"]
    },
    "nestjs": { "enabled": false },
    "security": { "extends": "reviewer", "description": "Security owner." }
  },
  "routing": { "security": "security" }
}
```

- `init --write-agent-config` copies the shipped example when you have no
  `agents.json`.
- `init --sync-agents` rewrites only the managed `agents` block of an existing
  `opencode.json` and keeps a `.bak`.
- `status --agents` prints the effective map and where each value came from.
- `opencode.json` lists every agent with a mode. No agent ships a model; the
  orchestrator and every subagent inherit the selected parent model. Add a
  `model` to an agent entry to pin it. `--sync-agents` preserves it.

### Routing and skill discovery

The orchestrator is a router and state machine, not a worker. It may run its own
state CLI and bootstrap its own CLI, but every work skill, internal or external,
is dispatched to a specialist.

Before classifying a request, `route` inventories project and global skills and
writes `.junamis/skills-inventory.json`. Project scope wins over global, internal
wins over external, and a duplicate records `shadowed_by`. An external skill is
adapted by `route-external`; a skill installed outside `skills-lock.json` is
untrusted and requires the `SAFETY.md` gate.

Every agent reads the closest `AGENTS.md` from its working directory upward. It
wins over every parent or global `AGENTS.md`.

### Conformance

`library/ORCHESTRATOR.md` is installed at the config root, so the existing
`instructions` glob loads it for every session. The state engine checks what it
can:

- `preflight` checks the branch, the installed library, run state, the
  delegation plan, plan owners, allowed-file ownership, approvals, and the
  profile. `start` refuses to dispatch unless the latest preflight passed.
- `plan set` validates every `owner` and records optional `allowed_files`.
- `verify-diff --task <id> --changed <path>` checks the changed set; `end`
  refuses a task with `allowed_files` and no verified diff.
- `pr-opened --url <url>` ends the run: later `plan set`, `start`, and `resolve`
  are refused.
- A run stops at eight dispatches; `start --continue` records the user's
  consent.
- A change to the effective agent settings mid-run is drift.

### Sandbox profile

`sandbox enable --dir <path>` creates a marker-gated disposable directory with
one unrestricted permission rule and a rules file that waives the approval gate
inside it:

```bash
junamis-skills sandbox enable --dir ./sandbox
junamis-skills sandbox status --dir ./sandbox
junamis-skills sandbox disable --dir ./sandbox
```

It refuses a non-empty directory without `--adopt`, refuses to overwrite a
non-sandbox `opencode.json`, and never writes the global OpenCode config.

**The profile is not a filesystem sandbox.** OpenCode permissions match tool
arguments, not syscalls, so a shell command runs with your user's rights and can
read secrets. Use it only inside a disposable container, VM, or copy. Remote and
registry actions stay gated even there.

## Per-agent restrictions

`opencode.restrictions.json` holds per-agent rules. Project scope wins over the
global file at `~/.config/opencode/opencode.restrictions.json`. Compile it:

```bash
junamis-skills restrictions apply --dir .
junamis-skills restrictions explain --dir . --agent orchestrator --action read --resource .env
```

The mandatory guard is appended last, so a restriction can grant a secret read
to one agent but cannot grant edits to `opencode.json`, the global config, the
state root, or `.junamis/`. Dangerous grants need `--allow-dangerous`.

## Project records

`docs/records/` is the standard summary registry. Every entry has the same
layout. `context-keeper` owns it, and reader agents read `INDEX.md` plus one
summary instead of the full artifact tree.

```bash
junamis-skills records index --dir .
junamis-skills records check --dir .
```

`researcher` writes only under `docs/research/`.

## Docs structure

The full map is in [`docs/README.md`](docs/README.md). `docs/_standards.md` defines one layout per folder:

- `docs/records/` — summaries and `INDEX.md`
- `docs/design/` — design registry
- `docs/architecture/` — current system areas
- `docs/specs/` — build specs
- `docs/reviews/` — reviews
- `docs/plans/` — committed archive of adopted plans
- `docs/runbooks/` — runbooks and contracts
- `docs/archive/` — read-only history

The built-in `plan` agent is free-form: it writes only under `.opencode/plans/`
and follows no template. A plan reaches `docs/plans/` only when it is adopted
with `junamis-orchestrator plan adopt`; `docs/plans/_template.md` is the layout
for that archive.

## Agent inventory

```bash
junamis-skills agents list --dir . --json
junamis-skills agents explain --dir . --capability review
```

The inventory covers library agents, OpenCode built-ins (`build`, `plan`,
`general`, `explore`), global/project OpenCode agents, and inline `agents`
entries. Project scope wins. A library specialist is preferred when it owns the
capability; otherwise the orchestrator may dispatch a user subagent.

## Where things go

- External skills: `<external skills directory>/<name>/SKILL.md`
- Internal (library) skills: `<internal skills directory>/<name>/SKILL.md`
- Canonical agents: `~/.config/junamis/skills/agents/<name>.md`
- Agent links: `<target agents directory>/<name>.md` → the canonical file
- Shared rules the agents read: `~/.config/junamis/skills/` (`HANDOFF.md`, `SAFETY.md`, `EXTERNAL.md`, `SECURITY.md`, `RESUME.md`, `RECONCILE.md`, `ORCHESTRATOR.md`)
- Installed manifest for the state engine: `~/.config/junamis/skills/skills-lock.json`
- Install record: `~/.config/junamis/skills/installed/library-<agent>.json`
- Project scope: `<project>/.config/junamis/skills/{skills,agents,*.md,installed}` mirrors the internal side. External skills stay at the target's project skills directory, and project agent links stay at its project agents directory.
- Session state and the guide marker stay in `.junamis/` (`handoff.md`, `junamis-skills.json`).
- OpenCode config: `~/.config/opencode/opencode.json` globally, or `<project>/opencode.json` for a project install. Every agent is denied edits; the orchestrator may request a project edit with single-use approval.

For OpenCode the split is: internal skills in `~/.config/junamis/skills/skills`, canonical agents in `~/.config/junamis/skills/agents`, shared docs in `~/.config/junamis/skills/*.md`, the install manifest in `~/.config/junamis/skills/installed/library-opencode.json`, links in `~/.config/opencode/agents`, and external skills in `~/.agents/skills`. Other targets keep one skills directory for both kinds.

`init` writes only the nested layout. There is no automatic migration: older flat files under `~/.config/junamis/` and flat skill folders directly under `~/.config/junamis/skills/` are reported by `status` as legacy leftovers and are never deleted. Move or remove them yourself once the new install is verified.

## Persistence and resume

The orchestrator is resumable. Every session starts by rehydrating execution state from disk, before `route` or any skill dispatch:

```bash
junamis-orchestrator boot --project <cwd> --session <new id>
```

The `junamis-orchestrator` bin also exposes `plan set`, `plan show`, `start`, `end`, `resolve`, `status`, `checkpoint`, `lease acquire|heartbeat|release|status`, and `finish`.

- **State root.** The default is `<project>/.orchestrator/` (gitignored). It holds `journal.ndjson` (the source of truth), `state.json`, `plan.json`, `tasks/<task_id>/`, `checkpoints/`, `locks/`, `resume-report.md`, and the generated `STATE.md` view. `ORCH_STATE_ROOT` overrides the location. The root must be persistent and host-local, never inside the operating system temp directory.
- **Report first.** `boot` writes `resume-report.md`. Read it in full. Its status is `NEW_RUN`, `RESUMING`, `COMPLETE`, `BLOCKED_DRIFT`, or `HALT_CORRUPT`. Exit codes are `0` success, `1` usage or I/O, `2` lease held or lost, `3` drift, `4` corrupt state, and `5` invalid transition or handoff. On a non-zero exit, stop and report the halt line and report path; dispatch nothing.
- **Single writer.** A lease under `locks/` prevents two sessions from writing one state root. A stale lease is taken over; a live lease halts the second session.
- **Drift gate.** `skills-lock.json` and the library override map are fingerprinted at plan time. A manifest or `library/` change makes boot report `BLOCKED_DRIFT` and refuse to dispatch.
- **Idempotent or escalate.** Every library skill declares `idempotent: true | false` in its frontmatter. An interrupted `true` step is retried; an interrupted `false` step becomes `needs_review` and waits for a user decision. An external skill records the value in its adapter and defaults to `false` when upstream does not declare one.
- **Contract.** `RESUME.md` is installed with `HANDOFF.md`, `SAFETY.md`, `EXTERNAL.md`, `SECURITY.md`, `RECONCILE.md`, and `ORCHESTRATOR.md` at the config root and is the normative persistence contract. `RECONCILE.md` is the work-queue contract that decides what runs next.

The state engine lives under `src/orchestrator/`, uses only Node 26 built-in modules, and adds no runtime dependency.

## Agent communication (CACC)

`junamis-comm` is a local, durable coordination channel for agents working on one project. A message is a record, a `.new` file is a delivery signal, and a model call is a separate orchestrator action; the transport never invokes a model.

```bash
junamis-comm init
junamis-comm group create --name checkout --members backend-01,frontend-01
junamis-comm agent dispatch --agent frontend-01 --assignment T-001 --group checkout
junamis-comm send --group checkout --to frontend-01 --type warning --message "The response contract is changing."
junamis-comm inbox --json
junamis-comm handoff publish
```

Only a targeted agent with a live `working` execution receives a marker. Offline, idle, suspended, and failed recipients keep a durable deferred delivery. The owner talks to the orchestrator through `owner.md` and reads `handoff.md`; the owner is never a group member. Runtime data lives at `<main-checkout>/.junamis/comm/` (or `JUN_COMM_ROOT`) and is never committed. The contract is [`docs/specs/cacc.md`](docs/specs/cacc.md) and the operations guide is [`docs/runbooks/comm.md`](docs/runbooks/comm.md).

## Authored plans

The built-in `plan` agent writes free-form Markdown under `.opencode/plans/`; this project imposes no format or content rules on it. Every `boot` scans that directory with sha256 and reports new or changed plans in `## Plan inbox`, without dispatching anything.

```bash
junamis-orchestrator plan inbox
junamis-orchestrator plan inspect --file checkout.md
junamis-orchestrator plan adopt --file checkout.md
```

Adoption is explicit: it records the hash and copies the plan to the committed archive at `docs/plans/`. A plan stays `new` or `changed` until adopted. See [`docs/runbooks/plans.md`](docs/runbooks/plans.md).

## External skills (manifest)

These are installed from `skills-lock.json` into the agent's global skills directory on OpenCode and Claude Code.

| Skill | Source | License |
|---|---|---|
| `agent-browser` | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | Apache-2.0 |
| `agent-rules` | [netresearch/agent-rules-skill](https://github.com/netresearch/agent-rules-skill) | MIT OR CC-BY-SA-4.0 |
| `architect` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `check` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `debug` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `develop` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `doc-coauthoring` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |
| `document` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `driftlock` | [KairosSignal/driftlock-agent-docs](https://github.com/KairosSignal/driftlock-agent-docs) | MIT |
| `find-skills` | [vercel-labs/skills](https://github.com/vercel-labs/skills) | MIT |
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |
| `grill-me` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT |
| `grill-with-docs` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT |
| `mcp-builder` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |
| `nestjs-best-practices` | [Kadajett/agent-nestjs-skills](https://github.com/Kadajett/agent-nestjs-skills) | MIT |
| `scope` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `shadcn` | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | MIT |
| `shadcn-component-discovery` | [mattbx/shadcn-skills](https://github.com/mattbx/shadcn-skills) | MIT |
| `shadcn-component-review` | [mattbx/shadcn-skills](https://github.com/mattbx/shadcn-skills) | MIT |
| `skill-creator` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |
| `tdd` | [mattpocock/skills](https://github.com/mattpocock/skills) | MIT |
| `test` | [JavaScript-Mastery-Pro/skills](https://github.com/JavaScript-Mastery-Pro/skills) | MIT |
| `theme-factory` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |
| `webapp-testing` | [anthropics/skills](https://github.com/anthropics/skills) | Apache-2.0 |

Each lock entry pins an upstream commit and skill tree SHA. Maintainers should follow the [external skill review and pinning procedure](docs/runbooks/external-skills-maintenance.md) when changing this manifest.

## Security record (`SECURITY.md`)

[`SECURITY.md`](SECURITY.md) is the recorded vetting record for every skill the package installs. It lists each internal skill and each locked external skill with its source, license, scan status (`first-party`, `pass`, or `flagged`), and the month it was last reviewed. Install-time scanning is skipped by design (`--skip-scan`); `SECURITY.md` plus `library/SAFETY.md` is the vetting record. `Last external scan` records when the pinned `skillsio 1.1.3` scan (Trust Hub, Socket, Snyk) was last recorded. `scripts/check-security.mjs` fails CI when a skill is added and not recorded, or when that line is missing. `pnpm run check:pins` re-fetches every locked source and confirms its tree SHA.

## Installing from GitHub Packages

This package is also published to GitHub Packages as `@devenius/junamis-skills`; it is the mirror of the npmjs release, not the primary registry.

1. Create or edit `~/.npmrc` (or project `.npmrc`):

```ini
@devenius:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

2. Install or run:

```bash
npm install -g @devenius/junamis-skills
# or run without installing:
npx github:devenius/junamis-skills init
```

A GitHub personal access token with `read:packages` (and `write:packages` for publishing) is required.

## Maintainers: publishing

npmjs (`@devenius/junamis-skills`) is the primary public registry and GitHub Packages is the mirror. The release mechanics, trusted publisher setup, staged approval, and deprecation policy live in [`docs/runbooks/publishing/npm.md`](docs/runbooks/publishing/npm.md).

**The user runs every publish and deprecate command.** The agent prepares the exact command and the release metadata and stops there. It never runs `npm publish`, `npm stage publish`, `npm deprecate`, `npm unpublish`, `npm dist-tag`, `npm owner`, or `npm access`; those are user actions gated by `library/SAFETY.md` and single-use approvals.

## Safety

- The installer never runs a command through a shell. Every value is checked against a strict pattern before use.
- The scanner is pinned to `skillsio@1.1.3` with a verified registry, tarball URL, and SHA-512 integrity. Each locked commit, tree SHA, and checkout HEAD is verified before it runs.
- A skill folder must be a Git tree. An in-tree symlink such as `CLAUDE.md -> AGENTS.md` is allowed; an absolute or escaping symlink is rejected, as is a gitlink.
- On OpenCode and Claude Code, `init` passes `-y` and `--skip-scan` so it can install every skill non-interactively. `-y` cannot bypass the scanner's high/critical prompt, so install-time scanning is skipped by design; the recorded scan is the gate. After each group it verifies that every expected `<name>/SKILL.md` exists and counts only verified installs.
- Flagged findings are vetted in `SECURITY.md` and gated in `library/SAFETY.md`.
- Destructive or external actions in the library need your explicit approval. See `library/SAFETY.md`.

## Development

The runtime code is TypeScript under `src/`. The built package ships `dist/` and its declarations; `src/` is not part of the published package.

```bash
pnpm install    # dev dependencies only; there is no runtime dependency
pnpm build      # tsc -> dist/ (JavaScript, declarations, source maps)
pnpm typecheck  # source check, then the compiled consumer contract
pnpm test       # build, typecheck, then the full Node test suite
```

Consumers import the package root (`@devenius/junamis-skills`) or the `./types` subpath; both resolve to `dist/`. `dist/` is generated and gitignored, so contributors never commit it. See [`docs/runbooks/typescript.md`](docs/runbooks/typescript.md) for the build outputs, strict compiler settings, and the `unknown`-at-the-boundary rules.

`main` is protected and read-only. Work on a task branch in its own worktree, run the gate above, push the branch, and open a pull request; never push directly to `main` and never self-merge. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`.github/pull_request_template.md`](.github/pull_request_template.md) for the checklist.

## Reporting issues

If an external skill is missing or an install fails, open an issue at
https://github.com/devenius/junamis-skills/issues with these details:
version, Node version, agent, installer, failing skill, and the command output.

## License

MIT. The external skills keep their own licenses, listed in `skills-lock.json`.
