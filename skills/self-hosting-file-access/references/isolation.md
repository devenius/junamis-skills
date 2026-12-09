# Isolation, authorisation and path safety

Checked 2026-12-09 against <https://www.filestash.app/docs/guide/authorization.html>. No instance was run.

## The authorisation model

After authentication, Filestash holds a session with identity attributes. Authorisation is the function `f(identity, resource) -> grant | deny` applied per operation. The operations the interface exposes are `ls`, `cat`, `stat`, `mkdir`, `rm`, `mv`, `touch` and `save` (upload).

Implementation options documented by the vendor:

1. **Inline access control** — rules in the admin UI compile to allowed operations. Can be hardcoded or derived from attributes. Extensions: chroot jails, allow lists, read-only folders, virtual filesystem paths.
2. **RBAC** (`plg_middleware_rbac`) — `f(role) -> permissions`. Good when access patterns genuinely map to roles.
3. **External delegation** — Cerbos (`plg_authorisation_cerbos`) or AWS IAM (`plg_authorisation_iam`).
4. **Custom plugin** — implement the authorisation interface in Go or as a WASM runtime plugin.

Use the simplest model that expresses the policy. RBAC is optional, not the default.

## Read-only shares

Make a share read-only by denying every mutating operation, not by hiding buttons:

- Deny `save`, `mkdir`, `rm`, `mv`, `touch` for the relevant identity or path.
- Test with a direct request (API or crafted form), not only by clicking in the UI.
- Combine with a read-only storage credential so a bug in the gateway cannot write.

Hiding a control in the UI is not authorisation.

## Chroot and allow lists

- A chroot root prevents navigation above a path; it is the primary containment for a per-user mapping.
- An allow list filters what is visible inside an allowed tree, for example hiding a folder without denying its parent.
- Read-only folders restrict writes on specific paths.
- The virtual filesystem can present a structure that does not exist on the storage; apply the same rules to those paths.

Defence in depth: the template root, the authorisation rules and the storage credential should each independently limit the user.

## Path traversal

The dangerous pattern is a user attribute interpolated into a path:

```json
{"type": "local", "path": "/srv/files/{{ .user }}"}
```

If `.user` can be `../../etc` or `a/../../other`, the root moves. Sources of hostile values: typed usernames, IdP display names, LDAP/AD attributes, URL parameters, SQL columns, JWT claims, HTTP headers from a proxy.

Defences, in order:

1. **Validate/normalise** the attribute: allow a conservative charset, reject empty, `.`, `..`, `/`, `\`, NUL and absolute prefixes; cap length.
2. **Map to a safe value**: numeric ID, slug, or an allow-listed group name rather than free text.
3. **Keep the chroot** so even a malformed path cannot escape the intended tree.
4. **Deny by default** when an attribute is missing, instead of falling back to a shared root.
5. **Use a read-only credential** where writes are not needed.
6. **Test** with `..`, `%2e%2e%2f`, `....//`, Unicode separators, absolute paths, empty and very long values.

If a traversal succeeded, treat it as a credential exposure: rotate the connector keys, review storage access logs, and correct the mapping.

## Proxy-header identity

When the Proxy middleware supplies identity from `X-Remote-User` or `X-Remote-Group`:

- The header must be set by a trusted proxy that strips client values.
- The Filestash instance must not be directly reachable.
- Otherwise anyone can impersonate any user.

## Signed links and URL auth

URL authentication is convenient for deep links and QR codes, but an unsigned URL parameter is an authorization bypass. Require a signature or a JWT verified by the template, and expire it.

## Test matrix

| Test | Expected |
|---|---|
| User A reads A's root | Allowed |
| User A lists B's root | Denied |
| User A requests `../../` variants | Denied and logged |
| Viewer attempts upload/delete | Denied at the API |
| Anonymous requests `/admin` | Refused |
| Anonymous requests a public share | Only intended content |
| Missing attribute | Denied, not shared root |
| Expired signed link | Denied |

Record the actual results. A configured rule is not a passing test.
