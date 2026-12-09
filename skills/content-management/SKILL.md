---
name: content-management
description: "Use when a content task spans more than one concern or the CMS is not yet chosen: defining content model boundaries, deciding what is structured content versus presentation, keeping draft and published state separate, or selecting among modeling, editorial workflow, localization and migration capabilities. Technology-agnostic; it frames the content problem and delegates platform mechanics to the detected CMS and adjacent first-party skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: content-management
  category: full-stack
  kind: domain
---

# Content management

## Purpose and activation

Outcome: content that is modeled once, authored safely, and rendered from a stable contract. This family frames the problem, selects the smallest relevant capability, and states the invariants every child must preserve: content has an identity independent of its presentation, published output is reproducible from stored state, and a schema change never silently destroys or reinterprets existing content.

Activate when:

- The task spans modeling, workflow, localization or migration and the narrow capability is not yet chosen.
- The same content must serve several presentations: web page, app, feed, search index, email or API consumer.
- Draft, review, scheduled and published versions of an entry can disagree or leak into each other.
- A content type is changing while editors and readers still depend on the old shape.
- Content exists in one CMS and must move to another without losing identity, media or redirects.
- A team needs a content architecture review before building a site, storefront or documentation portal.

Deactivate once the task resolves to one concern; load that child directly instead of loading the whole family.

## When not to use

- **Visual layout, component design or accessibility of the rendered page.** Use `frontend`, `frontend-layout` or `frontend-accessibility`; this family owns the content contract, not its presentation.
- **Permissions, sessions, roles or identity.** Use `authentication` and `authentication-authorization`; this family names the editorial actions that need authorization but does not design the policy engine.
- **Schema, indexes, transactions or query tuning in the backing store.** Use `database`, `database-modeling` and `database-transactions`; this family defines the content invariants they must enforce.
- **Platform-specific admin UI, hooks, plugins or API mechanics.** Use the detected platform family (for example `wordpress` or `shopify`) or the platform's own documentation.
- **Astro collection configuration and typed queries.** Use `astro-content`; this family supplies the modeling decisions it encodes.
- **Translation of marketing copy or locale-specific legal review.** Use `content-management-localization` for the workflow and the relevant legal or brand owner for the words.
- **A live incident such as leaked drafts or a broken publish pipeline.** Use `reliability-incident-response` first, then the relevant child.

## Project discovery

Record what you actually observe. Never assume a CMS, a field model or a publishing policy.

| Area | Evidence to collect |
|---|---|
| Platform and version | CMS name, edition, version and hosting model (self-hosted, managed or SaaS). Read it from the admin, API or manifest, not from memory. |
| Content sources | Every authoring surface and every consumer: admin, API, static build, app, feed, search, email. Name each reader and writer. |
| Model | Content types, collections, components or blocks, required fields, relations, taxonomies, media and any free-form rich text. |
| Identity | How entries, assets and taxonomy terms are identified; whether IDs are stable across environments and imports. |
| Lifecycle | Draft, review, scheduled, published, archived and deleted states; who may move between them; what readers can see. |
| Localization | Locales, fallback rules, whether fields or whole documents are translated, and how locale appears in URLs. |
| Delivery | API versus build-time export, caching, preview channel, webhooks and CDN invalidation. |
| Constraints | Editorial team size, publishing cadence, regulated content, retention, accessibility and SEO obligations. |
| Acceptance | The observable check: a published page, an API payload, a redirect table, a migration count or a review sign-off. |

If the platform or the model cannot be determined, stop before editing content. A guess can overwrite drafts, publish unreviewed text or break live URLs.

## Workflow

1. **State the content outcome.** One sentence: what content must exist, for which audience and channel, and the check that proves it. "Product pages for three locales, with drafts never public" is testable; "improve the CMS" is not.
2. **Discover and separate facts.** Complete the table above. Distinguish observed configuration, platform documentation and assumption.
3. **Draw the boundaries.** Decide what is content (facts, media, relationships, translations) and what is presentation (layout, styling, component choice in the template). When the same field drives both, split it or document why not.
4. **Choose the narrowest capability set.** Use the child table below. A modeling change does not need a migration plan; a translation request does not need a new content type.
5. **Define the entry contract.** For each content type, name required fields, allowed values, relations, media rules and what makes an entry publishable. Keep editorial intent in fields, not in free-form HTML where a consumer needs the data.
6. **Separate states explicitly.** Draft, review, published and archived are different records or versions, not a boolean plus hope. Readers get published state only; preview gets draft state behind authentication.
7. **Plan the change.** Adding, renaming or removing a field, moving content between types, or importing from another CMS is a migration with a forward path and a rollback.
8. **Keep identity stable.** Entry IDs, slugs and asset URLs outlive titles and categories. Decide what may change and what must redirect.
9. **Verify through a consumer.** Query the API or build the site as a real reader would; compare the rendered output with the stored entry.
10. **Bound and hand off.** State what this family does not own, which platform or adjacent skill owns it, and what remains unverified.

### Child selection

| Child | Select when | Typical deliverable |
|---|---|---|
| `content-management-modeling` | Content types, documents, collections, components, references, taxonomy or schema evolution are the question. | A content model with field contracts and an evolution path. |
| `content-management-editorial-workflow` | Draft, review, roles, preview, scheduling, releases or audit are the question. | A workflow with states, permissions and preview rules. |
| `content-management-localization` | Locales, fallback, translation handoff, localized URLs or SEO are the question. | A locale model and translation workflow. |
| `content-management-migration` | Export/import, schema mapping, media, redirects, cutover or rollback are the question. | A migration plan with reconciliation and rollback. |

Children are independently selectable. Never load the whole family; if a sibling is unavailable, apply this skill's method and record the gap.

### Content invariants

| Invariant | Why it fails | Enforcement |
|---|---|---|
| Content is separate from presentation | Templates, apps and feeds each need the same facts | Store typed data and media, render per channel |
| One entry has one stable identity | Renames and re-imports create duplicates or dead links | Opaque ID plus a managed slug and redirect map |
| Published output is reproducible | Editing the live record rewrites history | Immutable published versions or snapshots |
| Drafts never leak | Preview and public share a query path | Separate state or visibility filter, tested negatively |
| References resolve or fail loudly | Deleting a target leaves dangling IDs | Referential checks, restrict or cascade policy |
| Schema changes are versioned | Old rows are interpreted by new code | Read-time compatibility plus a backfill plan |
| Taxonomies are controlled | Free-text tags fragment into synonyms | Controlled vocabulary with alias and merge rules |
| Media has rights and alt text | Assets are copied without provenance | Rights field, alt text, checksum and storage policy |

## Correctness, security and operations

**Correctness.** One fact is stored once and referenced everywhere else. If a title, price or author exists in both a content field and a template string, decide which is authoritative and remove the copy. Relations have a defined delete policy: restrict, cascade, or set null with a visible warning. Ordering is explicit, not the database's incidental order. Published state is derived from stored versions, so a rebuild produces the same output.

**Security.** Treat authored content as untrusted input at every consumer. Rich text can carry scripts, tracking pixels and hostile links; sanitize on render with an allowlist and never rely on the editor's toolbar as a security control. Drafts, previews and media may contain unreleased or personal material: require authentication for preview, keep preview out of search indexes and public caches, and do not reuse production secrets in a preview environment. Uploads need type, size and content checks. API tokens and preview URLs are secrets; scope them and rotate them.

**Operations.** Publishing is a pipeline: authoring store to API or build to CDN. Know whether a publish is instant, webhook-driven or batched, and how invalidation is verified. Keep an audit trail of who changed what and when, because content disputes are about history. Back up the content store and its media together; a database dump without assets is not a restore. Version-dependent: field APIs, draft semantics, localization modes and webhook payloads differ by platform and release, so read the detected version's documentation before quoting behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Content tied to one template | A new channel needs fields buried in HTML | Extract typed fields; keep markup for presentation only |
| Draft visible publicly | Unapproved or embargoed text appears | Apply a visibility rule at every read path; add a negative test |
| Publish is an in-place edit | Old page changes under readers and citations break | Version entries; publish immutable snapshots |
| Unstable identity | Duplicate entries or dead links after rename | Keep the opaque ID; add slug history and redirects |
| Dangling reference | Renderer shows an empty slot or crashes | Validate references; choose restrict/cascade/set-null explicitly |
| Schema drift | New code misreads old entries | Version the schema; backfill with a dry run and a rollback |
| Taxonomy sprawl | Tag synonyms and empty categories | Controlled vocabulary, aliases, merge tool |
| Locale confusion | English text appears under a translated URL | Explicit fallback rule and a per-locale completeness check |
| Media loss | Database restored but images 404 | Back up content and assets together; record storage roots |
| Preview leaks | Draft URL is shareable or indexed | Auth-gated preview, noindex, short-lived signed URLs |
| Silent partial migration | Counts match but fields are empty | Field-level reconciliation, not only record counts |

Recovery principle: stop publishing first, preserve the current state, and reconcile from the authoring store of record. Never "fix" a page by editing the rendered output; repair the entry or the template and republish.

## Verification and completion criteria

Use the project's own tooling and a non-production environment. Record pass, fail or not run for each:

1. **Model contract:** every required field rejects an invalid value and accepts a valid one; relations reject a missing target.
2. **Draft/publish:** a draft is absent from the public API and public site, present in authenticated preview, and appears only after approval.
3. **Determinism:** rebuild the published output twice from the same stored state; the result is identical.
4. **Identity:** rename an entry and change its taxonomy; old URLs redirect and no duplicate entry appears.
5. **References:** delete a referenced target under the chosen policy; the result is a clear block, a documented cascade, or an explicit null, never a crash.
6. **Localization:** a missing translation follows the documented fallback and does not render the wrong language silently.
7. **Migration dry run:** compare counts per type, per field and per asset between source and target; explain every difference.
8. **Security:** a script or tracking payload in rich text is neutralized at render; an unauthenticated preview request is refused.

Complete when the model, states and identity rules are recorded; public and preview paths are proven separate; a schema or migration change has a dry run and rollback; and every unverified platform behavior is listed with the evidence still needed. Do not claim content was published, migrated or translated unless it was observed.

## Related first-party skills

Load only what the task needs. Family links are advisory, not transitive.

| Skill | Load when | Boundary |
|---|---|---|
| `content-management-modeling` | Types, components, references, taxonomy or schema evolution dominate | This family frames; modeling goes deep |
| `content-management-editorial-workflow` | Drafts, review, roles, preview or scheduling dominate | This family names the states; workflow owns the process |
| `content-management-localization` | Locales, fallback or translation handoff dominate | This family defines the invariant; localization owns the workflow |
| `content-management-migration` | Moving content between systems or schemas | This family defines what must survive |
| `astro-content` | The consumer is an Astro content collection | It owns loaders and schemas; pass the model decisions in |
| `frontend`, `frontend-components`, `frontend-seo` | Presentation, component choice or URL/SEO of rendered content | Content stays the source of truth |
| `authentication`, `authentication-authorization` | Preview access, editor roles or API identity | They own the policy mechanism |
| `database`, `database-modeling`, `database-migrations` | The content store's schema, constraints or backfill mechanics | This family states the invariants |
| `api-design-rest`, `api-design-graphql` | The content delivery API is being designed | They own the API contract |
| `search-design` | Content feeds an index or search experience | Keep the content model as the source |
| `security`, `security-secrets` | Rich text sanitization, uploads, tokens or preview isolation dominate | Add a security review |

## External recommendations

None. No external skill is required for this family, and none is bundled. CMS vendors, platforms and commercial plugins are project choices to discover, not recommendations; consult the detected platform's official documentation. First-party fallback: this skill, its children and references, plus `astro-content` when Astro is the consumer.

## Sources

- OASIS, *Content Management Interoperability Services (CMIS) Version 1.1 Plus Errata 01*, OASIS Standard, 19 September 2015: https://docs.oasis-open.org/cmis/CMIS/v1.1/CMIS-v1.1.html (accessed 2026-12-09).
- W3C, *SKOS Simple Knowledge Organization System Reference*, W3C Recommendation, 18 August 2009: https://www.w3.org/TR/skos-reference/ (accessed 2026-12-09).
- Tim Berners-Lee, *Cool URIs don't change*, W3C, 1998: https://www.w3.org/Provider/Style/URI (accessed 2026-12-09).
- IETF, *RFC 9562: Universally Unique IDentifiers (UUIDs)*, May 2024: https://www.rfc-editor.org/rfc/rfc9562.html (accessed 2026-12-09).
- JSON Schema, *Specification* (current version 2020-12): https://json-schema.org/specification (accessed 2026-12-09).

The dated register and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Content boundaries](references/content-boundaries.md) | Deciding what is structured content versus presentation, or drawing a content model boundary |
| [Draft and publish](references/draft-and-publish.md) | Designing states, versions, preview and public visibility |
| [Failure modes](references/failure-modes.md) | Diagnosing leaked drafts, unstable identity, dangling references or schema drift |
| [Sources](references/sources.md) | A statement depends on a standard's version or date |
