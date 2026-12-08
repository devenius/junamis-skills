# Failure modes: runtime, bindings and portability

## When to load this reference

Load when the same Hono code behaves differently between local and deployed, between runtimes, or after a binding or dependency change.

## Symptom table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| `fs`/`path`/`Buffer`/`process` undefined | Edge runtime without Node compatibility | Runtime and flags | Web API replacement, adapter isolation, or documented compat flag plus a test |
| `c.env.DB` undefined | Binding missing, wrong environment, or untyped env | `c.env` type vs runtime config | Declare the binding; validate at the boundary |
| Works in local dev, fails deployed | Binding, secret, permission or limit differs | Local vs production config | Align config; treat local as emulation only |
| Works on Workers, fails on Node | Cloudflare binding assumed | Imports and `c.env` usage | Provide a Node equivalent behind an interface |
| Works on Node, fails on Workers | `process.env` or Node module | Bundle and globals | Use `c.env` or `env()`; remove Node-only deps |
| 413 before Hono sees it | Server body limit lower than Hono's | Platform/server config | Raise the platform limit or lower `bodyLimit`; test both |
| CPU/wall-time exceeded | Heavy request path | Platform limits | Move work to queue/scheduled handler; bound inputs |
| Post-response work disappears | `waitUntil` not durable | Platform semantics | Enqueue durable work |
| `nodejs_compat` works locally, bundle fails | Package not edge-safe | Package exports and bundle | Replace or conditionally import |
| Huge bundle / slow cold start | Broad dependency, top-level initialization | Bundle analysis | Lazy-load, trim dependencies |
| SSE buffered or broken | Proxy buffering, missing headers, abort ignored | Proxy and stream code | Disable buffering, flush, handle abort |
| Memory grows across requests | Module-level mutable state | Module globals | Request-scoped state |
| Secrets appear in client bundle | Exposed prefix or shared module | Build output | Move to server-only env; rebuild |
| Different behavior after upgrade | Hono major or adapter package move | Lockfile | Follow the migration guide; pin |

## Version-specific traps

- Hono 5: adapters moved from `hono/*` to `@hono/*`; ESM-only; Node 22.12+ on the Node adapter; `c.req.json()` returns `unknown`; signed-cookie signatures changed.
- Hono 5 removed `hono/cloudflare-pages`; Workers with static assets is the documented direction.
- Hono 4.13.23 fixed path/middleware issues in `mount()` and `csrf()`; older 4.x may be affected. Check the changelog.
- `@hono/node-server` 1.x and 2.x coexist across projects; confirm which one resolves.

## Diagnosing local vs deployed

1. Compare the runtime version and compatibility date.
2. Compare binding names and values (never print secret values).
3. Check the platform limit that the failing request could hit.
4. Reproduce with a smaller input or a mocked binding.
5. Check the bundle for Node-only code.
6. If it still differs, report the exact divergence and stop; do not guess.

## Reporting

```text
Skill: hono-runtime
Hono: <version>
Runtime/adapter: <runtime and package>
Runtime version: <node/deno/bun/workerd compatibility date>
Bindings: <names/types, missing ones>
Symptom: <exact error or behavior>
Tested locally: <commands and results>
Not verified: <production, limits, other adapter>
Next safe step: <smallest change>
```
