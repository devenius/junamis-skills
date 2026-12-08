# Cutover, dual-run and rollback

## When to load this reference

Load when choosing a migration pattern, designing a bounded dual-run, sequencing production cutover, reconciling drift, or defining what rollback can and cannot restore.

## Pattern choice

| Constraint | Pattern |
|---|---|
| Small population, hashes portable, short outage acceptable | Big-bang with a verified backup. |
| Large population, support capacity limited | Phased cohorts behind routing. |
| Existing sessions cannot be invalidated at once | Dual-run with two accepted issuers, bounded. |
| Source must stay authoritative until each user logs in | Lazy migration. |
| Hashes unavailable or unsupported | Forced reset with a restricted interim state. |

Write the decision, the owner and the maximum disruption. "We will figure it out during rollout" is not a plan.

## Dual-run design

1. **Two issuers, two audiences.** Accept exactly the old and new issuer/audience pairs. Do not accept "any token that verifies".
2. **One writer per attribute.** During overlap, only one system creates users, changes emails or grants roles. The other is read-only or event-driven with a clear precedence.
3. **Deterministic routing.** Route by cohort, domain, tenant or explicit flag; record the rule and the cohort counts.
4. **Idempotent provisioning.** A user signing in through either path must resolve to the same local user, not a duplicate.
5. **Bounded window.** Set a start and end date, an owner and a monitoring threshold. An indefinite overlap is a permanent second trust root.
6. **Logout propagation.** Logging out must end both sessions or clearly state which one remains.
7. **Reconciliation.** Compare users, memberships and deletions daily; repair before expanding the cohort.

## Cutover sequence

| Step | Action | Reversible? |
|---|---|---|
| 1 | Freeze schema and role changes; announce the window. | Yes |
| 2 | Snapshot the source and target; verify restores. | Yes |
| 3 | Configure target redirects, keys, MFA, organizations, webhooks. | Yes |
| 4 | Enable dual validation on the application. | Yes |
| 5 | Route an internal cohort; monitor login and support. | Yes |
| 6 | Expand by cohort; reconcile after each. | Yes, until writes move |
| 7 | Make the target authoritative for new writes. | Partly |
| 8 | Disable source login; keep read access for rollback. | Partly |
| 9 | Close the issuer-overlap window. | No |
| 10 | Delete exports and retire source data per policy. | No |

Prefer steps that can be reversed without data loss. Identify the first irreversible step and require an explicit go/no-go decision before it.

## Go/no-go checklist

- Counts match within the agreed tolerance; every difference is explained.
- A login works for each hash and factor class.
- Privileged users have the correct role or are restricted.
- Organization membership and invitations match.
- Webhooks are verified, idempotent and reconciling.
- Dual validation accepts only the intended issuers.
- Monitoring, alerts and support scripts are ready.
- Rollback owner, window and data restore are confirmed.
- Communication has been sent.
- No test uses real production identities.

## Rollback

| Action | Can it be reversed? | What is needed |
|---|---|---|
| Dual validation enabled | Yes | Remove the new issuer from the accepted set. |
| Cohort routed to target | Yes, before target writes | Route back; reconcile users created in the target. |
| New writes in target | Partly | Export target changes and merge back; conflicts need review. |
| Source login disabled | Partly | Re-enable; old sessions may be gone. |
| Source tenant deleted | No | Restore from provider backup or contract term. |
| Export deleted | No | The data is gone; rely on the target. |
| Hash imported one-way | No, if source export is gone | Keep the source export until the window closes. |

Rollback is a data reconciliation exercise, not a DNS switch. State the decision owner, the trigger and the maximum time to decide.

## Reconciliation queries

Compare by cohort and report:

1. Active users in source not in target.
2. Active users in target not in source.
3. Users with different verification state.
4. Organization memberships and roles that differ.
5. Suspended/deleted users still active in either system.
6. Duplicate local users for one subject.
7. Webhook failures or dead letters.
8. Sessions created from the retired issuer after the close date.

A count that "looks close" is not reconciliation. Explain every difference.

## Post-cutover

- Revoke old sessions, API keys and service accounts.
- Remove the old issuer from validation and delete its keys.
- Disable the old webhook endpoint and replay only what is needed.
- Delete exports and temporary databases.
- Update runbooks, architecture diagrams and on-call contacts.
- Notify users of any remaining action (re-enrollment, reset).
- Record the final counts and the date the rollback window closed.

## Sources

- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — dry run, import and undo; accessed 2026-12-08.
- Firebase, *Import and export users*, https://firebase.google.com/docs/cli/auth — export limitations; accessed 2026-12-08.
- Supabase, *Migrate from Firebase Auth*, https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth — staging and verification; accessed 2026-12-08.
- RFC 9700, *OAuth 2.0 Security Best Current Practice*, January 2025 — token and issuer handling; accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — issuer and subject; accessed 2026-12-08.
