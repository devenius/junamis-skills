# Sources

Checked 2026-12-09. Standards and stable references for content modeling; vendor tutorials are not treated as normative.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| JSON Schema, Specification | Draft 2020-12 (current at check date) | https://json-schema.org/specification | Field contracts, validation, versioned schemas |
| W3C, SKOS Simple Knowledge Organization System Reference | W3C Recommendation, 2009-08-18 | https://www.w3.org/TR/skos-reference/ | Concept schemes, labels, hierarchy, collections, mapping for taxonomy |
| IETF, RFC 9562 (UUIDs) | May 2024; obsoletes RFC 4122 | https://www.rfc-editor.org/rfc/rfc9562.html | Stable identifiers, UUIDv7 time ordering, opacity, DB considerations |
| IETF, RFC 6902 (JSON Patch) | April 2013 | https://www.rfc-editor.org/rfc/rfc6902.html | Expressing document-level changes for migrations |
| IETF, RFC 7396 (JSON Merge Patch) | October 2014 | https://www.rfc-editor.org/rfc/rfc7396.html | Merge-style document changes and their null-removal semantics |
| OASIS, CMIS v1.1 | OASIS Standard plus Errata 01, 2015-09-19 | https://docs.oasis-open.org/cmis/CMIS/v1.1/CMIS-v1.1.html | Document, folder, type, object-id and versioning vocabulary |

## Caveats

- JSON Schema drafts differ in keywords and semantics; confirm which draft the project's validator implements before writing `$schema`-specific features.
- SKOS is an RDF/OWL vocabulary. Map its concepts onto the CMS's own structures rather than assuming an RDF store.
- RFC 9562 defines UUID formats and best practices; it does not mandate UUIDs for content. ULID, cuid2 or a CMS ID may be appropriate. The required properties are uniqueness, opacity, stability and non-reuse.
- JSON Patch and JSON Merge Patch describe *how* to change a document, not *which* documents to change or how to map values. They are tools inside a migration, not a migration plan.
- CMIS describes enterprise content repositories; modern headless CMSes may use different terms for the same ideas. Use it for shared vocabulary, not as an implementation checklist.
- No source here defines a specific CMS's block, relation or localization behavior. Read the detected platform's versioned documentation and date the claim.
