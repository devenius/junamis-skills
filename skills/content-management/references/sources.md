# Sources

Checked 2026-12-09. These are standards and stable references used by the `content-management` family; no vendor tutorial is treated as normative.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| OASIS, Content Management Interoperability Services (CMIS) | v1.1 plus Errata 01, OASIS Standard, 2015-09-19 | https://docs.oasis-open.org/cmis/CMIS/v1.1/CMIS-v1.1.html | Repository, document, folder, type and object-id concepts; content plus metadata; versioning services |
| W3C, SKOS Simple Knowledge Organization System Reference | W3C Recommendation, 2009-08-18 | https://www.w3.org/TR/skos-reference/ | Concept schemes, preferred/alternate labels, hierarchy, collections and mapping for taxonomy |
| Tim Berners-Lee, Cool URIs don't change | 1998 | https://www.w3.org/Provider/Style/URI | Stable identifiers and avoiding changeable information in URLs |
| IETF, RFC 9562 (UUIDs) | May 2024; obsoletes RFC 4122 | https://www.rfc-editor.org/rfc/rfc9562.html | Opaque stable identifiers, time-ordered UUIDv7, unguessability and DB considerations |
| JSON Schema, Specification | Draft 2020-12 (current at check date) | https://json-schema.org/specification | Describing and validating a content schema |

## Caveats

- CMIS is an enterprise content-management interoperability standard, not a mandate for any modern headless CMS. Use it for vocabulary (repository, object, type, object id), not as an implementation requirement.
- SKOS is an RDF/OWL model. Its value here is the taxonomy vocabulary, which can be mapped onto a CMS's own concept tables.
- RFC 9562 is a technical identifier specification. Whether a project should use UUIDs, ULIDs, cuid2 or a CMS-assigned ID is a project decision; the requirement is opacity and stability, not one algorithm.
- JSON Schema versions change; record which draft the project actually uses before generating or validating schemas.
- None of these sources describes a specific CMS's draft/publish semantics. Read the detected platform's own versioned documentation for that, and date the claim.
