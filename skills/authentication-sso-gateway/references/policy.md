# Policy, sessions, storage and OIDC

Load when writing access-control rules, configuring the session store or database, planning MFA, or enabling the OpenID Connect provider.

## Access control

```yaml
access_control:
  default_policy: 'deny'
  rules:
    - domain: 'public.example.com'
      policy: 'bypass'
      resources:
        - '^/assets/'
    - domain: 'admin.example.com'
      policy: 'two_factor'
    - domain: '*.example.com'
      policy: 'one_factor'
```

Facts that drive mistakes:

- `default_policy: deny` is recommended. An unprotected site should not be proxied to Authelia at all.
- Rules are evaluated **in order**; the first fully matching rule wins. A broad early rule shadows a later strict one.
- A rule matches when **all** its criteria match: domain/domain_regex, resources, subject, networks, methods, query.
- `bypass` cannot be combined with `subject`, because identifying the subject requires at least `one_factor`.
- `networks` uses the first `X-Forwarded-For` value or the TCP source. Only use it when the proxy trust boundary is correct.
- `resources` treats the path case-sensitively. Verify that the proxy and app do too.
- Test rules before production; Authelia provides an access-control check command in its CLI reference.

## Session

| Option | Default | Notes |
|---|---|---|
| `secret` | required | 64+ random characters recommended; encrypts Redis data. |
| `name` | `authelia_session` | Cookie name. |
| `same_site` | `lax` | `none` is not recommended; `strict` breaks many flows. |
| `inactivity` | `5m` | Destroy after inactivity. |
| `expiration` | `1h` | Hard session lifetime. |
| `remember_me` | `1M` | Set `-1` per cookie domain to disable. |
| `cookies[].domain` | required | Must not be a public suffix, `localhost`, or a suffix of another configured domain. |
| `cookies[].authelia_url` | required | HTTPS root URL of the portal for that cookie domain. |
| `cookies[].default_redirection_url` | optional | Where to go when visiting the portal directly. |

Providers: memory (default, stateful) and Redis (stateless, recommended for production/HA). Memory sessions do not survive restarts or scale across replicas.

## Storage

```yaml
storage:
  encryption_key: '...'
  local: {}          # SQLite
  # postgres: {address: ..., database: ..., username: ..., password: ...}
```

- SQLite is documented for testing/lite; PostgreSQL is recommended for production; MySQL is supported.
- `encryption_key` encrypts sensitive columns and signs them with HMAC. Minimum length is 20 characters, but 64+ random characters is strongly recommended.
- Store the key separately from the database. A leaked database without the key is much less damaging; a lost key makes encrypted data unrecoverable.
- Migrations run at startup. Back up the database and key before upgrading.
- Changing the key is an explicit CLI operation (`authelia storage encryption change-key`), with the service stopped.

## First factor and MFA

- `authentication_backend` is LDAP or a YAML file. Passwords use Argon2id by default.
- Register TOTP or WebAuthn after identity verification. Plan a recovery path (backup codes, a second admin, a reset policy) before enforcing `two_factor`.
- LDAP profile refresh (default 5 minutes) adjusts groups and invalidates sessions for users removed by the filter.
- Adaptive delay and rate limiting reduce brute force; they are not a substitute for MFA.

## OpenID Connect provider

```yaml
identity_providers:
  oidc:
    hmac_secret: '...'          # inject from a secret file in real use
    jwks:
      - key_id: 'main'
        algorithm: 'RS256'
        use: 'sig'
        key: '${AUTHELIA_JWT_PRIVATE_KEY}'   # injected from a secret, never committed
    clients:
      - client_id: 'app'
        client_secret: '...'
        redirect_uris: ['https://app.example.com/callback']
        scopes: ['openid', 'profile', 'email']
```

- The provider role is a documented **beta** feature even though Authelia is OpenID certified. Re-check release notes.
- `hmac_secret` and at least one RSA signing key are required.
- Register exact redirect URIs; enable PKCE and keep `minimum_parameter_entropy` at its default.
- `authorization_policies` are separate from `access_control` and apply only to OIDC authorization requests. They do not replace app authorization.
- Token lifespans default to access `1h`, id `1h`, refresh `90m`, authorize code `1m`.
- OIDC clients bypass the normal access-control rules by design; understand that before assuming a rule protects an OIDC app.

## Secrets

Move `jwt_secret`, session secret, storage key, LDAP password, OIDC HMAC and keys into files or a secret store. Use `AUTHELIA_*_FILE` environment variables. Restrict modes (for example `640` files, `750` directories). Never commit them or place the database key next to the database backup.
