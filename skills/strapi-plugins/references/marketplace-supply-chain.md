# Marketplace and supply chain

## When to load this reference

Load before installing a third-party Strapi plugin or provider, before publishing one, or when a plugin works in one project but fails in another. It covers the Marketplace, version compatibility and the review checklist.

## Marketplace facts

- The in-app Marketplace lists plugins and providers with badges for Strapi-made and Strapi-verified packages, star/download counts and links to Community Hub pages.
- The Marketplace shows plugins for every Strapi major. v4 and v5 plugins are not cross-compatible. Providers are compatible with both v4 and v5 plugins.
- Installation instructions live on the plugin's Community Hub or npm page, not in the Marketplace itself.
- Submission goes through the Strapi Community Hub. Guidelines require a public npm package, an MIT license, a README, and a peer dependency on `@strapi/strapi` naming the supported version.
- v5-compatible plugins must use the Strapi Design System v2 and a different major version from their v4 version.
- A "verified" badge means Strapi reviewed the submission. It is not a security audit or a guarantee of maintenance.

## Compatibility checklist

| Check | Question | Failure symptom |
|---|---|---|
| Major | Does the plugin major match the Strapi major (v5 plugin on Strapi 5)? | Missing exports, broken admin, runtime errors |
| Peer range | Does `peerDependencies["@strapi/strapi"]` include the installed version? | Subtle API mismatch or install warning |
| Design System | Is the admin built with the v5 Design System? | Broken or unstyled admin UI |
| Node | Does the plugin support the project's Node version (Strapi 5.66.0 supports 22, 24, 26)? | Install or build failure |
| Provider | Is a provider version compatible with the plugin, not only with Strapi? | Upload or email errors |
| Maintenance | Is the source repository active and does it publish v5 releases? | Unfixed breakage after upgrade |

Peer ranges are declared, not enforced. Read the plugin changelog rather than assuming a satisfied range means tested behavior.

## Supply-chain review

Treat a plugin or provider as executable code inside the CMS. Before enabling it:

1. **Identify the source.** Exact npm name, publisher, repository and version. Watch for typosquats and names that imply Strapi endorsement.
2. **Read the lockfile diff.** New transitive packages, changed integrity hashes and registry URLs are part of the review.
3. **Check install scripts.** Postinstall and preinstall scripts run arbitrary code. Disable or allowlist them where possible.
4. **Inspect the peer range and engines.** Confirm the version and Node support.
5. **Review what it registers.** Server routes, policies, middlewares, lifecycle hooks, admin injections, outbound network calls and environment reads.
6. **Check the license.** Marketplace guidelines require MIT, but the published package is the authority.
7. **Pin and commit.** Use an exact version and a committed lockfile so the build cannot drift.
8. **Record the decision.** Version, source, reviewer, date and rollback path.

For deeper vulnerability triage, SBOM or provenance work, use `security-supply-chain`.

## Uninstall hazards

- A plugin may own content types. Removing it can drop their tables during the next schema sync, deleting data without a prompt.
- Export content first (`strapi export`) or migrate it, and keep a database backup.
- Remove extensions in `src/extensions/<plugin>/` and admin overrides too; orphaned overrides can fail at boot.
- Rebuild the admin after removal.

## Publishing a plugin

- Use the Plugin SDK: `npx @strapi/sdk-plugin init my-strapi-plugin`.
- Declare `@strapi/strapi` as a peer dependency with the supported range.
- Use a distinct v5 major and the v5 Design System.
- Provide a real README with install, configuration, permissions and uninstall instructions.
- State the license. The Marketplace expects MIT.
- Do not imply Strapi endorsement in the name, logo or domain.
- If the plugin collects usage data, disclose it and provide an opt-out.

## Version notes

Checked 2026-12-09 against the Strapi 5 Marketplace documentation and Community Hub guidelines. Marketplace policy and plugin APIs change; re-verify before publishing.
