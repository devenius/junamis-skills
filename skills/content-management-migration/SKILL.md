---
name: content-management-migration
description: "Plan and execute a content migration between CMS or content platforms without losing entries, relationships, media or URLs: scope and inventory, schema mapping, export/transform/load pipelines, media transfer, redirect maps, cutover and rollback. Use when replatforming a CMS, consolidating sites, changing a content model, or moving from files or a legacy database into a structured content system."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: content-management
  category: full-stack
  kind: capability
---

# Content management migration

A content migration is a lossy transformation, not a copy. Entries change shape, references are re-identified, rich text becomes a different dialect, assets move to another origin, and every public URL is a promise to a reader and a crawler. The migration succeeds when the target serves the same meaning with working links, a countable reconciliation, and a rehearsal that proves you can go back.

This skill covers moving content between systems or models. It does not cover the target model itself, editorial process or locale strategy; those have sibling skills.

## Purpose and activation

Outcome: content, relationships, media and URLs survive a move between platforms or schemas, with evidence that nothing was silently dropped and a tested way to roll back.

Activate when:

- A site or app is replatformed (for example WordPress to a headless CMS, or one headless CMS to another).
- Two or more content systems are consolidated, split or merged after an acquisition.
- A content model is restructured in place: fields split, blocks introduced, references replace embedded copies.
- File-based or legacy-database content is imported into a structured content system.
- A CMS major upgrade changes storage, IDs, rich-text format or media handling.
- A migration is in progress and counts, links, images or locales do not reconcile.

Deactivate once the work is purely scheme design (`content-management-modeling`), workflow (`content-management-editorial-workflow`) or locale policy (`content-management-localization`); load that sibling directly.

## When not to use

- **Designing the target content model from scratch.** Use `content-management-modeling`; this skill consumes a target model.
- **Draft/review/publish roles, scheduling or audit design.** Use `content-management-editorial-workflow`.
- **Locale fallback, translation workflow or localized URL policy.** Use `content-management-localization`; this skill executes the chosen policy.
- **Platform-specific export commands, hooks, auth or CLI.** Use the matching platform skill (`wordpress`, `wordpress-operations`, `shopify`, `payload` (planned), `strapi` (planned)) and keep only the migration method here.
- **Database schema changes, transactions or query tuning.** Use `database-*`; this skill treats the content store as a source and target.
- **DNS, TLS, hosting or deployment mechanics.** Use `devops-*`; this skill defines the cutover sequence they execute.
- **An SEO audit with no content move.** Use `search` or `technical-documentation-research`; here redirects are part of a migration.
- **Recovering a live production incident.** Use `reliability-incident-response` and `reliability-rollback` first, then return.

## Project discovery

Record what you observe. Never assume the source can export everything, that IDs are stable, or that the target accepts the same rich text.

| Area | Evidence to collect |
|---|---|
| Systems | Source and target product, version, hosting model (hosted or self-hosted), API and CLI versions. |
| Access | Read token on the source, write token on the target, least privilege, expiry, and who owns each. |
| Inventory | Entry, asset, locale, user, tag and redirect counts by type; drafts and archived items; orphan records. |
| Schema | Source content types, fields, components, blocks, references, taxonomies and validation rules; target equivalents. |
| Identity | ID strategy on both sides; slugs; whether references are by ID, path or embedded copy. |
| Media | Asset count, total bytes, file types, dimensions, alt text, focal points, duplicates, external and hotlinked URLs. |
| URLs | Current routes, canonical tags, sitemap entries, inbound links, and which URLs must survive. |
| Locales | Locale set, default locale, field-level versus document-level localization, fallback chain. |
| Workflow | Draft/published state, versions, scheduled releases, roles, and who is mid-edit during cutover. |
| Consumers | Storefront, apps, search index, feeds, webhooks, analytics and partner integrations that read the content. |
| Constraints | Maintenance window, traffic profile, legal retention, privacy rules, budget and acceptance date. |
| Acceptance | Observable checks: counts reconcile, links resolve, sample pages match, redirects return the right status. |

Version note: export formats, CLI flags and rich-text schemas change between releases. Read the installed version's documentation before writing an extraction query.

## Workflow

1. **State the outcome and freeze scope.** Name what moves, what is archived, what is deliberately dropped and who approves. "All 12,400 published articles, 3,800 assets and 9,100 URLs, with drafts archived read-only" is a scope; "migrate the site" is not.
2. **Inventory before extracting.** Count every object type on the source and store the query that produced each count. This snapshot is the denominator for every later reconciliation.
3. **Map the schema explicitly.** Build a field-by-field table: source path, target path, transform, required or optional, loss notes. Decide references versus embedded copies, block mapping, and what happens to fields with no target.
4. **Choose the migration strategy.** Lift-and-shift when the model barely changes; re-model when the target is structurally different; phased when sections, brands or locales can move independently. Record the reason.
5. **Build extract, transform, load as separate, re-runnable stages.** Persist the raw extract. Make the transform pure and testable. Make the load idempotent by natural key so a retry updates instead of duplicating.
6. **Migrate media as its own tracked stream.** Download originals, verify checksum and size, deduplicate, upload, and rewrite every reference to the new asset ID. Preserve alt text and metadata; never hotlink the old CDN as the final state.
7. **Derive the URL map from real data.** Join old routes to new entries by ID, slug or explicit rule. Handle changed slugs, merged pages, deleted pages and pagination. Emit a machine-readable mapping.
8. **Validate against the source, not against hope.** Reconcile counts, checksums and referential integrity; render a sample of pages from both systems and diff the meaningful output.
9. **Rehearse cutover and rollback on a copy.** Time the load, the delta sync, the redirect switch and the cache purge. Write the rollback trigger, owner and maximum tolerable data loss.
10. **Cut over in a controlled window.** Freeze authoring or run a delta sync, switch reads, enable redirects, purge caches, submit the sitemap and watch errors and traffic.
11. **Close out.** Keep redirects for at least a year, retire write access to the source on a named date, archive the raw extract, and record what was dropped and why.

### Strategy selection

| Situation | Strategy | Consequence |
|---|---|---|
| Same model, new host or product | Lift-and-shift with ID remap | Fast, but inherited model debt moves too |
| Different model, blocks or references | Re-model with a transform layer | More design work; needs field-level mapping and loss log |
| Large site, brands or locales | Phased by section | Lower blast radius; redirects and shared media span phases |
| Editorial team cannot pause | Dual-write or delta sync | More engineering; requires a change-tracking source |
| Regulatory retention | Archive source read-only | Do not delete the extract or the old system early |

### Cutover models

| Model | Use when | Risk |
|---|---|---|
| Big bang in a maintenance window | Small site, short freeze, easy rollback | One bad load affects everything |
| Phased by section | Independent sections, large traffic | Inconsistent navigation and cross-section links |
| Dark launch, then switch reads | You can run both systems | Content divergence between write-off and switch |
| Blue/green environments | Target supports environment aliases | Promotion must include media and redirects, not just entries |

## Correctness, security and operations

- **IDs are the spine.** Choose one stable identity per entry and asset, store the old-to-new map as an artifact, and make every relation resolve through it. Losing the map makes rollback and incremental fixes impossible.
- **Idempotency is mandatory.** A load keyed by natural key or migration ID must be safe to run twice. Record processed IDs so a retry resumes rather than replays.
- **Transform is not load.** Keep parsing, normalization and mapping separate from writes so the transform can be tested against fixtures and the load can be retried without re-extracting.
- **Rich text is a dialect.** HTML, Markdown, Portable Text, ProseMirror and Gutenberg blocks are not interchangeable. Map node types explicitly, keep unknown nodes in a quarantine field, and never strip embeds silently.
- **Reconcile three ways.** Counts per type, checksums or hashes for media, and referential integrity for every relation. A count match alone hides truncated fields and broken links.
- **Treat source content as untrusted.** Imported HTML can carry scripts, tracking pixels and embedded credentials. Sanitize on render or import according to an explicit allowlist, and scan uploaded files.
- **Secrets and personal data cross the boundary.** Use scoped tokens, never paste them into migration scripts committed to the repository, and decide whether author emails or customer data should be migrated at all. Redact what the target does not need.
- **Media has duplicates and rights.** Deduplicate by checksum, keep the original format, and record license or consent. A migration is a good moment to drop assets with no provenance.
- **Redirects are permanent until they are not.** `301` and `308` are cached by clients and crawlers; a wrong target is expensive to retract. Test on a staging host with the production path shapes.
- **Keep the source readable during the soak.** Rollback is only credible if the old system still answers and its content has not diverged beyond the agreed loss window.
- **Version-dependent:** export flags, rich-text schemas, redirect handling in the host, and media transforms differ by product and release. Cite the version you checked.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Silent field truncation | Counts match, but long bodies or arrays are cut | Compare per-field length and hash; raise limits; re-run affected IDs |
| Broken references | Entries import with empty relations | Resolve in dependency order; import referenced items first; report unresolved IDs |
| Duplicate entries | Retry created a second copy | Load by natural key with an upsert; deduplicate and merge with an audit trail |
| Media hotlinked to the old site | Images break when the source is retired | Download, verify and upload; rewrite every URL; keep a fallback map |
| Redirect chain or loop | Crawlers see 2–5 hops or a loop | Emit direct old-to-final mappings; test with a crawler and assert one hop |
| Wrong redirect status | Temporary redirects never consolidate ranking | Use `301` for permanent moves, `308` when method preservation matters |
| Lost locale variants | Only the default locale appears | Verify locale counts per document; map field-level versus document-level correctly |
| Drafts published by accident | Unreviewed content appears live | Preserve status explicitly; default imports to draft; reconcile published counts |
| Source changes during migration | Content diverges after the snapshot | Freeze writes or run a delta sync keyed by updated timestamp; record the cutoff |
| Rollback fails in rehearsal | Old system cannot serve after cutover | Test rollback first; keep DNS, database and media intact; define the trigger |
| Token over-scoped or leaked | Migration credential can delete or read more than needed | Rotate, scope to the minimum, store outside the repository |

Recovery principle: stop writes, keep both systems intact, reconcile from the raw extract and the ID map, then re-run the idempotent load. Never repair the target by hand without recording the change.

## Verification and completion criteria

Use a non-production target and the project's own tooling. Record passed, failed or not run for each check.

```bash
# Shape of the extract (adapt to the source CLI or API)
# e.g. wp export --dir=/tmp/extract        (WordPress/WP-CLI)
#      strapi export --no-encrypt          (Strapi)
#      contentful space export --config export.json

# Redirect check: status and hop count for a sample of old URLs
curl -sS -o /dev/null -w '%{http_code} %{num_redirects} %{url_effective}\n' https://old.example/item/123

# Media integrity after transfer
sha256sum source-assets/* | sort > old.sha
sha256sum target-assets/* | sort > new.sha
```

Measure and record:

1. **Count reconciliation:** per type, source snapshot equals migrated plus explicitly dropped plus quarantined; no unexplained remainder.
2. **Field fidelity:** a sample across short, long, embedded, and localized fields matches after an agreed normalization.
3. **Referential integrity:** zero dangling relations; every asset reference resolves to an uploaded asset.
4. **Media:** every migrated asset has a checksum match; duplicates are intentional; alt text is preserved or explicitly listed as missing.
5. **URLs:** every URL in the map returns the expected permanent status in one hop; a random sample of 404/410 decisions is reviewed.
6. **Rendering:** a sample of pages from the target matches the source's meaning, with a reviewed diff for formatting changes.
7. **Idempotency:** run the load twice; counts and checksums are unchanged.
8. **Rollback:** restore the old system in the rehearsal and confirm it serves and accepts writes.
9. **Security:** no secret in the extract or logs; imported HTML is sanitized; uploaded files are scanned.

Complete when the target is reconciled, the URL map is tested, the sample renders, the load is idempotent, rollback was rehearsed, and the loss log lists every deliberate drop with an owner. Do not claim a migration is done because the import command exited zero.

## Related first-party skills

- `content-management` and `content-management-modeling` — target model, field types and reference strategy; load before mapping.
- `content-management-editorial-workflow` — drafts, roles and approvals that must survive or be redesigned.
- `content-management-localization` — locale fallback and translation workflow the migration must preserve.
- `content-management` family siblings are advisory; load only the one nearest the current decision.
- `database-modeling`, `database-transactions` — bulk writes, constraints and resumable loads.
- `security-secrets`, `security-web-security` — scoped tokens, sanitization and file upload safety.
- `devops-deployment`, `reliability-rollback` — cutover execution, DNS/TLS and rollback mechanics.
- `testing-integration` and `observability` for reconciliation checks and post-cutover monitoring.
- `php`, `wordpress`, `wordpress-operations` when the source or target is WordPress; keep platform commands there.

## External recommendations

None. No external migration skill is required to apply this method, and export/import tooling is product-specific. Use the official documentation for the detected source and target platforms, pin the CLI or API version, and record the exact command. External tools are dependencies to review, not bundled instructions.

## Sources

Checked 2026-12-09 unless a publication date is shown.

- IETF, *RFC 9110: HTTP Semantics*, June 2022: https://www.rfc-editor.org/rfc/rfc9110.html
- MDN, *Redirections in HTTP* (last modified 2026-08-27): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections
- Google Search Central, *How to move a site* (accessed 2026-12-09): https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes
- WP-CLI, *wp export* (last modified 2026-12-09): https://developer.wordpress.org/cli/commands/export/
- Contentful, *Import and export content with the Contentful CLI* (accessed 2026-12-09): https://www.contentful.com/developers/docs/tutorials/general/import-and-export
- Strapi, *Command Line Interface* (accessed 2026-12-09): https://docs.strapi.io/dev-docs/cli
- Payload CMS, *Migrations* (accessed 2026-12-09): https://payloadcms.com/docs/database/migrations

The dated register, platform-specific notes and what each source supports is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Migration playbook](references/migration-playbook.md) | Scoping, inventory, schema mapping and building the extract/transform/load pipeline. |
| [Media and redirects](references/media-and-redirects.md) | Moving assets, deduplicating, rewriting references and building the URL map. |
| [Cutover and rollback](references/cutover-and-rollback.md) | Choosing a cutover model, rehearsing, executing the switch and defining rollback. |
| [Failure modes](references/failure-modes.md) | Diagnosing count mismatches, broken relations, duplicate imports or redirect errors. |
| [Sources](references/sources.md) | Checking which document supports a claim or recording version evidence. |
