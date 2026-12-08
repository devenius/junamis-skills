# Upgrades and SSR

## When to load this reference

Load when planning a library major upgrade, measuring bundle impact, or diagnosing server-render and hydration behavior of a component library.

## Upgrade plan

| Step | Evidence |
|---|---|
| Read the changelog and migration guide | Breaking changes, removed props, renamed slots, peer-range changes |
| Confirm React and framework compatibility | Installed versions and peer ranges |
| Upgrade the wrapper layer first | Wrapper compiles and contract tests pass |
| Run a canary route | Real interaction, not only a static render |
| Migrate call sites | Codemod or scoped edits; no mixed vendor majors |
| Measure bundle and SSR | Before and after numbers |
| Remove deprecated escape hatches | Inventory shrinks |
| Document the supported range | Manifest and release note |

Do not upgrade a library and redesign the wrapper in the same change. If the migration requires both, split the work and keep a working intermediate.

## Version skew

- One copy of the library per application. Duplicate versions create duplicate contexts, duplicated CSS, and `instanceof` failures.
- Peer dependencies express the host range; a package manager may warn rather than fail. Treat the warning as a defect.
- A workspace can hoist two majors through different packages. Inspect the resolved tree, not only the root manifest.
- Vendored or copied components do not upgrade with the package. Track their upstream revision.

## SSR checklist

- Render a representative wrapped component on the server and hydrate the same tree on the client.
- Check for stable IDs. React's `useId` values must match between server and client; `identifierPrefix` must be passed consistently when multiple roots share a page.
- Check that CSS-in-JS styles are extracted into the server HTML. Chakra's Next.js guide, for example, documents an Emotion registry for streamed Suspense content and a Turbopack hydration workaround.
- Portals and overlays may only appear after hydration. Ensure the closed state renders deterministically.
- Avoid `window`, `document`, `localStorage`, and `matchMedia` during the first render. Move them into an effect or a client-only boundary.
- Verify the server HTML contains the accessible name and role, not only a loading placeholder.
- Test streaming and Suspense if the framework uses them; `renderToString` does not wait for suspended content and emits the fallback.

## Bundle checklist

- Record the route-level baseline before adoption and after each major.
- Prefer documented per-component imports or the package's tree-shaking entry.
- Check whether the framework supports package-import optimization and whether it is enabled.
- Watch for a barrel file that pulls the whole library into a route.
- Separate CSS cost from JavaScript cost; both affect the user experience.
- Do not claim an improvement from a manifest change without a measured before/after.

## Rollback

Keep the previous dependency version and wrapper revision reachable. A canary route should be switchable without a full redeploy. If the new version writes persisted UI state, document whether the old version can read it; usually it cannot.

## Sources

- React, *renderToString* — limited Suspense, `hydrateRoot`, `identifierPrefix`; accessed 2026-12-08: https://react.dev/reference/react-dom/server/renderToString
- Chakra UI, *Next.js App* — streaming registry and Turbopack hydration note; accessed 2026-12-08: https://chakra-ui.com/docs/get-started/frameworks/next-app
- Radix Primitives, *Introduction* — update shared packages together; accessed 2026-12-08: https://www.radix-ui.com/primitives/docs/overview/introduction
- npm CLI v11.21.3, *package.json* — peer dependencies and overrides; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
