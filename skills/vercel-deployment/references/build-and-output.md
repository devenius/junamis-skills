# Build and output

Load when configuring how a Vercel project builds, what it outputs, which Node.js version it uses, or how a monorepo project finds its root.

## Framework detection

Vercel inspects the repository and selects a framework preset. The preset sets the build command, output directory, install command, development command and runtime mapping. Detection can be wrong when:

- The repository is a monorepo and the app is not at the root.
- Two frameworks coexist (for example an app plus Storybook).
- A static site has no framework but a `package.json` with unrelated scripts.
- A custom build writes outside the expected output directory.

Override the preset in project settings or with `framework` in `vercel.json`. Record why the override exists so a later reader does not remove it.

## Build settings

| Setting | Default | Override when |
|---|---|---|
| Install command | Detected from lockfile | Filtered monorepo install, private registry, workspace focus |
| Build command | Framework default or `package.json` script | Custom pipeline, prebuild steps, timeout wrapper |
| Output directory | Framework default | Custom build output, static site served from root |
| Development command | Framework default | `vercel dev` needs a custom command that respects `$PORT` |
| Node.js version | Project setting | The app needs a specific major version |

- A build can be skipped entirely for a static project by choosing "Other", enabling override and leaving the build command empty.
- Wrap the build command with the Linux `timeout` command to fail sooner than the 45-minute limit; exit status 124 identifies the timeout.
- Build cache is keyed by inputs; bypass it with `vercel --force` when a stale cache is suspected.

## Output

The output directory is split into static assets, prerendered pages and Functions. Only its contents are served. If the build writes elsewhere, the deployment appears to succeed but serves the wrong or empty content. Verify by opening the generated deployment URL and checking a known route.

For a non-framework project you can write the Build Output API structure (`.vercel/output`) yourself to use Functions, routing and caching.

## Node.js version

The Node.js version is a project setting and can also be pinned per deployment. It affects the build and the Node.js runtime. Differences between majors (APIs, fetch behavior, module handling) can make a build that works locally fail on Vercel. Record the version and treat a mismatch as a first-class cause.

## Monorepo roots

- Create one project per deployable directory and set each project's root directory.
- By default a build can read files outside the root; a setting can restrict it. Confirm which behavior the project uses.
- Vercel skips unaffected projects for GitHub repositories that use npm, yarn, pnpm or Bun workspaces with unique package names and explicit internal dependencies. Otherwise use an Ignored Build Step, which consumes build slots.
- Filtered installs reduce install time:

```json
// apps/web/vercel.json
{
  "installCommand": "pnpm install --filter web..."
}
```

- The same Git repository can connect to multiple projects, up to the plan's limit.
- Related Projects (up to three) share hosts across preview and production through `VERCEL_RELATED_PROJECTS`; they require the same repository and do not support CLI deployments.

## Verifying a build

1. Read the build log for the detected framework, install command, build command and output directory.
2. Confirm the Node.js version.
3. Open the generated deployment URL and request a route that exercises static output and, if present, a Function.
4. Check response headers and status.
5. Record the deployment ID and what was verified.

Never claim a build succeeded because the command exited zero; confirm the served artifact.
