# Failure modes

Use this reference when reconciliation fails or a migration behaves differently from the rehearsal. For each symptom, prefer evidence from the raw extract and the ID map over guesses about the target.

## Data loss and truncation

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Counts match but bodies are short | Field or request size limit; truncated at extract or load | Max and median field length per type; hash comparison | Raise limits, re-extract the affected IDs, reload |
| Arrays lost elements | Target cardinality differs; transform dropped items | Per-field element counts | Map to a repeated field or quarantine |
| Rich text loses embeds | Unsupported node type silently dropped | Node-type histogram source vs target | Quarantine unknowns and map in a second pass |
| Only default locale present | Document-level vs field-level locale mismatch | Entry count per locale | Remap and reload locale variants |
| Drafts vanished or published | Status not mapped; import defaults to published | Counts by status before and after | Reapply status, unpublish, reconcile |
| Deleted source items reappear | Delta sync handles updates only | Tombstone or delete log | Delete by ID map, then fix the delta |

## Reference and identity errors

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Empty relations | Referenced entry not loaded yet | Load order and unresolved-ID report | Load in dependency order, then relink |
| Wrong relation points at the right ID in another type | IDs are only unique per type | Composite key `(type, id)` | Use a composite map and relink |
| Duplicate entries after retry | Load was insert-only | Count by natural key | Deduplicate with an audit trail; switch to upsert |
| Cycles the target cannot render | Source allows circular references | Graph check | Break the cycle or use a reference field that resolves lazily |
| Slugs collide | Source allowed duplicates across locales or types | Uniqueness query on target route | Add a stable suffix or path segment; update the redirect map |

## Media

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Broken images after source shutdown | Hotlinked to the old CDN | Scan payloads for the old origin | Download, upload, rewrite, add a fallback |
| Different image content | A derivative was downloaded instead of the original | Dimension and checksum against the source record | Re-fetch originals |
| Blurry or huge files | No transformation policy | Report dimensions and bytes | Regenerate renditions in the target |
| Alt text missing | Field not mapped | Coverage report | Restore from the source sidecar |
| Storage blow-up | Duplicates uploaded under many names | Group by checksum | Deduplicate and remap references |
| Malware or unexpected type | Unvalidated uploads | MIME and scan results | Quarantine, scan, reject |

## URLs and redirects

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Chains of 2+ hops | Rules layered from old to intermediate to new | `curl -w '%{num_redirects}'` | Emit direct old-to-final rules |
| Loop | A rule targets another old URL | Crawl a sample | Remove or invert the cyclic rule |
| Everything goes to home | Catch-all wildcard | Spot-check 20 random URLs | Replace with explicit mappings and reviewed 404/410 |
| Redirects return 302 | Framework or host default | Response headers | Use `301`/`308` for permanent moves |
| Old URL still indexed after months | Redirect not permanent, canonical wrong, or sitemap stale | Canonical, status, sitemap | Fix status and canonicals, update sitemap, add change-of-address if domain changed |
| New site not indexed | `noindex`, auth, or robots block left on | Fetch the page as a crawler | Remove staging blocks |
| Trailing slash duplicates | Rules ignore normalization | Pair of variants | Normalize and redirect one form |

## Security and credentials

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Token in repository or logs | Script printed config or committed `.env` | Secret scan of history and artifacts | Revoke, rotate, purge, re-scan |
| Over-broad token | Admin token used for a read-only step | Scope of each token | Reissue least-privilege tokens per stage |
| Imported HTML executes | CMS renders raw HTML | Render a malicious fixture | Sanitize with an allowlist; strip scripts and handlers |
| Personal data copied unnecessarily | Author or customer records included | Field review of the extract | Redact, restrict access, delete extra copies |
| Target compromised by upload | File executed or served as HTML | Content type and storage config | Store outside the web root, force safe content types |

## Process failures

- **No snapshot:** re-running the extract during transform makes results irreproducible. Fix: freeze a snapshot first.
- **Mixing cleanup with migration:** a mismatch cannot be attributed. Fix: separate cleanup commits.
- **No loss log:** deliberate drops become silent losses. Fix: record every drop with a reason and owner.
- **Untested rollback:** the plan fails when it is needed. Fix: rehearse and time it.
- **Premature decommission:** the source is deleted before the soak. Fix: keep it read-only for the agreed period.

## Reporting a blocked or unverified migration

State: what was attempted, the exact command or query, the observed output, the expected output, what could not be verified and why (missing credential, unreachable source, unknown version), and the smallest safe next step. Never report a migration as complete because a command exited zero.
