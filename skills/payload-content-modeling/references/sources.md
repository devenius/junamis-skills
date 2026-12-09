# Sources

Check date: **2026-12-09**. Documentation was read from the official Payload site on that date. Versions move quickly; re-verify before implementation.

## Version evidence

| Claim | Source | Value at check date | Caveat |
|---|---|---|---|
| Latest `payload` package | npm registry `https://registry.npmjs.org/payload/latest` | 3.95.0 | Research recorded 3.94.2; the installed lockfile is authoritative for a project. |
| License | npm metadata and `LICENSE.md` | MIT | Hosted Payload Cloud is a separate commercial product. |
| Node engines | npm metadata for `payload` 3.95.0 | `^22.23.5 \|\| ^24.22.3 \|\| >=26.13.1` | Declared by the package; the deployment target must also support it. |

## Official documentation

| Topic | URL | Used for |
|---|---|---|
| Fields overview | https://payloadcms.com/docs/fields/overview | Field types, names, defaults, validation, field hooks and access |
| Blocks field | https://payloadcms.com/docs/fields/blocks | Block config, `blockType`, `blockName`, references, conditional blocks, nested uniqueness |
| Collections | https://payloadcms.com/docs/configuration/collections | Collection options |
| Globals | https://payloadcms.com/docs/configuration/globals | Global options and single-document behavior |
| Localization | https://payloadcms.com/docs/configuration/localization | Field-level localization, fallback, retrieval, status localization beta |
| Drafts | https://payloadcms.com/docs/versions/drafts | `_status`, `draft` semantics, access control for drafts, scheduled publish |
| Uploads | https://payloadcms.com/docs/upload/overview | Upload options, image sizes, limits, restricted types, storage |
| Hooks overview | https://payloadcms.com/docs/hooks/overview | Hook families, blocking semantics, performance |
| Local API | https://payloadcms.com/docs/local-api/overview | Local operations and options used in examples |
| Access control | https://payloadcms.com/docs/access-control/overview | Default access and the Local API bypass |

## Related primary sources

- Payload repository: https://github.com/payloadcms/payload
- Payload releases: https://github.com/payloadcms/payload/releases
- JSON Schema specification: https://json-schema.org/specification
- RFC 9562 (UUIDs): https://www.rfc-editor.org/rfc/rfc9562.html

## Caveats

- Some behavior is adapter-dependent (indexes, transactions, reserved field names). Confirm against the configured adapter.
- Beta and experimental features (localized status, some admin APIs) can change in a minor release.
- Documentation pages occasionally disagree on defaults; read the installed config and package metadata.
