---
name: technical-documentation
description: "Use when creating, rewriting, reviewing or planning technical documents such as READMEs, setup and usage guides, architecture notes, decision records, API references, runbooks or handoffs, and when deciding which document a reader actually needs. Produces documents whose claims trace to code, configuration, executed commands or cited sources, with a stated audience, version and completion test. Do not use for code-only changes, open-ended external research, or third-party skill files."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: technical-documentation
  category: foundation
  kind: workflow
---

# Technical documentation

## Purpose and activation

Produce a document that a named reader can use to complete a named task, for a stated version, without asking its author. Documentation is finished when the reader succeeds, not when the prose looks complete.

Activate for:

- "document this", "write a README", "explain how to deploy", "add architecture docs".
- "review these docs", "is this still accurate", "which document should we write".
- Documentation planned alongside a feature, migration, release or support handover.
- A document that contradicts code, configuration, tests or observed behavior.

Do not activate when the deliverable is a chat answer with no durable artifact, or when the work is a code change that happens to touch comments.

## When not to use

| Situation | Use instead |
|---|---|
| The question is about external behavior not in the repository | `technical-documentation-research` |
| The deliverable is a public API contract or reference | `technical-documentation-api-documentation` |
| Existing docs drift from code, or the doc tree needs restructuring | `technical-documentation-documentation-maintenance` |
| The deliverable is an operational procedure with recovery and escalation | `technical-documentation-runbooks` |
| The deliverable is end-of-work continuity for the next person | `technical-documentation-technical-handoff` |
| The deliverable is a `SKILL.md`, its references or evaluations | `technical-documentation-skill-authoring` |
| The work is a code review or a design decision | `software-engineering-code-review`, `software-architecture-architecture-decisions` |

## Project discovery

Establish these before drafting. Record the answers in the document or the task notes.

1. **Reader and job.** Who reads this, what do they already know, and what must they be able to do afterward? "New backend contributor runs the test suite" is usable; "developers" is not.
2. **Source of truth.** Which code, schema, configuration, tests, issue or decision record proves each claim? Name the path or command, not a memory.
3. **Version and environment.** Runtime, framework, package and tool versions from the manifest or lockfile. Documentation for the wrong major version is a defect.
4. **Location and conventions.** Existing docs tree, file naming, front matter, navigation, link style, tone and language. Follow the repository before introducing a framework.
5. **Constraints.** Security classification, licensing, supported platforms, localization, accessibility requirements, and what may not be published.
6. **Acceptance criteria.** The reader test, the commands that must work, the links that must resolve, and the reviewer who represents the audience.

## Workflow

1. **State the job in one sentence.** "After reading, a contributor can run the service locally on macOS and Linux and knows how to reset its data."
2. **Choose the document type.** Use the selection table in "Related first-party skills" and the detailed matrix in `references/document-types.md`. One document serves one primary need.
3. **Collect evidence.** Read the code and configuration, run the commands, inspect the schema and tests, and open the cited sources. Capture outputs with versions, not recollections.
4. **Outline by reader tasks, not by source-file order.** Each section should answer a question the reader will ask at that point.
5. **Draft the smallest complete version.** Keep prerequisites, steps, expected result, and recovery close together. Prefer a runnable example over an abstract description.
6. **Verify while drafting.** Execute every command, follow every link, and test every example in the stated environment. Mark anything you could not verify.
7. **Place and connect it.** Put the document where the reader will look, add it to the index or navigation, and update inbound links. Give moved pages a redirect.
8. **Record review state.** Add owner, last-reviewed date, status and the version it describes. Note open gaps instead of inventing content.
9. **Report.** Name what was written, what was executed, what remains unverified, and the reader test used.

## Correctness, security and operations

- **Correctness.** Every factual sentence must be traceable to code, configuration, an executed command or a cited source. Version-dependent statements name the version. Do not describe intended behavior as current behavior.
- **Security.** Never put credentials, tokens, private keys, customer data or internal hostnames in examples. Use placeholders and explain where the real value comes from. If a secret is already published, stop and report it for rotation; removing the text is not enough.
- **Privacy and licensing.** Quote only what you may redistribute. Preserve attribution and license notices when moving content.
- **Performance claims.** Include the measurement method, environment and date, or omit the number. Never turn a single observation into a guarantee.
- **Operations.** A procedure needs prerequisites, a verification step and a recovery or escalation path. A destructive step needs a warning and a safer alternative.
- **Accessibility.** Use real headings in order, meaningful link text, alt text for informative images, header rows in tables, and text that does not rely on color alone.
- **Maintainability.** Keep one canonical explanation per fact and link to it. Avoid duplicating volatile details across pages; they drift independently.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Prose restates code line by line | Replace with intent, constraints and a pointer to the canonical source |
| Commands or examples were never run | Run them, or label them "unverified" and open a gap |
| Secret or personal data in an example | Remove it, replace with a placeholder, report exposure and rotate |
| Screenshots or CLI output are stale | Regenerate or delete; never keep a misleading image as decoration |
| Document has no reader or owner | Assign both, or archive it with a pointer to the replacement |
| Multiple versions mixed in one page | Split by version or state the supported range once, clearly |
| "TODO" or empty sections shipped | Convert to a tracked gap with an owner, or remove the section |
| Links moved and inbound references break | Add redirects, update the index, and run a link check |

If a claim cannot be verified, say so explicitly and report it as a gap. If the task requires a decision that belongs to the user, stop and ask rather than documenting a guess.

## Verification and completion criteria

Run the checks that apply and report the exact commands and results. Never claim a check you did not run.

- Every command block was executed in the stated environment; record exit status.
- Every factual claim maps to evidence or is explicitly marked unverified.
- Local links and anchors resolve; run the repository link checker when one exists.
- A secret scan finds no credentials or private data in the new text.
- The reader test passes: a representative reader completes the task without asking the author.
- The document states audience, version, owner, status and last-reviewed date.
- The index or navigation includes the document, and moved pages redirect.

Completion is measurable: the reader test succeeds, the commands pass, and the remaining gaps are listed with owners.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load a child when the task is narrow and its concern dominates. Do not load all children for one document.

| Child | Select when | If unavailable |
|---|---|---|
| `technical-documentation-research` | The answer depends on external behavior, versions, advisories or comparisons not in the repository | Follow the source rules in `references/quality-checklist.md` and mark unverified claims |
| `technical-documentation-api-documentation` | The deliverable documents a public API, contract, errors, auth or compatibility | Use the API reference row in `references/document-types.md` |
| `technical-documentation-documentation-maintenance` | Existing documents drift, the tree is unstructured, or deprecation and ownership need work | Use the drift procedure in `references/quality-checklist.md` |
| `technical-documentation-runbooks` | The deliverable is an operational procedure with prerequisites, recovery and escalation | Use the runbook row in `references/document-types.md` |
| `technical-documentation-technical-handoff` | The deliverable is end-of-work continuity for the next person | Use the handoff row in `references/document-types.md` |
| `technical-documentation-skill-authoring` | The deliverable is an Agent Skill and its evaluations | Use the authoring checklist in `references/quality-checklist.md` |
| `technical-documentation-documentation-sites` | The deliverable is a docs site: navigation, versioning, i18n, build or deployment | Use the docs-site guidance in the new skill when available |

Cross-family support:

- `project-discovery` — detect stack, versions and conventions before writing setup or compatibility guidance.
- `software-architecture` and `software-architecture-architecture-decisions` — design rationale and decision records.
- `software-engineering` — safe changes, destructive-action approvals and review discipline.

## External recommendations

- `anthropic-docs` — optional document co-authoring guidance. Use only when the host supports external skills and the document is long-form and collaborative; this family remains the fallback and the source of truth for project facts.
- `jsm-engineering` — optional general engineering workflow that includes a documentation step. Use only when the team already standardizes on it; otherwise use this family and its children.

Neither recommendation replaces project discovery, verification or the safety rules above.

## Sources

- Diátaxis documentation framework, https://diataxis.fr/, checked 2026-12.
- Google developer documentation style guide, https://developers.google.com/style, checked 2026-12.
- Microsoft Writing Style Guide, https://learn.microsoft.com/style-guide/, checked 2026-12.
- The Good Docs Project templates, https://thegooddocsproject.dev/, checked 2026-12.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/, checked 2026-12.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html, checked 2026-12.
- CommonMark 0.31.2, https://spec.commonmark.org/0.31.2/, checked 2026-12.

## Reference map

- `references/document-types.md` — load when choosing between a tutorial, how-to, reference, explanation, README, ADR, runbook, API reference or handoff, or when the structure is unclear.
- `references/quality-checklist.md` — load before review or handoff, and when verifying accuracy, security, links or maintenance state.
