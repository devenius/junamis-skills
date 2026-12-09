# Media and redirects

Two migration streams cause most post-launch damage: assets and URLs. Treat both as first-class datasets with their own reconciliation.

## Media migration

### Inventory

For every asset record, capture: source ID, storage URL, filename, MIME type, byte size, checksum if available, width and height, alt text, caption, credit, focal point, locale, created date and the entries that reference it.

Then separate:

- **Local files** served by the CMS.
- **External files** hotlinked from another site or CDN.
- **Derived images** (thumbnails, crops) that should be regenerated, not migrated.
- **Orphans** not referenced by any entry.
- **Duplicates** with the same checksum under different names.

### Transfer

1. Download the original, not the rendered thumbnail. A resized derivative is an irreversible loss.
2. Verify size and checksum against the source record; quarantine mismatches.
3. Deduplicate by checksum, but keep every source ID mapped to the surviving asset.
4. Upload to the target's asset API with the original filename, MIME type and metadata where supported.
5. Record the new asset ID and public URL.
6. Rewrite every reference in entries, rich text, navigation and settings from the old asset ID to the new one. Search the raw payload for old URLs too; embedded HTML often hides them.
7. Preserve alt text, caption, credit and focal point. If the target cannot store a field, write it to a sidecar report rather than discarding it.

### Verify

- Source asset set minus target asset set is empty, except documented drops.
- Checksums match for every migrated original.
- Every entry reference resolves; no `undefined`, empty `src`, or old-origin URL remains.
- Rendered pages request the new origin, and no mixed-content or hotlink fallback is needed.
- Alt-text coverage before and after is reported, not assumed.

### Cautions

- Asset URLs may be cached aggressively. Keep the old origin serving during the soak, or redirect asset paths.
- File extensions lie. Trust the detected MIME type and keep the bytes unchanged.
- Uploaded files are untrusted input: enforce allowed types, scan for malware, and never execute them.
- Rights and consent matter. Record provenance and drop assets you cannot justify.

## Redirects and URL mapping

### Build the map from data

Collect old URLs from the sitemap, server logs, analytics, the CMS route table and a backlink export. For each, determine the target:

- same entry, new slug;
- merged content, consolidated page;
- section moved under a new prefix;
- paginated listing, new page numbering;
- deleted content with no successor (410 or a curated 404);
- asset or download moved to a new origin.

Emit a table of `old_path`, `new_path`, `status`, `reason`, `owner`. Review it; do not let a wildcard silently send everything to the home page.

### Choose the status

| Code | Meaning | Use |
|---|---|---|
| `301` | Moved Permanently | Permanent URL change for pages and assets; clients may change POST to GET |
| `308` | Permanent Redirect | Permanent move where the method and body must be preserved |
| `302`/`307` | Temporary | Short-lived changes only; do not use for a migration |
| `410` | Gone | Content removed on purpose and not coming back |
| `404` | Not Found | Never existed, or a reviewed decision with no successor |

Google recommends server-side permanent redirects (`301`/`308`) for site moves. Avoid chains: point old URLs directly at the final destination. Keep redirects for at least a year, and update internal and high-value external links so the chain can eventually be retired.

### Verify

- Every old URL returns the expected status in **one hop** (`curl -w '%{num_redirects}'`).
- No redirect points to another redirect, a 404, or an unrelated page.
- Canonical tags on the new site are self-referential and use the new URL.
- `hreflang` alternates use the new URLs.
- The new sitemap contains only final URLs; the old sitemap is removed after the move.
- A crawler on a staging host finds no loops, no mixed content and no unexpected `noindex`.

### Cautions

- A `301` is cached by browsers and crawlers. Test path shapes on staging before the production switch.
- Do not redirect every missing page to the home page; that reads as a soft 404.
- Preserve trailing-slash, case and query-string behavior deliberately; a redirect rule that ignores them creates duplicates.
- If the domain changes, use the search provider's change-of-address tooling in addition to redirects.
- Remove staging blocks (`noindex`, auth, robots rules) as part of the cutover, or the migrated site will not be indexed.
