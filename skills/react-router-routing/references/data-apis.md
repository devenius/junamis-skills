# Data APIs

Loaders read, actions write, fetchers work without navigation, and revalidation keeps the page consistent. The version and mode decide which of these exist.

## Availability

| API | Declarative | Data | Framework |
|---|---|---|---|
| `loader`, `action` | - | yes | yes |
| `clientLoader`, `clientAction` | - | see version | yes |
| `useLoaderData`, `useActionData` | - | yes | yes |
| `useFetcher`, `useFetchers` | - | yes | yes |
| `useNavigation` | - | yes | yes |
| `shouldRevalidate` | - | yes | yes |
| `middleware` | - | v8 (flag in v7) | v8 (flag in v7) |
| `HydrateFallback` | - | yes | yes |

## Loaders

```ts
export async function loader({ request, params }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const project = await db.project.find(params.projectId);
  if (!project) throw data("Project not found", { status: 404 });
  return { project: toDto(project), page: Number(url.searchParams.get("page") ?? 1) };
}
```

Rules:

- Loaders run before the component renders, in parallel across matched routes.
- They run on the server for document requests and are called over the network for client navigations in framework/data SSR setups. In SPA mode there is no server loader at runtime.
- Return only serializable data the UI needs. Never return secrets, sessions or full records.
- A loader is a request handler: authenticate and authorize inside it, or in middleware that covers it.
- Throw a `Response`/`data()` for HTTP errors; return values for success.
- Do not call `window` or browser APIs in a server loader.

## Actions

```ts
export async function action({ request, params }: Route.ActionArgs) {
  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  if (!title) return { error: "Title is required" };
  await db.project.update(params.projectId, { title });
  return redirect(`/projects/${params.projectId}`);
}
```

- `<Form method="post">` triggers a navigation; `useFetcher()` does not.
- After a non-error action, matched loaders revalidate. `shouldRevalidate` can opt out per route.
- Return validation errors as data and render them next to the field; reserve thrown responses for HTTP-level failure.
- An action is not automatically protected by its parent loader.

## Fetchers

```ts
const fetcher = useFetcher();
const busy = fetcher.state !== "idle";
<fetcher.Form method="post" action="/tasks/123">
  <input name="title" />
  <button disabled={busy}>{busy ? "Saving..." : "Save"}</button>
</fetcher.Form>;
```

Use a fetcher for a mutation that should not add a history entry, for a form in a list, or for loading extra data. `fetcher.data` holds the action result; `fetcher.formData` enables optimistic UI.

## Revalidation

Default behavior differs by mode:

- Data mode: a loader revalidates when its own params change, search params change, or an action returns a non-error status.
- Framework mode with SSR: loaders revalidate after all navigations and submissions unless the route opts out.

`shouldRevalidate({ formMethod, formAction, defaultShouldRevalidate, actionStatus })` replaces the default decision for that route's loader. Return `defaultShouldRevalidate` for cases you do not intend to change. A route-level export does not skip parent or sibling loaders.

## Client data

`clientLoader` runs only in the browser. With `clientLoader.hydrate = true as const`, it also runs during hydration and the route renders `HydrateFallback` until it resolves. Combine `serverLoader()` and browser data when a page needs both. See `react-router-rendering` for the hydration details.

## Middleware

v8 middleware wraps matched routes and can short-circuit with a response, set typed context, or redirect before loaders run. In v7 it is behind `future.v8_middleware`. Middleware shares checks; it does not replace per-handler authorization for permissions it does not enforce.

## Testing data APIs

Test loaders and actions as functions with a `Request` and params, then test the route once through the router. A loader test that only mocks the database misses authorization and malformed-param paths.
