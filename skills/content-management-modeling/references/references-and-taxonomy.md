# References, embeds and taxonomy

Load this when a model relates entries to each other or classifies them.

## Reference versus embed

| Criterion | Reference | Embed |
|---|---|---|
| Identity | Target has its own ID and maybe URL | Fragment has no independent identity |
| Reuse | Shared by many parents | Used by one parent |
| Lifecycle | Edited and published independently | Changes with the parent |
| Query | Consumers list, filter or count targets | Consumers only read through the parent |
| Permissions | Target may have different access | Inherits parent access |
| Consistency | Always resolves to current target | Frozen snapshot at authoring time |
| Failure | Can dangle | Can go stale or duplicate |

Use a reference for authors, products, categories, related pages, media assets and reusable CTAs. Use an embed for address blocks, SEO metadata, one-off prose sections and layout fragments that must stay as authored.

Mixed cases are common: an embed may contain a reference. Decide which fields are copied and which are resolved, and document it.

## Delete policy

Every reference needs one:

- **Restrict**: refuse to delete a target that is referenced. Safest default; requires an editor to unlink first.
- **Cascade**: delete or unpublish dependents. Powerful and dangerous; require confirmation and an audit record.
- **Set null**: clear the reference and keep the parent. Only valid when the field is optional and the renderer handles absence.
- **Reassign**: move dependents to a replacement target during a merge.

Never leave the policy implicit. A dangling ID that renders as an empty slot is a silent content loss.

## Cardinality and direction

Decide one-to-one, one-to-many or many-to-many, and which side owns the edge. Many-to-many often needs a join entry when the relationship itself has fields (role, order, date). Store the edge once; do not maintain the same relation on both sides unless the platform guarantees consistency.

## Taxonomies

A controlled vocabulary has:

- a stable term ID, separate from its label and slug;
- one preferred label per language and optional alternate or hidden labels;
- an optional hierarchy with broader/narrower relations;
- a scope note explaining when to use it;
- a status (active, merged, deprecated);
- optional mappings to other schemes.

Free tags are not a taxonomy. If a consumer filters or builds navigation from tags, promote them to a vocabulary with aliases and merge rules.

## Term lifecycle

| Event | Required behavior |
|---|---|
| Add | New ID; do not reuse labels silently |
| Rename | Keep ID; update label; keep slug or add a redirect |
| Merge | Re-point documents to the survivor; redirect or retire the loser |
| Split | Create new terms; migrate documents deliberately; keep history |
| Deprecate | Keep ID resolvable; discourage new use; explain replacement |
| Delete | Only when unreferenced, or after an explicit reassignment |

Never encode the hierarchy only in the label (`Travel > Europe > France`). Store parent relations so a rename does not change structure.

## Consistency checks

- Every reference resolves, or the policy explains why not.
- No document is classified by both a merged term and its survivor.
- No term is an ancestor of itself; hierarchy has no cycles.
- Cardinality matches reality: count the maximum observed relations per field.
- Localized labels exist for every active locale, or the fallback is documented.
- Deleted or deprecated terms do not appear in public navigation.
