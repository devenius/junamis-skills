# Progressive disclosure

## When to load this reference

Load when deciding what belongs in `SKILL.md`, how to split `references/`, how to keep the skill usable when a file or sibling is missing, or when the main file is approaching its line limit.

## The three layers

| Layer | Loaded when | Budget | Contains |
|---|---|---|---|
| Description | Always, for routing | Under 1024 characters | Situation, outcome, exclusions |
| `SKILL.md` body | On activation | Under 250 lines preferred, 500 maximum | Decisions, workflow, safety, verification, fallbacks |
| `references/*.md` | On demand | As long as useful | Templates, matrices, detailed procedures, examples |

The body must be sufficient to start and to know when to open a reference. A reference must be sufficient for its narrow task without re-reading the whole skill.

## What stays in the body

- The activation boundary and exclusions.
- Discovery questions that change the approach.
- The ordered workflow with decision points.
- Safety rules, destructive-action warnings and secret handling.
- Failure modes and recovery.
- Verification and completion criteria.
- Related skills and external recommendations.
- A reference map with "load when" conditions.

## What moves to references

- Large tables and selection matrices.
- Long templates and filled examples.
- Tool-specific command sequences.
- Detailed checklists used only at review time.
- Historical context and extended rationale.
- Edge cases that apply to a minority of tasks.

## Splitting rules

- Split by reader task, not by topic or file size. "Load when auditing drift" is a task; "misc notes" is not.
- Give each file one purpose and a title that matches it.
- Keep the number small. Three focused references are easier to maintain than ten fragments.
- Link from the reference map, and use the exact relative path.
- Do not duplicate content between the body and a reference; link instead.
- If a reference grows beyond its purpose, split it or cut it.

## Self-containment

The skill must remain usable when:

- A reference is missing or unreadable. The body still contains the minimum workflow and safety rules.
- A related skill is not installed. The body names the fallback behavior, or the reference map says which section replaces it.
- The host does not support optional metadata. Required behavior lives in the body, not only in frontmatter.

A skill whose workflow says "first load sibling X" and nothing else is a link, not a skill.

## Context budget

- The description is the most expensive text per byte because it is always present. Make every sentence earn routing value.
- The body should be readable in one pass. If a section is only needed for a rare variant, move it.
- References should be skimmable: headings, short paragraphs, tables over prose.
- Examples cost context. Keep them small and verifiable; move long examples to a reference.

## Templates and examples

Use a template when the output shape matters and a checklist when the decision matters. Do not include both for the same content.

Every example must be one of:

- Executed and reproducible, with the environment stated.
- Clearly labeled illustrative, with no invented output presented as real.

Never fabricate command output, benchmark numbers or URLs.

## Maintenance

- When the workflow changes, update the reference map in the same edit.
- When a reference is removed, search the body and other references for links to it.
- When the body exceeds the limit, cut duplication before adding another reference.
- When a skill is split, keep the old trigger working through an alias or a pointer, and record the change.

## Sources

- Agent Skills specification, https://agentskills.io/specification, checked 2026-12.
- Anthropic, "Equipping agents for the real world with Agent Skills" (2025), https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills, checked 2026-12.
- Diátaxis, https://diataxis.fr/, checked 2026-12, for task-shaped separation.
