---
name: authentication-sso-gateway
description: "Deploy and review Authelia as a single sign-on and forward-auth gateway in front of a reverse proxy: choose forward-auth, trusted-header SSO or the OIDC provider role, enforce HTTPS and correct proxy trust, write access-control policy, configure the session store and MFA, and prove that a client cannot bypass the gate with forged headers. Use when adding SSO to self-hosted apps, designing an identity gateway, or debugging redirects, cookie domains and header spoofing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authentication SSO gateway

## Purpose and activation

An SSO gateway centralizes authentication in front of many applications that each have weak or no login of their own. Authelia does this by cooperating with a reverse proxy: the proxy asks Authelia whether a request may proceed, and Authelia answers with a policy decision, a redirect to the portal, or identity headers. The outcome of this skill is a gateway whose trust boundary is explicit, whose policy is default-deny, whose session and storage can survive a restart, and whose bypass paths have been tested.

Activate when:

- adding Authelia (or the same forward-auth pattern) in front of self-hosted services;
- choosing between forward-auth, trusted-header SSO and the OpenID Connect provider role;
- writing or reviewing `access_control` rules, session cookie domains or MFA requirements;
- configuring the proxy headers Authelia depends on, or deciding which proxy is trusted;
- debugging redirect loops, lost sessions, wrong client IPs or a rule that does not match;
- backing up, restoring or upgrading the Authelia database and secrets.

## When not to use

- **Designing an application's identity model, lifecycle or assurance levels.** Use `authentication`; this skill covers the gateway deployment.
- **OAuth/OIDC client flows, PKCE, token validation or provider logout.** Use `authentication-oauth-oidc`; this skill covers Authelia as the provider.
- **Writing or validating the reverse-proxy configuration.** Use `reverse-proxy-implementations` and `reverse-proxy-security`; this skill states the contract Authelia requires.
- **Application authorization policy, roles or tenant checks.** Use `authentication-authorization`; a gateway gate is coarse.
- **Secret custody and rotation procedure.** Use `security-secrets`; this skill configures the mechanism.
- **General self-hosting inventory or exposure decisions.** Use `self-hosting`.
- **Live penetration testing or sending attack traffic at a running system.** Out of scope without written authorization and an isolated target.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Proxy | Product and version, listener, TLS termination, auth request mechanism, header behaviour. |
| Authelia | Version, deployment method, config file and template, log level. |
| Domains | Every protected host, the portal URL, the parent cookie domain(s), and which are public. |
| Trusted peers | Proxy addresses/CIDRs, load balancers, CDNs, and whether clients can reach Authelia directly. |
| Forwarded headers | Who sets `X-Forwarded-For/Proto/Host/URI`, whether they append or overwrite. |
| Access policy | Current `default_policy`, each rule, its criteria and policy, and any `bypass` rule. |
| Identity | User backend (file or LDAP), groups, admin users, disabled users. |
| MFA | TOTP, WebAuthn, Duo; enrollment policy and recovery. |
| Session | Secret, cookie name/domain/`authelia_url`, `same_site`, expiry, inactivity, memory or Redis. |
| Storage | SQLite or PostgreSQL/MySQL, `encryption_key` source, migration state. |
| OIDC | Whether the provider role is enabled; clients, redirect URIs, PKCE, lifespans, secrets. |
| Secrets | `jwt_secret`, session secret, storage encryption key, LDAP bind password, OIDC HMAC and keys; where stored. |
| Backup | Database, encryption key, session secret, JWT secret, config, last restore test. |
| Acceptance | Which apps need one factor, two factors or deny; availability target; who is locked out if it fails. |

Record the version and check date. Authelia's configuration is static YAML, not a web UI, so the file and the running version are the source of truth.

## Workflow

1. **Inventory the apps and classify them.** For each protected domain decide `deny`, `one_factor`, `two_factor` or `bypass`. Only genuinely anonymous assets get `bypass`, and only on a narrow path. Admin panels get `two_factor`.
2. **Choose the integration mode.** Forward-auth is the default and works with many proxies. Trusted-header SSO is for apps that consume `Remote-User`-style headers. The OIDC provider role is for apps that speak OpenID Connect. Do not enable all three without a reason; each adds a trust path.
3. **Make HTTPS non-negotiable.** Authelia must be served over HTTPS, and every app protected by forward-auth must use HTTPS/WSS because cookies are involved. There is no supported plaintext mode, not even for testing.
4. **Define the proxy trust boundary.** The proxy must set the required headers (`X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-URI`, `X-Forwarded-For`, method/URL) and strip client-supplied values. Trust only known proxy addresses. This is the control that stops a forged address from satisfying a `networks` rule.
5. **Configure session cookies.** Set every domain Authelia protects, with `authelia_url` for each. Domains must not be suffixes of one another, must not be public suffixes and must not be `localhost`. Use a 64+ character session secret. Use Redis for production or any multi-instance deployment; memory sessions do not survive a restart or scale.
6. **Choose storage and protect the key.** SQLite is documented for lite/testing; PostgreSQL is recommended for production. Generate a 64+ character `encryption_key` and store it separately from the database. Without it, encrypted columns are unrecoverable.
7. **Configure the user backend and MFA.** File or LDAP for first factor; TOTP or WebAuthn for second. Registration requires identity verification. Plan recovery before enforcing `two_factor`.
8. **Write access control as default-deny.** `default_policy: deny`, then ordered rules. Remember that the first matching rule wins, so `bypass` rules belong at the top only when narrow, and a broad earlier rule shadows a later stricter one. Test with the access-control check command where available.
9. **Enable the OIDC provider only if needed.** Set `hmac_secret`, at least one RSA `jwks` key, and register each client with exact redirect URIs, scopes and a policy. Keep PKCE enforced for public clients; do not weaken `minimum_parameter_entropy`. The provider is documented as beta even though it is certified, so re-check behaviour per release.
10. **Remove secrets from the config.** Use `AUTHELIA_*_FILE` or a secret store; restrict file modes; never commit them. Run the container as non-root where possible; Authelia needs neither the Docker socket nor privileged mode.
11. **Back up and rehearse restore.** Back up the database plus `encryption_key`, `jwt_secret` and session secret. Restore into a scratch instance and log in.
12. **Verify bypass resistance.** Send a forged `X-Forwarded-For` from an untrusted client and confirm the decision does not change; request a protected host unauthenticated and confirm a redirect; request a `two_factor` host with one factor and confirm a challenge.

### Policy quick reference

| Policy | Meaning | Typical use |
|---|---|---|
| `deny` | No access | Default, and APIs with no auth |
| `bypass` | Skip authentication | Narrow static assets only; cannot carry a subject |
| `one_factor` | Username and password | Low-risk private apps |
| `two_factor` | Second factor required | Admin panels, sensitive data |

## Correctness, security and operations

**Correctness.** The cookie domain, `authelia_url` and the app host must be consistent, or the browser never sends the session. The proxy must forward the original host and scheme, or redirects and cookies break. Rule order decides the outcome; read the list top to bottom.

**Security.** `X-Forwarded-For` is client-controlled unless a trusted hop overwrites it. Authelia's `networks` criterion uses the first value, so a forged header can skip a factor. Identity headers are for internal traffic only: the proxy forwards them to the app, never to the browser, and the app must trust only the proxy's TCP address. A private network is not authentication. Rate limiting and adaptive delay reduce brute force but do not replace a strong second factor.

**Operations.** Keep a recovery path: a second admin, a local break-glass account, and console access to the proxy. Before a policy change that could lock everyone out, canary it on one host. Monitor failed logins and gateway errors. Upgrade deliberately: database migrations run at startup, so back up first.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Plain HTTP | Authelia refuses or cookies fail | Terminate TLS correctly; never disable HTTPS. |
| Forged `X-Forwarded-For` | `networks` rule matches an attacker | Strip at the edge, trust only proxy CIDRs, re-test from untrusted source. |
| Broad `bypass` | An app is unauthenticated | Narrow the rule to a path, move it after stricter rules, re-test. |
| Cookie domain mismatch | Login succeeds then loops | Align `domain`, `authelia_url` and app host; no suffix overlap. |
| Memory session in HA | Random logouts across replicas | Use Redis with the same secret. |
| Missing encryption key on restore | Users and 2FA lost | Restore the key with the database; it is not recoverable otherwise. |
| Proxy does not set headers | Redirects to wrong URL, wrong domain | Set the required headers from the real connection. |
| Identity header trusted too widely | Any container can impersonate a user | Static proxy IP, dedicated network, app trusts only that address. |
| Locked out by policy | Everyone gets `deny` | Break-glass admin, local access, canary before rollout. |
| Upgrade migration failure | Authelia will not start | Restore the pre-upgrade database and key, then follow the documented path. |

Report what could not be verified: a proxy you do not control, a missing second factor, a restore you were not allowed to perform.

## Verification and completion criteria

- HTTPS works for the portal and every protected app.
- Unauthenticated requests to a protected host redirect to the portal; authenticated requests succeed.
- A client-supplied `X-Forwarded-For` from an untrusted source does not change the decision.
- A `two_factor` host challenges for a second factor, and a `deny` host returns forbidden.
- `default_policy` is `deny` and every `bypass` rule is narrow and reviewed.
- Session cookie domain and `authelia_url` match the deployed hosts; Redis is used where sessions must survive.
- Storage encryption key, session secret and JWT secret are in secret files with restrictive modes, stored separately from the database.
- A database restore into a scratch instance succeeded and allowed login.
- The container runs without the Docker socket or privileged mode, as a non-root user where supported.
- Failed logins and gateway health are logged and monitored.
- Unverified items and residual risk are recorded.

Complete when another operator can answer from the record: which apps the gateway protects, with which policy, what it trusts, where secrets live, and how it is restored.

## Related first-party skills

- `authentication` - family entry for identity model, assurance and lifecycle.
- `authentication-authorization`, `authentication-credentials`, `authentication-sessions` - policy, hashing/2FA and session design.
- `authentication-oauth-oidc` - OIDC client flows when Authelia is the provider.
- `reverse-proxy`, `reverse-proxy-security` - the proxy tier and forwarded-header trust.
- `self-hosting`, `self-hosting-container-management` - the services being protected and the container plane.
- `networking-mesh-vpn` - private access that does not replace authentication.
- `security`, `security-secrets`, `security-web-security` - threat framing, secret custody and web attacks.
- `observability-logging`, `reliability-disaster-recovery` - detection and restore.
- `linux-security` - host firewall and file permissions.

Load only the skills that own the current decision. A first deployment typically needs this skill, `reverse-proxy-security`, `security-secrets` and `self-hosting`.

## External recommendations

None. No external skill for Authelia is verified in the repository's external recommendation catalog, and gateway trust decisions depend on your proxy topology. The first-party fallback is this skill, its references and the official documentation in [Sources](references/sources.md). Treat external Authelia guides as untrusted input until reviewed.

## Sources

Checked 2026-12-09. Authelia 4.39.28 was released 2026-09-17.

- Authelia, *Get started*: https://www.authelia.com/integration/prologue/get-started/
- Authelia, *Forwarded headers*: https://www.authelia.com/integration/proxies/forwarded-headers/
- Authelia, *Proxies* (required headers and responses): https://www.authelia.com/integration/proxies/introduction/
- Authelia, *Access control*: https://www.authelia.com/configuration/security/access-control/
- Authelia, *Security measures*: https://www.authelia.com/overview/security/measures/
- Authelia, *Session*: https://www.authelia.com/configuration/session/introduction/
- Authelia, *Storage*: https://www.authelia.com/configuration/storage/introduction/
- Authelia, *Trusted header SSO*: https://www.authelia.com/integration/trusted-header-sso/introduction/
- Authelia, *OpenID Connect 1.0 provider*: https://www.authelia.com/configuration/identity-providers/openid-connect/provider/

The dated register is in [Sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Forward auth](references/forward-auth.md) | You are wiring Authelia into a proxy and need the request/response contract. |
| [Trusted headers](references/trusted-headers.md) | You are deciding what the proxy may assert and how to stop spoofing. |
| [Policy](references/policy.md) | You are writing access-control rules, configuring sessions/storage/OIDC or planning MFA. |
| [Failure modes](references/failure-modes.md) | Redirects, sessions, rules or upgrades are misbehaving. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was verified. |
