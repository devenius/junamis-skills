# Lifecycle

## When to load this reference

Load when drawing the account lifecycle, deciding what happens at each transition, designing recovery and step-up, or planning a migration that forces re-authentication.

## 1. Lifecycle map

| Stage | Trigger | Required outcome | Credential or session effect |
|---|---|---|---|
| Invitation | Admin or tenant owner invites | Single-use, time-bound invitation tied to the identifier | No session until accepted |
| Sign-up | User creates an account | Account in pending verification or active per policy | Create the minimum session; no elevated rights |
| Verification | Email or phone proof | Identifier marked verified | Unlock the actions that require it |
| First login | Verified account authenticates | Session established at the required assurance | Rotate any pre-login session identifier |
| Step-up | Sensitive action requested | Stronger factor proven recently | Short-lived elevation bound to the operation |
| Refresh | Session or token nears expiry | New credential without re-prompting when allowed | Rotate refresh material; detect reuse |
| Privilege change | Role or tenant membership changes | New rights take effect promptly | Re-evaluate claims; rotate or revoke as policy requires |
| Recovery | Password or factor lost | Access restored after verification | Revoke other sessions; notify the account owner |
| Suspension | Admin, fraud control or policy | Access blocked, data retained per policy | Revoke sessions and refresh material |
| Deletion | User request or retention expiry | Data removed or anonymized per policy | Revoke everything before or during deletion |

Every transition needs an actor, an authorization check, an audit event and a defined effect on live credentials.

## 2. Sign-up and verification

- Collect the minimum identifier and never confirm whether an address is already registered.
- Rate-limit by identifier, IP and device; use a generic response for duplicate and new registrations.
- Send verification through a single-use, time-bound token. Store a hash, not the raw token.
- Do not grant privileged or tenant-scoped access before the required verification.
- Make the resend path rate-limited and idempotent.
- For invitations, bind the token to the invited identifier and the tenant; reject reuse after acceptance or expiry.
- Decide whether social or OIDC sign-up creates an account immediately or requires profile completion.

## 3. Login, assurance and step-up

| Action | Minimum assurance | Step-up required |
|---|---|---|
| Read low-risk profile data | Single factor | No |
| Change password or add a factor | Single factor plus re-authentication | Yes, verify current factor |
| Change email or phone | Single factor | Yes, verify current factor and notify old identifier |
| View or export sensitive data | MFA | Yes if the session is old or the device is new |
| Administrative action | MFA, preferably phishing-resistant | Yes, recent authentication |
| Delete account or transfer ownership | MFA | Yes, plus confirmation |
| Recover a lost factor | Recovery policy | Yes, with audit and delay |

Rules:

- Session fixation: issue a new session identifier at login and at any assurance elevation.
- Do not treat "logged in" as "recently authenticated". Record when the factor was last proven.
- Bind step-up to the operation and expire it quickly; do not leave the whole session permanently elevated.
- On a new device or unusual location, require additional proof or notify the owner rather than silently trusting the session.
- Keep failure responses uniform; do not reveal whether the identifier, password or factor was wrong.

## 4. Recovery and support

| Recovery path | Verification | Invalidation | Audit |
|---|---|---|---|
| Password reset | Single-use token to a verified channel | Revoke other sessions; optionally keep the current one | Request, completion, source |
| Lost MFA factor | Recovery codes or a verified support process | Revoke factor and other sessions | Factor removed, method used |
| Lost recovery codes | Identity verification with delay | Revoke all sessions and factors | Support case, approver |
| Email or phone change | Current factor plus new-channel proof | Notify old channel; revoke sessions | Change and notification |
| Account unlock | Time-based or support verification | Clear lock, keep other controls | Reason and actor |
| Support impersonation | Named operator, ticket and approval | Time-bound, visibly marked, fully audited | Who, why, when, target |
| Break-glass | Documented emergency procedure | Rotate the credential afterwards | Approval and post-incident review |

Recovery must not be weaker than primary login. Security questions, a long-lived reset link, or a support reset without identity verification bypasses MFA and becomes the preferred attack path.

- Make reset tokens single-use and short-lived; invalidate them after use and on any factor change.
- Do not disclose whether an identifier exists during recovery.
- Notify the account owner through a previously verified channel when a factor or credential changes.
- Require re-authentication and a delay for high-risk recovery on privileged accounts.
- Define who can approve recovery and how the approval is recorded.

## 5. Privilege and tenant changes

- Re-evaluate role and membership on every request or with a bounded cache; do not trust a token minted before the change.
- On promotion, require the assurance level of the new role before granting it.
- On demotion or removal, revoke sessions or refresh material that carries the old rights.
- On tenant switch, issue a new session or token scoped to the selected tenant; never reuse a token across tenants without an explicit scope.
- On ownership transfer, require step-up and notify both parties.

## 6. Suspension, deletion and re-creation

- Suspension blocks authentication and revokes live sessions; it does not delete data unless policy says so.
- Deletion defines what is removed, anonymized or retained, and for how long. Legal retention may outlive the account.
- Revoke all sessions, refresh tokens, API keys and provider links before or during deletion.
- Decide whether the identifier can be reused. If yes, require fresh verification and do not resurrect old data.
- Provide an export path where privacy policy or regulation requires it.
- Keep deletion auditable without retaining the personal data being deleted.
- Handle in-flight background jobs: they must fail closed or complete under a documented policy, not act on a deleted subject.

## 7. Invalidation matrix

| Change | Existing sessions | Refresh material | API keys | Provider links | Notify |
|---|---|---|---|---|---|
| Password change | Revoke others, keep current or revoke all | Rotate or revoke | Keep unless policy says otherwise | Keep | Yes |
| MFA added or removed | Re-authenticate, revoke others | Rotate | Review | Keep | Yes |
| Email change | Revoke all | Revoke | Keep | Re-verify | Yes, old and new |
| Role change | Re-evaluate or revoke | Rotate if claims are embedded | Review scopes | Keep | Owner and admin |
| Tenant removal | Revoke tenant-scoped sessions | Revoke tenant scope | Revoke tenant scope | Keep | Yes |
| Suspension | Revoke all | Revoke | Revoke | Keep for review | Per policy |
| Deletion | Revoke all | Revoke | Revoke | Remove | Per policy |

Test at least one matrix row end to end and prove the old session and refresh material no longer work.

## 8. Migration and rollout

- Inventory every credential type and provider link before changing the mechanism.
- Dual-run old and new verification for a bounded window; record which path authenticated each session.
- Re-hash or re-enrol progressively where possible; force re-authentication only when the old proof cannot be migrated safely.
- Communicate the change, the reason and the support path before users are locked out.
- Stage with a cohort, monitor success and failure rates, and keep a rollback that restores the previous verification path.
- Never invalidate production credentials without a tested recovery path and an approved window.

## Sources

- NIST, *SP 800-63B-4, Authentication and Lifecycle Management* (July 2025; lifecycle and authenticator management; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63b.html
- NIST, *SP 800-63A-4, Identity Proofing and Enrollment* (July 2025; enrollment and proofing; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63a.html
- OWASP, *Authentication Cheat Sheet* (recovery guidance; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *Session Management Cheat Sheet* (rotation, revocation and logout; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP, *Application Security Verification Standard 5.0* (published 30 May 2025; authentication lifecycle controls; accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security* (January 2025; revocation and rotation principles; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
