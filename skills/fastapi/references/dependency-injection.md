# Dependency injection

## When to load this reference

Load when designing or reviewing the `Depends`/`Security` graph: where a dependency belongs, how caching behaves, when cleanup runs, how a request-scoped session is released, how auth guards are reused, or how to override a dependency in tests. Execution-level questions about the threadpool belong to `fastapi-concurrency`; token verification details belong to `fastapi-security`.

## The graph

FastAPI resolves dependencies per request, builds a graph from parameter annotations and router/app declarations, and injects the yielded or returned values. Two properties matter most:

1. **Caching.** A dependency is computed once per request and reused by default. `Depends(fn, use_cache=False)` forces a new call; use it only when independent instances are required.
2. **Lifetime.** A `yield` dependency runs setup before the operation and teardown after it. `scope="function"` tears down after the operation returns but before the response is sent; the default `"request"` scope tears down after the response.

Prefer the `Annotated` form; it keeps the type visible to editors and type checkers:

```python
from typing import Annotated
from fastapi import Depends

def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

DbSession = Annotated[Session, Depends(get_db)]
```

## Placement

| Level | Declaration | Use for | Order |
|---|---|---|---|
| App | `FastAPI(dependencies=[Depends(guard)])` | Correlation ID, global auth gate, request policy | Runs for every route |
| Router | `APIRouter(dependencies=[Depends(guard)])` | Protected area, tenant resolution | Before decorator and parameter dependencies |
| Decorator | `@router.post(..., dependencies=[Depends(guard)])` | One operation's policy without a value | After router dependencies |
| Parameter | `Annotated[T, Depends(fn)]` | Values the handler needs | With the operation's parameters |
| Security | `Annotated[T, Security(fn, scopes=[...])]` | OAuth scopes and documented schemes | Same resolution, scopes exposed to `SecurityScopes` |

A dependency listed at several levels may still be cached once per request if it is the same callable. Do not rely on that for security: state the enforcement level explicitly and test the route.

## `yield` cleanup

```python
def get_session() -> Iterator[Session]:
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
```

Rules:

- Put release in `finally`. Code after `yield` without `try/finally` is skipped when the operation raises.
- If you catch an exception and do not re-raise, FastAPI cannot know the request failed. Re-raise, or raise a new `HTTPException` deliberately.
- One transaction owner. A dependency that commits and a service that also commits creates ambiguous behavior; choose one.
- Do not swallow `CancelledError`; let cancellation propagate and still release the resource.
- Use `scope="function"` when the resource must be closed before the response leaves the process, for example a file or a lock that cannot outlive serialization. A function-scoped dependency may depend on both function- and request-scoped dependencies; a request-scoped dependency may depend only on request-scoped sub-dependencies.

## Scope decision table

| Resource | Scope | Reason |
|---|---|---|
| Database session | `"request"` (default) | Needed through response serialization; close after |
| Transaction with commit/rollback | `"request"` | Commit must happen after the handler's work |
| Temporary file or stream handle | `"function"` | Must close before the response is sent |
| Authentication principal | Either | No cleanup; caching matters more than scope |
| Shared HTTP client | App lifespan | One per process, not per request |
| Tenant context | `"request"` | Must be available to nested dependencies and queries |
| Rate-limit token | `"function"` | Release before response; use a shared store for counters |

## Security guard shape

```python
from typing import Annotated
from fastapi import Depends, HTTPException, Security, status
from fastapi.security import SecurityScopes

async def get_principal(
    security_scopes: SecurityScopes,
    token: Annotated[str, Depends(oauth2_scheme)],
) -> Principal:
    principal = verify_token(token)  # one verifier, algorithm allow-list
    missing = set(security_scopes.scopes) - set(principal.scopes)
    if missing:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient scope",
            headers={"WWW-Authenticate": f'Bearer error="insufficient_scope", scope="{" ".join(sorted(missing))}"'},
        )
    return principal
```

The dependency authenticates and performs the coarse scope check. Object ownership and tenant membership are checked after the resource is loaded, in the service or data layer. A documented scope in OpenAPI is not enforcement; `SecurityScopes` plus comparison is.

## Overrides and tests

- `app.dependency_overrides[get_db] = override` replaces the callable for the app instance; clear it in teardown to avoid leaking between tests.
- Override the narrowest dependency. Overriding the database session for one test is safer than replacing the whole app.
- Keep an override that returns a real transaction or a documented fake; do not silently return `None` for a required collaborator.
- Test the real guard at least once without an override; an override-only suite proves the test wiring, not the security path.
- Overrides are keyed by the original callable object; a copied wrapper is not the same key.

## Anti-patterns

| Anti-pattern | Effect | Correction |
|---|---|---|
| Session created at import | Shared across requests, unsafe under concurrency | Create per request or in lifespan for a pool |
| Cleanup after `yield` without `finally` | Leak on exception | `try/finally` |
| Authorization in the handler body | Sibling routes forget it | Reusable dependency plus resource check |
| `use_cache=False` everywhere | Duplicate sessions and clients | Keep caching; separate the concerns instead |
| Global mutable singleton | Cross-request state and test bleed | `app.state` for process-wide, request scope for request data |
| Dependency that never returns | Handler hangs | Bound waits and set timeouts; see `fastapi-concurrency` |
| Overriding auth in every test | Production verifier never exercised | One real-token test plus focused overrides |

## Checklist

- [ ] Every dependency has an owner and a lifetime.
- [ ] `yield` dependencies release in `finally` and re-raise failures.
- [ ] Transaction commit/rollback has exactly one owner.
- [ ] Guards are declared at app, router or route level deliberately.
- [ ] Object-level authorization happens after resource resolution.
- [ ] Overrides are cleared and at least one real-auth test exists.
- [ ] Blocking work is not hidden in a dependency on an async path.

## Sources

- FastAPI, *Dependencies* and *Sub-dependencies* — declaration, caching and graph resolution. https://fastapi.tiangolo.com/tutorial/dependencies/ — accessed 2026-12-08.
- FastAPI, *Dependencies with yield* — cleanup order, exception handling and `scope="function"` versus `"request"`. https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/ — accessed 2026-12-08.
- FastAPI, *Dependencies reference* — `Depends(use_cache=..., scope=...)`. https://fastapi.tiangolo.com/reference/dependencies/ — accessed 2026-12-08.
- FastAPI, *Testing Dependencies with Overrides* — `dependency_overrides` lifecycle. https://fastapi.tiangolo.com/advanced/testing-dependencies/ — accessed 2026-12-08.
- FastAPI, *OAuth2 scopes* — `Security`, `SecurityScopes` and `WWW-Authenticate`. https://fastapi.tiangolo.com/advanced/security/oauth2-scopes/ — accessed 2026-12-08.
