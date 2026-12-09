# Translation workflow

## The pipeline

1. **Author the source.** Freeze a source revision before translation starts, or accept that the translation targets a moving target and mark it outdated.
2. **Extract localizable units.** For structured content, a unit is a field, a rich-text block, a media caption or a label. Keep the unit's stable key, the content type, the field path and the surrounding context.
3. **Provide context.** Screenshots, field descriptions, the content type, the maximum length, the glossary and any do-not-translate list. Translators who see only a string will translate it wrong.
4. **Translate.** Use human translation, machine translation plus post-editing, or a mix. Record which method and which engine/model produced each unit.
5. **Review.** A fluent or native reviewer checks meaning, terminology, tone and completeness. Legal, safety or regulated text gets the required legal review.
6. **Validate.** Check placeholders, embedded markup, plural forms, length limits and forbidden terms before import.
7. **Import.** Write the translated units back to the right locale variant with the source revision they correspond to. A failed import must not leave a half-written document.
8. **Approve and publish.** Approval is bound to the imported revision. Publishing follows the editorial workflow's guards.
9. **Detect change.** When the source changes, mark dependent translations outdated and decide whether to block publish, warn, or keep the old translation until a new one arrives.

## States

| State | Meaning | May publish? |
|---|---|---|
| `missing` | No translation | Only if fallback policy allows |
| `machine` | Machine output, unreviewed | Usually no |
| `in_progress` | Being translated | No |
| `in_review` | Awaiting review | No |
| `approved` | Reviewed for this source revision | Yes |
| `outdated` | Source changed after approval | No for required fields; warn otherwise |

States are per locale variant or per localized field, depending on the granularity. Keep the source revision/hash next to each approved translation.

## Tooling

- **TMS/CAT tool**: manages translation memory, glossary, review and export. It is a dependency with its own access model and export format.
- **Translation memory**: reuses prior translations. It can propagate an error consistently; review still matters.
- **Glossary**: one term per concept per locale, with part of speech and context. Version it.
- **Machine translation**: fast draft, untrusted input. It can mistranslate names, legal terms and safety text; never auto-publish it.
- **Export format**: choose one that preserves keys, placeholders, markup and plural forms (for example XLIFF, ICU message files or structured JSON with context). Test a round trip on a sample.

## Round-trip fidelity

Before adopting a tool, export a document with:

- named placeholders (`{name}`, `%s`, `{{count}}`);
- plural and select forms;
- rich text with links, emphasis and embedded references;
- a block reference or media ID;
- a field with leading/trailing whitespace, quotes and a newline;
- RTL and mixed-direction text.

Translate nothing, re-import, and diff. Any loss is a defect in the format or the mapping, not in the translator.

## Review gates

- **Linguistic review**: fluent/native reviewer, terminology and style.
- **Domain review**: legal, medical, financial or safety owner for regulated content.
- **Product review**: does the translation fit the UI and the intent?
- **Technical validation**: placeholders, markup, length, encoding, direction.

Record who reviewed what, on which revision, and when. An approval without a revision is not evidence.

## Source-change handling

- Store the source revision or a hash of the localizable units with each translation.
- On source edit, recompute and mark mismatches `outdated`.
- Decide per field: block publish for required fields, allow fallback with a marker for optional ones, or keep the previous approved translation until replaced.
- Notify the responsible translator or queue, not the whole organization.

## Security

- Translation exports contain unpublished content. Treat them as confidential and restrict access.
- Translated rich text can contain markup. Sanitize on import with the same allowlist as the source.
- Machine translation and external tools are third parties: know where content is sent and what retention applies.
- Do not let a translator publish to a locale or tenant they are not authorized for.
