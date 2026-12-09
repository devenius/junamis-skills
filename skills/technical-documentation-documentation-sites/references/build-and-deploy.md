# Build and deploy

## When to load this reference

Load when configuring the site URL, trailing slash, caching, preview builds, hosting, or a release and rollback procedure.

## Configuration: URL and base URL

The two values that cause the most deployment failures:

| Field | Meaning | Example for `https://org.example/project/` |
|---|---|---|
| `url` | Origin, no path | `https://org.example` |
| `baseUrl` | Path prefix, with leading and trailing slash | `/project/` |

In Docusaurus 3.10.2 both are required for routing to work, and `baseUrl` is documented with a trailing slash (https://docusaurus.io/docs/deployment). A wrong `baseUrl` typically produces a page whose HTML loads but whose CSS and JS 404. The `baseUrlIssueBanner` option exists for exactly this symptom.

Test locally under the real path by serving the production build, not by trusting the dev server at `/`.

## Trailing slash

`trailingSlash` is `boolean | undefined` in Docusaurus 3.10.2:

- `undefined` (default): leave URLs untouched; emit `/docs/page/index.html`.
- `true`: add trailing slashes; emit `/docs/page/index.html`.
- `false`: remove trailing slashes; emit `/docs/page.html`.

Hosts differ, and some add or remove slashes themselves. A mismatch produces redirect loops, duplicate URLs or 404s that do not appear locally. Choose an explicit value that matches the host, document why, and re-test deep links after any host change. See https://github.com/slorber/trailing-slash-guide.

## Build

- Install from the lockfile (`--frozen-lockfile` for pnpm/npm ci style installs) and pin the Node version. A docs build that depends on an unpinned toolchain is not reproducible.
- Run the production build, not the dev server. Broken-link checking in Docusaurus runs on production builds.
- Treat warnings as debt: record the count at baseline and do not let it grow.
- Build time scales with versions times locales. For previews, limit versions and locales; for production, split per locale if the build becomes the bottleneck.
- Do not fetch remote content during rendering. Vendor what is needed so a network failure cannot change the output.

## Hosting considerations

- **Root versus subpath.** Project pages on GitHub Pages live at `/<repo>/`; custom domains usually move to `/`. Changing this later invalidates every absolute link and bookmark.
- **GitHub Pages.** It adds trailing slashes by default, so set `trailingSlash` explicitly. Add a `.nojekyll` file to `static/` so files beginning with `_` are not dropped by Jekyll processing (https://docusaurus.io/docs/deployment).
- **Netlify and similar.** Their "pretty URLs" post-processing can conflict with the generator's trailing-slash setting. Disable one or align both.
- **Vercel and similar.** Branch pushes create preview deployments; production is a separate URL. Verify which one you are looking at before declaring success.
- **Self-hosting.** Serve the static directory with the correct index resolution and redirect rules; do not rely on a single-page-app fallback that turns every 404 into a 200.

## Caching

- Content-hashed assets (JS, CSS, fonts): cache for a long time, immutable.
- HTML: short cache or revalidation. Long-cached HTML keeps readers on old navigation after a deploy.
- Redirects: do not cache a redirect permanently until the target is stable; a bad 301 is hard to undo in browsers.
- Search index: version it or purge it with the deploy, or clients will mix a new page with an old index.
- After changing `baseUrl` or `trailingSlash`, purge the CDN and re-check; stale HTML plus new assets looks like a code bug.

## Preview builds

Previews catch path and rendering errors before production.

- Build the preview with the same generator version and the same content as production.
- Set the preview `url`/`baseUrl` to the preview host, or assets break in a way production never shows.
- Add `noIndex` for previews so they do not compete with production in search.
- Access-control private previews. An unguessable URL is not access control.
- Do not give previews production credentials or writable production data.

## Release and rollback

1. Build the artifact once, deploy the same artifact everywhere.
2. Upload atomically; keep the previous artifact.
3. Verify in production: home, version dropdown, a locale root, a deep link, a moved URL and search.
4. Watch 404s, redirect chains and the search index for a short window.
5. Roll back by redeploying the previous artifact, not by rebuilding an older commit under time pressure.
6. Record the deploy ID, the artifact, what was verified and who can roll back.

## CI gate checklist

- Frozen install with pinned Node.
- Production build with broken links and anchors as errors, or a documented baseline.
- Route diff against the previous build.
- Link and anchor check on the built HTML.
- Secret scan of source and built output.
- Preview deploy for pull requests; production deploy only from the main branch.
- Artifact retained for rollback.
