# Project records

`docs/records/` is the standard registry for project decisions, research,
reviews, releases, incidents, performance notes, design notes, and environment
reports.

- Every entry has the same layout: `_schema.md`.
- `INDEX.md` is generated from frontmatter.
- Reader agents read `INDEX.md` and one summary, not the whole folder tree.
- `context-keeper` owns the registry.
- The researcher writes only under `docs/research/`.

Commands:

```bash
junamis-skills records index --dir <project>
junamis-skills records check --dir <project>
junamis-skills records new --kind decision --title "..." --dir <project>
```
