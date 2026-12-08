# Family selection and composition

The `tanstack-start` family has one entry point and three independently selectable capabilities. This file explains how to choose between them without loading the whole family.

## The three children

| Child | Core question | Typical artifacts |
|---|---|---|
| `tanstack-start-routing` | What is the URL contract, and how does data enter a route? | Route files, `__root.tsx`, layouts, `validateSearch`, `loader`, `beforeLoad`, `loaderDeps`, `<Link>`, `useNavigate` |
| `tanstack-start-rendering` | Where does markup come from on the first request, and how does it become interactive? | `ssr` route options, `defaultSsr`, SPA mode, streaming, hydration boundaries, client-only components, deployment target |
| `tanstack-start-server` | What server-only logic exists, and who may call it? | `createServerFn`, `.validator`, `.handler`, middleware, request context, cookies/sessions, `server.handlers` |

## Selection procedure

1. Write the user-visible outcome in one sentence.
2. Name the artifact that must change. If it is a route file's path/search/loader contract, start with routing. If it is how the page is delivered or hydrated, start with rendering. If it is server-only code or an HTTP endpoint, start with server.
3. Ask whether a second concern is genuinely coupled. A loader that calls a server function is routing plus server; a route that disables SSR because its loader needs `localStorage` is routing plus rendering. Load the second child only for that coupling.
4. Ask whether a cross-domain skill is needed. React mechanics go to `react*`; Vite configuration to `vite`; shared UI method to `frontend*`; deployment to `devops*`.
5. Record the rejected skills and the reason. "No rendering child because the app is client-only and no hydration boundary changes" is a useful decision.

## Composition rules

- A framework skill owns adaptations and differences, not a copy of its dependencies. Do not restate React hook rules or Vite plugin mechanics here.
- Family and parent links are advisory, never transitive dependencies. Selecting `tanstack-start` does not select all three children.
- One narrow task loads one child and at most one adjacent skill.
- When a named skill is unavailable in the installed set, use the family method and record the gap rather than pretending the guidance is implemented.

## Keeping the family useful without a child

If a child skill is unavailable, the family still provides discovery, ownership mapping, rendering-mode classification and verification. Use the child's subject area from this document as a checklist, keep the change small, and report that the deeper guidance was missing.

## Anti-patterns

- Loading routing, rendering and server for a single loader bug.
- Treating `tanstack-start` as a synonym for TanStack Router only.
- Adding TanStack Query, a state manager and a form library when the router cache and URL state already own the data.
- Using a route guard as the only authorization check.
- Copying React or Vite guidance into a Start skill instead of linking to it.
