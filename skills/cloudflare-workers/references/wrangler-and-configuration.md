# Wrangler and configuration

## When to load this reference

Load when editing `wrangler.jsonc`, `wrangler.json` or `wrangler.toml`, adding environments or routes, or changing compatibility settings.

## Version context

Wrangler 4.171.1 was current on 2026-12-07. Configuration keys change between majors; check `wrangler --version` and the configuration reference before copying an example. JSON (`wrangler.json`/`wrangler.jsonc`) has been supported alongside TOML since Wrangler 3.91.0, and Cloudflare recommends JSONC for new projects.

## Minimal configuration

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "my-worker",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-08",
  "observability": { "enabled": true }
}
```

- `name`: alphanumeric and dashes only; up to 255 characters, and 63 or fewer for a `workers.dev` name.
- `main`: entrypoint; optional only for an assets-only Worker.
- `compatibility_date`: `yyyy-mm-dd`; required to deploy.
- `account_id`: optional if the token or `CLOUDFLARE_ACCOUNT_ID` selects the account.

## Compatibility dates and flags

- The date opts into runtime changes; flags opt into individual upcoming changes.
- Old dates are supported indefinitely, but new features may require a recent date.
- An API upload with no date defaults to the oldest behavior (2021-11-02). Set it explicitly.
- Wrangler's default for new projects tracks the bundled workerd compatibility date (2026-12-03 in 4.171.1 per the release notes). Verify rather than assume.
- Bump deliberately: read the flags page, test, then deploy. Roll back the date if behavior regresses.

## Environments

```jsonc
{
  "name": "app",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-08",
  "env": {
    "staging": {
      "name": "app-staging",
      "routes": [{ "pattern": "staging.example.com", "custom_domain": true }],
      "kv_namespaces": [{ "binding": "KV", "id": "<STAGING_ID>" }]
    }
  }
}
```

- Inheritable keys (name, main, compatibility, routes) flow into environments; bindings and `vars` do not.
- Deploy with `wrangler deploy --env staging`.
- An environment is a naming convention, not an isolation boundary. Separate accounts or zones are stronger.

## Routes

| Form | Use |
|---|---|
| `routes: [{ "pattern": "shop.example.com", "custom_domain": true }]` | Worker is the origin; simplest and recommended for apps |
| `routes: [{ "pattern": "example.com/*", "zone_name": "example.com" }]` | Origin exists behind the Worker |
| `route: "example.com/*"` | Simple pattern |
| `workers_dev` | Quick access; disable for production when routes exist |

Route order and overlap matter; verify which Worker answers a path.

## Bindings in config

- `kv_namespaces`, `r2_buckets`, `d1_databases`, `queues.producers`/`consumers`, `durable_objects.bindings`, `services`, `vars`, `hyperdrive`, `send_email`, `vectorize`.
- Wrangler can auto-provision some resources (KV, R2, D1, Queues and others) when a binding has no ID; the IDs are written back on deploy. Review that diff.
- Durable Objects: prefer the declarative `exports` field for new Workers; `migrations` is legacy. `exports` and `migrations` are mutually exclusive.
- Secrets are set with `wrangler secret put`, not committed in `vars`.

## Limits block

```jsonc
{ "limits": { "cpu_ms": 100, "subrequests": 150 } }
```

Limits apply on the deployed network, not in local development. Paid CPU maximum is 300,000 ms; the default is 30,000 ms.

## Other useful keys

- `observability`: logs and sampling (`head_sampling_rate`).
- `upload_source_maps`: confirm the current default for your Wrangler version rather than assuming it.
- `triggers.crons`: scheduled invocations; `crons = []` disables them, commenting out does not.
- `placement`: place the Worker near a backend region or host to reduce latency.

## Review checklist

- Diff shows only intended keys.
- No secret or production ID leaked into a non-production environment.
- Compatibility date change is separate from feature changes.
- Binding IDs match the environment.
- Routes do not shadow another Worker or origin.
