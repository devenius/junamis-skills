# Private registry

## When to load this reference

Load when a team, company or paid registry must be reachable only by authorized projects, when configuring a namespace with headers or query parameters, when an authentication error blocks an install, or when reviewing the trust and secret-handling model of a third-party registry.

## Configuration surface

Namespaced registries live under `registries` in `components.json`. A string value is a URL template; an object adds authentication and parameters.

```json
{
  "registries": {
    "@acme": "https://registry.acme.com/{name}.json",
    "@internal": {
      "url": "https://internal.acme.com/r/{name}.json",
      "headers": {
        "Authorization": "Bearer ${ACME_REGISTRY_TOKEN}"
      },
      "params": {
        "version": "v2"
      }
    }
  }
}
```

- `{name}` is required and is replaced by the item name. `{style}` is optional and resolves to the current style.
- `${VAR_NAME}` expands from the environment in URLs, headers and params.
- The namespace must start with `@` and use only alphanumerics, hyphens and underscores.
- The catalog is still served separately at the registry's catalog URL; the template resolves item JSON files, not the catalog.

Install with the namespace:

```bash
pnpm dlx shadcn@latest add @acme/button
pnpm dlx shadcn@latest view @internal/auth-utils
```

## Authentication patterns

| Pattern | Header or param | Notes |
|---|---|---|
| Bearer token | `Authorization: Bearer ${TOKEN}` | Preferred for OAuth-style or scoped tokens |
| API key | `X-API-Key: ${API_KEY}` | Common for service registries |
| Basic auth | `Authorization: Basic ${BASE64_CREDENTIALS}` | Only over HTTPS; rotate the credential as one secret |
| Query token | `?token=${ACCESS_TOKEN}` | Leaks through logs, proxies and shell history; avoid when a header works |
| License key | `X-License-Key: ${LICENSE_KEY}` | Treat as a secret, not as a public tenant identifier |

Never commit the expanded value. Keep the template in `components.json` and the value in an ignored `.env.local`, CI secret store or secret manager.

## Server-side enforcement

Client-side configuration is not authorization. The registry server must validate every request:

1. Extract the credential from the expected header or parameter.
2. Verify signature, expiry, revocation and audience as applicable.
3. Check that the token may read the requested item or version.
4. Return `401` for missing or invalid credentials, `403` for insufficient access, `404` for an item the caller may not know exists, and `429` for rate limits.
5. Avoid reflecting secrets or internal paths in error bodies. A useful message is fine; a token echo is not.
6. Log access with a request ID, item, caller identity and outcome, but redact credentials and sensitive query strings.

A framework-agnostic handler sketch:

```ts
async function handleRegistryRequest(request: Request, name: string) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token || !(await isValidToken(token))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await canRead(token, name))) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const item = await getItem(name);
  if (!item) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(item);
}
```

Adapt the framework, routing and types. The point is that authentication and per-item authorization happen on the server before the payload is read.

## Transport and token hygiene

- Use HTTPS for every registry URL. A token in a header over HTTP is exposed in transit.
- Scope tokens to read-only registry access and to the smallest set of items or environments. Do not reuse an admin token for local installs.
- Set an expiry and a rotation procedure. Prefer short-lived or workload-issued credentials over a shared permanent string.
- Keep tokens out of URLs where possible; if a vendor requires a query parameter, ensure logs, analytics and error reporting redact it.
- Do not put tokens in `components.json`, shell aliases committed to the repository or example docs.
- If a token leaks, revoke it first, then investigate access logs. Rotating without revoking leaves the old credential valid.

## Trust model

The namespace system is decentralized: adding a registry is an explicit trust decision. The CLI does not discover registries automatically.

- Registry responses are data validated against the item schema; the CLI does not execute registry JSON as a script.
- The installed files and npm dependencies do execute later in the project. Schema validity is not a security review.
- A registry can change an item after publication. Pin a tag, commit SHA or version parameter when reproducibility matters.
- Cross-registry dependencies inherit their own registry's authentication context. One token does not grant access to another namespace.
- The public Registry Health program monitors listed public registries for availability and schema/CLI compatibility. It does not monitor private registries and is not a code-quality or security rating.

## Hosting checklist

- HTTPS with a valid certificate and no mixed-content fallback.
- A stable catalog endpoint and a documented `{name}` item pattern.
- Authentication and per-item authorization on the server.
- Rate limiting and request-size limits.
- Schema validation in the build or at serve time.
- Caching with explicit versioning; do not cache a private response for another tenant.
- Access logs with redaction and a retention policy.
- A tested error contract for `401`, `403`, `404`, `429` and server failure.
- A documented namespace setup snippet and token-provisioning process.
- A deprecation policy for item names and versions.

## Testing authentication

```bash
curl -i -H "Authorization: Bearer $ACME_REGISTRY_TOKEN" \
  https://registry.acme.com/button.json

ACME_REGISTRY_TOKEN=... pnpm dlx shadcn@latest view @acme/button
```

Test the negative paths as well: missing token, expired token, token for another tenant, item outside scope, rate limit and an item that does not exist. Confirm the CLI shows a useful message without printing the secret.

## Common errors

| Error | Meaning | Safe response |
|---|---|---|
| Unknown registry | Namespace not in `components.json` | Add the namespace and URL template |
| Missing environment variables | Template references an unset variable | Set it in the ignored env file or CI secret |
| `401` | Missing, invalid or expired credential | Reissue or refresh; do not switch to an admin token |
| `403` | Credential valid but lacks item access | Request the correct scope; verify server policy |
| `404` | Wrong item, pattern or version | Check the catalog and URL template |
| `429` | Rate limited | Back off and retry; do not loop installs |
| Certificate error | Wrong hostname, expired certificate or interception | Stop; fix the certificate or trust path |

## Sources

- shadcn/ui, *Registry: Namespaces*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/namespace>
- shadcn/ui, *Registry: Authentication*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/authentication>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- shadcn/ui, *Registry: Registry Health*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/health>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
