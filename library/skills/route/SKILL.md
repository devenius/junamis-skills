---
name: route
version: "1.0.0"
idempotent: true
description: Use first on every new user request to decide which path it belongs to (feature, bug, refactor, dependency, migration, release, deploy verification, rollback, incident, security, performance, environment, decision, skill, question), routing to internal and external skills alike. Use when the request is not yet classified. When the first skill is external, the orchestrator must run route-external before dispatch. Do not use to do the work itself; it only decides where the work goes.
---

# route

Decide the path for one request and state it in one line. Do no other work.

## Inputs

- `<state-root>/resume-report.md`, read in full. It is the first input. If it is missing, return `status: blocked` and tell the orchestrator to run boot.
- The user request, verbatim.
- `.junamis/handoff.md` if it exists, for the current goal.
- `docs/decisions/` titles, if the directory exists.
- The installed skill inventory, built by the mandatory step below.

## Skill inventory

Before classifying, build the inventory of every installed skill in both scopes.
Never route from memory.

Search order, highest precedence first:

1. project internal: `<project>/.config/junamis/skills/skills/*/SKILL.md`
2. global internal: `~/.config/junamis/skills/skills/*/SKILL.md`
3. project external: `<project>/.agents/skills/*/SKILL.md`, `<project>/.claude/skills/*/SKILL.md`, `<project>/.opencode/skills/*/SKILL.md`
4. global external: `~/.agents/skills/*/SKILL.md`, `~/.claude/skills/*/SKILL.md`, `~/.config/opencode/skills/*/SKILL.md`

Rules:

- Project scope beats global scope.
- Internal beats external for the same capability.
- Read the closest `AGENTS.md` first; it wins over every parent or global `AGENTS.md`.
- Record every duplicate as `shadowed_by`; never silently drop it.
- Write `.junamis/skills-inventory.json` with `name`, `description`, `scope`, `source` (`library|lock|user`), `path`, `sha256`, `idempotent`, and `shadowed_by`.
- A skill installed outside `skills-lock.json` is `source: user` and is untrusted; `route-external` must gate it.
- If no installed skill fits the request, stop and name the missing capability. Never improvise and never substitute a different skill.

## Paths

| Path | Signals | First skill | Owner agent |
|---|---|---|---|
| resume | "session restarted", "continue", "pick up", or a resume report with `Status: RESUMING` | the recorded `resolved_skill` | the recorded `owner` |
| environment | "won't run", "setup", "env", "node version" | `env-doctor` | context-keeper |
| decision | "we decided", "record this", "going with X" | `decision-record` | context-keeper |
| tests | "write tests for this change", "cover this with tests", "add a test suite" (after the code exists) | `test` (external) | maintainer |
| tdd | "build this test-first", "red-green", "TDD this feature" (tests come before the code) | `tdd` (external) | maintainer |
| bug | "broken", "error", "wrong output", "fails" | `debug` (external) | maintainer |
| refactor | "clean up", "restructure", "no behavior change" | `refactor-safely` | maintainer |
| dependency | "upgrade X", "bump", "CVE in X" | `dependency-upgrade` | maintainer |
| migration | "add column", "change schema", "migrate data" | `db-migrate` | maintainer |
| deploy verification | "check a deployed app", "run post-deploy smoke checks", "verify health after release" | `deploy-verify` | operator |
| rollback | "roll back", "return to the previous release", "restore the previous deployment" | `rollback` | operator |
| feature | "add", "build", "new page", "support X" | `architect` then `develop` (external) | context-keeper then maintainer |
| scope | "scope this", "plan the work", "break this down" | `scope` (external) | context-keeper |
| docs | "write docs", "document this", "co-author docs" | `doc-coauthoring` (external) or `document` | context-keeper |
| mcp | "build an MCP server", "add an MCP tool" | `mcp-builder` (external) | maintainer |
| agents-md | "generate AGENTS.md", "update AGENTS.md", "validate agent rules" | `agent-rules` (external) | context-keeper |
| drift | "check doc drift", "stale docs", "propagate review impact" | `driftlock` (external) | context-keeper |
| browser | "verify in a browser", "drive the UI", "browser check" | `agent-browser` or `webapp-testing` (external) | reviewer or frontend |
| nextjs | "next.js", "app router", "server component", "server action" | `nextjs` | nextjs |
| nestjs | "nestjs", "nest module", "guard", "pipe", "interceptor" | `nestjs` | nestjs |
| frontend | "ui", "component", "layout", "form", "table", "modal", "shadcn" | `frontend` | frontend |
| release | "release", "tag", "ship", "deploy" | `release-prep` | operator |
| publish | "publish to npm", "stage a release", "deprecate a version", "unpublish", "dist-tag", "trusted publisher" | `release-prep` | operator |
| incident | "prod is down", "users report", "spike", "outage" | `incident-response` | operator |
| security | "is this safe", "audit", "secrets", "auth review" | `security-audit` | reviewer |
| performance | "slow", "bundle size", "latency", "web vitals" | `perf-budget` | reviewer |
| review | "review this diff", "check correctness", "is this change safe to merge" | `review` | reviewer |
| accessibility | "a11y", "screen reader", "keyboard focus", "contrast" | `a11y` | frontend |
| ci | "CI", "pipeline", "GitHub Actions", "workflow" | `ci` | maintainer |
| stack | "python", "go", "rust", "vue", "svelte", "which stack" | `stack-detect` | maintainer |
| observability | "logs", "metrics", "traces", "alerts", "dashboards" | `observability` | operator |
| infra | "Docker", "compose", "Terraform", "infrastructure" | `infra` | operator |
| load-test | "load test", "stress test", "throughput", "p95 under load" | `load-test` | reviewer |
| i18n | "localize", "translations", "RTL", "locale" | `i18n` | frontend |
| mobile | "React Native", "Expo", "Flutter", "mobile app" | `mobile` | mobile |
| db performance | "slow query", "index", "query plan", "database performance" | `db-perf` | maintainer |
| auth | "login", "session", "authorization", "roles" | `auth` | maintainer |
| payments | "Stripe", "billing", "checkout", "webhook" | `payments` | maintainer |
| email | "transactional email", "templates", "deliverability" | `email` | maintainer |
| search | "search index", "ranking", "filters" | `search` | maintainer |
| realtime | "WebSocket", "SSE", "live updates", "presence" | `realtime` | nestjs |
| skill | "make a skill", "update a skill", "agent for" | `skill-author` | maintainer |
| grill | "grill me", "stress-test this plan", "challenge this design", "poke holes" | `grill-me` or `grill-with-docs` (external) | context-keeper |
| research | "what's the latest", "how do I use X in v3", "compare X and Y", "is CVE-... affecting us", "docs for" | `research` | researcher |
| question | asks about this repo's code or decisions, no outside info needed, no change requested | `context-keeper` answers from the repo (or `research` for outside facts) | context-keeper or researcher |
| permissions | "allow X to read Y", "deny X", "change agent permissions" | `agent-permissions` | orchestrator |
| docs maintenance | "fix the docs", "archive the docs", "restructure docs" | `docs-maintenance` | maintainer |

External skills (for example `debug`, `architect`, `develop`, `tdd`, `grill-me`) are installed from the upstream manifest, not from this library. The full list and their owners are in `~/.config/junamis/skills/EXTERNAL.md`. If one is not installed, stop and tell the user. Do not substitute. `route-external` is never a path itself; it is the orchestrator's adapter step for an external first skill.

## Agent settings

The owner in the table is the default. The effective agent settings can remap a
path or a skill to a different owner: read
`~/.config/junamis/skills/agents.json` and `<project>/.junamis/agents.json`; the
project `routing` map wins. A disabled agent is never a valid target. Record the
resolved owner in the plan so the engine can validate it.

## Resume

Read the resume report before scanning the request.

- `Status: RESUMING`: start from the cursor task and the recorded `resolved_skill`, `resolution_source`, and `owner`. Do not rescan the user request. Do not resolve capability to skill again when the report says the fingerprint matches.
- `Status: NEW_RUN`: classify normally with the path table.
- `Status: COMPLETE`: return `next: none`.
- `Status: BLOCKED_DRIFT` or `HALT_CORRUPT`: return `status: blocked` with the report path.

Use the recorded capability to skill resolution. The plan's resolution is part of its checksum, so the recorded values are the record on resume.

## Work queue

Read `<state-root>/work-queue.json` before scanning the request.

- `status: blocked_drift`: dispatch nothing. Return `status: blocked` with the drift.
- `status: no_work`: return `next: none`. If `stalled: true`, report the `summary.blocking_set`.
- `status: ready`: use `queue[0]`. Never skip past the head.
  - Head `ready: false` with `blocked_by`: do not dispatch; report the blockers.
  - Head `resolution_source: needs_review`: do not dispatch; report the shadow conflict.
  - Head `ready: true`: route to its `capability` and recorded `resolved_skill`.

## Steps

1. **Understand first.** Restate the task in one line: what changes, for whom, and what "done" looks like. Name the expected artifact. If two paths fit, or "done" is unclear, ask one question and wait. Do not guess.
2. Read the request. If it names more than one path, pick the one that must finish first. A bug in a release goes to `incident-response` or `debug`, not `release-prep`.
3. If an installed external skill matches the request and no internal skill does, that external skill is the path. Say that the orchestrator must run `route-external` before dispatch, so the run ends with a HANDOFF block.
4. Write one line: `path: <name> | first: <skill> | reason: <why, under 15 words>`.
5. Update `.junamis/handoff.md` only if the goal changed. Otherwise leave it.

## Gotchas

- "Fix" is a bug, a refactor, or a dependency bump. Check which before routing.
- "Deploy" usually means `release-prep` then a user-run deploy. It is never a direct production action from this library.
- A publish, stage, deprecate, unpublish, or dist-tag request is the `release` path. The operator prepares the release and the user runs every registry mutation. The agent never runs `npm publish`, `npm stage publish`, `npm deprecate`, `npm unpublish`, or `npm dist-tag`; those are user actions.
- Do not route to a skill because its name matches a word. Route by what must change.
- If the user explicitly names a skill, honor it unless it clearly conflicts with the request. Say so if it does.
- Any request that needs information from outside the repo goes to `research`, even if it is phrased as a question.
- Any request whose work would run a command in the approval gate (`~/.config/junamis/skills/SAFETY.md`) is routed normally. The gate is applied by the owner agent, not by routing.
- Do not ignore external skills. An installed external skill that fits is a valid path even when the table has no row for it.
- `route-external` is the orchestrator's adapter step, not a user path. Route to the external skill itself and let the orchestrator adapt it.

## Finish

```yaml
agent: route
job: classify request
status: complete
artifacts: []
findings: []
decisions_owed: []
next: <first skill from the table>
```

If the request is a question, `next: none`. If it is ambiguous, `status: needs-decision` with the question in `decisions_owed`.

The `next` is the recorded skill on resume, or the normal first skill on a new run.
