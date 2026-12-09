---
name: content-management-editorial-workflow
description: "Use when content moves through people before it goes live: drafting a review and approval model, separating author, editor, approver and publisher duties, designing authenticated preview, scheduling publication, bundling a content release, or making editorial actions auditable and reversible. Technology-agnostic; applies to any CMS, headless API or in-house content store."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: content-management
  category: product-integrations
  kind: capability
---

# Editorial workflow and content releases

## Purpose and activation

Turn "who can publish what, when, and how do we undo it" into an explicit, testable state machine with roles, guards, preview, scheduling, releases and an audit trail. The deliverable is a documented workflow model, a separation-of-duties matrix, a preview and publication design, and evidence that every transition behaves as specified.

Activate when:

- a draft/review/approve/publish process is being designed or repaired;
- authors can publish without review, or one person can author, approve and publish high-risk content;
- unpublished or embargoed content must be previewed safely before launch;
- publication is scheduled across time zones, or a campaign publishes many items together;
- a content release needs a freeze, an ordered rollout, or a rollback;
- an editor asks who changed what, when, or why a page disappeared;
- legal, compliance or brand review is part of the content lifecycle;
- an incident requires an emergency unpublish that the normal workflow blocks.

Inspection is read-only. The user changes roles, content and configuration; this skill defines the model and the checks, and reports only evidence actually produced.

## When not to use

- **The content schema itself** (fields, blocks, references, taxonomy). Use `content-management-modeling`.
- **Translating content and choosing locales.** Use `content-management-localization`; this skill covers the review states a translation passes through.
- **Moving content between systems.** Use `content-management-migration`.
- **The identity provider, sessions or the general permission engine.** Use `authentication` and `authentication-authorization`; this skill defines the editorial roles and separation rules those systems enforce.
- **A platform's own admin UI, hooks or capability names.** Use the detected platform family (for example a CMS-specific skill) once it exists; record the gap rather than inventing its API.
- **Writing the marketing copy, legal text or brand voice.** This skill governs the process, not the prose.
- **General incident response or deployment rollback.** Use `reliability-incident-response` and `reliability-rollback`; here the concern is the content release.

## Project discovery

Record evidence before proposing states or roles.

| Area | Evidence to collect |
|---|---|
| Platform and version | CMS/product and major, headless vs coupled, API and admin surface, upgrade model. |
| Content types | Each type, its risk tier (marketing, product, legal, regulated, user-generated), and who owns it. |
| Current lifecycle | Existing statuses, flags, draft/published columns, version tables, and the transitions the code actually allows. |
| Roles and people | Role catalog, groups, per-item permissions, teams, external agencies, and who holds admin. |
| Separation rules | Which actions must never be performed by the same person, and whether that is policy, law or habit. |
| Preview | How preview is rendered, who can reach it, whether it is indexed, and whether it uses the production renderer. |
| Scheduling | Scheduler/job runner, time zone handling, retries, cancellation, past-due behavior, and who can schedule. |
| Releases | Whether coordinated releases exist, how items are bundled, frozen, ordered and rolled back. |
| Audit | What is logged today, where, for how long, who can read or delete it, and whether it is tamper-evident. |
| Localization and dependencies | Locale variants, translation gates, referenced media or documents that must publish together. |
| Constraints | Legal retention, embargoes, accessibility obligations, release windows, staff size, and the acceptance test. |

Read the actual authorization code and audit configuration. Do not assume a role named `editor` has the permissions its name suggests.

## Workflow

1. **Classify content by risk, not by type name.** A blog post, a price change, a privacy notice and a product safety label need different review depth. Record the tier per content type and let it drive guards.
2. **Write the state machine before code.** Name every state (`draft`, `in_review`, `changes_requested`, `approved`, `scheduled`, `published`, `unpublished`, `archived`) and every transition with its actor, guard, side effects and terminal behavior. Reject undefined transitions by default.
3. **Define roles and a separation-of-duties matrix.** At minimum distinguish author, reviewer/approver, publisher and administrator. For high-risk tiers require a different person to approve than to author, and a different person to publish than to approve where the organization needs four eyes. Document compensating controls when staff are too few.
4. **Separate the draft from the published snapshot.** Editing must create a new revision; publishing points the live version at an immutable snapshot. A scheduled or approved item references a specific revision, not "whatever is there at the time".
5. **Design preview as a controlled surface.** Use the production rendering path, require authentication and per-item authorization, mark responses `noindex` and non-cacheable, use short-lived tokens, and never expose unpublished, embargoed or personally sensitive content through a public URL, sitemap or search API.
6. **Design scheduling around instants, not wall-clock strings.** Store an absolute instant (UTC plus offset) and display it in the editorial time zone; use the IANA time zone rules for the location. Decide behavior for past-due jobs, daylight-saving gaps and repeats, cancellation, retry and duplicate execution.
7. **Design releases as a first-class unit.** A release groups items, pins their revisions, records approvals, and has an ordered or atomic rollout, a freeze window, a communication plan and a rollback. Do not make a release merely a label on independent schedules.
8. **Make audit append-only and complete.** Record actor, action, object and revision, before/after summary, timestamp, reason and request origin for every transition, role change and privileged read. Protect the log from the administrators it records, define retention and legal hold, and audit access to the log itself.
9. **Bridge to translation and dependencies.** Decide whether a locale must be approved before publish, and whether linked media, referenced documents or navigation entries must be published in the same transaction or release.
10. **Build the test matrix.** For each role and tier, assert allowed and denied transitions, including self-approval, stale edits, preview leakage, scheduled DST edges, cancelled jobs, partial release failure, rollback and audit reconstruction.
11. **Roll out safely.** Backfill existing statuses, run the new guards in report-only mode, then enforce. Keep an emergency path with justification and audit, and document how to retract content within the legal deadline.

### State model selection

| Model | Choose when | Cost |
|---|---|---|
| Publish toggle with revisions | Small team, low-risk content, review happens socially | Little structure; easy to bypass |
| Multi-stage review workflow | Brand, product or legal review is required per item | More states and notifications; must prevent dead ends |
| Release bundles on top of review | Campaigns, coordinated launches, regulated publications | Freeze, ordering and rollback complexity |
| Workflow with risk tiers | Mixed content where legal content needs stricter guards | Two rule sets to keep coherent |

Start with the smallest model that expresses the real rules. Add a state only when a distinct actor, guard or side effect exists.

### Separation-of-duties levels

| Level | Rule | Use when |
|---|---|---|
| Advisory | Same person may approve; the UI warns | Low-risk editorial content |
| Enforced four-eyes | Approver must differ from author | Public statements, pricing, policy |
| Enforced with publisher | Publisher differs from approver | Regulated, financial or legal content |
| Break-glass | One person may bypass with a recorded reason and later review | Incident or deadline; never silent |

## Correctness, security and operations

**Correctness**

- One component owns the state transition. A UI button, an API endpoint and a bulk import must not each implement their own rules.
- Transitions are atomic and compare the expected revision, so two editors cannot silently overwrite each other.
- A published version is immutable. Editing a live item creates a draft; it never mutates what visitors see until a new publish.
- Scheduled publication pins the approved revision. If the item changes after scheduling, the schedule is either cancelled or explicitly re-approved.
- Unpublish, retract and archive are real transitions with their own authorization, cache invalidation and redirect behavior.
- A release failure is visible and recoverable: record which items published, which failed, and what state the release is in.

**Security**

- Authorize every transition on the specific item and tenant, not only on the route or menu.
- Deny by default: unknown state, missing role, expired approval or failed lookup denies.
- Preview is unpublished content: protect it like the admin surface. Do not rely on an unguessable URL alone.
- Enforce separation of duties server-side; hiding a button is not a control.
- Bound break-glass: justification, expiry, notification and retrospective review.
- Audit logs are sensitive: restrict reads, redact secrets and unnecessary personal data, and make tampering detectable.
- Embargoed content must not leak through APIs, feeds, sitemaps, search indexes, caches, emails or logs.

**Operations**

- Emit metrics for publish latency, failed or late scheduled jobs, items stuck in review, release failures and emergency retractions.
- Alert on missed schedules and on repeated publish failures, with an owner.
- Keep job execution idempotent with an idempotency key per item and revision; retries must not publish twice or skip an item.
- Synchronize clocks and store timestamps with an explicit offset.
- Back up content, versions and audit data; test restore and rollback, not only backup.
- Document the emergency takedown path and its legal deadline.

**Version-dependent advice.** Status fields, version tables, schedulers, webhook delivery and audit plugins differ by product and major version. Confirm the deployed version and read its documentation before naming a mechanism.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Self-approval | The author's item goes live without independent review | Enforce approver ≠ author for the tier; add a denial test |
| Mutable published record | A live page changes while still "approved" | Version snapshots; publish a pinned revision |
| Stale edit | A second editor overwrites the first with older content | Optimistic concurrency; show a conflict, not last-write-wins |
| Preview leak | Draft or embargoed content is indexed or publicly reachable | Authenticate, authorize per item, `noindex`, no public links; purge caches |
| Time-zone error | A scheduled item publishes hours early or late, or at a DST gap | Store the instant; use the location's IANA rules; test DST edges |
| Duplicate schedule | The job retries and publishes twice or sends duplicate notifications | Idempotency key per item and revision; unique job constraint |
| Cancelled job still runs | An editor cancels but the worker already queued it | Re-check state and revision inside the worker, not only at enqueue |
| Partial release | Half the campaign is live and half is not | Record per-item outcome; make the release resumable or atomic; communicate |
| Audit gap | Nobody can tell who unpublished the page | Log every transition and privileged read; test reconstruction |
| Mutable audit log | The administrator under review can edit the trail | Append-only storage, separate access, integrity check |
| Stale role | A removed editor keeps publishing through a cached session | Re-evaluate membership or invalidate on change; state the bound |
| Blocked takedown | Legal asks to remove content and the workflow requires a full review | Emergency retract path with justification and audit |
| Broken reference | A published page points at an unpublished image or document | Publish dependencies together or validate references before publish |
| Orphaned approval | Approval survives a later content change | Invalidate approval on revision change |

If a role, time zone, legal requirement or audit source cannot be verified, stop and report the gap. Do not invent a policy or weaken a guard to make a test pass.

## Verification and completion criteria

- **Transition matrix:** for every role and risk tier, assert each allowed transition succeeds and each forbidden one returns a denial without changing state.
- **Separation tests:** the author cannot approve their own high-risk item; the approver cannot publish it where four eyes is required; break-glass is recorded and reviewable.
- **Revision tests:** a scheduled item publishes the approved revision, not a newer unapproved edit; concurrent edits produce a conflict.
- **Preview tests:** an anonymous request, a lower-privileged editor and a search crawler cannot read a draft preview; response headers and robots directives are correct.
- **Scheduling tests:** past-due, cancel, retry, duplicate worker, and both daylight-saving transitions; the displayed editorial time matches the stored instant.
- **Release tests:** a forced item failure leaves a known, recoverable state; rollback restores the previous published set; notifications match reality.
- **Audit tests:** reconstruct a full item history from the log, including role changes and unpublishes; confirm log access is itself recorded.
- **Cache and exposure tests:** after publish, unpublish and retract, the public page, feed, sitemap, search index and CDN agree.

Complete when the state machine, roles, separation matrix, preview, schedule, release and audit designs are documented, the transition and denial matrix is exercised, and residual gaps have owners.

## Related first-party skills

- `content-management` — family context and the draft/publish boundary.
- `content-management-modeling` — content types, revisions, references and stable identity that the workflow operates on.
- `content-management-localization` — per-locale workflow states and translation gates.
- `content-management-migration` — preserving statuses, revisions and audit history during a move.
- `authentication-authorization` — the policy engine that enforces roles, tenant scope and object-level checks.
- `security` and `security-auditing` — abuse cases, log integrity and independent review.
- `software-engineering` (`references/safe-operations.md`) — destructive actions, approvals and safe defaults.
- `testing`, `testing-integration`, `testing-end-to-end` — transition matrix and release tests.
- `observability`, `observability-logging` — metrics, alerts and structured audit events.
- `devops-deployment`, `reliability-rollback`, `reliability-incident-response` — release mechanics, rollback and takedown.
- `frontend-accessibility`, `html-css` — accessible editor and preview interfaces when the workflow UI is in scope.

Load only the sibling justified by an artifact or check.

## External recommendations

None for this capability. Editorial policy is organizational and legal, and no external skill can define an organization's separation of duties or accept its risk. Use the detected platform's documentation plus the primary sources below. First-party fallback: this skill, its references and `authentication-authorization`.

## Sources

Accessed 2026-12-09 unless a publication date is shown.

- NIST, *SP 800-53 Rev. 5, Security and Privacy Controls for Information Systems and Organizations*, AC-5 (separation of duties), AC-6 (least privilege) and AU-9 (protection of audit information), September 2020 with updates, https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final
- NIST, *SP 800-92, Guide to Computer Security Log Management*, September 2006, https://csrc.nist.gov/pubs/sp/800/92/final
- OWASP, *Logging Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- OWASP, *Top 10:2025 — A09 Security Logging and Alerting Failures*, https://top10.owasp.org/2025/A09_2025-Security_Logging_and_Alerting_Failures/
- IETF, *RFC 3339, Date and Time on the Internet: Timestamps*, July 2002, https://www.rfc-editor.org/rfc/rfc3339.html
- IANA, *Time Zone Database*, release 2026f on 2026-10-27, https://www.iana.org/time-zones
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024, https://www.w3.org/TR/WCAG22/
- W3C, *ATAG 2.0*, W3C Recommendation 24 September 2015, https://www.w3.org/TR/ATAG20/

The dated register with per-claim scope is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Workflow model](references/workflow-model.md) | Designing states, transitions, roles, separation of duties and revision semantics |
| [Preview, scheduling and releases](references/preview-and-release.md) | Building safe preview, scheduling instants, release bundles and rollback |
| [Audit and failure modes](references/audit-and-failure-modes.md) | Designing the audit trail, diagnosing stuck or unsafe workflows, and recovering |
| [Sources](references/sources.md) | Checking which standard supports a recommendation and recording review evidence |
