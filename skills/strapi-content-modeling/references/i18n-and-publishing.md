# i18n and publishing in Strapi

Checked 2026-12-09 against Strapi 5 documentation.

## Internationalization (i18n)

i18n is a core plugin in Strapi 5 (it was a separate plugin in v4). It is available in all plans, is available but **disabled by default**, and must be enabled per content type and per field.

### Model

- A document has one entry per locale, linked by `localizations` and sharing a `documentId`.
- The content type gets `locale` and `localizations` attributes when i18n is enabled.
- One locale is the application default. It is set in *Settings > Global Settings > Internationalization* or by `STRAPI_PLUGIN_I18N_INIT_LOCALE_CODE`.
- Locales come from Strapi's fixed ISO list; custom locales cannot be created.
- Per field, `pluginOptions.i18n.localized: true` means the value can differ per locale. Without it the field is **shared**: one value across all locales.

### Editing behavior

- Content is edited and published one locale at a time. Publishing affects only the current locale.
- When editing a non-default locale, shared fields are locked (read-only) if the entry exists in the default locale. A deliberate "edit shared fields" action unlocks them and saves the value to every locale.
- "Fill in from another locale" copies all fields, including relations, from a chosen locale. For localizable relations, Strapi maps to the target locale's entry if it exists.
- Bulk publish/unpublish applies only to the selected locale.
- Dynamic zones and repeatable components can differ per locale.

### Deleting a locale

Deleting a locale deletes all content in that locale for every content type. It cannot be undone. Export the content or back up the database first.

### API

- REST and GraphQL accept a `locale` parameter; the Document Service accepts `locale` as well.
- `locale=all` cannot be used to query all locales at once in Strapi 5.
- A missing translation is a separate document, not an automatic fallback. The front end decides fallback, and must not silently render the wrong language.

## Draft & Publish

Draft & Publish is available in all plans, disabled by default, and enabled per content type in the Content-Type Builder advanced settings (`options.draftAndPublish`).

### States

| Status in the admin | Meaning |
|---|---|
| Draft | Never published |
| Modified | Published before, with pending draft changes |
| Published | Published, no pending changes |

The edit view has a *Draft* tab and a read-only *Published* tab. Actions include save, publish, discard changes, and unpublish.

### Rules

- `status` is a reserved attribute name when Draft & Publish is enabled.
- The public content API returns published content by default. `status=draft` requires permission; never grant it to a public role.
- `publicationFilter` (REST, GraphQL, Document Service) queries groups such as never-published or modified entries.
- Unpublishing offers to keep the last draft or replace it with the published version. The second choice discards unpublished edits.
- Discarding changes reverts the draft to the published version and removes draft relations to unpublished entries.
- Relations to unpublished entries may be missing from the published API response. Publish the targets or the relation will not be delivered.
- With `unique` validations, drafts can save duplicates that fail at publish.
- If Draft & Publish is disabled, `publishedAt` is always set for entries.

### Preview

Preview (all plans) can point the admin at a front-end URL. Live Preview requires Growth or Enterprise. Preview must be authenticated and excluded from search indexes and public caches. Do not make drafts public to make preview work.

## Combining i18n and Draft & Publish

The two dimensions multiply: locales times draft/published versions. Consequences:

- A publish action is per locale and per state. "Published" is not global.
- A query must state both `locale` and `status` when either matters.
- The admin shows a locale selector and a status indicator separately; check both before claiming content is live.
- A missing locale is not a missing draft. Verify each combination you depend on.

## Checklist

- i18n enabled on the type and localized flags set per field, deliberately.
- Default locale recorded; fallback behavior implemented by the front end and documented.
- Draft & Publish decision explicit per type, with `status` reserved.
- Public role cannot read drafts.
- API queries specify `locale` and `status` where relevant.
- Unpublish and discard behavior understood and tested.
- Locale deletion treated as destructive.
- Publish of relations tested against unpublished targets.
