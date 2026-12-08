# Sources and version notes

Load this when a claim depends on the Express major or when recording what a routing review covered.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Express 5 | 5.3.0 (2026-10-09) | npm `latest`; Node 18+. |
| Express 4 | 4.22.3 (2026-09-14) | npm `latest-4`. |
| path-to-regexp | v8 (Express 5 router) | Express 4 used 0.1.x. |
| Node.js | 26.14.0 Active LTS | Authoring environment; check `engines`. |

## Sources consulted (opened 2026-12-08)

| Source | Used for |
|---|---|
| Express 5, *Routing* | `express.Router`; `mergeParams`; path-to-regexp v8; wildcards; optional segments; reserved characters. |
| Express 5, *Using middleware* | Order; router-level middleware; `next('route')`; `next('router')`; error middleware. |
| Express 5, *Error handling* | Promise forwarding; default handler; `headersSent`. |
| Express 5, *Upgrade to Express v5* | Removed APIs; `req.body`; `req.query`; `req.params`; `res.status`; `app.listen`. |
| Express release v5.3.0 | Release date. |
| Node.js Release Working Group | LTS status. |

## Version-sensitive advice

| Advice | Check |
|---|---|
| Async handler rejection | v5 forwards; v4 does not |
| Path pattern | v5 path-to-regexp v8 |
| `req.body` default | v5 `undefined`; v4 `{}` |
| Query parser | v5 simple default; getter |
| `mergeParams` | Both majors support it; confirm the router constructor |
| Debug namespaces | `router` in v5; `express:router*` in v4 |
| `req.param` | Removed in v5 |

## What does not count as evidence

- A route test that only checks 200.
- A snippet from this skill as proof the app's route works.
- The package.json range without the lockfile.
- Behavior copied from the other major's documentation.

## Recording a review

```text
Skill: express-routing
Versions: <express, node, validator, test runner>
Route traced: <METHOD path>
Order: <ordered middleware and handlers>
Defect: <order | matching | parsing | validation | async | response>
Change: <minimal change>
Evidence: <HTTP tests run by the user>
Not verified: <load, proxy, production>
```
