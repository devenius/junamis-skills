---
name: strapi-content-modeling
description: "Use when shaping content in Strapi 5: choosing collection types versus single types, designing fields and validations, building reusable components and dynamic zones, declaring relations correctly, writing lifecycle hooks, enabling i18n or Draft & Publish per content type and field, or evolving a schema without losing content. Strapi-specific mechanics that reuse the technology-agnostic content-management modeling, editorial-workflow and localization decisions rather than repeating them."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: strapi
  category: full-stack
  kind: capability
---

# Strapi content modeling

## Purpose and activation

Outcome: a Strapi content model that is explicit, versioned in code, safe to evolve, and correctly wired for localization and publishing.

Activate when:

- A content type, single type, component or dynamic zone must be designed or changed.
- A field needs a type, validation, default, privacy or relation policy.
- Relations between content types are being declared, and their direction or ownership is unclear.
- A lifecycle hook is being added to enforce or side-effect on create, update or delete.
- Internationalization is being enabled on a content type or a field, or a locale is being added or removed.
- Draft & Publish is being enabled, disabled or relied on for publication safety.
- An existing schema must change while editors and readers still depend on the old shape.
- Content must move between environments or be backfilled after a schema change.

Do not activate for generic modeling decisions (what is content versus presentation, how to version a schema in principle) when the Strapi mechanics are not the question; use `content-management-modeling` and bring its decisions here.

## When not to use

- **Technology-agnostic content architecture.** Use `content-management` and `content-management-modeling`; this skill applies Strapi's expression of those decisions.
- **Editorial workflow policy** (review stages, roles, scheduling, preview). Use `content-management-editorial-workflow`; in Strapi, Review Workflows and Releases are paid features.
- **Translation workflow and locale strategy.** Use `content-management-localization`; this skill covers Strapi's per-field i18n mechanics.
- **Data migration planning across systems.** Use `content-management-migration`; this skill covers Strapi-specific schema evolution and backfill.
- **Plugin or admin-panel customization.** Use `strapi-plugins`.
- **Database choice, media storage, backups, production deployment.** Use `strapi-deployment`; the family entry `strapi` covers architecture and configuration.
- **Designing the REST/GraphQL delivery contract.** Use `api-design-rest` or `api-design-graphql`.
- **Front-end rendering of the content.** Use the relevant frontend framework skill.

## Project discovery

Read the schema files and configuration; the admin UI is a view, not the source of truth.

| Area | Evidence to collect |
|---|---|
| Version | Strapi version from the admin overview or `strapi version`. Model semantics differ between v4 and v5. |
| Existing model | `src/api/<name>/content-types/<name>/schema.json`, component files under `src/components/<category>/`, generated types under `types/generated/`. |
| Content types | Which are `collectionType` and which are `singleType`; their `collectionName`, `info.singularName`/`pluralName` and `options`. |
| Draft & Publish | `options.draftAndPublish` per content type (default `true` when created in the admin, `false` from the interactive CLI). Whether a `status` attribute already exists. |
| i18n | Plugin enabled, locales configured, default locale, and which content types and fields are localized (`pluginOptions.i18n.localized`). |
| Relations | Every relation attribute, its `relation`, `target`, `mappedBy`/`inversedBy`, and whether one side is the owner. |
| Components | Reusable components, categories, repeatable flags, and dynamic zones with their allowed component lists. |
| Hooks | `lifecycles.js`/`lifecycles.ts` per content type and any `strapi.db.lifecycles.subscribe` in `src/index`. |
| Custom fields | Registered custom fields and where they are used. |
| Data volume | Row counts per type, media references, and whether a backfill will touch production data. |
| Consumers | Which front ends, tokens and roles read the content, and whether they rely on `documentId`, `id`, locale or status. |
| Acceptance | The exact entry, API response, locale, or published/draft state that proves the change works. |

If the current schema and its consumers cannot be determined, stop before editing: a rename or type change can silently empty a field for every reader.

## Workflow

1. **State the modeling outcome.** "Articles have an optional hero, three body blocks and a slug unique per locale" is testable; "improve the model" is not.
2. **Check the shared decision first.** Use `content-management-modeling` to decide what is content, what is reusable structure and what is presentation. Do not re-litigate it inside Strapi.
3. **Choose the model shape.** Collection type for many entries, single type for one (homepage, global settings). Component for a reusable group of fields embedded in several types. Dynamic zone for an ordered, mixed list chosen by the editor. Prefer a component over a dynamic zone when the order is fixed or the set is one.
4. **Define fields as a contract.** Type, `required`, `min`/`max`, `minLength`/`maxLength`, `default`, `unique`, `private`, and `column` settings only when the database constraint is genuinely needed. Name attributes for meaning, not for the admin label.
5. **Declare relations deliberately.** Choose one-to-one, one-to-many, many-to-one or many-to-many and decide which side owns. An inverse side with `mappedBy` requires the owner to declare `inversedBy`, or the app will not boot. Decide the delete behavior at the application level; Strapi will not invent your policy.
6. **Decide localization granularity.** Enable i18n on the content type and choose per field whether it is localized or shared. Shared fields have one value across locales and are locked when editing a non-default locale.
7. **Decide publishing.** Enable Draft & Publish if readers must see only approved content. Remember that `unique` is skipped while saving drafts and only enforced at publish. Do not use a content type with Draft & Publish for globally unique business keys without a hook or a different design.
8. **Write hooks narrowly.** A lifecycle hook should do one thing, be idempotent where possible, avoid queries that re-trigger itself, and never be the only enforcement of a constraint. Prefer a service or a database constraint for invariants.
9. **Plan the evolution.** Adding a field is cheap. Renaming, retyping, or moving content into components changes stored data: write a migration in `database/migrations`, dry-run on a copy, and keep a rollback. Never rely on schema sync to preserve data.
10. **Verify through the API and the admin.** Create, edit, publish, query in each locale, and inspect the response shape. Then confirm a deleted or unpublished relation behaves as intended.

### Decision points

- **Component or dynamic zone?** Fixed shape → component. Editor-composed ordered blocks → dynamic zone. A dynamic zone that grows unbounded becomes hard to render and to migrate.
- **Relation or embedded component?** Separate lifecycle and shared identity → relation. Owned, always-together data → component.
- **Localized or shared field?** Facts that must be identical across locales (SKU, price key, media rights) are shared; language-bearing text is localized.
- **Draft & Publish or a workflow field?** Use Draft & Publish for public/private separation. Use Review Workflows (paid) for review stages; do not fake a workflow with an enum that readers can see.
- **Lifecycle hook or service?** Hooks apply to all writes through the query layer. Use a service for behavior that must be explicitly invoked and testable; a hook for cross-cutting invariants.
- **Content type or plugin content type?** Project-specific content belongs in `src/api`. Reusable behavior across projects belongs in a plugin.

## Correctness, security and operations

**Correctness**

- Schema files are code. Review `schema.json` diffs and commit them; admin-UI edits write the same files.
- `documentId` is the public identity in Strapi 5, not the numeric `id`. Consumers that store `id` will break on upgrade or re-import.
- Relations must be symmetrical in declaration: owner `inversedBy`, inverse `mappedBy`. A missing owner prevents boot.
- Dynamic zones must list only components that exist. A missing component now prevents boot.
- `status` is reserved on content types with Draft & Publish.
- Lifecycle hooks do not fire for direct Knex calls, and Document Service bulk methods do not fire the `*Many` hooks. Do not rely on them for integrity that must always hold.
- A hook that writes to the same content type can recurse. Guard with state or move the logic to a service.
- Publish can fail on a unique constraint that a draft save accepted. Validate before publishing.

**Security**

- `private: true` and `options.privateAttributes` hide fields from responses; they are not authorization. Use RBAC, API token scopes and Users & Permissions roles for access.
- Rich text is untrusted content. Sanitize on render with an allowlist; do not store raw scripts.
- Media fields accept uploads: validate MIME type, size and content, and do not serve uploaded HTML as active content.
- Hooks run with full server privileges. Do not put secrets in logs or in field values that the API returns.
- Relations to unpublished entries can expose data through population. Check what a public request can reach, not only what the editor sees.

**Operations**

- Schema sync runs at boot and can drop objects no longer in the schema. Back up before deploying a schema change, and have `forceMigration` behavior in mind.
- Large backfills belong in `database/migrations` or a scripted job, not in a lifecycle hook that runs on every write.
- Enabling i18n or Draft & Publish on a populated content type changes stored rows and API responses. Test on a copy and communicate the change to consumers.
- Deleting a locale deletes all content in that locale for every content type. It cannot be undone; export or back up first.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Inverse relation without owner | Boot error naming `mappedBy`/`inversedBy` | Add the owner attribute or remove the inverse side |
| Dynamic zone references a missing component | Boot error with the component UID | Restore the component file or remove the UID |
| Reserved `status` attribute | Content-Type Builder blocks the change; API conflicts | Rename the attribute before enabling Draft & Publish |
| Unique skipped on drafts | "Saved" drafts fail at publish | Disable Draft & Publish for that type, add a hook, or rely on generated UIDs |
| Rename or retype without migration | Field is empty or misread for all entries | Restore from backup; write a migration with mapping and a dry run |
| Hook recursion | Stack overflow, timeouts, or runaway updates | Remove the write from the hook; guard state; move to a service |
| Hook assumed to run | A side effect silently stops after a refactor | Trace the actual API used; add a test at the query layer |
| Draft content leaks | Unapproved text in public API | Audit token scopes and `status` defaults; add a negative test |
| Locale deleted | All content in that locale is gone | Restore from backup; re-add the locale and re-import |
| Unpublish discards draft | Edited draft replaced by published content | Understand the unpublish dialog before confirming; keep a backup |
| Discard changes removes relations | Draft relations to unpublished entries disappear | Re-add them; publish the targets first |
| i18n bulk action | Publishing affects only the current locale | Switch locale and repeat; verify per locale |

When blocked, report the content type and attribute, the version, the failing command or request, and what remains unverified.

## Verification and completion criteria

```bash
npm run strapi ts:generate-types
npm run build
npm run develop
# then, against a non-production copy:
curl -s "http://localhost:1337/api/articles?status=published&locale=en"
curl -s -H "Authorization: Bearer $TOKEN" "http://localhost:1337/api/articles?status=draft"
```

- Create one entry per content type, save a draft, publish it, and query it as anonymous and as a token.
- Repeat in a second locale and check which fields are shared and which are localized.
- Populate every relation and confirm the response contains the expected targets; unpublish a target and re-check.
- Trigger each lifecycle hook through the admin and through the API; confirm it ran once and did not recurse.
- Run a schema-change dry run on a copy: compare counts per type and per field before and after.
- Confirm the generated types compile.

Complete when:

- the model is recorded as schema files in version control, with fields, relations, localization and publishing decisions explicit;
- the shared modeling decisions were taken in `content-management-modeling` rather than re-invented;
- the API response for published, draft and each locale was observed;
- relation delete policy and hook side effects are documented and tested;
- any schema evolution has a backfill and rollback plan;
- consumers of `documentId`, `id`, locale and status are identified;
- unverified platform behavior is listed with the evidence still needed.

Do not claim content was migrated or that a locale was published unless it was observed.

## Related first-party skills

- `strapi` (family entry) — architecture, configuration and upgrade strategy when the task is broader than modeling.
- `strapi-plugins` — when the model lives in a plugin or needs admin customization.
- `strapi-deployment` — when the schema change must be deployed, backed up or upgraded.
- `content-management-modeling` — the technology-agnostic decisions about content boundaries, relations, taxonomy and schema evolution. Load it first and bring its result here.
- `content-management-editorial-workflow` and `content-management-localization` — workflow and translation policy that Strapi then implements.
- `content-management-migration` and `database-migrations` — when content must move or be backfilled.
- `database-modeling` and `database-transactions` — when constraints, indexes or multi-step writes matter.
- `api-design-rest` / `api-design-graphql` — when the delivery contract, not the model, is the question.
- `security` and `security-secrets` — for upload handling, rich-text sanitization or token scope.

## External recommendations

None. No external Strapi skill is registered in `catalog/external-skills.yaml`, and none is bundled. Strapi's official documentation is authoritative. First-party fallback: this skill, the `strapi` family entry and `content-management*`.

## Sources

Checked 2026-12-09 against Strapi 5 (latest release 5.66.0, 2026-12-09):

- Strapi, *Models* (content types, components, relations, dynamic zones, lifecycle hooks, model options): https://docs.strapi.io/cms/backend-customization/models
- Strapi, *Internationalization* (per-type and per-field localization, shared fields, locale deletion): https://docs.strapi.io/cms/features/internationalization
- Strapi, *Draft & Publish* (statuses, reserved `status`, API `status` and `publicationFilter`): https://docs.strapi.io/cms/features/draft-and-publish
- Strapi, *Content API* (Document Service versus Query Engine): https://docs.strapi.io/cms/api/content-api
- Strapi, *Database configuration* (schema sync and `forceMigration`): https://docs.strapi.io/cms/configurations/database
- Strapi, *Database migrations*: https://docs.strapi.io/cms/database-migrations
- Strapi releases, v5.66.0 published 2026-12-09: https://github.com/strapi/strapi/releases

The dated register and caveats are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Modeling](references/modeling.md) | Designing content types, fields, components, dynamic zones or relations; deciding localization and publishing flags |
| [Lifecycle hooks](references/lifecycle-hooks.md) | Writing, reviewing or debugging a `lifecycles` file or a `strapi.db.lifecycles` subscriber |
| [i18n and publishing](references/i18n-and-publishing.md) | Enabling locales, Draft & Publish, or reasoning about API status, locale and shared fields |
| [Sources](references/sources.md) | A claim depends on a Strapi version, release date or documentation page |
