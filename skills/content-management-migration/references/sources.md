# Sources

Verified 2026-12-09 by fetching each URL. This skill is technology-agnostic, so the platform sources are representative examples of export/import tooling, not a claim that one product is canonical. Versions move; re-check the installed release before quoting a flag.

## Standards and web behavior

| Source | Version / date | What it supports |
|---|---|---|
| IETF, *RFC 9110: HTTP Semantics* — https://www.rfc-editor.org/rfc/rfc9110.html | RFC 9110, June 2022 (STD 97) | Definition of `301`, `302`, `303`, `307`, `308`; permanent redirects; method handling; `Location` header. |
| MDN, *Redirections in HTTP* — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections | Last modified 2026-08-27 | Practical difference between permanent and temporary redirects; `301` may change non-GET to GET, `308` preserves method and body; redirect loops; server configuration examples. |
| Google Search Central, *How to move a site* — https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes | Accessed 2026-12-09 | Server-side permanent redirects for site moves; URL mapping; avoid chains; keep redirects at least a year; update canonicals and sitemaps; staging `noindex` removal; monitor traffic. |

## Representative platform tooling

| Source | Version / date | What it supports |
|---|---|---|
| WP-CLI, *wp export* — https://developer.wordpress.org/cli/commands/export/ | Last modified 2026-12-09 | WXR export includes authors, terms, posts, comments and attachments, but not site configuration or the attachment files themselves; options for filtering and file splitting. |
| Contentful, *Import and export content with the Contentful CLI* — https://www.contentful.com/developers/docs/tutorials/general/import-and-export | Accessed 2026-12-09 | Export/import of content models, entries and assets; drafts excluded by default; version history, releases, tasks and workflows are not migrated; webhook credentials are not exported; author history is lost when importing under one token. |
| Strapi, *Command Line Interface* — https://docs.strapi.io/dev-docs/cli | Accessed 2026-12-09 | `strapi export`, `import` and `transfer`; archive contains configuration, entities, links and schemas; encryption/compression options; import deletes existing data unless scoped; optional checksum verification for assets. |
| Payload CMS, *Migrations* — https://payloadcms.com/docs/database/migrations | Accessed 2026-12-09 | `up`/`down` migration functions; transactions and adapter differences; `migrate`, `migrate:status`, `migrate:down`, `migrate:refresh`; environment-specific migration pitfalls. |

## Notes on claims

- Redirect code semantics come from RFC 9110 and MDN; search-engine behavior comes from Google's site-move guidance and is advisory, not a guarantee of ranking.
- The platform entries illustrate common capabilities (partial exports, missing media, destructive imports, non-transactional adapters). They are not endorsements and should not be generalized to every release.
- No benchmark, success rate or vendor migration claim is repeated here.
