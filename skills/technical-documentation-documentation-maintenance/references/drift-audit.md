# Drift audit

## When to load this reference

Load when planning a documentation audit, building the drift ledger, or proving that a maintenance change did not introduce new breakage.

## Audit setup

1. Choose the scope: a directory, a doc type, a release's affected pages, or the whole tree. Whole-tree audits on a large repository should be split by area.
2. Record the baseline:

```bash
git status --short
<docs-build-command>
<link-check-command>
<anchor-check-command>
```

3. Save the output to a file you can diff later. Pre-existing failures are not yours to hide or to blame on the change.
4. Identify the canonical source for each volatile area: code path, schema, configuration, CLI help, release notes.

## Drift ledger

Use one row per claim or page. This is the audit artifact; it can live in the task record or a temporary file.

| # | Page | Claim or element | Evidence | Status | Action |
|---|---|---|---|---|---|
| 1 | `docs/setup.md` | `make serve` starts the app | `Makefile` has no `serve` target; `pnpm dev` exists | drifted | replace command |
| 2 | `docs/api/users.md` | `age` is required | schema `src/api/user.ts:18` marks it optional | drifted | update + note compatibility |
| 3 | `docs/ops/backup.md` | "run nightly" | no scheduler config found | unverified | gap: ask platform owner |
| 4 | `docs/old/oauth.md` | describes removed flow | replaced by `docs/auth/oauth.md` | obsolete | deprecate + redirect |
| 5 | `docs/README.md` | index links to deleted page | link check 404 | broken | fix index |

Status vocabulary: `accurate`, `drifted`, `obsolete`, `orphan`, `duplicate`, `generated`, `unverified`. Keep it small and use it consistently.

## Detection techniques

- **Command drift.** Extract every fenced command and script path; check that the target exists and help output matches.
- **Configuration drift.** Compare documented keys and defaults with the schema, sample config and loader code.
- **Version drift.** Compare stated versions with the manifest, lockfile and release tags.
- **Interface drift.** Compare documented parameters, responses and errors with the schema or generated client.
- **Visual drift.** Compare screenshots and sample output with the current interface; prefer replacing them with text or a reproducible snippet.
- **Link drift.** Run the link checker, including anchors; search for old paths in the repository.
- **Ownership drift.** Find pages with no owner, no status, or a last-reviewed date older than the review cadence.
- **Orphan drift.** Find pages with no inbound link from the index or navigation.
- **Duplicate drift.** Find the same fact stated in multiple places; choose one canonical home.
- **Historical drift.** Find changelogs and decisions that were edited to look consistent with today; restore their historical scope.

## No-new-facts review

After drafting edits, read the diff and ask of every changed sentence: where is this fact in the repository or a cited source? If the answer is "nowhere", it is a gap, not a fix.

Allowed without a new source:

- Removing a claim that no longer applies.
- Replacing a stale value with the current value from code or configuration.
- Linking to the canonical source instead of restating it.
- Adding a visible gap, question or owner.
- Regenerating a derived file.

Not allowed:

- Explaining why a change was made when no decision record exists.
- Filling a missing default with a plausible number.
- Describing planned work as shipped.
- Promoting a draft to approved.

## Before and after

Report the same checks at both points:

```text
Baseline: <command> → <n> broken links, <m> build warnings, captured <date>
After:    <command> → <n> broken links, <m> build warnings, captured <date>
Delta:    <fixed>, <new>, <unchanged>
```

A new failure is a regression even if the total count fell. Name it.

## Scoping a large audit

- Start with pages changed by the last release; they drift first.
- Then pages with the oldest last-reviewed date.
- Then pages with no owner.
- Stop at the agreed scope and record the rest as a backlog with counts, not vague promises.

## Sources

- Write the Docs, docs as code, https://www.writethedocs.org/guide/docs-as-code/, checked 2026-12.
- Diátaxis, https://diataxis.fr/, checked 2026-12.
- CommonMark 0.31.2, https://spec.commonmark.org/0.31.2/, checked 2026-12.
