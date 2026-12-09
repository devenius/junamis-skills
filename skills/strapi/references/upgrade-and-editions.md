# Strapi upgrades and editions

Checked 2026-12-09. Latest 5.x release at the check date: **5.66.0** (published 2026-12-09). The previous patch, 5.65.0, was published 2026-12-02. Patch releases are frequent; re-check before acting.

## Release model

- Strapi 5 is the supported major line. Strapi v4 is deprecated and end of support; v4 documentation lives at https://docs-v4.strapi.io.
- Releases are frequent 5.x minors and patches. SQLite, MySQL, MariaDB, PostgreSQL and Node support windows move with them.
- Announcements appear in the terminal, the admin panel and GitHub release notes. Always read the release notes for the target version, not just the version number.
- The upgrade tool (`@strapi/upgrade`) updates dependencies and applies codemods. It handles v4-to-v5 and 5.x-to-later-5.x, but it does not replace reviewing breaking changes.

## Before upgrading

1. Record the from-version and to-version, the edition, Node version, database and plugins.
2. Read the release notes for every version in between and the upgrade guide.
3. Back up the database **and** the media store together. A database dump without uploads is not a restore.
4. Upgrade and boot on a copy against a copy of the database.
5. Grow the test: build the admin, start the server, log in, read and write one entry per content type, and exercise the content API as anonymous and as a token.
6. Compare row counts, schema, media references and published/draft status afterwards.
7. Deploy with a rollback plan and a maintenance window if a migration runs at boot.

## What commonly breaks

| Area | Change to check | Why it bites |
|---|---|---|
| Data model | v4 entities became v5 documents with `documentId`, locales and draft/published versions | Client code and third-party integrations that use numeric `id` break |
| API shape | Flattened REST/GraphQL responses | Front ends written for `data.attributes` break |
| Service APIs | Entity Service deprecated; core services use the Document Service | Custom code and plugins calling old methods break |
| Components and dynamic zones | Returned without an `id`; no shared population strategy | Snapshot code and populate calls break |
| Lifecycle hooks | Triggered differently through Document Service methods; bulk methods skip `*Many` hooks | Code relying on hooks for side effects silently stops running |
| i18n | Part of the core; `locale=all` cannot query all locales | Queries and scripts break |
| `publicationState` | Removed; replaced by `status` and `publicationFilter` | Old query parameters are ignored |
| Reserved names | `status` is reserved with Draft & Publish | Schema changes fail or conflict |
| SQLite/MySQL clients | Only `better-sqlite3` and `mysql2` are supported | Old driver packages fail |
| Admin | React Router DOM 6, Vite bundler, rewritten edit/list layouts | Custom admin code breaks |
| Node | 5.48.1+ recommends Node 24, minimum 22 | An older Node fails to run or is unsupported |

Boot failures after an upgrade are usually a schema problem (a relation inverse without an owner, a dynamic zone listing a missing component, a reserved attribute) or a stale build. Read the error text: Strapi now refuses to boot with a specific message instead of failing at request time.

## Community, Growth, Enterprise and Cloud

The plan comes from a CMS license key and works the same on self-hosted and Strapi Cloud projects. Hosting and CMS plan are separate choices.

| Feature | Community | Growth | Enterprise |
|---|---|---|---|
| Admin panel, Content Manager, Content-Type Builder | Yes | Yes | Yes |
| Draft & Publish, i18n, Media Library, RBAC, Users & Permissions, API tokens, custom fields | Yes | Yes | Yes |
| Data management (export/import/transfer) | Yes | Yes | Yes |
| Preview | Yes | Yes, plus Live Preview | Yes, plus Live Preview |
| Content History | No | 14-day retention | 30 days, up to 90 |
| Releases | No | Yes | Yes |
| Strapi AI | No | AI Growth, 1,000 credits/month | Paid add-on, Strapi AI Enterprise |
| Single Sign-On | No | Add-on | Yes |
| Audit Logs | No | No | Yes |
| Review Workflows | No | No | Yes |
| Enterprise plugins | No | No | Yes |

Strapi Cloud has its own hosting plans (Starter, Pro, Business) that set resources such as API requests, storage and backups; those plans do not include Growth or Enterprise CMS features. The Community edition is the MIT-licensed core; `ee/` code is separately licensed. This is an engineering boundary, not license advice: confirm any licensing question with the actual license text or counsel.

## Practical guidance

- Prefer the latest 5.x patch for a new project, and a version the project can actually deploy for an existing one.
- Pin the Strapi packages and the Node line together in `package.json` and CI.
- Upgrade in small steps with the upgrade tool, review the diff, and keep generated types regenerated.
- Do not build a required feature on a paid plan you do not have a license for. State the fallback.
- After the upgrade, re-check every custom plugin and admin extension: they are the most likely unmaintained breakage.
