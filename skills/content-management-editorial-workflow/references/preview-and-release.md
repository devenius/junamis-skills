# Preview, scheduling and content releases

## Preview

Preview lets an editor, reviewer, translator or legal reviewer see unpublished content in its real presentation. It is also the most common place unpublished material leaks.

Design requirements:

- **Same renderer as production.** Preview must exercise the real templates, components, field rendering and direction. A separate simplified preview lies about what will ship.
- **Authentication and authorization per item.** The viewer must be allowed to see this item in this locale. A shared preview password is not per-item authorization.
- **Short-lived, scoped tokens.** Prefer a signed token bound to item, revision, locale, viewer and expiry. Do not put long-lived secrets in shareable links; if link sharing is required, make it explicit, revocable and logged.
- **Not indexable, not cacheable.** Send `noindex` and the appropriate robots directive, avoid public sitemaps and feeds, use `Cache-Control: private, no-store`, and never put preview URLs in navigation or search indexes.
- **No mixed leakage.** Preview pages may embed navigation, related items, menus or media that are themselves unpublished. Resolve every embedded reference with the same visibility rules.
- **Embargo awareness.** A preview of embargoed content is still confidential. Restrict it more tightly than an ordinary draft and log access.
- **Watermark and provenance.** A visible banner and a revision identifier make it obvious that the page is not live and help a screenshot be traced.
- **No side effects.** Previewing must not trigger publish webhooks, send subscriber email, update the search index or increment public analytics as if it were a visit.

Test preview with: anonymous request, logged-in low-privilege user, authorized reviewer, expired token, wrong locale, embedded unpublished image and a search crawler user agent.

## Scheduling

Scheduling is a time problem disguised as a CMS feature.

- Store an absolute instant with an explicit offset (for example RFC 3339 `2027-03-14T09:00:00-04:00`) or store UTC plus the intended IANA zone. Never store a naked local string.
- Display the time in the editorial team's zone, and show the resolved instant so a distributed team agrees.
- Use the IANA time zone database for the location. A "9:00" that falls in a daylight-saving gap or repeats during a fall-back needs a documented rule (shift forward, choose the first occurrence, or reject).
- The job should be idempotent per item and revision. A retry, a duplicated worker or an overlapping cron must not publish twice or send duplicate notifications.
- Re-check state, revision, approval and cancellation inside the worker at execution time. Checking only when the job is enqueued allows a cancelled or superseded item to publish.
- Define past-due behavior: publish immediately, skip, or alert. Silent skipping hides missed launches; silent immediate publish can surprise editors.
- Provide cancellation and rescheduling, and show scheduled items in the editorial calendar.
- Keep the scheduler's clock synchronized and monitor missed runs.

Test: a time in each DST direction, a past-due job, a cancelled job whose worker still runs, a duplicate worker, a revision changed after scheduling, and a job that fails and retries.

## Content releases

A release is a coordinated publication of many items, often across locales and content types. Treat it as an entity with its own lifecycle, not a tag.

A release should record:

- name, owner, purpose and target window;
- the items and the exact revision of each, including locale variants and dependent media;
- the approvals required for the whole release and for high-risk members;
- the ordering or atomicity requirement (all-or-nothing, ordered, or best effort);
- a freeze rule: what changes after freeze require a new approval;
- the rollout plan and communication;
- the rollback plan: which previous revisions are restored and how caches and redirects are handled.

Implementation choices:

| Strategy | Property | Risk |
|---|---|---|
| Atomic transaction | Everything visible at once | Long transactions, platform limits, media/CDN not transactional |
| Ordered stages | Enables dependencies (media, then pages, then navigation) | A middle failure leaves a visible partial state |
| Flagged activation | Publish behind a flag and enable together | Flag drift; content visible if the flag is misconfigured |
| Resumable release | Records per-item outcome and continues | Requires idempotency and a clear operator view |

For any strategy, record per-item outcome, alert on partial failure, give the operator a resume or rollback action, and make the public state verifiable after the release.

## Rollback and retraction

- **Rollback** restores the prior published set. It must restore pointers, not re-run the editorial workflow backwards, and it must invalidate caches and search indexes.
- **Retraction** removes content for legal, safety or accuracy reasons. It needs an emergency path that does not wait for a full review, plus a reason, an actor, an audit event and a follow-up review.
- Decide what a retracted URL returns: a 404/410, a correction notice, or a redirect. Keep the decision in the runbook.
- A takedown deadline may be legal. Record the clock start and the actual removal time.

## Operational evidence

Keep a dashboard or report for: items stuck in each state, oldest pending review, upcoming schedules, failed jobs, partial releases, emergency retractions and audit-log health. A workflow nobody can observe is a workflow nobody can trust.
