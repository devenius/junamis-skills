# Content boundaries: separating content from presentation

Load this when a content model is entangled with one template, or when the same entry must serve several channels.

## The boundary test

A field is content when a different presentation would still need it. A field is presentation when only the rendering decides it.

| Question | Content | Presentation |
|---|---|---|
| Would a mobile app, feed or email need it? | Yes: title, summary, author, dates, media, relations | No: column width, color, card versus list |
| Does an editor decide it per entry? | Often yes | Usually a template or design-system decision |
| Does it change when the design changes? | No | Yes |
| Is it needed to find, filter or relate entries? | Yes | No |
| Would losing it break a consumer or a citation? | Yes | Rarely |

A "hero" is a good example. The image, alt text, caption and credit are content; whether it is full-bleed, cropped or beside the text is presentation. Store the former, decide the latter in the template.

## Model boundaries

Draw the boundary around a thing someone edits and publishes as a unit:

- A **document** (page, article, product, event) is the unit of identity and publication.
- A **collection** groups documents of one shape; it is not a folder that changes their identity.
- A **component or block** is a reusable structured fragment (callout, CTA, embed, rich-text section) with its own contract.
- A **taxonomy** classifies documents across collections; it is not a field duplicated on every document.

If two types share most fields but differ in lifecycle (for example a job posting expires, a page does not), prefer two types or an explicit status over one type with many optional fields. If they differ only in presentation, keep one type.

## Structured versus rich text

Prefer typed fields for data a machine must use: dates, prices, people, locations, related entries, media. Prefer rich text for prose whose structure is genuinely editorial.

When rich text is necessary:

- constrain the allowed node and mark set to what the renderer supports;
- keep embeds as references to entries or assets, not pasted HTML;
- require alt text and link text at the point of authoring;
- sanitize on render with an allowlist, because stored content is still untrusted.

Do not put a whole page in one rich-text blob and then parse it in the template. That recreates a CMS inside a string.

## Multi-channel delivery

For each consumer, list the fields it needs and the shape it expects:

| Consumer | Typical needs | Avoid |
|---|---|---|
| Web page | All rendered fields, SEO metadata, canonical URL | Template-specific markup in the entry |
| Mobile app | Stable IDs, compact summary, image variants | Assuming web HTML renders |
| Feed or newsletter | Title, summary, absolute links, dates | Relative URLs and interactive embeds |
| Search index | Searchable text, facets, taxonomy, visibility | Draft or private fields |
| API partner | Contracted fields with versions | Leaking admin-only fields |

When two consumers disagree, the content model is usually missing a distinction. Add a field or a variant rather than teaching the template to guess.

## Boundary smells

- A field named after a CSS class or a slot position.
- A template that string-splits a field to recover structure.
- The same fact stored in a field and hardcoded in a component.
- A "page" type whose optional fields describe three unrelated things.
- Editors pasting tables or layout into rich text because no block exists.
- A consumer that must know the CMS's database schema to read content.
