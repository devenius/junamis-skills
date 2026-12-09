---
name: content-management-modeling
description: "Use when designing or changing the shape of content: documents and collections, reusable components and blocks, references versus embedded objects, taxonomy and controlled vocabularies, schema evolution, and stable identifiers. Covers field contracts, relation delete policies, versioning a schema without losing content, and keeping IDs opaque and durable across environments and migrations. Technology-agnostic; applies to headless CMSes, static content collections and database-backed content stores."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: content-management
  category: full-stack
  kind: capability
---

# Content management modeling

## Purpose and activation

Outcome: a content model that expresses editorial intent once, validates it at the boundary, and can change without silently corrupting or orphaning existing content.

Activate when:

- Defining or reviewing content types, collections, fields, components or block libraries.
- Deciding whether a value should be a reference, an embedded object, a plain field or a taxonomy term.
- Adding, renaming, splitting, merging or removing a field or type on a live content set.
- Choosing identifiers for entries, assets and taxonomy terms, or reconciling IDs across environments and imports.
- Modeling reusable page sections, nested rich text or ordered lists of heterogeneous blocks.
- A migration, localization rollout or new delivery channel forces a schema change.

## When not to use

- **The problem spans workflow, localization or migration and is not yet narrowed.** Start with `content-management`.
- **Draft, review, roles, scheduling or preview process.** Use `content-management-editorial-workflow`; this skill defines what a version contains, not who approves it.
- **Locale fallback and translation workflow.** Use `content-management-localization`; this skill decides where localization lives in the model.
- **Moving existing content between systems.** Use `content-management-migration`; this skill defines the target schema and the compatibility rules.
- **Database engine schema, indexes, constraints or query plans.** Use `database-modeling` and `database-performance`; this skill states the content contract the store must uphold.
- **Astro collection configuration and typed queries.** Use `astro-content`; this skill supplies the model.
- **Component design or accessibility of the rendered block.** Use `frontend-components` and `frontend-accessibility`.
- **API resource design, pagination or error shapes.** Use `api-design-rest` or `api-design-graphql`.
- **Authorization for who may edit a type.** Use `authentication-authorization`.

## Project discovery

Establish these before proposing a model. Record unknown values rather than guessing.

| Area | Evidence to collect |
|---|---|
| Platform and version | CMS or content layer, edition, version, hosting model, and how its schema is defined (code, admin UI, database). |
| Existing model | Types, collections, globals, components, blocks, field names, required flags, defaults and validation rules. |
| Relations | Every reference or relation, its cardinality, direction, and what happens on target delete today. |
| Identity | ID strategy per type and asset; whether IDs are preserved across environments; current slugs and redirects. |
| Taxonomy | Vocabularies, hierarchy, free-text tags, aliases, and which consumers filter on them. |
| Localization | Whether fields or documents are localized and how that interacts with identity. |
| Consumers | API, static build, app, search, feed; which fields each one reads and which it cannot tolerate losing. |
| Content volume | Entry counts per type, largest rich-text fields, media count, and growth rate. |
| Change history | Prior migrations, deprecated fields still populated, and known duplicate or broken entries. |
| Acceptance | The check: schema validation passes, old entries still render, counts reconcile, redirects resolve. |

If the current schema and its consumers are unknown, do not remove or rename anything. Read the delivery queries first.

## Workflow

1. **State the editorial outcome.** What must an editor be able to express, and what must a consumer receive? Write one example entry and one rendered output.
2. **Inventory the current model and consumers.** Complete the table above. Note every field that is read, written or merely displayed.
3. **Choose the unit of identity.** Decide what a document is: the thing that has a URL, a lifecycle and a version. Group by shared shape into collections; do not group by folder or navigation.
4. **Model the fields.** For each field define type, requiredness, allowed values, default, validation and whether it is localized. Prefer enums and constraints over free text where consumers branch on the value.
5. **Decide reference versus embed.** Use the decision table below. Record the delete policy for every reference.
6. **Design components and blocks.** Give each reusable fragment a narrow contract and a stable name. Model heterogeneous sections as an ordered list of typed blocks, not one giant optional-field object.
7. **Design the taxonomy.** Separate controlled vocabularies from free tags. Define hierarchy, aliases, merge rules and whether terms are global or scoped.
8. **Assign identifiers.** Use opaque IDs for identity and a separate human-readable slug for URLs. Plan for slug history, not slug stability by wishful thinking.
9. **Plan schema evolution.** Version the schema, keep read compatibility, backfill in a dry run, and define rollback before touching production content.
10. **Validate the model against real content.** Run the schema over a sample or a full export; classify every failure as bad content, bad schema or legitimately optional.
11. **Verify with a consumer.** Render or query the example entry through a real read path and compare with the intended output.

### Reference versus embed

| Use a reference when | Use an embed when |
|---|---|
| The target has its own identity, URL or lifecycle | The fragment exists only inside its parent |
| The target is reused across many documents | The fragment is authored for one parent |
| The target is edited independently | The fragment changes with the parent version |
| Consumers need to query or list the target | Consumers always read it through the parent |
| Access control differs between target and parent | It inherits the parent's permissions |
| You need a stable relationship for links or counts | You need a self-contained snapshot |

A reference stores an ID and resolves at read time; an embed stores a copy. A reference can dangle; an embed can go stale. Choose deliberately and write the policy down.

### Components and blocks

- A **component** is a named structured fragment with a fixed field set (for example an address or a CTA).
- A **block** is one member of an ordered, heterogeneous list (hero, prose, quote, embed, gallery). The list order is content.
- Keep blocks small and typed. A block with twenty optional fields is a form disguised as a model.
- Give every block a discriminator and a schema per variant.
- Decide whether blocks may nest and cap the depth; unbounded nesting is hard to render, validate and migrate.
- Store block IDs if editors can reorder, comment on or localize individual blocks.

### Taxonomy

- **Controlled vocabulary**: curated terms with stable IDs, labels, hierarchy and aliases.
- **Free tags**: useful for exploration, unreliable for navigation or contracts. Normalize and promote them when a consumer depends on them.
- Keep one term identity across languages; translate labels, not term IDs.
- Define merge and deprecation: what happens to documents tagged with a merged term, and whether old URLs redirect.
- Decide whether terms are global or scoped to a collection, and whether multiple schemes may classify the same document.

## Correctness, security and operations

**Correctness.** Every field has one meaning and one owner. Requiredness reflects a real invariant, not a hope. Defaults are explicit and versioned; a changed default silently reinterprets old entries. References validate on write and on read, and the delete policy is one of restrict, cascade or set-null, never an accidental orphan. Ordering is explicit. Schema changes are backward compatible for at least one deploy window, because old and new code run at the same time.

**Security.** Content is untrusted at the boundary: rich-text blocks may carry scripts, embeds may point anywhere, and media may be hostile. Constrain allowed block types and URL schemes, sanitize on render, and do not let an editor's role substitute for validation. Taxonomy and reference fields can leak private titles or existence; a public API should resolve only what the caller may see. IDs that appear in URLs should not be guessable where content is private. Uploaded assets need type and size checks and rights metadata.

**Operations and performance.** Model for the read paths you have: deeply nested references cause N+1 queries, and huge rich-text documents slow both editing and delivery. Measure the largest entries and the most frequent query. Keep schema definitions in version control and review them like code. Back up content and media together. Version-dependent: field types, relation APIs, block support and localization semantics differ by platform and release; confirm against the detected version's documentation before asserting behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| God type | One page type with dozens of optional fields | Split by shape and lifecycle; move shared parts into components |
| Wrong relation kind | Editing a shared item changes many pages, or copies drift | Re-evaluate reference versus embed; migrate with a mapping |
| Dangling reference | Empty slot, crash or silent omission | Validate references; choose restrict/cascade/set-null; report targets |
| Slug as identity | Duplicate entries or dead links after rename | Keep the opaque ID; add slug history and redirects |
| Required field added to live content | Publish or build fails for old entries | Add optional, backfill, then make required in a later release |
| Field renamed in place | Old code and old entries disagree | Add the new field, dual-write/read, migrate, then remove the old one |
| Enum value removed | Existing content becomes invalid | Keep the value as deprecated until content is migrated |
| Default changed | Old entries silently change meaning | Version the default or store the value explicitly |
| Unbounded nesting | Renderer and validator struggle; editors get lost | Cap depth and flatten where possible |
| Taxonomy sprawl | Synonyms, empty terms, inconsistent filters | Aliases, merge tool, curated vocabulary |
| Localized field in a global model | Wrong language or duplicated documents | Move localization to the documented level; test fallback |
| ID regenerated on import | Relations and external links break | Preserve source IDs or maintain an explicit crosswalk |

Recovery principle: never delete a field or type until its consumers and populated content are known. Deprecate, dual-read, backfill, verify, then remove.

## Verification and completion criteria

Use the project's own schema validation and a non-production copy. Record pass, fail or not run:

1. **Schema validation:** a valid sample passes; an invalid sample fails with a field-level message for every violated rule.
2. **Legacy content:** a representative export of existing entries validates against the new schema, or every failure is classified and resolved.
3. **Consumers:** each read path (API, build, app, search) returns the expected shape for the example entry.
4. **Relations:** deleting a referenced target follows the documented policy and never leaves a silent orphan.
5. **Identity:** a rename keeps the ID, updates the slug and produces a redirect; an import preserves or crosswalks IDs.
6. **Blocks:** each block variant renders, an unknown block fails loudly, and the order round-trips.
7. **Taxonomy:** a merged term re-points its documents and redirects its old URL.
8. **Evolution dry run:** add, rename and remove a field on a copy; compare entry counts, field populations and rendered output before and after.

Complete when the model is recorded with field contracts and delete policies, IDs and slugs are separated, every schema change has a compatibility and rollback plan, and existing content has been validated rather than assumed. Do not claim a migration or backfill ran unless it was observed.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `content-management` | The task spans several content concerns | This skill owns the model |
| `content-management-editorial-workflow` | Versioning and state interact with the model | It owns the process |
| `content-management-localization` | Localization changes field or document shape | It owns the workflow |
| `content-management-migration` | The model change moves existing content | It owns cutover and rollback |
| `astro-content` | Astro collections consume the model | It owns loaders and typed queries |
| `database-modeling`, `database-migrations` | The content store is relational and needs constraints or backfills | They own the storage mechanics |
| `typescript-contracts` | The model is expressed as types or generated DTOs | It owns type-level contracts |
| `api-design-rest`, `api-design-graphql` | The delivery contract is being designed | They own the API |
| `frontend-components` | Blocks map to rendered components | It owns presentation |
| `authentication-authorization` | Field-level access differs by role | It owns the policy |
| `search-design` | The model feeds an index or facets | It owns search relevance |

## External recommendations

None. No external skill is required for content modeling, and none is bundled. CMS platforms and schema libraries are project dependencies to discover and pin, not recommendations. First-party fallback: this skill, the `content-management` family and the references below.

## Sources

- JSON Schema, *Specification* (Draft 2020-12 current at check date): https://json-schema.org/specification (accessed 2026-12-09).
- W3C, *SKOS Simple Knowledge Organization System Reference*, W3C Recommendation 18 August 2009: https://www.w3.org/TR/skos-reference/ (accessed 2026-12-09).
- IETF, *RFC 9562: Universally Unique IDentifiers (UUIDs)*, May 2024: https://www.rfc-editor.org/rfc/rfc9562.html (accessed 2026-12-09).
- IETF, *RFC 6902: JavaScript Object Notation (JSON) Patch*, April 2013: https://www.rfc-editor.org/rfc/rfc6902.html (accessed 2026-12-09).
- IETF, *RFC 7396: JSON Merge Patch*, October 2014: https://www.rfc-editor.org/rfc/rfc7396.html (accessed 2026-12-09).
- OASIS, *Content Management Interoperability Services (CMIS) Version 1.1*, OASIS Standard, 19 September 2015: https://docs.oasis-open.org/cmis/CMIS/v1.1/CMIS-v1.1.html (accessed 2026-12-09).

Versions and caveats are recorded in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Documents and components](references/documents-and-components.md) | Choosing identity units, collections, components, blocks and nesting rules |
| [References and taxonomy](references/references-and-taxonomy.md) | Deciding reference versus embed, delete policy, controlled vocabularies and term lifecycle |
| [Schema evolution and IDs](references/schema-evolution-and-ids.md) | Adding, renaming or removing fields; backfilling; choosing stable identifiers |
| [Failure modes](references/failure-modes.md) | Diagnosing dangling relations, duplicate entries, broken consumers or bad migrations |
| [Sources](references/sources.md) | A statement depends on a standard's version or date |
