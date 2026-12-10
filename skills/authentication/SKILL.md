---
name: authentication
description: "Design and review an application's identity system end to end: subject and tenant model, assurance, session or token strategy, account lifecycle, recovery, enforcement inventory and selection of the seven authentication capabilities. Use when adding sign-in, SSO, MFA or passkeys, reviewing auth across web, mobile and services, or when the right mechanism and child skill are not yet clear. Does not implement OAuth flows, credential algorithms or session internals in depth."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: domain
---

# Authentication

Authentication answers three questions before any mechanism is chosen: who is the subject, what proof establishes that claim, and where is it enforced? Get those wrong and a correct OAuth flow or password hash still produces an account-takeover path. This family defines the identity contract, draws the lifecycle, inventories enforcement, and then routes the detailed work to the smallest set of children.

## Purpose and activation

Activate when the task is to:

- design sign-up, login, verification, MFA, recovery, suspension and deletion for a new or changing product;
- review authentication across web, mobile, service-to-service and background entry points before a security review;
- add SSO, passkeys or a second factor without locking out existing users or invalidating live sessions;
- decide between a hosted identity provider, an embedded auth library and a platform-native service;
- define subject types, the canonical user ID, tenant membership and account states;
- choose between a server session, short-lived tokens and a hybrid, and say where revocation happens;
- select one or more `authentication-*` children by failure surface rather than by feature list;
- plan migration from a home-grown or legacy identity system with dual-running and rollback.

Outcome: a written identity contract, an account-state and lifecycle model, a mechanism-neutral decision with recorded constraints, an enforcement inventory, a recovery and assurance policy, selected children, and a test and rollout plan.

## When not to use

- The task is one endpoint's role, ownership or tenant check: use `authentication-authorization`.
- The task is password hashing, reset tokens, TOTP, WebAuthn enrollment or credential-stuffing defence: use `authentication-credentials`.
- The task is cookie/session storage, expiry, rotation, revocation or device lists: use `authentication-sessions`.
- The task is an OAuth/OIDC message flow, PKCE, token validation or provider logout: use `authentication-oauth-oidc`.
- The task is API keys, client credentials, workload identity or signed service requests: use `authentication-service-auth`.
- The task is native app login, secure storage, app links or biometric gating: use `authentication-mobile-auth`.
- The task is a reverse-proxy SSO gateway, Authelia access policy, trusted headers or forward-auth: use `authentication-sso-gateway`.
- The task is a specific provider's SDK, schema or migration: use the provider integration or migration skill; this family is mechanism-neutral.
- The task is a threat model, secret storage, privacy retention or web attack review: use `security`, `security-secrets`, `security-privacy` or `security-web-security`.
- The task is live penetration testing or a production identity write: stop; that needs separate authorization, an isolated target and a rollback plan.

## Project discovery

Record evidence before recommending a mechanism:

1. **Stack and clients.** Runtime, framework, rendered or native clients, API gateway, databases, deployment topology and the identity library already installed with its version.
2. **Provider and ownership.** Hosted IdP, platform auth, embedded library or home-grown code; who operates it, where the user records live and which team owns the account lifecycle.
3. **Subject types.** Human customers, employees, partners, service accounts, devices and background jobs. List every type that can act.
4. **Identifiers.** Email, phone, username, provider subject, organization ID and the canonical internal user ID. Check normalization, uniqueness and alias rules in the schema.
5. **Tenancy.** Tenant model, membership source, active-tenant selection, cross-tenant invitation and whether provider organization claims are trusted or mapped.
6. **Assurance.** Current factors, MFA coverage, phishing-resistant options, step-up triggers and the policy for privileged or high-value actions.
7. **Sessions and tokens.** Cookie or token transport, storage, lifetime, refresh, rotation, revocation, device list and logout propagation. Do not redesign here; record what exists.
8. **Entry points.** Browser routes, server actions, APIs, webhooks, queues, cron jobs, admin tools, CLI and service calls. Each needs a server-side identity check.
9. **Recovery and support.** Reset, lost-factor recovery, email change, unlock, impersonation and break-glass, including who can invoke them and what is audited.
10. **Evidence and constraints.** Existing tests, incidents, audit logs, privacy duties, latency budget, legacy clients and the risks the owner accepts in writing.

If the provider, subject model or tenancy cannot be established, report the gap and the smallest decision needed. Do not present a conditional guess as the current design.

## Workflow

1. **Write the identity contract.** Name each subject type, its canonical ID, how it is created, what proves it and which tenant it belongs to. Separate the local user ID from every provider ID; a provider claim is untrusted input until validated and mapped.
2. **Map account states.** Invited, pending verification, active, locked, suspended, deletion-requested and deleted. Define which transitions are allowed, who may trigger them and what happens to credentials, sessions and owned data.
3. **Set assurance by risk.** Single factor for low-risk reads, MFA for administration and sensitive data, phishing-resistant authentication for the highest tier. Make step-up a product decision with named triggers, not an afterthought.
4. **Choose the mechanism direction.** Use the decision table below. Prefer the existing platform, a maintained provider or a vetted library over custom cryptography. Record the constraint that decided it and the residual risk.
5. **Select the children.** Use the child table. Select by the concrete failure surface, not by how many features the product has. A browser login with email and password usually needs credentials plus sessions; add OIDC only when a third-party IdP is involved.
6. **Draw the lifecycle.** From invitation or sign-up through verification, first login, step-up, refresh, role change, suspension and deletion. For every transition state which credentials, sessions and tokens are invalidated.
7. **Place enforcement.** Build the entry-point inventory below. Every protected route, server action, API, webhook, queue consumer, scheduled job and admin tool performs a server-side check. Missing identity or tenant denies by default. Client route guards are usability only.
8. **Design recovery and support.** Make reset and factor recovery single-use, time-bound, rate-limited and audited. Recovery must not be weaker than primary login. Require re-authentication for email change, MFA reset and destructive account actions.
9. **Define safe defaults.** Secure cookies, short session or token lifetimes, rotation on privilege change, no account enumeration, no implicit linking by unverified email, no client-side role trust and no production debug bypass.
10. **Plan observability and privacy.** Emit value-free audit events for success, failure, factor change, recovery, revocation and admin action. Do not log tokens, passwords, reset links or full personal data. Set retention and alerting.
11. **Test both paths.** For each protected entry point test the owner, a different user, a different tenant, an expired session, a revoked session, a missing claim and a recovery-abuse case.
12. **Plan rollout and rollback.** Stage, dual-run or migrate, monitor success and failure rates, communicate forced re-authentication, and document the support runbook. Never perform a production identity write without explicit authorization, a named target and a rollback.

### Identity contract fields

| Field | Question it must answer | Example shape |
|---|---|---|
| Subject type | Human, service, device or job? | `customer`, `employee`, `service` |
| Canonical ID | What does the application key on? | Opaque internal UUID, never the email |
| Identifier | What can the user present? | Normalized email, phone, username |
| Provider link | Which external subject maps here? | `(provider, issuer, subject)` unique tuple |
| Tenant | Which organization owns the membership? | Tenant ID plus membership state |
| Assurance | What proof is required now? | `single-factor`, `mfa`, `phishing-resistant` |
| Status | What states can the account be in? | Invited, active, suspended, deleted |
| Recovery | How is access restored? | Named factor and verification path |

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `authentication-credentials` | Passwords, reset, email verification, TOTP, WebAuthn enrollment, breach checks, stuffing and lockout. | The question is only session storage, OAuth redirects or policy. |
| `authentication-sessions` | Cookie or server session design, expiry, rotation, fixation, revocation, device list, logout, refresh families. | The task is a machine token or OIDC ID-token validation. |
| `authentication-oauth-oidc` | Social login, OIDC SSO, authorization code with PKCE, state/nonce, redirect allowlist, token and JWKS validation, RP-initiated logout. | A provider SDK integration or provider migration is the actual task. |
| `authentication-authorization` | Roles, permissions, ABAC/ReBAC, ownership, tenant isolation, admin paths and policy tests. | The only question is whether the user is signed in. |
| `authentication-service-auth` | Service-to-service calls, API keys, client credentials, workload identity, audience and rotation. | The caller is an end user in a browser or native app. |
| `authentication-mobile-auth` | Native login, secure token storage, app/universal links, refresh lifecycle and biometric gating. | The client is browser-based web. |
| `authentication-sso-gateway` | Putting an SSO gateway such as Authelia in front of self-hosted services: forward-auth, trusted headers, proxy trust, access policy, gateway session store and MFA, or the OIDC provider role. | The task is application identity design, an OAuth/OIDC client flow, session internals, or the reverse-proxy configuration itself. |

### Mechanism decision table

| Constraint | Default direction | Avoid | Detail owner |
|---|---|---|---|
| Small team, standard human login, no unusual compliance | Managed provider or platform auth with local authorization checks | Building token, reset and MFA infrastructure from scratch | Provider integration plus `authentication-sessions` |
| Existing enterprise IdP and employee SSO | OIDC (or SAML through the provider) with domain verification and JIT provisioning | A second parallel employee directory | `authentication-oauth-oidc` |
| Strict data residency or no third-party identity data | Self-hosted, maintained auth service or embedded library | Custom cryptography or a hand-rolled protocol | `authentication-credentials`, `authentication-sessions` |
| Server-rendered app with same-site browser clients | Opaque server session in a secure cookie, rotated at privilege change | Long-lived bearer tokens in browser storage | `authentication-sessions` |
| Multiple clients including native and services | Short access token plus rotating refresh, with a revocation path | Unrevocable long-lived tokens | `authentication-sessions`, `authentication-mobile-auth`, `authentication-service-auth` |
| Machine-to-machine only | Workload identity or client credentials with narrow audience | Sharing a human credential or a static key | `authentication-service-auth` |
| Regulated or high-value actions | Step-up MFA, preferably phishing-resistant, with recovery designed first | Adding MFA only at login and never for sensitive operations | `authentication-credentials` plus this family |

This table chooses a direction, not an implementation. Validate the provider's current features and the installed library version before committing.

### Enforcement inventory

| Entry point | Required check | Default on missing identity |
|---|---|---|
| Browser route or page | Server-side session validation before data access | Deny or redirect to sign-in |
| Server action or mutation | Identity, tenant and object authorization inside the action | Reject, no partial write |
| REST/GraphQL/RPC endpoint | Verified principal, audience and scope | `401`/`403`, stable error shape |
| Webhook | Signature, timestamp, replay window and source | Reject before parsing business data |
| Queue consumer | Authenticated principal or signed job envelope | Reject or dead-letter |
| Scheduled job | Explicit service identity and tenant scope | Do not run with implicit trust |
| Admin tool | Separate stronger assurance and audit | Deny; no shared support credential |
| Service call | Workload identity, mTLS or signed request with audience | Fail closed, not "inside the network" |
| CLI or migration script | Named operator, least privilege and approval | Refuse destructive identity writes |

## Correctness, security, privacy and operations

**Correctness.** Authentication must allow the legitimate owner as reliably as it denies an attacker. Test both directions. A stricter control that locks out recovery users is a defect, not a security win.

**Security.** Deny by default, fail closed when the IdP or session store is unavailable, validate every provider claim (signature, issuer, audience, expiry, nonce where applicable) and map it to local policy. Rotate sessions at login and privilege change. Never treat a hidden button, client guard or network location as enforcement.

**Privacy.** Collect the minimum identity data, define retention for audit and account records, support deletion and export, and redact tokens and personal data from logs and error messages. Authentication failure messages must not reveal whether an account exists.

**Operations.** Identity changes are production changes. Plan rollout, forced re-authentication, support load, monitoring and rollback. Define what happens when the provider is unavailable: bounded retry, cached verification with a short window, or an explicit outage mode — never a silent bypass.

**Performance.** Hashing cost, IdP latency, session lookup and token verification caching are capacity decisions. Choose parameters from measured load and document the trade-off. Do not weaken them under peak pressure without an owner and a review date.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Trusting the client | Hidden UI or client role check is the only control | Move the check to the server and data boundary; add denied tests |
| Session fixation or stale privilege | Session survives login or role change with old rights | Rotate the identifier and re-evaluate claims on privilege transitions |
| Recovery weaker than login | Reset or support path bypasses MFA | Harden reset, require verification and audit every recovery |
| Account enumeration | Different errors or timing reveal registered accounts | Uniform responses, bounded timing and rate limits |
| Implicit account linking | Matching by unverified email enables takeover | Require verified email and an explicit linking policy |
| Over-broad provider trust | `email_verified`, `role` or `org_id` used without validation | Validate at the boundary; map to local policy and freshness |
| Long-lived non-revocable credential | Stolen token works for days | Shorten lifetime, rotate and provide revocation |
| Missing service identity | Internal caller trusted by network location | Authenticate and authorize the workload explicitly |
| Migration lockout | Hash or provider move invalidates credentials | Dual-run, progressive re-authentication and support planning |
| Destructive production action | User reset, secret rotation or identity deletion performed mid-task | Stop; require explicit authorization, named target and rollback |
| IdP or store outage | Login unavailable or checks silently skipped | Fail closed, bounded retry, documented outage mode and monitoring |
| Blocked or unverified work | Missing provider, environment or policy decision | State the gap, the residual risk and the decision needed |

## Verification and completion criteria

Use project-native checks and record exact commands and environments:

- authentication tests: valid login, invalid credential, expired session, revoked session, missing claim and locked account;
- authorization tests for the owner, a different user and a different tenant on every changed entry point;
- recovery tests: single use, expiry, rate limit, audit event and no MFA bypass;
- provider validation: signature, issuer, audience, expiry and nonce/replay rejection with a negative case;
- cookie or token inspection: flags, lifetime, rotation and revocation observed in a non-production environment;
- audit check: required events emitted, with no token, password, reset link or unnecessary personal data;
- rollout check: forced re-authentication, support runbook and rollback exercised on staging.

Complete when:

- the identity contract names every subject type, canonical ID, tenant membership and account state;
- a mechanism direction is chosen with recorded constraints and residual risk;
- selected children and deliberately omitted children are justified by failure surface;
- every protected entry point has a server-side check and a denied-path test;
- session or token lifetime, rotation and revocation are defined, and MFA, step-up and recovery are explicit with recovery no weaker than login;
- provider and tenant claims are validated and mapped, never trusted raw;
- lifecycle transitions invalidate the right credentials and sessions;
- audit events are value-free, retention is defined and failures do not enumerate accounts;
- a rollout, support and rollback path exists, and no production identity data, secret or destructive action was touched without authorization.

## Related first-party skills

All seven children are ready; never require the whole family. Load this family when several concerns interact or the child is unclear.

- Children: `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-service-auth`, `authentication-mobile-auth`, `authentication-sso-gateway` — select with the table above.
- `security` — threat framing and control selection; this family supplies the identity design.
- `security-secrets` — client secrets, signing keys and leak response; report the gap if unavailable.
- `security-privacy` — account data, audit retention and deletion.
- `security-web-security` — XSS, CSRF, open redirect and cookie attacks that affect authentication.
- `backend`, `backend-http-api`, `backend-validation` — request handling, middleware and the server-side enforcement point.
- `database`, `database-migrations` — user, membership and session tables, uniqueness and transactional transitions.
- `api-design`, `api-design-rest`, `api-design-webhooks` — error semantics, contracts and provider callbacks.
- `frontend` and the detected framework (`nextjs-authentication`, `react`) — login UI and route integration; client guards are not enforcement.
- `testing`, `testing-integration`, `testing-end-to-end` — strategy and the allowed/denied test matrix.
- `observability` — auth audit events, alerting and redaction.
- `devops-deployment` — secret injection, environment parity and rollout.

## External recommendations

- `supabase-platform` (supabase/agent-skills, selector `supabase`, MIT) — optional and conditional. Use only when Supabase Auth is the detected and selected platform, the team has opted into external recommendations, and the skill's version and MIT licence have been checked. It is never bundled, never a default, and does not replace local authorization checks. First-party fallback: this family and the selected children. No other external skill is recommended for the authentication family.

## Sources

- OWASP, *Application Security Verification Standard 5.0* (published 30 May 2025; authentication and session controls; accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
- OWASP, *Authentication Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *Session Management Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP, *Authorization Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP, *Password Storage Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Lifecycle Management* (published July 2025; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63b.html
- NIST, *SP 800-63A-4, Identity Proofing and Enrollment* (published July 2025; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63a.html
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security* (January 2025; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF, *RFC 8252, OAuth 2.0 for Native Apps* (October 2017; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- OpenID Foundation, *OpenID Connect Core 1.0 incorporating errata set 2* (accessed 2026-12-07): https://openid.net/specs/openid-connect-core-1_0.html
- W3C, *Web Authentication: An API for accessing Public Key Credentials, Level 3* (Recommendation, 25 August 2026; accessed 2026-12-07): https://www.w3.org/TR/webauthn-3/
- OWASP, *API Security Top 10 2023* (accessed 2026-12-07): https://owasp.org/API-Security/editions/2023/en/0x11-t10/

Version-dependent note: provider features, NIST editions, browser/passkey behaviour and library APIs change. Confirm the current edition and the installed provider capability before citing a control as implemented.

## Reference map

| File | Load when |
|---|---|
| [Identity model](references/identity-model.md) | Defining subject types, canonical IDs, account states, tenant membership and provider mapping. |
| [Lifecycle](references/lifecycle.md) | Drawing sign-up, verification, login, step-up, recovery, suspension, deletion and credential invalidation. |
| [Enforcement](references/enforcement.md) | Inventorying entry points, placing server-side checks and making missing identity deny by default. |
| [Failure modes](references/failure-modes.md) | Diagnosing fixation, enumeration, linking, recovery abuse, migration lockout and unsafe production actions. |
| [Sources](references/sources.md) | Checking an OWASP, NIST, IETF or provider claim against an edition and date. |
