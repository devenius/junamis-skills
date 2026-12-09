# Draft, publish and preview

Load this when designing publication states, versioning, preview access or scheduled release.

## Separate the concepts

A CMS often uses one word for several different things. Name them explicitly:

- **Entry state**: the editorial status of a document (draft, in review, approved, published, archived).
- **Version**: an immutable snapshot of the fields at a point in time.
- **Publication**: the act of making a version visible to a channel.
- **Visibility**: who can read a given version (public, authenticated previewer, role-restricted).
- **Schedule**: when a publication becomes effective and when it expires.

A boolean `published` collapses all five and usually fails. Prefer an explicit state plus a published version pointer.

## A workable lifecycle

```text
draft -> in_review -> approved -> scheduled -> published -> archived
          ^              |            |
          |              v            v
          +----------- changes     cancelled
```

Rules to decide:

| Rule | Safe default | Why |
|---|---|---|
| What does a reader see? | The latest published version, never the working draft | Prevents leaks and non-reproducible output |
| Can a published version change? | No; publish a new version | Citations, caches and audits depend on history |
| What happens on unpublish? | Move to archived or withdrawn with a reason | Silent 404s are hard to diagnose |
| Who may preview? | Authenticated editors with the needed role | Drafts may contain embargoed or personal data |
| How long does a preview link live? | Short-lived, signed, noindex | Prevents accidental sharing and indexing |
| What happens to scheduled items when the job fails? | Alert, retry idempotently, show the pending state | Silent missed publication is a common incident |
| Can two editors edit at once? | Detect conflict by version; require a merge decision | Last-write-wins loses work |

## Versioning choices

- **Snapshot whole documents** when entries are small and rendering needs one consistent object. Simpler and easy to reproduce.
- **Delta or patch history** when entries are large or many fields change rarely. Smaller, but requires replay and conflict handling.
- **Hybrid**: snapshot on publish, patch while drafting. Common and practical.

Whatever the choice, store the author, timestamp, reason and the resulting version. A version that cannot be rendered by the current template is a latent outage; keep the template version or a compatibility layer.

## Preview

Preview is a read path with different trust:

1. Require authentication and the editor role; a secret URL alone is weak.
2. Do not write previews into the public cache or search index.
3. Render with the same template as production where possible, so preview is honest.
4. Allow previewing a specific version and a specific locale, not only "latest".
5. Log preview access when content is sensitive.
6. Never point preview at production credentials or production media buckets.

## Scheduled publication

Scheduling is a job, so treat it like one: idempotent, observable, bounded and retryable. Record the intended time in UTC, the actor who scheduled it, and the version to publish. A missed run should be visible on a dashboard, not discovered by a reader.

## Release sets

When several entries must go live together (a campaign, a product launch), publish a named release containing their versions rather than toggling entries one by one. A release gives an atomic story, an audit record and a rollback target.

## Completion checks

- A draft is absent from every public path and present in authenticated preview.
- A published version is immutable; editing creates a new version.
- Unpublish, archive and schedule each have a defined reader-visible result.
- Preview is not indexed, not cached publicly and not served unauthenticated.
- A failed scheduled job is detected and retried without double publication.
