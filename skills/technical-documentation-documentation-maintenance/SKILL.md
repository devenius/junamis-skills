---
name: technical-documentation-documentation-maintenance
description: "Use when existing documentation has drifted from code, has no owner or review state, has broken navigation, or needs deprecation and archiving. Inventories the docs, verifies claims against code and configuration, records drift evidence, and repairs links, status and ownership without inventing facts or deleting history. Do not use to write a new document from scratch or to change application behavior."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: technical-documentation
  category: foundation
  kind: capability
---

# Documentation maintenance

## Purpose and activation

Keep an existing documentation set true, navigable and owned. Maintenance is evidence work: compare what the docs claim with what the repository does, repair the smallest surface that restores accuracy, and record what remains uncertain instead of filling gaps with plausible prose.

Activate for:

- "The docs are stale", "find everything that no longer matches the code".
- "Reorganize the docs", "the docs tree is a mess", "nobody can find anything".
- "Add deprecation notices", "archive the old guides".
- "Add owners and review dates", "set up a docs review process".
- A link checker, build or audit that reports broken pages, anchors or orphans.

## When not to use

| Situation | Use instead |
|---|---|
| Writing a new guide, README or explanation | `technical-documentation` |
| Verifying an external fact or version | `technical-documentation-research` |
| Writing an API reference | `technical-documentation-api-documentation` (planned) |
| Writing an operational procedure | `technical-documentation-runbooks` (planned) |
| Recording a completed decision | `software-architecture-architecture-decisions` |
| Changing code so it matches the docs | The normal engineering workflow, with tests |

Maintenance may update a sentence to match reality. It does not decide what reality should be.

## Project discovery

Establish before editing:

1. **Inventory.** Every file under the docs root, plus root-level README, CONTRIBUTING and architecture files. Record path, title, owner, status, last reviewed, and whether it is generated.
2. **Build and checks.** The docs build command, link checker, anchor checker, prose linter and any generated index. Run the baseline and save the output.
3. **Code mapping.** Which code, schema, configuration or command each volatile document describes. Note the canonical source for each fact.
4. **Conventions.** Front matter, status vocabulary, naming, navigation, redirect support, and the archive policy. Follow them before proposing changes.
5. **Ownership.** CODEOWNERS, team map or existing owner fields. A document without an owner has no maintenance trigger.
6. **History policy.** Whether decision records are immutable, whether published URLs must survive, and what may be archived versus removed.
7. **Access and safety.** Whether the docs contain secrets, customer data or internal-only material, and who may read the archive.

## Workflow

1. **Baseline the checks.** Run the docs build and link checker before touching content. Record failures so you can distinguish pre-existing breakage from new breakage.
2. **Inventory with metadata.** Produce a table of path, purpose, owner, status, last reviewed, inbound links and generated flag.
3. **Detect drift, one claim at a time.** Compare commands, paths, configuration keys, defaults, version numbers, screenshots and API shapes against the current repository. Record evidence: `path:line`, command and output, or a failing test.
4. **Classify each document.** Accurate; needs a small update; obsolete with a replacement; orphan; duplicate; generated. Classification drives the action, not a rewrite.
5. **Reconcile without new facts.** Use only existing code, specs, decisions and verified sources. When a fact is missing, add a visible gap such as "Known gap: confirm the timeout for queue X" and report it. Never write a fact as settled when it is unknown.
6. **Repair the smallest surface.** Update the stale command, path, link or version. Do not restyle an accurate page. Regenerate derived indexes; never hand-edit them.
7. **Deprecate with a path forward.** Add a banner or status field naming the replacement, the date, the removal condition and the owner. Keep the page until removal is approved.
8. **Fix navigation.** Update indexes, sidebars, breadcrumbs and inbound links. Add redirects for moved pages and check that anchors still resolve.
9. **Assign ownership and review state.** Add owner, status, last-reviewed date and, where the project supports it, a review cadence or trigger such as a release or schema change.
10. **Restructure only with approval.** Propose the target layout, list every move, and wait. Archive by default; never delete without explicit approval and a recovery path.
11. **Report the ledger.** Every drift item, its evidence, its fix or its open gap, plus checks run before and after.

## Correctness, security and operations

- **Correctness.** A maintenance edit must be traceable to a current source. Preserve decision history; correct an error without rewriting what was decided at the time. Keep version-specific statements scoped.
- **No new facts.** Reorganizing prose may not introduce a claim. If a paragraph needs a fact that is not in the repository, record a gap, not a guess.
- **No silent promotion.** Never change a draft or needs-review status to approved, and never resolve a review flag on someone else's behalf. Only the owner or an approved decision does that.
- **Security.** Docs often leak secrets. Do not reproduce a found secret in a report or ticket. Report privately, remove it from the current tree, and treat history cleanup and rotation as separate approved actions.
- **Generated content.** Indexes, tables of contents, API references and checksums are derived. Regenerate them; never patch them by hand.
- **Operations.** A docs check belongs in CI so drift is caught at change time. Large moves happen in one change with all links and redirects updated, not in a long-lived branch.
- **Accessibility and navigation.** Keep heading order, descriptive link text and table headers intact during moves. A reorganization that breaks deep links or screen-reader navigation is a regression.
- **Performance.** A docs build that becomes slow or a page that becomes enormous reduces maintenance. Split by reader task, not by arbitrary size.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Deleting stale pages to "clean up" | Restore from version control, archive with a replacement pointer instead |
| Mass move without redirects | Add redirects, update inbound links, and re-run the link checker |
| Inventing content to fill a gap | Replace with an explicit question and an owner; mark unverified |
| Promoting a draft or clearing a review flag | Revert the status; escalate to the owner |
| Hand-editing a generated index | Regenerate from source and verify byte stability |
| Copying the same fact into five pages | Pick one canonical page and link to it from the others |
| Updating prose but not screenshots or sample output | Regenerate or remove the misleading artifact |
| Renaming a heading and breaking anchors | Add an explicit anchor or redirect; check inbound links |
| Archiving without an owner | Assign an owner before the page leaves active navigation |
| Reporting "docs fixed" without a baseline | Record before-and-after check output and the drift ledger |

If the drift is caused by a code change that may be wrong, do not rewrite the docs to match. Report the conflict and let the code owner decide.

## Verification and completion criteria

- The baseline and final docs build and link checks were run; results are recorded, including pre-existing failures.
- Zero new broken links or anchors; every moved page has a redirect or an updated inbound link.
- The drift ledger is complete: each item is fixed, archived, or recorded as an open gap with an owner.
- No new unsourced sentence was introduced; review the diff for claims.
- Every touched page has owner, status and last-reviewed date, using the project's vocabulary.
- Generated files were regenerated, not edited, and are stable on a second run.
- Status changes were approved by the owner; no draft was promoted silently.
- A navigation sample works: a reader can reach the page from the docs index in two clicks or fewer.
- Archived pages remain retrievable and point to their replacement.

Completion is a closed ledger plus clean checks, not a prettier tree.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `technical-documentation` — load when a gap needs a genuinely new document rather than an edit.
- `technical-documentation-research` — load when a drift item can only be resolved by an external, version-matched source.
- `software-architecture-architecture-decisions` — load when decisions are missing or need superseding rather than editing.
- `git` (planned) — load for history recovery, renames, redirects and safe moves.
- `software-engineering` — load for review discipline and approval of destructive or bulk actions.

## External recommendations

- `driftlock` — optional documentation drift tracking. Use only when the team already adopts it and the host supports external skills; otherwise use the ledger and checks in `references/drift-audit.md`, which remain the fallback.

## Sources

- Diátaxis, https://diataxis.fr/, checked 2026-12, for doc-type separation during reorganization.
- Write the Docs, docs as code, https://www.writethedocs.org/guide/docs-as-code/, checked 2026-12.
- Google developer documentation style guide, https://developers.google.com/style, checked 2026-12.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/, checked 2026-12, for deprecation and change communication.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html, checked 2026-12.
- CommonMark 0.31.2, https://spec.commonmark.org/0.31.2/, checked 2026-12, for anchor and link behavior.

## Reference map

- `references/drift-audit.md` — load when planning or executing the drift inventory, evidence ledger and before/after checks.
- `references/lifecycle.md` — load when adding status, deprecation notices, ownership, redirects, archiving or a target docs layout.
