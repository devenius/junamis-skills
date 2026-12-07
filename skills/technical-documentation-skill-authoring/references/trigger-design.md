# Trigger design

## When to load this reference

Load when writing or repairing a skill description, when a skill does not trigger, when it triggers for adjacent work, or when building the positive and negative prompt set.

## What the description is for

The description is routing metadata. A host reads it before loading the skill and decides whether to activate. It is not a title and not a summary of the body. It must let a reader answer: "Is the user in this situation right now?"

## Description formula

```text
Use when <situation and artifacts the user mentions>, such as <two or three concrete examples>.
<What the skill produces and the evidence standard>.
Do not use for <adjacent situations and the skills that own them>.
```

Properties of a good description:

- Starts with the situation, not the topic.
- Names artifacts a user would recognize: "a failing migration", "a `SKILL.md`", "a stale runbook".
- States the outcome or evidence standard.
- Names exclusions so adjacent skills win cleanly.
- Stays under 1024 characters; 300–700 is usually enough.
- Uses the user's vocabulary, not internal codenames.

## Weak and strong examples

Weak: "Handles databases."

Strong: "Use when a schema change needs to ship without downtime, such as adding a non-null column to a large table or renaming a column used by old and new application versions. Produces an expand-and-contract migration plan with verification and rollback. Do not use for query tuning or backup policy."

Weak: "A skill for documentation."

Strong: "Use when existing docs contradict the code, have broken navigation or need deprecation and ownership. Inventories pages, verifies claims against code, and repairs links and review state without inventing facts. Do not use to write a new guide."

## Build the prompt set

Write ten prompts before finalizing the description.

| Set | Requirement |
|---|---|
| Positive (5) | Real user phrasing; at least two mention concrete artifacts; at least one is terse; at least one is a follow-up |
| Negative (5) | Adjacent but owned elsewhere; at least one shares vocabulary with the positive set; one is a general question the host can answer alone |

For each negative, name the skill that should own it. If no skill owns it, the negative may be a gap in the library, not a reason to widen this skill.

Example for a migration skill:

- Positive: "We need to add a NOT NULL column to a 40M-row table without taking writes down."
- Positive: "Can we rename `user_name` to `username` if the old app version still reads it?"
- Negative: "Why is this SELECT slow?" → query performance skill.
- Negative: "How do I restore yesterday's backup?" → backup and recovery skill.

## Test the boundary

1. Remove the skill from consideration and ask: would another skill legitimately activate on this prompt? If yes, the boundary is probably fine; check that the descriptions differ.
2. Add the skill and ask: is this the first skill a reasonable router would pick? If not, the description is too vague or too broad.
3. Check the negative set again after any edit. Descriptions drift toward over-triggering as exclusions are removed.

## Common repairs

| Symptom | Likely cause | Repair |
|---|---|---|
| Never triggers | Topic summary, internal jargon, no artifact words | Rewrite from user prompts; name files and symptoms |
| Triggers on everything | Broad nouns ("documentation", "testing", "security") | Add situation qualifiers and explicit exclusions |
| Triggers for a sibling | Overlapping descriptions | Give each a distinct job; cross-reference instead of duplicating |
| Triggers only on exact phrasing | Description is a list of magic words | Describe the class of situation, keep two concrete examples |
| Users cannot tell what it does | Outcome missing | Add the artifact produced and the verification standard |

## Description and body must agree

The body must deliver what the description promises. If the description says the skill verifies claims, the workflow must show how. If the body includes a second job, either split the skill or remove the promise from the description.

## Sources

- Agent Skills specification, https://agentskills.io/specification, checked 2026-12.
- Anthropic, "Equipping agents for the real world with Agent Skills" (2025), https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills, checked 2026-12.
