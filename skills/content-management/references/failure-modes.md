# Failure modes

Load this when diagnosing a content incident or reviewing a content system before launch.

## Symptom to cause

| Symptom | Likely cause | First check |
|---|---|---|
| Unapproved text is public | Visibility filter applied in one consumer only | Enumerate every read path (API, build, RSS, search, sitemap, preview) |
| Old page changes under readers | Publishing edits the live record | Look for in-place updates and missing version history |
| Duplicate entries after import | Identity derived from title, slug or path | Compare source and target IDs; check for name-based matching |
| Dead links after a rename | Slug changed without a redirect | Inspect the URL history and the redirect map |
| Empty slot or renderer crash | Dangling reference to a deleted target | Validate references and the delete policy |
| Field disappears from the API | Schema changed but the delivery layer cached or filtered it | Compare the stored entry, the API query and the rendered page |
| Wrong language shown | Fallback is implicit or per field inconsistently | Print the resolved locale for each field |
| Images 404 after restore | Content restored without media | Check storage roots and asset checksums together |
| Two editors overwrite each other | Last-write-wins without a version check | Inspect the update API and the admin's conflict handling |
| Migration "succeeded" but content is partial | Only record counts were compared | Reconcile per field, per type and per asset |
| Publish job missed | Scheduler failure is silent | Check job history, alerts and pending items |
| Rich text executes script | Stored HTML rendered without sanitization | Inspect the render path, not just the editor toolbar |

## Triage order

1. **Stop the bleed.** Unpublish or disable the leaking path; do not delete the entry.
2. **Preserve evidence.** Snapshot the entry, its versions, the rendered output and the relevant logs.
3. **Find the source of truth.** The authoring store, not the CDN or the search index, is authoritative.
4. **Fix the cause, not the output.** Repair the entry, the template, the query or the pipeline; then republish.
5. **Reconcile.** Compare published state with intended state across every consumer.
6. **Record.** What leaked or was lost, for how long, who was affected, and the preventive test.

## Anti-patterns that cause incidents

- Editing production content directly to "fix" a display bug.
- Deleting a content type or field without checking references and consumers.
- Running a migration without a dry run, a backup of media, and a rollback.
- Sharing a preview URL as if it were private.
- Trusting an editor's WYSIWYG output as safe HTML.
- Treating a successful database restore as a full content restore.
- Assuming a webhook fired because the CMS said "published".

## Reporting blocked work

When the platform, credential or content sample is unavailable, report `blocked`, name exactly what is missing, and propose the smallest safe next step. Never claim that content was published, migrated or verified when the check could not run.
