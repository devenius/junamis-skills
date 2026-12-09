---
name: payload-content-modeling
description: "Use when shaping content in Payload CMS: defining collections and globals, choosing field types, building reusable blocks and components, modeling relationships, enabling versions and drafts, configuring field-level localization, setting up upload collections, or writing field and document hooks. Applies Payload-specific mechanics while delegating technology-agnostic modeling decisions to content-management-modeling and editorial, locale and migration workflow to the other content-management capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payload
  category: full-stack
  kind: capability
---

# Payload content modeling

## Purpose and activation

Outcome: a Payload config that expresses editorial intent once, validates it at every API boundary, and can evolve without silently losing or reinterpreting content. Payload turns the config into a database schema, admin UI, REST and GraphQL schemas and TypeScript types, so a modeling mistake propagates to all of them.

Activate when:

- Defining or reviewing collections, globals, fields, blocks, arrays, groups or tabs.
- Deciding whether something is a collection, a global, a relationship, an upload or an embedded block.
- Enabling versions, drafts, autosave, scheduled publish or localization.
- Configuring upload collections, image sizes or storage behavior.
- Writing collection, global or field hooks for derived data, validation or side effects.
- A schema change must reach existing documents without data loss.

## When not to use

- **The task spans API surface, adapter or Next.js integration.** Start with `payload`.
- **Who may read or edit a document or field is the question.** Use `payload-access-control`; this skill defines the model, not the policy.
- **Plugins, migrations, admin customization or deployment.** Use `payload-plugins-deployment`.
- **Technology-agnostic modeling decisions** such as reference versus embed, taxonomy, stable IDs and schema evolution strategy: use `content-management-modeling`; this skill applies Payload's mechanics to those decisions.
- **Editorial states, review, roles and preview process.** Use `content-management-editorial-workflow`.
- **Locale fallback policy and translation handoff.** Use `content-management-localization`.
- **Moving content between systems.** Use `content-management-migration`.
- **Database engine constraints, indexes or query plans.** Use `postgresql`, `mongodb`, `database-modeling` or `database-performance`.
- **Rich-text rendering, sanitization or frontend components.** Use the `frontend` family and a security skill.
- **Policy design for authentication beyond Payload's access functions.** Use `authentication-authorization`.

## Project discovery

Record evidence before proposing a model.

| Area | Evidence to collect |
|---|---|
| Version and adapter | `payload` version, database adapter, Next.js version. Behavior differs by adapter and minor. |
| Existing model | Collections, globals, auth collections, upload collections, blocks, fields, required flags, defaults, validation, `admin.useAsTitle`. |
| Relations | Every `relationship`, `upload` and `join` field, cardinality, `relationTo`, and the current delete behavior. |
| Versions and drafts | Which collections/globals set `versions`, `drafts`, `autosave`, `schedulePublish`; whether `_status` exists on old documents. |
| Localization | `localization.locales`, `defaultLocale`, `fallback`, and which fields set `localized: true`. |
| Uploads | Storage path or plugin, `imageSizes`, `mimeTypes`, size limits, access on the media collection. |
| Hooks | Document, field and global hooks; which mutate data, which perform side effects, which run on read. |
| Consumers | Admin, REST, GraphQL, server components, mobile, feeds; which fields each reads and which it cannot lose. |
| Volume | Entry counts, largest rich-text and blocks documents, media count, growth rate. |
| Change history | Prior migrations, deprecated fields still populated, duplicate or broken documents. |
| Acceptance | Schema validates, old entries still render, counts reconcile, no draft leaks. |

If the existing schema and its consumers are unknown, do not remove or rename anything. Read the delivery queries first.

## Workflow

1. **State the editorial outcome.** What must an editor express, and what must a consumer receive? Write one example document and one rendered output.
2. **Inventory the current model and consumers.** Complete the table. Note every field that is read, written or merely displayed.
3. **Choose the unit of identity.** A collection is a group of documents with a URL, lifecycle and version; a global is a single document such as navigation or settings. Group by shape and lifecycle, not by folder.
4. **Model fields with contracts.** For each field: type, `required`, allowed values, `defaultValue`, `validate`, `localized`, `access`, `index`. Prefer `select` with constrained options over free text where consumers branch on the value.
5. **Decide relationship versus embed.** Use `relationship` or `upload` when the target has its own identity, lifecycle or reuse; use `group`, `array` or `blocks` when the fragment lives inside its parent. Record the delete behavior.
6. **Design blocks narrowly.** One block per content variant with a small field set. Give each a meaningful `slug` and `interfaceName`. Cap nesting depth.
7. **Enable versions and drafts deliberately.** Decide whether history, drafts, autosave and scheduled publish are needed, and constrain read access so drafts never leak.
8. **Configure localization at the field level.** Decide which fields are localized, the fallback rule, and how existing data will survive a change to `localized`.
9. **Configure uploads as a real collection.** Access, mime types, sizes, storage, alt text and rights metadata.
10. **Add hooks for cross-cutting behavior only.** Prefer field validation and defaults over hooks that mutate on read.
11. **Plan schema evolution.** Version the change, keep read compatibility for one deploy window, dry-run a backfill, and define rollback.
12. **Validate against real content.** Regenerate types, run the schema over an export or a copy, and render the example through a real consumer.

### Reference versus embed in Payload

| Use `relationship`/`upload` when | Use `group`/`array`/`blocks` when |
|---|---|
| The target has its own URL, lifecycle or version | The fragment exists only inside the parent |
| It is reused across documents | It is authored for one parent |
| It is edited independently | It changes with the parent version |
| Consumers query or list it | Consumers always read it through the parent |
| Access differs between target and parent | It inherits the parent's permissions |

### Blocks, arrays and groups

- `array` is a repeatable homogeneous list; `blocks` is an ordered heterogeneous list with a discriminator (`blockType` equal to the block `slug`); `group` is a single nested object.
- `blockName` is an optional per-row label; `blockType` is the schema identifier. Do not confuse them.
- `blockReferences` lets one block definition be reused without duplicating config, but the referenced block is isolated: it cannot be extended per collection, and its access control runs once without collection data.
- `filterOptions` can restrict which blocks are allowed from sibling data; a saved block that is no longer allowed fails validation.
- `unique: true` inside a block creates a collection-wide index, not a per-document one. On MongoDB, documents without the block collide on `null`. Use a custom `validate` for per-document uniqueness.
- Use `minRows`/`maxRows` to express real limits, not as decoration.

## Correctness, security and operations

**Correctness.** Field names map to API keys, database columns and GraphQL identifiers. Use JavaScript-identifier-style names (no hyphens or leading digits) or GraphQL schema generation fails. Reserved names (`__v`, `salt`, `hash`, `file`, and `status` on Postgres with drafts) are rejected or sanitized. Every field has one meaning and one owner. Requiredness reflects an invariant, not a hope. Defaults are explicit; a changed default silently reinterprets old documents. Relations have a defined delete policy. Ordering is explicit.

**Security.** Authored content is untrusted at every consumer: rich text can carry scripts, uploads can be hostile, and relationship fields can expose titles the caller may not see. Constrain rich-text features, sanitize on render, enforce upload mime types and sizes, and never rely on admin visibility as authorization. Drafts and previews may contain embargoed or personal material: authenticate preview, keep it out of indexes and public caches, and do not reuse production secrets. Field-level `access` is part of the model when a field is sensitive.

**Operations and performance.** Deep relationships cause N+1 queries; heavy `afterRead` hooks run on every read; huge blocks documents slow editing and delivery. Measure the largest documents and most frequent query. Keep the config in version control and review it as code. Back up documents and media together. Version-dependent: field types, localization semantics, draft behavior, status localization (beta), and the default GraphQL route differ by release; confirm against the installed version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| God collection | Dozens of optional fields and conditional admin logic | Split by shape and lifecycle; move shared parts into blocks or groups |
| Wrong relation kind | Editing a shared item changes many pages, or copies drift | Re-evaluate relationship versus embed; migrate with a mapping |
| Required field added to live content | Publishing or saving old documents fails | Add optional, backfill, then make required in a later release |
| Field renamed in place | Old code and old documents disagree | Add the new field, dual-read/write, migrate, then remove the old one |
| `localized` toggled on a populated field | Existing values disappear or change shape | Plan a field migration; test on a copy before changing |
| Draft leak | Unpublished content appears in a public response | Constrain `_status` in read access; purge caches; treat exposure as an incident |
| Duplicate block values | `unique` inside a block rejected across documents | Use per-document validation or move the unique value to a top-level field |
| Hook loop | Save triggers a hook that saves again | Guard with `req.context`; move side effects to jobs |
| GraphQL schema failure | Hyphenated or reserved field name | Rename the field; regenerate |
| Upload loss | Database restored but media 404 | Back up content and storage together; record storage roots |
| Localized data loss on import | Wrong locale key or field path | Reconcile per field and per locale, not only counts |

Recovery principle: never delete a field, block or collection until its consumers and populated content are known. Deprecate, dual-read, backfill, verify, then remove.

## Verification and completion criteria

Use the project's own tooling and a non-production copy. Record pass, fail or not run:

1. **Config and types:** `pnpm payload generate:types` succeeds; `pnpm exec tsc --noEmit` passes; `payload-types.ts` matches the runtime config.
2. **Schema validation:** a valid sample saves; an invalid sample fails with a field-level message for every violated rule.
3. **Legacy content:** a representative export of existing documents validates against the new schema, or every failure is classified.
4. **Consumers:** each read path (REST, GraphQL, Local, admin) returns the expected shape for the example document.
5. **Relations:** deleting a referenced target follows the documented policy and leaves no silent orphan.
6. **Drafts:** a draft is absent from an unauthenticated request and present in authenticated preview; publishing changes the public response.
7. **Localization:** a missing translation follows the documented fallback and never renders the wrong language silently.
8. **Uploads:** a disallowed mime type is rejected, an oversized file is rejected, and media read access matches the collection.
9. **Blocks:** each variant renders, an unknown block fails loudly, and order round-trips.
10. **Evolution dry run:** add, rename and remove a field on a copy; compare counts, field populations and rendered output.

Complete when the model is recorded with field contracts and delete policies, IDs and slugs are separated, every schema change has compatibility and rollback, and existing content was validated rather than assumed. Do not claim a migration or backfill ran unless it was observed.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `payload` | The task crosses API surface, adapter or Next.js integration | The family owns the seams |
| `payload-access-control` | Field or collection access is part of the model | It owns the policy |
| `payload-plugins-deployment` | The model change needs a migration, plugin or rollout | It owns deployment |
| `content-management-modeling` | Reference versus embed, taxonomy, identity or schema-evolution strategy is the question | It is technology-agnostic; this skill applies Payload |
| `content-management-editorial-workflow` | Draft, review, roles, preview or scheduling process dominates | It owns the process |
| `content-management-localization` | Locale fallback and translation workflow dominate | It owns the workflow |
| `content-management-migration` | Existing content must move or backfill | It owns cutover and rollback |
| `database-modeling`, `database-migrations` | The adapter is relational and needs constraints or a backfill | They own storage mechanics |
| `typescript-contracts` | The model is expressed as generated types or DTOs | It owns type-level contracts |
| `api-design-rest`, `api-design-graphql` | The delivery contract is being designed | They own the API |
| `frontend-components`, `frontend-accessibility` | Blocks map to rendered components | They own presentation |
| `authentication-authorization` | Field access implements a broader policy | It owns the policy model |
| `security` | Rich text, uploads or preview isolation dominate | Add a security review |

## External recommendations

None. No external skill is required for Payload content modeling, and none is bundled. Payload itself, its plugins and the surrounding Next.js/React packages are project dependencies to discover and pin, not recommendations. First-party fallback: this skill, `payload`, the `content-management` family and the references below.

## Sources

Verified 2026-12-09 against official Payload documentation.

- Payload, *Fields Overview* (field types, names, validation, field hooks and access): https://payloadcms.com/docs/fields/overview
- Payload, *Blocks Field* (block config, `blockType`, `blockName`, `blockReferences`, `filterOptions`, nested uniqueness): https://payloadcms.com/docs/fields/blocks
- Payload, *Collection Configs*: https://payloadcms.com/docs/configuration/collections
- Payload, *Global Configs*: https://payloadcms.com/docs/configuration/globals
- Payload, *Localization* (field-level `localized`, fallback, status localization beta): https://payloadcms.com/docs/configuration/localization
- Payload, *Drafts* (`_status`, `draft` parameter, access control for drafts, scheduled publish): https://payloadcms.com/docs/versions/drafts
- Payload, *Uploads* (upload options, image sizes, limits, restricted types): https://payloadcms.com/docs/upload/overview
- Payload, *Hooks Overview* (hook types, blocking semantics, performance): https://payloadcms.com/docs/hooks/overview
- `payload` 3.95.0 package metadata: https://registry.npmjs.org/payload/latest

The dated register and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Collections, globals and fields](references/collections-globals-and-fields.md) | Choosing the document unit, field types, validation, defaults and admin options |
| [Blocks and relations](references/blocks-and-relations.md) | Designing block libraries, nesting, relationship versus embed, arrays and joins |
| [Versions, localization and uploads](references/versions-localization-uploads.md) | Enabling drafts/versions, localizing fields, or configuring media |
| [Hooks and field logic](references/hooks-and-field-logic.md) | Writing document or field hooks, conditional logic, derived values and safe side effects |
| [Sources](references/sources.md) | A statement depends on a version or date, or you must record dated evidence |
