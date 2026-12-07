# Enforcement

## When to load this reference

Load when inventorying protected entry points, placing server-side identity checks, defining deny-by-default behavior, validating provider claims, or writing the allowed and denied test matrix.

## 1. Enforcement layers

| Layer | Question | Owner |
|---|---|---|
| Authentication | Is there a valid, unexpired principal? | This family and `authentication-sessions` or `authentication-oauth-oidc` |
| Tenant membership | Is this principal an active member of this tenant? | This family; policy depth in `authentication-authorization` |
| Object authorization | May this principal perform this action on this object? | `authentication-authorization` |
| Assurance | Is the proof recent and strong enough for this action? | This family plus `authentication-credentials` |
| Data scope | Does the query itself constrain tenant and ownership? | `backend-data-access`, `database` |

Authentication without tenant and object checks is only half an enforcement boundary. A valid session does not imply access to every row.

## 2. Entry-point inventory

Fill this in for the actual system. Every row needs a named check and a denied test.

| Entry point | Identity source | Tenant source | Object check | Missing identity | Missing tenant |
|---|---|---|---|---|---|
| Browser page or route | Session cookie | Active tenant in session or path | Per-resource | Redirect or deny | Deny, no default tenant |
| Server action or mutation | Session plus request context | Server-resolved membership | Load then authorize | Reject | Reject |
| REST/GraphQL/RPC | Bearer token or session | Token scope plus membership | Per-resource | `401` | `403` |
| Webhook | Signature and timestamp | Source account mapping | Event resource | Reject before parse | Reject |
| Queue consumer | Signed envelope or service identity | Envelope tenant | Job target | Reject or dead-letter | Reject |
| Scheduled job | Service identity | Explicit job scope | Per-record | Do not run | Do not run |
| Admin console | SSO plus MFA | Operator-selected tenant | Per-action and per-object | Deny | Deny |
| Support tool | Named operator, ticket, approval | Target tenant | Time-bound impersonation | Deny | Deny |
| WebSocket | Handshake plus per-message check | Connection scope | Room or resource | Reject or disconnect | Reject |
| Mobile app API | Token from secure storage | Token scope | Per-resource | `401` | `403` |
| Service-to-service | mTLS, workload identity or client credentials | Caller's authorized scope | Audience and resource | Fail closed | Fail closed |
| CLI or script | Named operator and least-privilege credential | Explicit target | Confirmation | Refuse | Refuse |

Client route guards, hidden buttons and conditional rendering are usability controls. They are never the enforcement point.

## 3. Deny-by-default rules

- A missing principal, expired session, unknown tenant or absent membership denies. There is no "default tenant".
- An authorization error returns a stable, non-enumerating response; do not reveal whether the object exists in another tenant.
- A dependency failure (session store, IdP, policy service) fails closed. If an outage mode exists, it must be explicit, time-bounded and monitored.
- Background jobs and service calls carry a principal. Network location or an internal queue is not identity.
- Admin and support paths use stronger assurance and separate credentials; they do not reuse a customer session.
- Debug, impersonation and break-glass paths are disabled by default in production and require an audited switch.
- A route added later must fail closed by default. Prefer a global guard with explicit public-route annotations over per-route opt-in.

## 4. Provider claim validation

| Claim or artifact | Validate before use | Map to |
|---|---|---|
| ID token | Signature, issuer, audience, expiry, nonce, algorithm allowlist | Local user and session |
| Access token | Issuer, audience, expiry, scopes, revocation policy | API scope and tenant |
| `email` / `email_verified` | Signature and issuer; verified flag; freshness | Identifier link, never silent merge |
| `sub` | Issuer-specific stability | Provider link table |
| `role` or `groups` | Source, signature and mapping rule | Local role or policy input |
| `org_id` or tenant claim | Issuer, membership and local mapping | Tenant membership |
| Signed webhook | Signature, timestamp, replay window, source ID | Event account and resource |
| mTLS certificate | Chain, identity, revocation and audience | Workload principal |

Treat every provider field as untrusted input. Validate at the boundary, then map to local policy. A claim that is not validated and mapped is a suggestion, not an authorization decision.

## 5. Service and background identity

- Give each workload its own identity; do not share a human credential or one global API key.
- Use short-lived credentials from a workload identity system, or mTLS, rather than static secrets where the platform supports it.
- Bind tokens to an audience and a scope; reject a token minted for another service.
- Constrain the caller's tenant and object access exactly as for a human principal.
- For queue jobs, sign the envelope or use broker-native identity; validate on consume and reject unsigned jobs.
- For scheduled work, record which tenant or records the run may touch and fail when the scope is missing.
- For delegated calls, preserve the originating principal and check the delegation chain; do not let a service act as a confused deputy.
- Rotate and revoke workload credentials on a schedule and on compromise.

## 6. Test matrix

| Case | Expected result | Where to assert |
|---|---|---|
| Valid owner | Allowed, correct data | E2E plus the data-layer test |
| No credential | `401` or redirect, no data | Every entry-point family |
| Expired session | `401`, re-authentication required | Session or token boundary |
| Revoked session | `401`, even if the token has not expired | Revocation path |
| Wrong role | `403`, no object existence leak | Authorization boundary |
| Different user, same tenant | Denied for private objects | Object check |
| Different tenant | Denied, no cross-tenant rows | Query and API |
| Missing tenant claim | Denied, no default tenant | Tenant resolver |
| Missing or invalid scope | Denied at the API | Token validation |
| Replayed webhook | Rejected by timestamp or nonce | Webhook handler |
| Unsigned queue job | Rejected or dead-lettered | Consumer |
| Recovered account | Old sessions invalidated, new proof works | Recovery flow |
| Suspended account | All access denied | Session and API |

Also test the allow path. A control that denies the owner is a correctness defect, not a security success.

## 7. Enforcement checklist

- [ ] Every entry point appears in the inventory with a named check.
- [ ] The check runs on the server, at or below the data-access boundary.
- [ ] Missing identity or tenant denies; there is no implicit default.
- [ ] Object-level policy is delegated to `authentication-authorization`, not improvised here.
- [ ] Provider claims are validated for signature, issuer, audience, expiry and freshness.
- [ ] Service and background callers have their own identity and audience.
- [ ] Failure of the identity dependency is explicit and fail-closed.
- [ ] Admin, support, impersonation and break-glass paths are separately controlled and audited.
- [ ] The denied matrix has an automated test for each route family.

## Sources

- OWASP, *Application Security Verification Standard 5.0* (published 30 May 2025; authentication and authorization controls; accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
- OWASP, *Authorization Cheat Sheet* (deny-by-default and object-level checks; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP, *Authentication Cheat Sheet* (identity and recovery boundary; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *API Security Top 10 2023* (broken object and function-level authorization; accessed 2026-12-07): https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security* (January 2025; token validation and audience; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- OpenID Foundation, *OpenID Connect Core 1.0 incorporating errata set 2* (ID-token validation; accessed 2026-12-07): https://openid.net/specs/openid-connect-core-1_0.html
- IETF, *RFC 8252, OAuth 2.0 for Native Apps* (October 2017; native redirect and handshake constraints; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
