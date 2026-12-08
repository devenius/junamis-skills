# Failure modes: container, configuration, routes and state

Diagnostics for `symfony-architecture`. Confirm the installed version before applying a version-specific fix.

## Autowiring ambiguity

**Symptom:** `Cannot autowire service "X": argument "$y" ... references interface "I" but no such service exists`, or two candidates and an unexpected one is injected.

**Detection:**
```bash
php bin/console lint:container
php bin/console debug:autowiring I
php bin/console debug:container X --show-arguments
```

**Recovery:** add a named alias, a `bind`, `#[Target('alias')]` or `#[Autowire(service: 'id')]`. Do not inject the container to "solve" it; that hides the dependency and defeats private services.

## Decorator ordering

**Symptom:** The decorator runs, but in the wrong position, or the inner service is the wrong one.

**Detection:** `debug:container <decorated> --show-arguments`; a behavior test asserting the composed result.

**Recovery:** Set `decoration_priority` explicitly, confirm the decorated id and `decoration_inner_name`, and test the chain rather than only the outer class.

## Public-service leakage

**Symptom:** A service is fetched with `$container->get()` from a controller or test, so it was made public "temporarily".

**Detection:** `debug:container` shows `public: true`; grep for `get(` on the container.

**Recovery:** Inject explicitly. Keep a service public only for test access, with a documented reason, or use the test container which can access private services.

## Configuration tree drift

**Symptom:** A bundle key is silently ignored; behavior does not change.

**Detection:** `debug:config <bundle>`; try an invalid key and see whether it errors.

**Recovery:** Fix the typo. If you own the bundle, add a `Configuration` tree with `isRequired()`/`cannotBeEmpty()` and typed nodes so mistakes fail at compile time.

## Stateful service reuse

**Symptom:** Data from one request or message appears in the next under a long-running worker; tests pass but production leaks.

**Detection:** Run the service in a worker across several messages; assert state is cleared. Add a reset test.

**Recovery:** Mark the service non-shared, or implement `ResetInterface` and tag it `kernel.reset`. Move per-request state into request-scoped objects.

## Route rename or conflict

**Symptom:** `Route ... not found` when generating a URL, a 404, or the wrong controller.

**Detection:** `debug:router`, `router:match /path`, a route-generation test.

**Recovery:** Restore the old name as a deprecated alias for one release, update all callers, and add a test that generates the URL. For conflicts, reorder or constrain.

## Environment drift

**Symptom:** Works in `dev`, fails in `prod` or `test`.

**Detection:** Compile for the target env: `APP_ENV=prod php bin/console lint:container`; `debug:container --env=prod`.

**Recovery:** Move definitions into the right `when@env` block; require env vars at boot; rebuild the target cache.

## Listener overreach

**Symptom:** A kernel event listener changes every response, or an exception listener swallows errors.

**Detection:** Disable the listener and compare; read the priority and event name.

**Recovery:** Narrow to a specific event and condition, lower/branch the priority, and add a test for the guarded path.

## Reporting blocked work

If the container cannot compile because a dependency or the PHP binary is missing, report the exact error and what could not be validated. Never claim `lint:container` or a test passed when it did not run.
