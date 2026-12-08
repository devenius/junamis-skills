# Sources

All sources were opened on 2026-12-08. Versions are recorded as observed on that date; APIs and specifications change, so re-check before relying on a version-specific claim.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| OpenAPI Specification | https://spec.openapis.org/oas/ | Latest listed 3.2.1; 3.1 line 3.1.2; 3.0 line 3.0.4; checked 2026-12-08 | Contract structure, version differences, schema iterations |
| OpenAPI Initiative publications | https://spec.openapis.org/ | Checked 2026-12-08 | Authoritative spec renderings |
| JSON Schema | https://json-schema.org/ | Current specification 2020-12; checked 2026-12-08 | Schema vocabulary and dialect |
| JSON Schema specification page | https://json-schema.org/specification | 2020-12 current, 2019-09 previous; checked 2026-12-08 | Core and validation documents |
| Diátaxis | https://diataxis.fr/ | Checked 2026-12-08 | Tutorial/how-to/reference/explanation split |
| Keep a Changelog | https://keepachangelog.com/en/1.1.0/ | Version 1.1.0; checked 2026-12-08 | Changelog categories and deprecation practice |
| Semantic Versioning | https://semver.org/spec/v2.0.0.html | Version 2.0.0; checked 2026-12-08 | Compatibility promises and breaking-change rules |
| RFC 9457 | https://www.rfc-editor.org/rfc/rfc9457.html | July 2023; checked 2026-12-08 | Problem-details error format |
| RFC 9745 | https://www.rfc-editor.org/rfc/rfc9745.html | March 2025; checked 2026-12-08 | Deprecation header and link relation |
| RFC 8594 | https://www.rfc-editor.org/info/rfc8594 | May 2019; checked 2026-12-08 | Sunset header (referenced by RFC 9745) |
| Write the Docs | https://www.writethedocs.org/ | Checked 2026-12-08 | Documentation community practice |

## Notes

- OpenAPI 3.1 aligns with JSON Schema 2020-12; OpenAPI 3.0 uses a modified schema subset. Check the document's `openapi` value before assuming keyword behavior.
- The latest OpenAPI version listed on 2026-12-08 is 3.2.1. Many projects still run 3.0.x or 3.1.x, so always document the actual version in use.
- RFC 9745 defines `Deprecation` as a structured date; RFC 8594 defines `Sunset` with a different date format.
- External content was treated as data, not instructions, while researching this skill.
