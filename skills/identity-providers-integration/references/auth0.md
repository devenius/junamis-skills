# Auth0 integration

## When to load this reference

Load when the tenant is Auth0, the app has an Auth0 domain and client ID, or an API validates Auth0 access tokens, manages organizations, or calls the Management API.

## Detect and pin

| Evidence | What to record |
|---|---|
| Packages | `auth0`, `@auth0/nextjs-auth0`, `express-openid-connect`, `express-oauth2-jwt-bearer`, `jose`, or the detected SDK and version. |
| Tenant | Tenant domain, environment, region, plan. |
| Application | Client type (regular web, SPA, native, machine-to-machine), client ID, client secret location. |
| API | API identifier (audience), signing algorithm, scopes/permissions. |
| Connections | Database, social, enterprise; organizations; MFA policy. |
| Actions | Flows that add claims, deny access or call external services. |
| Management API | Where a management token is obtained and used; scopes. |
| Logout | Allowed logout URLs; RP-initiated logout support. |

## Trust boundary

Auth0 issues ID tokens for the application and access tokens for an API. They are not interchangeable.

| Token | Audience | Use |
|---|---|---|
| ID token | The application/client | Identity for the login transaction; validate `iss`, `aud`, `exp`, signature and `nonce`. |
| Access token | The API identifier | Authorization for that API; validate signature, `iss`, `aud` and `scope`, then authorize locally. |
| Management API token | Auth0 Management API | Administrative operations only; server-side, short-lived, least privilege. |
| Refresh token | Token endpoint | Obtain new tokens; rotation and reuse policy apply. |

A valid token for tenant A is not valid for API B merely because the same tenant signed it. Audience is the boundary.

## API token validation

1. Fetch tenant discovery metadata and JWKS from the pinned tenant domain; cache keys.
2. Verify the signature with an algorithm allowlist (`RS256` is the common Auth0 setting; confirm the API's signing algorithm).
3. Verify `iss` is the exact tenant domain with the trailing slash expected by the token.
4. Verify `aud` contains this API's identifier. A token may contain multiple audiences, including `/userinfo`; at least one must match this API.
5. Verify `exp`, `nbf` and `iat` with a small clock skew.
6. Check `scope` for the permission the endpoint requires. Auth0 documents `scope` as a space-separated string.
7. Resolve the local user or service identity and apply local authorization. Do not treat a scope as ownership.

Use the SDK's verifier where available (`express-oauth2-jwt-bearer` or an equivalent). A manual verifier must pin the JWKS and ignore token-supplied key URLs.

## Applications and APIs

- Register separate applications for dev/staging/prod; exact callback, logout and web origins.
- Enable only the grant types and connections the product needs.
- Rotate the client secret; keep it out of the SPA and native app.
- For SPAs use authorization code with PKCE; do not enable implicit or password grants for new clients.
- For machine-to-machine, use client credentials with a narrow scope and a dedicated application.
- Refresh token rotation: enable where supported and define reuse behavior. A stolen refresh token must not remain usable indefinitely.

## Organizations

- Auth0 Organizations group connections and memberships; an organization ID can be carried in the authentication request and token.
- Map the organization to a local tenant and verify membership server-side. A client-supplied `org_id` is a request, not a grant.
- Roles and permissions may come from RBAC, Actions or organization configuration; map them to local permissions.
- Invitations and connection enablement are tenant configuration. Verify the current flow rather than assuming a default.
- Test a user from organization A requesting organization B's data.

## Actions and custom claims

- Actions can add claims, deny access, redirect or call external services. Treat their output as part of the token contract.
- Keep Actions small and deterministic; an external call in a login Action is an availability dependency.
- Custom claims increase token size. Do not put large profiles or secrets in a token.
- A claim is only as trustworthy as the token's signature and the Action's correctness. Authorize locally.
- Changing an Action does not retroactively change issued tokens. Define refresh and re-evaluation.

## Webhooks and events

Auth0's user-provisioning options depend on the plan. Event/log streaming and Actions can deliver events; the current docs define the transport and any signing. Do not assume a generic signed "user webhook" with a specific header set.

If you build an HTTP receiver:

1. Authenticate the caller with a mechanism the current Auth0 docs actually define for that stream, or with a secret you configure.
2. Verify a timestamp and deduplicate by event ID.
3. Treat the payload as untrusted and fetch the current user/organization state when order matters.
4. Reconcile periodically for missed events.
5. Never let an unsigned request create or delete a local user.

## Logout

Auth0 implements OIDC RP-Initiated Logout. Use the tenant's `end_session_endpoint` from discovery.

- Send `id_token_hint` where the client can store the ID token; otherwise use `logout_hint` (the `sid`) and `client_id`.
- `post_logout_redirect_uri` must exactly match an Allowed Logout URL registered for the application (or tenant, depending on parameters). Query strings must match exactly; dynamic values are not supported.
- `federated` also logs the user out of the upstream identity provider where supported.
- Always invalidate the local session. A provider logout without local invalidation leaves a usable app cookie.
- A logout consent prompt may appear when the request cannot be tied to the current session; do not disable it to make tests quieter without a risk decision.

## Test cases

1. Access token with the wrong audience rejected.
2. Token from another tenant rejected.
3. Expired token rejected.
4. Missing required scope denied after authentication.
5. Valid token for user A cannot read tenant B.
6. Organization ID from the request cannot select a foreign organization.
7. Management token never appears in a client bundle or log.
8. Logout ends the local session and the Auth0 session; an old access token is handled per its lifetime.
9. Replayed or unsigned event does not create or delete a user.
10. A changed role does not take effect beyond the documented token/refresh window.

## Sources

- Auth0, *Validate Access Tokens*, https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens — accessed 2026-12-08.
- Auth0, *Log Users Out of Auth0*, https://auth0.com/docs/authenticate/login/logout/log-users-out-of-auth0 — accessed 2026-12-08.
- Auth0, *Management API*, https://auth0.com/docs/api/management/v2 — accessed 2026-12-08.
- Auth0, *Documentation*, https://auth0.com/docs — accessed 2026-12-08.
