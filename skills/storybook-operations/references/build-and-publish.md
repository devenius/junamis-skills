# Building and publishing

`storybook build` produces a static web application. Serving it is ordinary static hosting; everything beyond that is a service capability.

## Build

```bash
storybook build
# or, through a package script
npm run build-storybook
```

- Default output is `storybook-static/` unless configured otherwise. Verify the actual path.
- Flags and output options are version-dependent; run `storybook build --help` for the installed CLI.
- `--test` uses the `build.test` configuration to exclude features and shorten test-oriented builds. Use it only when the reduced feature set is acceptable.
- `--preview-only` skips the manager UI. The normal `index.html` then 404s; start from `iframe.html?navigator=true`.
- The build must be reproducible: same lockfile, Node version, environment variables and static assets.

Serve locally to verify:

```bash
npx http-server ./storybook-static
```

## What the artifact contains

- The manager (sidebar, toolbars, addon panels) and the preview iframe.
- Every indexed story, docs page and their bundled fixtures.
- Static files from `staticDirs`.
- Anything imported by stories or decorators, including accidental secrets or customer data.

Review the artifact, not only the source. A story fixture can be bundled even if it is not visible in the sidebar.

## Publishing options

| Host type | Examples | Supports |
|---|---|---|
| Static host (CPP level 0) | Netlify, S3, GitHub Pages, any web server | Serving the built site |
| CPP-compatible service | Chromatic | Versioned URLs, `index.json`, metadata, composition, history, embedding |

Component Publishing Protocol features (composition, embedding, version history, assets) need a service that implements them. A plain static host serves the build but does not provide those APIs.

### Chromatic

```bash
npx chromatic --project-token=<token>
```

- Token comes from CI secrets, never committed.
- `chromatic.config.json` may hold `projectId`, `buildScriptName`, `zip` and `debug`.
- The same service provides visual-test baselines; publishing and visual review are related but distinct operations.

### GitHub Pages

- Build, upload the Pages artifact, deploy with the Pages action.
- Set the base path if the site is served under a subpath; otherwise assets 404.
- Requires the repository's Pages permissions and environment.

## Security and access

- A published Storybook is a public website by default. It exposes component names, unreleased UI, copy and fixtures.
- Before publishing: scan for secrets, tokens, internal URLs and personal data; use synthetic fixtures; rotate anything that was committed.
- Add `<meta name="robots" content="noindex">` via `manager-head.html` when the site should not be indexed. It is not access control.
- Put private Storybooks behind authentication at the host or network layer.
- Keep a retention policy and remove old published builds.

## CI publishing

- Build once, then publish the same artifact to avoid drift between the tested and deployed output.
- Publish only from trusted branches or tags, with a token scoped to the project.
- Require review before deploying an internal or public site.
- Keep the previous artifact for rollback.

## Verification

- The build directory exists and `index.html` loads when served.
- A sampled story and a docs page render without console errors.
- The published URL resolves, assets load and the intended access control is active.
- No secret or customer data is present in the artifact.
- The CI job that published it is identified by commit.
