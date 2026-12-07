---
name: technical-documentation-technical-handoff
description: "Use when work must survive a context switch, such as saving state at the end of a session, writing a shift or task handover, or resuming someone else's unfinished work. Records the goal, verified current state, evidence, decisions in force, limitations, open questions and one next action, then validates the cited paths before trusting them. Do not use for per-step status, release notes, incident postmortems or a full design document."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: technical-documentation
  category: foundation
  kind: capability
---

# Technical handoff

## Purpose and activation

Create the smallest durable document that lets a fresh reader continue the work without re-reading a chat, a ticket thread or the previous author's memory. The handoff is state, not a transcript: it records what is true, how it was verified, what remains uncertain, and the single next action.

Activate for:

- "Save where we are", "write a handoff", "I'm switching tasks".
- "Pick up", "continue where they left off", "read the handover".
- The end of a session, shift, sprint or pairing block.
- A change of owner on an unfinished task.

Also activate when reading an existing handoff at the start of work, to verify it before trusting it.

## When not to use

| Situation | Use instead |
|---|---|
| Recording one step inside a larger run | The task tracker, commit message or issue comment |
| Writing user-facing release notes | `devops-release` |
| Writing an incident postmortem or timeline | `reliability-incident-response` |
| Recording a design choice and its consequences | `software-architecture-architecture-decisions` |
| Writing the project's general documentation | `technical-documentation` |
| A handoff that must also explain a public API | `technical-documentation-api-documentation` (planned) |

## Project discovery

Establish these before writing or trusting a handoff:

1. **Location convention.** Check for an existing `HANDOFF.md`, `docs/handoffs/`, team wiki page or issue template. Use the project's location; do not invent a second one.
2. **Reader.** The next owner, a reviewer, or the same person after a break. Their available context sets the detail level.
3. **Version-control context.** Current branch, worktree, commit SHA and any uncommitted files. Handoffs that cite a branch alone go stale; cite a commit.
4. **Evidence available.** Commands run, test results, logs, issue links, review comments and failing cases. Distinguish evidence from recollection.
5. **Decisions in force.** Links to decision records, approved plans, or explicit user constraints that the next person must not reopen.
6. **Access boundaries.** What the reader is allowed to see; never move secrets or customer data into a handoff.
7. **Next action.** One concrete action, with the skill or owner that performs it. "Continue the migration" is not an action.

## Workflow

### Write

1. **Choose the file and confirm the reader.** Overwrite the current handoff; never append a second history.
2. **Goal.** One sentence: the outcome the work is serving, not the activity.
3. **Current state.** At most five bullets. What is done, what is in progress, and the files or commits that changed. Name paths and SHAs.
4. **Evidence.** The commands that were run and their results; the checks that passed, failed or were not run. Link logs or CI runs rather than summarizing them away.
5. **Decisions in force.** The choices the next person must honor, each with a link or a one-line reason. Say "none" when none exist.
6. **Limitations and unverified work.** What is known broken, assumed, skipped or untested. This is the most valuable section; do not soften it.
7. **Open questions.** Only questions a user or owner can answer. Mark who must answer each.
8. **Next step.** One action, one owner, one expected result, and the condition for stopping.
9. **Do not.** Things a fresh reader would otherwise repeat, reopen or break.
10. **Metadata.** Author, date and time with timezone, repository, branch and commit. Keep it short; a handoff that needs scrolling is a transcript.

### Read

1. Read the whole file before acting.
2. Check that each cited path exists and each cited commit resolves. Report missing or contradictory references.
3. Summarize in at most five lines: goal, state, next action, open questions, and anything that failed validation.
4. Continue from the next step only after the user confirms, or when the current request matches it.
5. If the handoff is stale, say what changed and reconcile it before proceeding. Do not silently trust it.

## Correctness, security and operations

- **Correctness.** Separate verified from assumed. A test that was not run is not a passing test. Cite a commit SHA, not only a branch name. Keep the next action singular and testable.
- **Security.** Never include credentials, tokens, private keys, environment values, session cookies or customer records. Name the variable, not its value. Redact command output before pasting. If a secret was already committed, report it for rotation; deleting the handoff is not containment.
- **Privacy.** Omit customer identifiers, personal data and internal-only URLs unless the reader is authorized and the location is access-controlled.
- **Operations.** State the environment and access assumptions: cluster, account, VPN, feature flag. A step that requires elevated access names the approver.
- **Durability.** Prefer stable links (commit, release tag, permalink) over dashboards and branches that move. Record the date so future readers can judge staleness.
- **Length and attention.** A handoff competes with everything else the next reader sees. Keep the useful signal at the top and remove narrative.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| The file is a chat transcript | Cut to goal, state, evidence, gaps and next action |
| No evidence, only adjectives | Add the command and result, or mark the claim unverified |
| Cited paths or commits no longer exist | Validate, report the break, and correct or remove the reference |
| Several next steps or none | Choose the single highest-value action and name its owner |
| Decisions are hidden in prose | List them under decisions in force with links |
| Secret or personal data included | Remove, restrict access, rotate the secret, and report the exposure |
| Handoff contradicts the repository | Trust the repository after re-checking, update the handoff, and note the correction |
| Reader treats the handoff as approval | Restate that it records state; destructive or gated actions still need their own approval |
| Multiple handoff files compete | Keep one canonical location; archive the other with a pointer |

If the work cannot be summarized because it is genuinely unclear, say so, record the specific confusion, and return it as a blocking question rather than inventing a state.

## Verification and completion criteria

- A fresh reader can state the goal, current state and next action after one read, without the chat.
- Every cited path and commit resolves; missing references are reported.
- Every passing check has a command and result; every unrun check is marked.
- Limitations and unverified work are explicit.
- Exactly one next action is named, with an owner and an expected result.
- No secret, token, environment value or customer data appears.
- The file follows the project location and stays within the agreed length.
- The reader summary is five lines or fewer.

Completion is a successful read-back by someone who did not do the work, not the existence of the file.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `technical-documentation` — load when the handoff grows into a durable document for a wider audience.
- `software-engineering` — load for commit and branch hygiene and for the approval rules around destructive actions.
- `git` (planned) — load when the reader must navigate commits, worktrees or history to resume.
- `reliability-incident-response` — load when the handoff is an incident handover with live impact.
- `devops-release` — load when the reader needs release notes rather than task continuity.

## External recommendations

None. A handoff is project-specific and should not depend on another skill's format.

## Sources

- Repository handoff contract, schema version 1, reviewed 2026-12: goal, state, evidence, decisions, limitations, next step, do-not.
- Git documentation, https://git-scm.com/doc, checked 2026-12, for commit and reference stability.
- Architecture decision records, https://adr.github.io/, checked 2026-12, for linking decisions in force.
- Google developer documentation style guide, https://developers.google.com/style, checked 2026-12, for concise procedural prose.

## Reference map

- `references/handoff-template.md` — load when writing a handoff and you need the section layout and a filled example.
- `references/resuming.md` — load when reading someone else's handoff, validating its references, or reconciling a stale handoff.
