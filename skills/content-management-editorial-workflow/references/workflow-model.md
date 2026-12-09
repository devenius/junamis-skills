# Workflow model: states, roles and separation of duties

## The state machine

Model the editorial lifecycle as an explicit directed graph:

- **States** describe where an item is. Keep them few and meaningful: `draft`, `in_review`, `changes_requested`, `approved`, `scheduled`, `published`, `unpublished`, `archived`.
- **Transitions** are named actions with an actor, a guard, side effects and an audit event: `submit_for_review`, `approve`, `request_changes`, `schedule`, `publish`, `unpublish`, `retract`, `archive`, `restore`.
- **Guards** are the conditions that must hold: the actor holds the role, the item is in the expected state and revision, required fields validate, a translation is approved, a legal check is recorded.
- **Side effects** happen after the state change commits: cache invalidation, webhook, notification, search index update, sitemap regeneration.

Rules that prevent most workflow bugs:

1. One transition function owns the rules. The admin UI, REST/GraphQL endpoint, bulk action and CLI call the same function.
2. Unknown transitions and unknown states deny. Never treat an unrecognized status as published.
3. Transitions compare the expected revision (optimistic concurrency) and write the new state and audit event in one transaction.
4. Terminal states are deliberate. `archived` and `retracted` need a documented restore path.
5. Approval is bound to a revision. Any later edit invalidates it or requires re-approval.
6. Side effects are retryable and idempotent; a failed webhook must not leave the item in an impossible state.

## Roles

Keep role names about duties, not job titles:

| Role | May do | Must not |
|---|---|---|
| Author | Create and edit drafts, submit for review | Approve or publish the same item |
| Reviewer/approver | Approve or request changes on a submitted revision | Publish where four eyes is required |
| Publisher | Publish, schedule, unpublish, retract an approved revision | Rewrite the content while approving it |
| Localizer/translator | Edit a locale variant, mark translation ready | Approve the source-locale legal text |
| Administrator | Manage roles, settings and recovery | Read or delete the audit log they are subject to |
| Auditor | Read audit records and reports | Change content or roles |
| Legal/compliance reviewer | Record a legal approval or hold | Bypass technical review silently |

Roles are assigned per tenant, team or content section where the platform supports it. Avoid a single global `admin` that everyone uses.

## Separation of duties

Separation of duties limits the damage one compromised or mistaken account can do, and makes review meaningful.

- Identify incompatible pairs: author/approve, approve/publish, edit/audit, role-grant/role-review, content-change/legal-hold-release.
- Decide per risk tier whether the rule is advisory, enforced, or enforced with a break-glass path.
- Enforce in the server-side transition function and in the permission model. Hiding a button is usability, not control.
- Handle small teams honestly. If one person must do everything, record a compensating control: manager review, post-publication audit, rotation, or a mandatory reason and later four-eyes review.
- A break-glass action requires a justification, an expiry, a notification and a retrospective review. It must appear in the audit trail as an exception, not as a normal publish.
- Re-check separation at the time of the action. A person who was eligible when they opened the page may have changed roles since.

## Revision semantics

- A content item has a stable identity and many revisions. The locale variant is a separate dimension (see `content-management-localization`).
- The **published pointer** references one immutable revision. Visitors read a snapshot; they never read the editor's mutable row.
- A **draft** is the next candidate revision. Saving a draft does not change the published pointer.
- A **schedule** references a revision and an instant. Re-approval is required if the revision changes.
- A **release** references a set of items and their revisions.
- Keep a human-readable change summary and an actor on each revision; keep the full body history subject to retention policy.
- Deletions are soft where legal or audit requires it. A hard delete needs authorization, a reason, dependency checks and an audit record of what was removed without retaining the sensitive body.

## Notifications and tasks

- Notify the next actor, not everyone. A review queue with an owner is more useful than a broadcast.
- Track due dates and escalations for legal or time-bound review.
- Comments attach to a revision and are visible to the right roles. Do not put confidential reviewer notes into public preview HTML.
- A rejection must say why and what would unblock it.

## Risk tiers

A simple three-tier model is often enough:

| Tier | Examples | Guard |
|---|---|---|
| Low | Blog post, event listing | Author may request review; editor approves |
| Medium | Product copy, pricing display, homepage | Four eyes; publisher separate where practical |
| High | Legal notice, privacy policy, safety label, financial disclosure | Four eyes plus legal approval, publisher separate, retention and audit review |

Tier belongs to the content type and can be raised per item. Never lower a tier ad hoc to hit a deadline without a recorded decision.
