# Sources and version notes

Load this when a claim depends on the Express or Node.js version, or when recording what a review inspected.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Express 5 | 5.3.0 (published 2026-10-09) | npm `latest`. Requires Node 18+. |
| Express 4 | 4.22.3 (published 2026-09-14) | npm `latest-4`. Still maintained. |
| Node.js 26 | 26.14.0 (2026-11-30) | Active LTS ("Lithium"), support to 2029-04-30. |
| Node.js 24 | 24.23.0 | Maintenance LTS ("Krypton"). |
| Node.js 22 | 22.23.5 | Maintenance LTS ("Jod"). |
| path-to-regexp | v8 (bundled through Express 5's router) | Express 4 used the 0.1.x line. |

Do not present this table as the project's inventory. Read `package.json` and the lockfile, then `npm ls express`.

## Sources consulted (opened 2026-12-08)

| Source | Relevant content |
|---|---|
| Express homepage | Current documented version 5.3.0. |
| Express 5, *Upgrade to Express v5* | Node 18+; removed methods; path syntax; async errors; `req.body`, `req.query`, `req.params`, `res.status`, `app.listen`. |
| Express 5, *Routing* | `express.Router`; `mergeParams`; path-to-regexp v8; named wildcards; optional braces; reserved characters. |
| Express 5, *Using middleware* | Application/router-level middleware; `next('route')`; `next('router')`; four-argument error middleware. |
| Express 5, *Error handling* | Promise rejection forwarding; default handler; `headersSent`. |
| Express, *Security best practices* | helmet; `x-powered-by`; cookies; session stores; brute force; dependencies. |
| Express, *Performance best practices* | Compression; sync functions; logging; `NODE_ENV`; clusters; reverse proxy; worker threads. |
| Express, *Health checks and graceful shutdown* | `SIGTERM`; `server.close`; liveness vs readiness. |
| Express release v5.3.0 | Release date and changelog. |
| Node.js Release Working Group | LTS lines and support windows. |

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| Async handler errors | v5 forwards rejections; v4 needs `next(err)`/wrapper |
| Path syntax | v5 uses path-to-regexp v8: `/*splat`, `/:file{.:ext}`, no regex in strings |
| `req.body` default | `undefined` in v5 when unparsed; `{}` in v4 |
| `req.query` | Getter in v5; default parser simple |
| `express.urlencoded` | `extended` defaults to false in v5 |
| `res.status` | v5 throws outside 100–999 |
| Server timeout options | Depend on the Node.js major |
| Session/rate-limit stores | Middleware version-specific |

## What does not count as evidence

- A blog post or this file as proof of runtime behavior.
- A version guessed from `package.json` without the lockfile.
- A benchmark on different hardware, payloads, warmup or run count.
- A green happy-path test that never asserts denial.
- A production-readiness claim without shutdown, health and redaction checks.
- Example snippets in this skill: they are illustrative and were not executed as project tests.

## Recording a review

```text
Skill: express
Versions: <express, node, key middleware>
App shape: <module system, routers, parsers, validator, data layer>
Middleware order (affected route): <ordered list>
Primary child: <routing | security | production>
Change: <scoped change>
Evidence: <HTTP tests run by the user, lint, typecheck>
Not verified: <load, production, proxy topology>
```
