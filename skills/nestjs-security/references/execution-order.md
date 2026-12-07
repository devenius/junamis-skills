# NestJS guard, interceptor and filter execution order

## When to load this reference

Load when a request is rejected, logged or mapped at the wrong time; when authentication appears to run after auditing; when a global guard misses a gateway or microservice handler; or when you must prove the order with a test. It covers scope, registration, short-circuiting, transport contexts and request state.

## 1. Canonical HTTP lifecycle

| # | Stage | Scope order | What it can do | What it cannot do |
|---|---|---|---|---|
| 1 | Middleware | Global `app.use`, then module-bound by path | Parse cookies, attach request IDs, raw-body handling | Know the handler or its metadata |
| 2 | Guards | Global → controller → route; registration order within each | Allow/deny from `ExecutionContext` and metadata | Rely on a pipe having run; see the handler result |
| 3 | Interceptors (pre) | Global → controller → route | Wrap the handler, start timers/spans, set context | Authorize after the handler ran |
| 4 | Pipes | Global → controller → route → parameter (last parameter first) | Transform/validate arguments | Load records or perform I/O |
| 5 | Handler | Controller method | Application call | — |
| 6 | Interceptors (post) | Route → controller → global (LIFO) | Map the result, stop timers, audit success | Undo side effects already committed |
| 7 | Exception filters | Route → controller → global | Shape the error response | Chain to a broader filter |

An uncaught exception at any stage skips the remaining pipeline and goes to the nearest filter. Errors thrown in middleware reach only global filters because no route has been selected.

## 2. Registration and scope

```ts
@Module({
  providers: [
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: AuthorizationGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
```

- `APP_GUARD` is a pseudo-provider consumed at bootstrap. It supports dependency injection and can be registered multiple times; every registration runs for each request in order.
- `app.useGlobalGuards(new Guard())` cannot inject module providers. Prefer `APP_GUARD` unless the guard is stateless.
- Module import order matters when guard A depends on guard B having attached the principal. Register authentication before authorization and assert the order if the framework does not.
- `@UseGuards(A, B)` runs `A` then `B`; controller guards run after global guards and before route guards.
- Global guards cover HTTP routes and standard microservice handlers. In a hybrid app, `useGlobalGuards()` does not automatically cover connected microservices; verify the transport.
- A guard that returns `false` throws `ForbiddenException` (`403`). Throw `UnauthorizedException` when credentials are absent or invalid.

## 3. Metadata-driven checks

```ts
export const Public = Reflector.createDecorator<true>();
export const Roles = Reflector.createDecorator<string[]>();

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride(Public, [
      context.getHandler(), context.getClass(),
    ]);
    if (isPublic) return true;

    const required = this.reflector.getAllAndOverride(Roles, [
      context.getHandler(), context.getClass(),
    ]);
    const user = context.switchToHttp().getRequest().user;
    if (!user) throw new UnauthorizedException();
    return required ? required.every((r) => user.roles.includes(r)) : false;
  }
}
```

`getAllAndOverride` lets a method override a controller rule; `getAllAndMerge` combines both. If the guard defaults to `true` when metadata is absent, a forgotten decorator opens the route; default to `false` for a protected resource and require an explicit `@Public()`.

## 4. Interceptors: order and failure

Interceptors return an Observable, so inbound execution is global → controller → route and outbound is route → controller → global. A response-mapping interceptor registered globally therefore runs closest to the adapter on the way out, after controller-level interceptors have transformed the value.

```ts
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = Date.now();
    return next.handle().pipe(
      tap(() => this.audit('allow', Date.now() - started)),
      catchError((err) => {
        this.audit('deny', Date.now() - started, safeCode(err));
        return throwError(() => err); // never swallow silently
      }),
    );
  }
}
```

- An interceptor that subscribes twice or returns a cold observable twice can execute the handler twice.
- `catchError` must rethrow unless it deliberately maps the error; swallowing turns a denial into a success.
- Do not buffer a stream to inspect it; use `tap` for metadata or a pass-through transform.
- A timeout interceptor must cancel the underlying work, not only stop waiting.
- Auditing before authentication is a design defect: move authentication into a guard or middleware that runs first.

## 5. Filters: resolution and traps

Filters resolve from the lowest scope upward: route filter, then controller, then global. Once a route filter handles an exception, broader filters do not see it. To share behaviour, extend a base filter instead of registering two independent ones.

A catch-all filter receives every exception type; when a type-specific global filter is also registered, declare the catch-all first. Use `HttpAdapterHost` and `httpAdapter.reply()` rather than a platform-specific `response.json()`, so the same filter works on Express, Fastify and the Node adapter. A filter cannot catch errors outside the request chain: unawaited promises, `setTimeout` callbacks and emitter listeners need process-level handlers.

## 6. Request context

| Approach | Use when | Cost |
|---|---|---|
| Attach a typed principal to the request in the auth guard | Default for HTTP | Every consumer needs the request or a custom decorator. |
| `@CurrentUser()` custom decorator | Handlers need the principal | Still request-bound; queue workers cannot use it. |
| Request-scoped provider (`Scope.REQUEST`) | A service needs request state and cannot take a parameter | Scope bubbles to consumers; more allocations per request. |
| `AsyncLocalStorage` | Deep call stacks, logging, transaction/tenant propagation | Must be entered at the boundary; context leaks if reused across requests. |
| Mutable singleton field | Never | Cross-request principal leakage. |

With `AsyncLocalStorage`, create one store at module scope, run the rest of the request inside `als.run(store, next)`, and store only immutable values or a per-request object. Do not update a global `currentUser` variable from a guard.

## 7. Transport contexts

| Transport | Access | Exception type | Notes |
|---|---|---|---|
| HTTP | `context.switchToHttp().getRequest()/getResponse()` | `HttpException` and subclasses | `@Res()` changes response handling. |
| GraphQL | `GqlExecutionContext.create(context).getContext()` / `getArgs()` | `GraphQLError` or a mapped `HttpException` | Guards see the operation, not the HTTP route. |
| WebSocket | `context.switchToWs().getClient()/getData()` | `WsException` | Global HTTP guards also run for gateways; check `context.getType()`. |
| Microservice | `context.switchToRpc().getData()/getContext()` | `RpcException` | Metadata and principal often travel in the message, not headers. |

A guard written only for HTTP will throw or dereference `undefined` on another transport. Branch on `context.getType()` or write separate guards. An `HttpException` from a guard on WebSocket or RPC is reported as an internal error; throw the transport's exception.

## 8. Proving the order

Use an integration test with a recording array. Push a label from middleware, the auth guard, the audit interceptor, the pipe, the handler and the filter, then assert the sequence for a valid, a missing-token and a forbidden-token request. Also assert that the handler did not run on denial, that the audit event records the reason, and that the response uses the global envelope. A unit test that instantiates the guard directly proves none of this.

## Sources

- NestJS, *Request lifecycle* — https://docs.nestjs.com/faq/request-lifecycle — accessed 2026-12-07.
- NestJS, *Guards* and *Interceptors* — https://docs.nestjs.com/guards, https://docs.nestjs.com/interceptors — accessed 2026-12-07.
- NestJS, *Exception filters* — https://docs.nestjs.com/exception-filters — accessed 2026-12-07.
- NestJS, *Execution context*, *Injection scopes* and *Async local storage* — https://docs.nestjs.com/fundamentals/execution-context, https://docs.nestjs.com/fundamentals/injection-scopes, https://docs.nestjs.com/recipes/async-local-storage — accessed 2026-12-07.
- NestJS, *WebSockets guards* — https://docs.nestjs.com/websockets/guards — accessed 2026-12-07.
