# Cutover and rollback

Cutover is a controlled change of the read path, not the moment the import finishes. Rollback is a plan you have already executed in rehearsal, not a hope.

## Preconditions before scheduling

- Target content is reconciled and the redirect map is tested.
- Media is fully transferred and references rewritten.
- Cache, search index, CDN and webhook consumers are identified with their purge or rebuild procedure.
- Staging blocks (`noindex`, HTTP auth, robots rules) have a removal step.
- DNS TTL was lowered far enough in advance, if DNS changes.
- The source is frozen or a delta sync is defined, with a cutoff timestamp.
- Owners for the window, the decision, and the rollback are named.

## Cutover models

### Big bang in a maintenance window

Best for small sites with a short write freeze and a simple target.

Sequence: announce freeze; final delta or full load; reconcile counts; switch reads; enable redirects; purge caches; submit sitemap; smoke test; unfreeze authoring; monitor.

### Phased by section

Best for large sites where sections are independent. Move one section, keep shared navigation and assets working, and carry the redirect map across phases. Risk: cross-section links and search index entries can point at a half-moved site.

### Dark launch with a read switch

Run the target in parallel and compare. Switch reads when the diff is accepted. Requires a way to keep both copies fed or a clear cutoff. Risk: content divergence between the last sync and the switch.

### Blue/green environments

Promote an environment alias. Ensure the promotion includes entries, assets, settings, redirects and webhook endpoints, not just documents. A green environment that points at the old media origin is not a complete release.

## Delta sync

When authoring cannot stop:

1. Record the cutoff timestamp and the set of processed source IDs.
2. Detect changes by `updated_at` or a source change feed, including deletes.
3. Apply changes in dependency order, with deletes last or tombstoned.
4. Reconcile again after the final delta.
5. Freeze writes only for the short switch window.

A delta that handles creates and updates but not deletes leaves ghost pages.

## Execution checklist

- [ ] Re-run reconciliation immediately before the switch.
- [ ] Capture a target snapshot or backup.
- [ ] Switch reads; keep the old system running and writable enough for rollback.
- [ ] Enable redirects and verify a sample with `curl`.
- [ ] Purge page, object and CDN caches; reindex search.
- [ ] Remove staging blocks; check `robots.txt` and `noindex`.
- [ ] Submit the new sitemap; keep the old one briefly if the provider advises it.
- [ ] Exercise login, authoring, preview, publish and asset upload.
- [ ] Check webhooks and downstream consumers.
- [ ] Watch error rate, latency, 5xx, redirect volume and organic traffic.
- [ ] Announce completion and the next review time.

## Rollback plan

Define before the window:

| Item | Decide now |
|---|---|
| Trigger | Which metric or symptom forces rollback (5xx rate, broken checkout, missing content, redirect loop) |
| Authority | Who may call it, and who must agree |
| Method | DNS/alias switch, restore source read path, feature flag, or restore target backup |
| Data loss | What authored content in the target would be lost; how it is exported first |
| Duration | How long to decide, and how long rollback takes |
| Evidence | What must be true to declare rollback complete |

Rehearse rollback on a copy and time it. A rollback that depends on a database restore you have never run is not a rollback plan.

## After cutover

- Keep the source read-only and the redirects active for at least a year.
- Monitor 404s, redirect chains, search coverage and traffic for weeks, not hours.
- Run a post-migration reconciliation from logs and the ID map.
- Archive the raw extract, ID map, mapping table and reconciliation report.
- Retire source write access and tokens on a named date; rotate or revoke migration credentials.
- Hold a review: what was dropped, what was quarantined, what needs a second pass.

## Common cutover mistakes

- Switching before media references were rewritten.
- Forgetting the search index or CDN, so stale content persists.
- Leaving `noindex` or auth on the new host.
- Redirects enabled after DNS propagation, leaving a window of 404s.
- Rolling back the read path but not the redirects.
- Deleting the source before the soak period ends.
- Treating a green import command as a green migration.
