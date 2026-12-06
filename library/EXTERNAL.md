# External skills referenced by the library

These skills are installed from `skills-lock.json` into the global skills directory (`~/.agents/skills/` for OpenCode, as `skillsio -g` writes it). Each lock entry pins a Git commit and the skill folder's Git tree SHA; the installer verifies both before scanning and installation. They are not owned by this project. The library refers to them by name only. Each reference must resolve to a lock entry, which `test/library.test.js` checks.

The orchestrator runs `route-external` before dispatching any external skill, so the run ends with a HANDOFF block. The adapter lives in `.junamis/adapters/<skill>.md`; upstream content is never edited.

| Name | Lock source | License | Referenced by | Used for |
|---|---|---|---|---|
| debug | JavaScript-Mastery-Pro/skills | MIT | route, orchestrator | bug path: reproduce, root cause, minimal fix |
| architect | JavaScript-Mastery-Pro/skills | MIT | route, orchestrator | feature path: decision and build spec |
| develop | JavaScript-Mastery-Pro/skills | MIT | route, orchestrator | feature path: build from spec |
| test | JavaScript-Mastery-Pro/skills | MIT | route, orchestrator | tests written after a change |
| tdd | mattpocock/skills | MIT | route, orchestrator | build a behavior test-first (red-green) |
| check | JavaScript-Mastery-Pro/skills | MIT | release-prep | `check review` on the release diff before tagging |

Routing between `test` and `tdd` is in `library/skills/route/SKILL.md`. Both are installed; the route decides which runs.

External skills assigned to library agents (by reference, not ownership). Every
external skill is dispatched to a specialist; the orchestrator owns none.

| External skill | Owner | Used for |
|---|---|---|
| `debug` | maintainer | bug path: reproduce, root cause, minimal fix |
| `architect` | context-keeper | feature path: decision and build spec |
| `develop` | maintainer | feature path: build from spec |
| `test` | maintainer | tests written after a change |
| `tdd` | maintainer | test-first red-green |
| `check` | operator / release-prep | release-diff review before tagging |
| `scope` | context-keeper | workflow planning |
| `doc-coauthoring` | context-keeper | structured documentation |
| `document` | context-keeper (shadowed by the internal `document` skill) | never routed while the internal skill exists |
| `grill-me`, `grill-with-docs` | context-keeper | stress-test plans and designs |
| `find-skills` | maintainer | skill discovery |
| `mcp-builder` | maintainer | MCP servers |
| `skill-creator` | maintainer | skill authoring |
| `shadcn`, `shadcn-component-discovery`, `shadcn-component-review` | frontend | UI components |
| `frontend-design`, `theme-factory` | frontend | design guidance |
| `webapp-testing` | frontend | browser-based UI testing |
| `nestjs-best-practices` | nestjs | deep NestJS patterns |
| `agent-browser` | reviewer | browser-based verification |
| `driftlock` | context-keeper | documentation drift |
| `agent-rules` | context-keeper | AGENTS.md generation and validation |

Their licenses and safety status are in `skills-lock.json` and `~/.config/junamis/skills/SAFETY.md`.

If an external name is not installed, the orchestrator stops and tells the user which one is missing. It does not perform that skill's work itself.
