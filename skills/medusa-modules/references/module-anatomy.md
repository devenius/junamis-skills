# Module anatomy

## When to load this reference

Load when creating a module, writing or extending its service, adding a loader, exposing a module provider, or deciding where a piece of module code belongs. Verified against Medusa documentation on 2026-12-09.

## Directory layout

```text
src/modules/<name>/
  models/          one file per data model
  service.ts       main service
  services/        internal services + index.ts
  loaders/         startup functions
  migrations/      generated migrations
  index.ts         module definition
```

## Definition

```ts
// src/modules/blog/index.ts
import { Module } from "@medusajs/framework/utils"
import BlogModuleService from "./service"
import blogLoader from "./loaders/connection"

export const BLOG_MODULE = "blog"

export default Module(BLOG_MODULE, {
  service: BlogModuleService,
  loaders: [blogLoader],
})
```

- The module name is what the main service is registered under. The docs say it may contain only alphanumeric characters and underscores.
- Export a name constant so other code resolves the service without a magic string.
- Register the module in `medusa-config.ts` with `{ resolve, options }` unless a plugin registers it.

## Main service

```ts
// src/modules/blog/service.ts
import { MedusaService } from "@medusajs/framework/utils"
import Post from "./models/post"

class BlogModuleService extends MedusaService({
  Post,
}) {
  // custom methods only when the factory is not enough
}

export default BlogModuleService
```

`MedusaService` generates data-management methods for each model: `createPosts`, `retrievePost`, `listPosts`, `listAndCountPosts`, `updatePosts`, `deletePosts`, `softDeletePosts`, `restorePosts` and related variants. The suffix is the pluralized model key. The exact set is documented in the service-factory reference; do not guess a method name.

If you add a constructor, call `super(...arguments)`.

## Internal services

- Put them in `services/` and export from `services/index.ts`.
- They are registered in the module container under their camel-cased class name.
- They cannot read the module's `options` directly. Resolve `configModule` and read the module entry if they need configuration.

## Loaders

A loader is an async function exported from `loaders/` and registered in the module definition.

```ts
import { LoaderOptions } from "@medusajs/framework/types"

export default async function connectionLoader({ container, options }: LoaderOptions) {
  if (!options?.connection_url) {
    throw new Error("connection_url option is required")
  }
  // register a resource in the module container
}
```

- Loaders run at application startup, before the main service is instantiated, and also when migrations run.
- Register custom resources in the module's container (for example an external client) so the service can resolve them.
- Keep them light. Move slow work to a scheduled job or subscriber.
- Fail fast on missing options; a silent loader produces a confusing runtime error later.

## Module container

Every module container includes framework resources such as `logger`, `event_bus`, `manager`, `configModule` and `pgConnection` by default. Other Infrastructure Modules are not available unless declared in the module's `dependencies` in `medusa-config.ts`, and only the main service is injected.

Prefer a workflow when you need functionality from another module. Injecting dependencies couples your module to their availability and API stability.

## Module providers

A module provider integrates a third-party service into an existing module rather than creating a new domain module. Examples in the docs: payment, notification, auth, fulfillment, file, search and locking providers.

- The provider is registered in the owning module's `providers` array with `{ resolve, id, options }`.
- Its main service extends the module's abstract provider class (for example `AbstractNotificationProviderService` or `AbstractAuthModuleProvider`) and commonly declares a static `identifier`.
- Domain code should depend on the module's provider interface, not the vendor SDK.

## Checklist

- [ ] Models, service, definition and registration are consistent.
- [ ] The module name constant is exported and used.
- [ ] No import reaches into another module.
- [ ] Loaders validate options and stay fast.
- [ ] Custom service methods are explicit and tested.
- [ ] Providers are configured, not hard-coded.
