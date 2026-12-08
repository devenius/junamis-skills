# The request pipeline

## When to load this reference

Load when middleware does not run, runs in an unexpected order, runs twice, or when a route group is being restructured.

## Registration is the program

Hono stores routes and middleware in registration order. At request time it walks that list and stops at the first handler that returns a `Response`. There is no separate "router table" that reorders middleware for you.

```ts
const app = new Hono()

app.use(logger())            // runs for everything registered after it
app.use('/api/*', cors())
app.use('/api/*', auth)

app.get('/api/notes', list)
app.get('/api/notes/:id', show)
app.get('*', (c) => c.text('fallback', 404))
```

Consequences:

- A wildcard handler registered before a specific route shadows it.
- Middleware registered after a route does not guard that route.
- A fallback must be registered last.
- `app.route('/prefix', child)` copies the child's current routes; routes added to the child afterwards are not mounted.

## Handler versus middleware

| Role | Contract |
|---|---|
| Handler | Returns a `Response`. Only one matching handler runs. |
| Middleware | `await next()` and return nothing, or return a `Response` to exit early. |

```ts
app.use(async (c, next) => {
  const start = performance.now()
  await next()                 // downstream middleware + handler
  c.header('Server-Timing', `app;dur=${performance.now() - start}`)
})
```

- Code before `next()` runs in registration order; code after runs in reverse order (onion model).
- Hono catches downstream errors and sends them to `onError`, so `await next()` does not throw. A `try/catch` around it is usually the wrong tool; catch where you throw or in `onError`.
- If middleware returns a response without `next()`, downstream work is skipped deliberately.
- If middleware calls `next()` and then returns a response, the downstream response can be replaced or lost. Pick one behavior.

## Path and method scope

- `app.use(mw)` applies to every request.
- `app.use('/api/*', mw)` applies under `/api/`.
- `app.post('/posts/*', mw)` applies to POST only.
- Route-level middleware (`app.get('/x', mw, handler)`) is simplest when the guard belongs to one handler.
- `app.on(['PUT', 'DELETE'], '/post', ...)` covers several methods.

Scope is text matching on the path, not on the handler's intent. Test the exact path the browser or client uses, including trailing slashes and encoded segments.

## Grouping and mounting

```ts
// feature module
const notes = new Hono()
notes.get('/', list)
notes.post('/', create)

// mount after the routes exist
const app = new Hono()
app.route('/api/notes', notes)
```

- A `*` in the mount path matches one segment: `app.route('/book/*', book)` mounts under `/book/<segment>/`, not `/book`.
- `basePath('/api')` prefixes the app's own registrations and is an alternative to mounting.
- Mounting the same child twice registers its routes twice.
- Grouping order matters: `app.route('/two', two)` before `two.route('/three', three)` does not include the later routes.

## Route patterns

- `:id` matches one segment.
- `:id{...}` adds a regular expression constraint, e.g. `:id{[0-9]+}` or `:id{.+}` to allow slashes.
- `*` is a wildcard. Hono 5 unified its meaning across routers: a trailing `*` in a segment may match nothing, a mid-segment `*` is not a wildcard, and a segment that is only `*` matches one non-empty segment. Optional parameters immediately after a wildcard are unsupported in 5.
- Strict mode is on by default; `/x` and `/x/` differ. `new Hono({ strict: false })` merges them.

## Routers

`hono` uses `SmartRouter` over `RegExpRouter` and `TrieRouter`. `RegExpRouter` compiles routes into one large expression and is fast at dispatch, but rejects some patterns with `UnsupportedPathError`, in which case `SmartRouter` falls back to `TrieRouter`. `hono/quick` uses `LinearRouter` for fast registration in short-lived isolates; `hono/tiny` uses `PatternRouter` for size. Choose a preset from the deployment model, then measure in the real runtime.

## Response adjustment after next()

`c.res` is the downstream `Response`. You may replace it (`c.res = new Response(...)`) or mutate its headers. You cannot un-send a streamed body. Compression, ETag and timing middleware rely on this post-next window; register them where that window exists.

## Pipeline trace template

```text
Request: <METHOD> <path>
Matched: <route pattern>
Middleware (in order):
  1. <name> (<scope>) -> <sets context / short-circuits / continues>
  2. ...
Validator: <package> <target> -> <valid data or error>
Handler: <name> -> <response helper, status>
Post-next: <header changes>
Error path: <onError | notFound>
```
