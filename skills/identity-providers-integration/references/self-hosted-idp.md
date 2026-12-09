# Self-hosted identity providers

## When to load this reference

Load when the identity provider is self-hosted (Authelia, Keycloak, or an LDAP directory behind one) rather than a managed service, or when comparing a self-hosted option with Clerk, Auth0, Firebase or Supabase. The provider-specific SDK references in this skill do not apply; the integration is standard OIDC, SAML or LDAP plus the provider's own administration model.

## What changes when you host the IdP

You own the availability, upgrades, backups, key custody, SMTP delivery, session store and the admin console's exposure. There is no vendor SDK to absorb protocol details, so you use a maintained OIDC/SAML/LDAP library and read the documentation for the **installed** version. Treat the IdP as production infrastructure, not a sidecar: a lost signing key or database can lock every dependent application out.

| Option | Role | What to record |
|---|---|---|
| Authelia | OIDC provider (open beta), forward-auth/trusted-header SSO, first factor from LDAP or a YAML file | Version, issuer URL, client entry, session cookie domains, database and encryption key. |
| Keycloak | OIDC/SAML identity provider and broker, with realms, clients, mappers, groups and roles | Version, realm, client id, protocol mappers, key providers, LDAP federation settings. |
| LDAP directory (OpenLDAP, Active Directory) | Credential and attribute store; not an IdP by itself | Server URL, TLS mode, bind account, base DN, user/group filters, attribute names. |

Authelia 4.39.28 was released 2026-09-17; its OIDC provider role is an open beta and it implements only the provider role. Keycloak documentation was read at version 26.8.2 (accessed 2026-12-09); record your own installed version before quoting a default. LDAP is the protocol in RFC 4511 (June 2006); the directory product and schema are separate.

## Integration workflow

1. **Pin versions and the issuer.** Record the IdP version, the external issuer URL and whether it is fronted by a proxy. The issuer in discovery must be exactly what the application validates; an internal URL in one place and a public URL in another is the most common OIDC failure.
2. **Separate environments.** Use a separate realm, tenant or Authelia instance (or at least separate clients and secrets) for staging. A shared production realm means a staging test can change production users.
3. **Register exact redirect URIs.** No wildcards or prefixes. Include the scheme, host, port and path exactly, per environment. Keep post-logout URIs equally exact.
4. **Choose the client type honestly.** A SPA or CLI is public and must use PKCE `S256` with no secret. A server-side app is confidential and can hold a secret or use a key-based method. Authelia's `public: true` requires a blank client secret.
5. **Separate keys from data.** Client secrets, JWKS private keys, LDAP bind passwords, the database encryption key and SMTP credentials are all secrets. Back them up with the database; an encrypted database without its key is unrecoverable.
6. **Validate at the server.** Pin the issuer, fetch JWKS from it, enforce an algorithm allowlist, check expiry, nonce and audience where the token model carries it, then map `iss` + `sub` to a local user. Do not authorize from an email claim or a client-supplied realm/role.
7. **Map groups and roles locally.** Keycloak groups/roles and LDAP group membership are inputs; the application still decides what they may do. A provider group named `admin` is not a local grant until mapped.
8. **Plan HA and failure.** Use a shared database and a stateless session store where the provider supports it (Authelia recommends Redis in production; Keycloak supports clustering). Confirm the clustering and session model for the installed version, and test one replica down and clock skew between nodes.
9. **Handle events and reconciliation.** Admin events, back-channel logout and LDAP changes are not reliable transactional webhooks. Subscribe where the provider supports it, deduplicate by event id, and reconcile user/group state periodically.
10. **Test hostile paths.** Wrong issuer, wrong redirect URI, replayed code/state, expired or rotated signing key, LDAP bind failure, group removed but token still valid, deleted user with a live session, and provider outage.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Issuer mismatch | Discovery works in a browser, token validation fails in the app | Compare the exact `iss` string from the token with the configured issuer. |
| Redirect mismatch | `invalid_redirect_uri` or a loop after login | Compare scheme, host, port, path and trailing slash against registration. |
| LDAP bind/filter error | Login fails or user not found while the directory is healthy | Test the bind account, base DN, filter and TLS certificate separately. |
| Group change not propagated | Removed user keeps access | Short token lifetime, local membership check, reconciliation. |
| Missing encryption key on restore | Database restores but sessions/tokens fail | Back up the key with the database and test a restore. |
| Exposed admin console | Internet-reachable IdP administration | Bind to loopback/VPN, require strong admin auth, monitor. |
| Single-replica state | Users logged out when a node restarts | Shared database and stateless session store. |

## Sources

- Authelia, *OpenID Connect 1.0 Provider*, https://www.authelia.com/configuration/identity-providers/openid-connect/provider/ — docs updated 2026-09-25; accessed 2026-12-09.
- Authelia, *OpenID Connect 1.0 Clients*, https://www.authelia.com/configuration/identity-providers/openid-connect/clients/ — accessed 2026-12-09.
- Authelia, *Session* and *Redis*, https://www.authelia.com/configuration/session/introduction/ and https://www.authelia.com/configuration/session/redis/ — accessed 2026-12-09.
- Keycloak, *Server Administration Guide*, https://www.keycloak.org/docs/latest/server_admin/ — documentation read at 26.8.2; accessed 2026-12-09.
- IETF, *RFC 4511, Lightweight Directory Access Protocol (LDAP): The Protocol*, June 2006, https://www.rfc-editor.org/rfc/rfc4511 — accessed 2026-12-09.
- OpenID Foundation, *OpenID Connect Core 1.0*, https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-09.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025, https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-09.
