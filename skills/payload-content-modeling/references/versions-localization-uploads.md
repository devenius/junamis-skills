# Versions, localization and uploads

## Versions and drafts

Enable versions on a collection or global:

```ts
versions: {
  drafts: {
    autosave: true,
    schedulePublish: true,
    validate: true,
  },
  maxPerDoc: 50,
}
```

`versions: true` keeps history. `versions.drafts` adds drafts and injects a `_status` field (`draft` or `published`). The admin then shows draft, published or changed.

### What the `draft` parameter actually does

| Operation | `draft` | `_status` in data | Result |
|---|---|---|---|
| Create | true or false | omitted | Main document written with `_status: 'draft'` |
| Create | true or false | `published` | Main document written as published |
| Update | true | omitted or `draft` | Only the versions table changes; main document unchanged |
| Update | true | `published` | Main document updated as published (overrides `draft`) |
| Update | false or omitted | omitted | Main document updated with `_status: 'draft'` |
| Update | false or omitted | `published` | Main document published |

- `draft: true` skips required-field validation, which is why incomplete drafts can be saved.
- `draft: true` on a read returns the latest version, draft or published.
- `draft` does **not** hide drafts from other readers. Read access must constrain `_status`.

### Access control for drafts

```ts
access: {
  read: ({ req }) => req.user ? true : { _status: { equals: 'published' } },
},
versions: { drafts: true },
```

When enabling drafts on an existing collection, old documents have no `_status` until resaved. Allow both `{ _status: { equals: 'published' } }` and `{ _status: { exists: false } }` during the transition.

To control who may publish, constrain `update` on `_status`; the admin then hides publish for users who cannot.

### Scheduled publish

`schedulePublish` creates jobs. Without a running job queue, scheduled events never execute. Verify by observing the job run.

### Autosave

Autosave writes draft versions frequently. Consider retention (`maxPerDoc`), database growth and hook cost. Do not put expensive side effects in a hook that runs on every autosave.

## Localization

Enable it project-wide, then opt fields in:

```ts
buildConfig({
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'French', code: 'fr' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
})
```

```ts
{ name: 'title', type: 'text', localized: true }
```

- Localization is **field-level**, not document-level. A non-localized field has one value for all locales.
- `fallback` defaults to `true`; `fallbackLocale` can be a locale, an array or `none` on a request.
- REST uses `?locale=fr&fallback-locale=none`; Local uses `locale` and `fallbackLocale`; GraphQL uses arguments that apply to nested relations unless overridden.
- `locale=all` (or `*`) returns the full localized objects.
- Localizing a container field (blocks, array, group) localizes all nested fields; you can instead localize only some children.
- **Changing `localized` on a populated field changes the stored shape and can lose existing data.** Plan a migration and test on a copy.
- Status localization (`localizeStatus`) is experimental/beta and needs both a global experimental flag and per-collection setup.
- Locale choice interacts with slugs and URLs: decide whether slugs are localized and how a missing translation redirects.

## Uploads

```ts
upload: {
  staticDir: 'media',
  mimeTypes: ['image/*', 'application/pdf'],
  imageSizes: [
    { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
    { name: 'card', width: 768, height: 1024, position: 'centre' },
  ],
  adminThumbnail: 'thumbnail',
}
```

- Upload collections automatically gain `filename`, `mimeType` and `filesize`; `sizes` is added when `imageSizes` exists.
- The media collection's `read` access governs who can fetch files.
- `mimeTypes` restricts the picker and skips restricted-type checks; without it, dangerous extensions are rejected by default.
- Default multipart limits are bounded (50 MiB per request, 20 MiB per file, three files). Change them deliberately at the Payload or collection level.
- `pasteURL` fetches remote files; the client/server default and any server-side allow list are version-dependent, so confirm against the installed upload docs. Treat remote URLs as untrusted.
- `disableLocalStorage: true` requires an external store plus an admin thumbnail strategy.
- Uploads are available through REST and Local only, not GraphQL.
- Store alt text, rights/license and credit alongside the file. Enforce image dimensions and formats where relevant.
- In multi-instance or serverless deployments, local disk is not durable or shared; use object storage.

## Interaction between features

- A localized upload field localizes the reference, not the file.
- Drafts plus localization can produce per-locale status if the beta feature is enabled; otherwise `_status` is shared.
- Versions of a document include blocks and arrays; large documents make version rows large. Monitor growth.
