# Document types and selection

## When to load this reference

Load when you know the reader and the job but not which document to write, or when a draft mixes several purposes.

## Selection rules

1. Name the reader's question first. The answer determines the type, not the file name.
2. One document has one primary purpose. A README may link to a tutorial and a reference, but it should not try to be both.
3. Prefer the smallest document that completes the job. A section in an existing page beats a new orphan page.
4. When two types seem necessary, write the one the reader needs first and link to the other.
5. Follow the repository's existing taxonomy before importing an external framework. If none exists, the Diátaxis split (tutorial, how-to, reference, explanation) is a reasonable default; propose it before moving files.

## Type matrix

| Type | Reader's question | Shape | Completion test | Common failure |
|---|---|---|---|---|
| Tutorial | "Can you teach me by doing?" | Ordered lessons, one safe path, expected output after each step | A beginner finishes the lesson and gets the stated result | Explaining theory mid-step; branches and options |
| How-to guide | "How do I accomplish X?" | Goal, prerequisites, steps, verification, recovery | A competent reader completes the task on the supported version | Becoming a tutorial or a dumping ground for options |
| Reference | "What exactly does this do?" | Complete, consistent entries: signature, parameters, returns, errors, constraints | A reader can look up any supported behavior without guessing | Omitting errors and edge cases; prose tutorials inside entries |
| Explanation | "Why is it like this?" | Context, forces, alternatives, consequences, links | A reader can explain the design and its tradeoffs | Presenting opinion as fact; duplicating reference detail |
| README | "What is this and how do I start?" | Purpose, status, install, quick start, links, license | A newcomer identifies the project and reaches a first result | Feature list with no runnable path |
| ADR | "Why did we decide this?" | Context, decision, alternatives, consequences, status, date | A later reader understands the choice and what it costs | Rewriting history; no alternatives or consequences |
| Runbook | "What do I do during this operation or incident?" | Preconditions, steps, verification, rollback, escalation, owner | An on-call reader executes safely under pressure | Missing rollback; steps that assume undocumented access |
| API reference | "How do I call this correctly?" | Auth, endpoints or types, examples, errors, pagination, versioning, compatibility | A client implements a working call and handles documented errors | Examples that omit auth or error handling; drifting from schema |
| Handoff | "Where did the work stop and what is next?" | Goal, state, evidence, decisions, limitations, open questions, next step | A fresh reader continues without re-reading the chat | Transcript dump; no evidence or next action |
| Changelog / release notes | "What changed and what must I do?" | Version, date, added, changed, deprecated, removed, fixed, security, migration | A user decides whether and how to upgrade | Mixing internal chores with user-visible changes |
| Contributing guide | "How do I work in this repository?" | Setup, workflow, checks, review, commit and PR rules, ownership | A new contributor opens a conforming change | Duplicating setup that already lives in the README |
| Troubleshooting | "It broke; what now?" | Symptom, cause, diagnosis, fix, prevention, escalation | A reader identifies the cause and applies the fix | Listing causes without diagnostic evidence |

## Structure that works across types

- Start with the outcome and the audience, not the history.
- Put prerequisites before the first command.
- Show the expected result after each checkpoint.
- Keep warnings next to the step they protect.
- End with verification, recovery and a link to the canonical source.
- Add owner, status, version and last-reviewed date where the repository tracks them.

## Mixing types deliberately

A page may contain a short explanation before a procedure, or a reference table inside a how-to. Keep the primary purpose explicit in the title and first paragraph. If a secondary section grows beyond a screen, move it to its own document and link it.

## Anti-patterns

- A "complete guide" that is a tutorial, reference and changelog at once.
- A reference page without errors, limits or version notes.
- A runbook without rollback or escalation.
- A README that lists features but never shows a working start.
- A handoff that records activity instead of state and next action.
- Screenshots used where a short code block or table would stay accurate longer.

## Sources

- Diátaxis, https://diataxis.fr/, checked 2026-12.
- The Good Docs Project, https://thegooddocsproject.dev/, checked 2026-12.
- Google developer documentation style guide, https://developers.google.com/style, checked 2026-12.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/, checked 2026-12.
