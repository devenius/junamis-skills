# Filestash authentication and identity mapping

Checked 2026-12-09 against the vendor guides at <https://www.filestash.app/docs/>. No instance was run.

## The three pillars

The vendor frames every deployment as three linked questions: **storage** is *where*, **authentication** is *who*, **authorisation** is *can do what*. Authentication produces attributes; storage consumes them; authorisation constrains them.

## Two patterns

### Passthrough

Authentication is delegated to the storage layer. The user sees the connector's own login (host, port, username, password), optionally with static values pre-filled. Use it when everyone shares one connection and you do not need per-user roots.

Plugins in this pattern: the "Passthrough" middleware, the "URL" middleware (URL parameters become attributes; signed URLs are an option), and the "Proxy" middleware (`X-Remote-User`, `X-Remote-Group` from a trusted proxy).

### Facade

Filestash authenticates the user first, then derives the storage connection from the identity. Use it when identity must determine the root or the rights.

Documented facade options:

- Apache-style `htpasswd`.
- Local Auth plugin with a management GUI (and optional roles).
- OpenID Connect (`/setup-oidc`), SAML (`/setup-saml`), LDAP (`/setup-ldap`).
- SQL database, JWT, WordPress, generic HTTP endpoint, phone number, and a "merge" plugin that chains several.
- Proxy headers and URL parameters (also usable as facades when a trusted front end supplies identity).

Full list: <https://www.filestash.app/docs/plugin/#authentication>.

## Attributes

Every auth plugin returns a list of attributes. They flow through the attribute-mapping templates and become the session's storage connection. Examples:

- Passthrough with `username_and_password`: `{{ .user }}`, `{{ .password }}`.
- URL plugin: URL parameters become attributes.
- OIDC: whatever the requested scopes and the IdP return.
- SQL: every column of the query becomes an attribute, e.g. `{{ .username }}`, `{{ .role }}`.
- Always available: every environment variable prefixed with `ENV_` (e.g. `{{ .ENV_AZURE_ACCOUNT_KEY }}`) and `{{ .machine_id }}`.

Template functions include the Go template built-ins plus Filestash's own helpers (string, JSON/JQ, JWT, and more; see the vendor template source linked from the auth guide).

## Mapping identity to a root

In `/admin/storage`, the authentication middleware has an `attribute_mapping` with:

- `related_backend`: the label of a configured storage connection.
- `params`: a template producing the connection data for that backend.

A minimal per-user local root:

```json
{"type": "local", "path": "/srv/files/{{ .user }}"}
```

A group-driven chroot:

```json
{"type": "sftp", "host": "files.internal", "user": "{{ .user }}", "path": "/data/{{ if .memberOf | contains \"ADMIN\" }}/{{ else }}/{{ .department }}/{{ end }}"}
```

Rules:

1. Normalise every attribute before it becomes a path segment.
2. Reject empty, `.`, `..`, absolute, and separator-containing values, or map them to a safe default.
3. Do not silently fall back to a shared root when an attribute is missing; deny instead.
4. Test with hostile values (`../../etc`, `a/b`, `..%2f`, empty, very long).
5. Keep the credential out of the template body; use `ENV_*` or a secret file.

## Admin bootstrap

- First run asks for an admin password; `ADMIN_PASSWORD` may be supplied as a bcrypt hash.
- Set it before the instance is reachable, then verify `/admin` is not anonymous.
- The admin console is a configuration surface for connectors, identity and authorisation; it is equivalent to control over every mapped store.
- The vendor's console plugin can run commands; never use `sudo` in it (the docs say so explicitly).

## Configuration file

Everything in the UI is a projection of `config.json` under `state/config` (<https://www.filestash.app/docs/guide/configuration.html>):

- `connections`: the storage backends and their labels.
- `middleware.identity_provider`: the auth plugin and parameters.
- `middleware.attribute_mapping`: the root mapping.
- The rest: settings, extended by plugins.

Alternative config adapters (S3-backed, or read-only single environment variable) are compiled plugins, not runtime options.
