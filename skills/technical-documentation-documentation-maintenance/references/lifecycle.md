# Documentation lifecycle

## When to load this reference

Load when adding status, deprecation, ownership, redirects, archiving or a target docs layout, or when deciding whether a page may be removed.

## Status vocabulary

Use the project's existing values. When none exist, this set is sufficient:

| Status | Meaning | Allowed transitions |
|---|---|---|
| `draft` | Not reviewed; may be incomplete | `active`, `archived` |
| `active` | Current and maintained | `deprecated`, `archived` |
| `deprecated` | Still reachable, but a replacement exists | `archived` |
| `archived` | Historical; not maintained; kept for retrieval | None |
| `needs_review` | Flagged by an owner or check | `active`, `deprecated`, `archived` |

Rules:

- Only the owner or an approved decision changes `draft` to `active` or clears `needs_review`.
- Maintenance never promotes a draft.
- Status lives in front matter or a single visible banner, not in both with different values.

## Ownership metadata

Minimum fields for a maintained page:

```yaml
owner: <person or maintained team>
status: active
last_reviewed: 2026-12-07
review_trigger: release | schema-change | quarterly
```

- An owner is a person or a team that actually responds, not a dead alias.
- `review_trigger` is more useful than a cadence for pages tied to releases or schemas.
- A page without an owner is a candidate for adoption or archiving, not indefinite orphanhood.

## Deprecation notice

Place the notice at the top of the page, before the content.

```markdown
> **Deprecated:** This guide describes the legacy queue API.
> Use the Queue API v2 page at `../queue/v2.md` instead.
> Removal after 2027-06-30, or earlier if no traffic is recorded.
> Owner: Platform team.
```

Requirements:

- Name the replacement with a working link.
- State the date or condition for removal.
- Name the owner.
- Keep the old page reachable until removal is approved.
- Do not rewrite the historical content to match the new system.

## Redirects and moves

- Prefer stable URLs. If a URL must change, add a redirect at the web server, static host or docs framework layer.
- Update inbound links in the repository, README, package metadata, error messages and code comments.
- Check anchors as well as pages; a moved heading breaks deep links.
- Move related pages in one change so navigation does not point at a half-migrated tree.
- Record the mapping `old → new` in the change description.

## Archive policy

- Archive instead of delete. Use a dated or versioned folder, or the project's existing archive convention.
- Keep a pointer from the archive index to the replacement.
- Preserve the page's original date, author and status for historical accuracy.
- Deleting requires explicit approval, a retention reason, and a recovery path such as version control or a backup.
- Never delete the only record of a decision; decision records are history.

## Target layout

Adopt only when the project has no convention, and only after the user approves moves. A conventional split:

```text
docs/
  README.md            # index and reading paths
  _standards.md        # layout, status, ownership, style
  tutorials/           # learning by doing
  how-to/              # task procedures
  reference/           # lookup material
  explanation/         # design, context, tradeoffs
  decisions/           # ADRs, immutable
  runbooks/            # operations and recovery
  research/            # dated research notes
  archive/             # dated, read-only history
```

Adapt names to the project. The value is the separation of reader needs, not the folder names.

## Navigation and indexes

- One index per area, generated or maintained, linked from the top-level README.
- Every active page is reachable in two clicks from the index.
- Indexes list purpose and owner, not only titles.
- Generated indexes are rebuilt and checked for byte stability on a second run.
- Orphan reports are part of the regular audit, not a one-off cleanup.

## Review cadence

Choose triggers that match volatility:

- Release-triggered: setup, upgrade, compatibility, changelog.
- Schema-triggered: API reference, data model, configuration.
- Incident-triggered: runbooks and troubleshooting.
- Calendar: onboarding, architecture overview, contribution guide.

A cadence without an owner and a check is decoration.

## Sources

- Diátaxis, https://diataxis.fr/, checked 2026-12.
- Write the Docs, docs as code, https://www.writethedocs.org/guide/docs-as-code/, checked 2026-12.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/, checked 2026-12.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html, checked 2026-12.
