# Identity mapping and lifecycle

## When to load this reference

Load when defining the local user record, mapping provider subjects, handling duplicate or changed emails, synchronizing organizations, or deciding what happens on suspension and deletion.

## Canonical record

The application owns a local user row. The provider owns authentication and its subject. Do not make the provider's user object the application's primary key.

| Field | Source | Rule |
|---|---|---|
| `user.id` | Application | Stable, opaque, never reused; foreign keys point here. |
| `provider_subject` | Provider | Unique per provider; the stable external identity. |
| `provider_id` | Configuration | Which provider/tenant issued the subject. |
| `email` | Provider claim, verified | Normalize case; store verification state and source. |
| `email_verified_at` | Local decision | Set only from a trusted verification event. |
| `display_name`, `avatar_url` | Provider or local profile | Cache; define overwrite policy. |
| `status` | Application | active, invited, suspended, deleted. |
| `organization_id` | Local membership | Derived from verified membership, not a request. |
| `roles` | Local policy | Mapped from provider roles; never passed through raw. |

## Subject rules

1. Resolve on `(provider_id, provider_subject)`. Together they identify one external account.
2. Use a local user ID for all application data and foreign keys. Do not rewrite foreign keys when a provider changes.
3. Store a mapping table if one person can have multiple provider identities.
4. Treat a provider subject as immutable. If a provider reuses subjects after deletion, add a generation or deletion tombstone; verify the provider's behavior.
5. Never merge two local users solely because their email matches.

## Email changes and duplicates

| Scenario | Decision |
|---|---|
| Provider changes the email | Update the local email only after the provider marks it verified; keep the subject mapping. |
| Two providers assert the same email | Do not auto-merge. Require an authenticated link or a support-reviewed merge. |
| Local email exists, provider email unverified | Reject automatic linking; offer explicit linking after verification. |
| Provider account deleted, email re-registered | New subject; do not inherit the old local user. |
| Duplicate local users discovered | Freeze automated merges; review with identity evidence; preserve an audit trail. |
| Alias or plus-address | Normalize only if the product's identity policy allows it; do not strip meaningful dots. |

## Organizations and tenants

| Provider concept | Local concept | Mapping rule |
|---|---|---|
| Organization / tenant | Application tenant | Store provider org ID on the local tenant; verify membership. |
| Membership | Local membership row | Sync from webhook or API; never trust a client claim. |
| Role | Local role | Map to a small local permission set. |
| Invitation | Local invitation or provider invitation | Verify email; expire; single use. |
| Owner/admin | Local privileged role | Require step-up and audit for changes. |

The active organization is a UI selection, not an authorization grant. On every request, resolve the tenant from the subject's verified membership and confirm the resource belongs to it.

## Lifecycle

| Event | Local action | Idempotency key |
|---|---|---|
| Invitation sent | Create pending invite or none | Invitation ID |
| First sign-in | Create or attach local user; set status active | Provider subject |
| Email verified | Set verified timestamp; notify | Event ID |
| Profile updated | Update cached fields per policy | Event ID + object timestamp |
| Suspended | Set status; revoke local sessions | User ID + event ID |
| Deleted at provider | Soft delete; revoke sessions; retain per policy | Event ID |
| Re-created at provider | New subject; new local user unless proven same person | Subject |
| Organization removed | Remove membership; invalidate caches | Membership ID |

## Deletion and privacy

- Decide whether deletion is immediate, soft or scheduled; state the retention period.
- Propagate deletion to local sessions, API keys, invitations and cached profile data.
- Keep only the audit evidence required by policy; do not retain the full provider payload indefinitely.
- A late webhook must not resurrect a deleted user; compare timestamps or fetch the provider's current state.
- Document what is exported, where it is stored and when it is deleted. No production export on a laptop.

## Reconciliation

Run a periodic job that compares:

1. Provider user count versus local active users, by cohort.
2. Memberships per organization.
3. Deleted or suspended users who still have local access.
4. Local users with no provider subject (legacy or orphaned).
5. Webhook failures and dead letters.

Reconciliation is not a substitute for webhooks and webhooks are not a substitute for reconciliation. Both are required when the local database is authoritative for access.

## Test fixtures

Use synthetic identities that cover:

- verified email, unverified email, no email;
- one provider, two providers, duplicate email;
- invited, active, suspended, deleted, re-created;
- member, admin, owner, removed member;
- organization switch and a foreign tenant ID.

Never use real user records or a production tenant for these tests.

## Sources

- Clerk, *Webhooks overview*, https://clerk.com/docs/webhooks/overview — event ordering and idempotency; accessed 2026-12-08.
- Auth0, *User Data JSON Schema for Bulk User Imports*, https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema — identity fields; accessed 2026-12-08.
- Firebase, *Custom claims*, https://firebase.google.com/docs/auth/admin/custom-claims — claim limits and propagation; accessed 2026-12-08.
- Supabase, *Auth Hooks*, https://supabase.com/docs/guides/auth/auth-hooks — custom access token and hook limits; accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — `sub` and email claims; accessed 2026-12-08.
- OWASP, *Authentication Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — enumeration and recovery; accessed 2026-12-08.
