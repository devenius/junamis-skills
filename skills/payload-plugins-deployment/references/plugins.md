# Plugin patterns

Load when authoring, ordering or reviewing Payload plugins. Verified against Payload 3.x documentation on 2026-12-09.

## The contract

A Payload plugin is a function that takes the incoming config and returns a modified config:

```ts
import type { Config, Plugin } from 'payload'

export const addSomething: Plugin = (incomingConfig: Config): Config => {
  const config: Config = {
    ...incomingConfig,
    collections: (incomingConfig.collections ?? []).map((collection) => {
      if (collection.slug !== 'posts') return collection
      return {
        ...collection,
        fields: [...collection.fields, { name: 'extra', type: 'text' }],
      }
    }),
  }

  return config
}
```

Register it in the `plugins` array:

```ts
export default buildConfig({
  // ...
  plugins: [addSomething],
})
```

Execution order: Payload validates the incoming config, then runs every plugin in array order, then sanitizes the result and merges defaults. Consequences:

- Do not rely on defaults being present inside a plugin.
- Changes made by an earlier plugin are visible to a later one.
- The final config, not the plugin's intermediate object, is what Payload uses.

## Rules for a reusable plugin

1. **Do not mutate.** Treat the incoming config and its nested arrays as read-only. Return new objects and arrays. In-place mutation makes ordering and testing unpredictable.
2. **Be idempotent.** Detect an existing collection, field or endpoint before adding it. A config that already has `slug: 'media'` or a field named `tenant` must not get a duplicate.
3. **Offer an `enabled` flag.** Let a project turn the plugin off per environment without removing code. Remember that an environment-conditional plugin changes the schema and therefore migrations.
4. **Type the options.** Accept a generic over the generated `Config` type when the plugin needs to know collection slugs. Provide safe defaults and document every option.
5. **Preserve user intent.** Append to existing hooks instead of replacing them. Merge field config rather than overwriting a user's `access` or `admin` settings.
6. **Expose overrides.** Allow the project to replace the added field config, choose `customTenantField`-style manual placement, or opt out of an automatic filter.
7. **Add admin through config.** Use `admin.components` paths and `admin.dependencies`; never edit `importMap.js`.
8. **Document side effects.** List collections, fields, hooks, endpoints, access constraints and environment variables the plugin adds.
9. **Test both fresh and existing configs.** Start from a minimal config and from a config that already contains the same collection or field.

## Ordering

| Earlier | Later | Why |
|---|---|---|
| Multi-tenant | Access or workflow plugins | Later plugins may need the `tenant` field. |
| Storage adapters | Upload-dependent plugins | Upload collections must exist first. |
| Auth/custom collections | Plugins that relate to them | Relationship targets must resolve. |
| Base SEO/redirects | Project-specific extensions | Extensions can extend the generated fields. |

Order is not a security boundary, but it changes the final schema. Record the intended order in a comment or README, and test the effective config.

## Official plugin categories

Payload documents official plugins including Form Builder, MCP, Multi-Tenant, Nested Docs, Redirects, Search, Sentry, SEO, Stripe, Import/Export and Ecommerce. Official plugins version with Payload; the exact package list changes between releases, so read the packages directory for the installed version. Community plugins are discovered through GitHub topics and are not maintained by the Payload team.

## Review checklist

- [ ] Plugin is a pure function; no in-place mutation.
- [ ] Running it twice produces one field/collection, not two.
- [ ] `enabled` and overrides exist where useful.
- [ ] Existing hooks and user fields are preserved.
- [ ] Admin additions use config paths; import map untouched.
- [ ] Added collections/fields are documented and have access rules.
- [ ] Ordering rationale is recorded.
- [ ] Tested on a fresh config and an already-extended config.
- [ ] Package version matches the Payload version.
- [ ] Community plugin source and license were reviewed before adoption.
