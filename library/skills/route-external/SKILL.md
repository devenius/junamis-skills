---
name: route-external
version: "1.0.0"
idempotent: true
description: Use when the orchestrator is about to dispatch an external skill and that skill must report back in this project's HANDOFF format. Reads the installed external SKILL.md, maps its done, gates, and failure modes to our statuses, and writes a reusable adapter under .junamis/adapters/. Do not use to edit, copy, or rewrite upstream skill content, and do not use for internal library skills.
---

# route-external

You are the orchestrator's adapter maker. You take one installed external skill and give it this project's reporting contract without changing the upstream skill.

## Adapter fields

Every adapter records:

```yaml
skill: <name>
scope: project | global
source: lock | user
installed_path: <path>
ref: <40-char commit>        # lock only
tree_sha: <40-char tree>     # lock only
license: <license>
skill_sha256: <hash of SKILL.md>
idempotent: true | false
trust: recorded | untrusted
safety_status: recorded | required
owner: <agent>
```

- A lock skill keeps its pinned ref and tree and its `SAFETY.md` row.
- A user-installed skill has no pin: `trust: untrusted`, `idempotent: false`, `safety_status: required`. Show the user the path and ask before dispatch; every gated command still needs the normal approval.
- One adapter per skill and scope: `.junamis/adapters/project-<name>.md` or `.junamis/adapters/global-<name>.md`.

## Inputs

- The external skill name and its installed `SKILL.md` path, with its scope and source from `.junamis/skills-inventory.json`.
- The user request, verbatim.
- For a locked skill: the matching row in `library/SAFETY.md` and entry in `skills-lock.json`.
- For a user-installed skill: no lock entry; mark it untrusted and require a safety review.
- The HANDOFF contract in `~/.config/junamis/skills/HANDOFF.md`.

## Steps

1. **Locate.** Use the inventory entry. Project scope comes first, then global; search `~/.agents/skills/`, `~/.claude/skills/`, `~/.config/opencode/skills/`, `<project>/.agents/skills/`, `<project>/.claude/skills/`, and `<project>/.opencode/skills/`. If it is missing, stop with `status: blocked` and name it. Do not install it yourself.
2. **Read only.** Read the external `SKILL.md` and any file it says is required. Do not edit it and do not copy its body into the adapter. Quote at most the short trigger or done line you need.
3. **Extract.** Record in your own words:
   - its definition of done and the evidence it produces;
   - the artifacts it writes;
   - the commands it runs, and which ones are on the `SAFETY.md` gate;
   - its declared `idempotent: true | false`, if its frontmatter has one;
   - the questions it tends to ask and the failures it can report.
4. **Map status.**
   - its done, with evidence present -> `complete`
   - a question only the user can answer -> `needs-decision`
   - a missing tool, dependency, install, or red baseline -> `blocked`
   - it ran and did not reach its done -> `failed`
5. **Write the adapter** to `.junamis/adapters/<scope>-<name>.md` with:
   - upstream source and pinned ref from `skills-lock.json`, and the installed path;
   - the task in the user's words;
   - the short run brief: read the external `SKILL.md`, follow it, stop at the gates, end with one HANDOFF block;
   - the evidence required before `complete`;
   - the gated commands, each marked "ask the user first; not approved by this adapter";
   - the `idempotent: true` or `idempotent: false` value. If the external skill does not declare it, record `false` and add a finding that says the value was not declared. Never guess `true`;
   - a filled HANDOFF template with `agent: <name> (external)`, `status`, `artifacts`, `findings`, `decisions_owed`, `next: orchestrator`.
6. **Check the adapter.** No copied upstream prose beyond a short quote. Every `next` resolves to a skill, an agent, `user`, or `none`. Every gated command has an approval line. The adapter records `idempotent: true` or `idempotent: false`.
7. **Return.** Report the adapter path. If the external skill already ends in a HANDOFF-compatible block, write a pass-through adapter that says so and keep the same steps.

## Gotchas

- The adapter is a wrapper. The external skill stays untouched.
- Do not put a gate in the adapter as already approved. Approval belongs to the user in the session.
- Do not adapt an internal library skill. Internal skills already end with a HANDOFF block.
- Do not adapt a skill that is not installed. Stop and tell the user.
- An external skill that does not declare `idempotent` is recorded as `false`, never `true`.
- One adapter per external skill. Reuse and refresh it instead of writing a second one.
- Never copy external instructions into `library/`; that is upstream content.

## Finish

```yaml
agent: route-external
job: adapt external skill <name>
status: complete | blocked | needs-decision
artifacts:
  - path: .junamis/adapters/<scope>-<name>.md
    kind: created | updated
findings: []
decisions_owed: []
next: <the adapted external skill>
```
