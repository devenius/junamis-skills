# Versioning, i18n and search

## When to load this reference

Load when cutting or freezing a version, adding a locale, deciding fallback policy, or debugging search that misses a version or a translation.

## Versioned docs

### Decide first

Versioning doubles content, build time and drift. Docusaurus's own guidance is to version only when documentation changes rapidly between releases and to keep the number of versions small (under ten as a rule of thumb) (https://docusaurus.io/docs/versioning).

Version when:

- Users must follow instructions for a release that no longer matches the current product.
- A support contract or regulation names old releases.
- The current product has breaking changes that make one page meaningless for both audiences.

Do not version for every patch. Semver says a patch has no new features; a patch docs version mostly duplicates files.

### Terminology

In Docusaurus 3.10.2:

- **Current version** is the content in `docs/`, by default served at `/docs/next`.
- **Latest version** is what `/docs` serves, chosen by `lastVersion`.
- They may be different versions. Confusing them is a common source of "the wrong docs are at the root".

### Mechanics

- `docusaurus docs:version <name>` copies `docs/` into `versioned_docs/version-<name>/`, snapshots the sidebar into `versioned_sidebars/version-<name>-sidebars.json`, and appends the name to `versions.json` (newest first).
- Editing `versioned_docs/version-<name>/` changes only that version. Editing `docs/` changes the current version.
- `versions.json`, `versioned_docs/` and `versioned_sidebars/` must stay consistent. Deleting only one of them breaks the build.
- `onlyIncludeVersions` limits what a given build emits; use it for previews, not as a way to delete history.
- `includeCurrentVersion: false` hides work-in-progress current docs.
- Version metadata supports `label`, `path`, `banner` (`none`, `unreleased`, `unmaintained`), `badge` and `className`.

### Freeze policy

Write it down: which version is frozen, which still receives corrections, who may edit it, and when it is archived. An unmaintained version should show the `unmaintained` banner and link to the current version. Archive old versions at immutable URLs instead of rebuilding all of them forever.

### URL stability

Version URLs are public. A version cut must not move existing paths: choose the version path deliberately, keep the dropdown working, and add redirects if a version is renamed. Canonical URLs should point at the newest equivalent page where appropriate.

## Internationalization

### Model

Docusaurus 3.10.2 puts the default locale at the site root and other locales under a path prefix, with per-locale `baseUrl` and optional per-locale domain (https://docusaurus.io/docs/i18n/introduction). Content is translated as whole files, not sentence fragments, because context matters. Theme and component strings live in JSON translation files.

Key config (`i18n`): `defaultLocale`, `locales`, `path`, and `localeConfigs` with `label`, `direction`, `htmlLang`, `calendar`, `path`, `translate`, `url`, `baseUrl`.

### Fallback policy

When a translated file is missing, the default locale is used. That can be correct or misleading:

- **Fallback allowed:** the page is informational and a reader can tell the language changed. Make the fallback visible if trust matters.
- **Fallback not allowed:** the locale is marketed as fully translated, or the content is legal, safety or support material. Gate the build on completeness for those locales.

Never copy the default-language file into the locale folder to make a build pass; that ships an untranslated page as if it were translated.

### Translation workflow

1. Configure locales and locale metadata.
2. Generate translation files with the CLI (`docusaurus write-translations`) and commit the message catalog.
3. Translate content files and JSON labels.
4. Build each locale, or all locales, and inspect the locale root.
5. Record the source commit or hash that each locale was translated from. Without it you cannot tell a stale translation from a current one.
6. Review translations by a speaker; machine translation without review is a draft, not a translation.

### Known non-goals

The framework does not provide automatic locale detection (the hosting layer does) or slug translation (https://docusaurus.io/docs/i18n/introduction). Plan for stable English slugs under locale prefixes, and configure language negotiation or a locale picker at the host.

## Search indexing

Search is a build artifact and can be stale even when the site is fresh.

- Know which pages are indexed: versions, locales, drafts, unlisted pages and `noIndex` pages. Indexing every historical version can bury the current page; excluding everything old can hide the only answer.
- Keep the index deployment ordered with the content deployment. A new page with an old index is a silent miss.
- Test with a page from the oldest supported version and a translated page, not only the home page.
- For a hosted search service, check that the crawler reached the production URL after the deploy, not the preview.
- For a client-side local search, check that the index is rebuilt on version and locale changes and that its size is acceptable.
- De-index archived versions only when their pages are still reachable through an archive link.

## Checklist

- Versioning decision and freeze policy recorded.
- `versions.json`, versioned docs and versioned sidebars are consistent.
- Version dropdown resolves to real pages; old paths unchanged or redirected.
- Locale list, direction, language tag and fallback policy recorded per locale.
- Translation source commit recorded; no default-language file copied into a locale.
- Search returns a current page, an old-version page and a translated page.
