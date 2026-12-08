# Information architecture

Load this when deciding how content and actions are organized, labeled and found.

Information architecture (IA) is the structure that lets people find what they need and know where they are. It is upstream of layout and visual design.

## Inventory before structure

- List all content types, screens, data fields and actions.
- Record volume, owner, freshness and quality for each.
- Identify duplicates, orphans and missing content.
- Note which content is dynamic, translated, regulated or user-generated.

You cannot organize what you have not inventoried.

## Organization schemes

| Scheme | Use when | Example |
|---|---|---|
| Task-based | Users come to do something | "Create invoice", "Track shipment" |
| Topic-based | Users browse a body of knowledge | Help categories |
| Audience-based | Distinct groups need different things | "For patients" / "For clinicians" |
| Chronological | Time is the natural axis | Activity feed, history |
| Alphabetical | Lookup of known items | Directory, glossary |

Most products mix schemes. Decide the primary one and be consistent; a random mix confuses.

## Grouping

- Use card sorting with real users to learn their mental model (open sort to discover, closed sort to validate).
- Use tree testing to check whether people can find items in a proposed structure before building it.
- Prefer shallow, wide structures for browsing and deeper ones only where a hierarchy is genuinely understood.
- Label groups by what is inside, in the user's words.

## Labeling

- Use the vocabulary users use, not internal names.
- Keep one concept, one label across the product.
- Make links and headings meaningful out of context.
- Avoid clever or branded labels for utilitarian sections.

## Navigation

- Provide a clear primary navigation, local navigation and a sense of location (breadcrumbs, current state).
- Support deep links, back behavior and bookmarkable state.
- Provide search where the corpus is large, with filters and empty-result recovery.
- Make the current location visible.

## Findability checks

- Can a new user predict where a given thing lives?
- Is there more than one way to reach important content?
- Does the search find it by the user's term?
- Does the back button restore the previous place?

## URL and state

- URLs should be stable, readable and shareable.
- Filter and pagination state belongs in the URL where users may share or return.
- Breadcrumbs reflect the real hierarchy, not the click history.

## Common failures

| Failure | Symptom | Fix |
|---|---|---|
| Org-chart IA | Users cannot find things | Reorganize by user tasks |
| Too many top-level items | Overwhelming menu | Group and prioritize |
| Inconsistent labels | Users learn the same thing twice | Build a controlled vocabulary |
| No search recovery | Dead end on zero results | Suggest, spell-check, broaden |
| Buried content | High clicks to reach | Flatten or cross-link |

## Validation

Use tree tests, card sorts, first-click tests, search-log analysis and analytics navigation paths. Validate the structure before investing in visual polish.
