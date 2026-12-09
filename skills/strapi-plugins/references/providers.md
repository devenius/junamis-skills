# Providers

## When to load this reference

Load when media files must be stored outside the app server, when email must be delivered through a real transport, or when you are writing or reviewing a Strapi provider. It covers the Upload (Media Library) and Email provider interfaces in Strapi 5.

## What a provider is

A provider extends a plugin rather than replacing it. Only the Upload and Email plugins are designed to work with providers. The Upload plugin is the back end of the Media Library; by default it writes to `public/uploads/`.

Provider packages follow the name pattern `@strapi/provider-<plugin>-<provider>` (for example `@strapi/provider-upload-aws-s3`). Strapi maintains several; the community publishes more on npm and the Marketplace.

## Configuration

Providers are configured in `config/plugins.js|ts`:

```js
module.exports = ({ env }) => ({
  upload: {
    config: {
      provider: 'aws-s3',
      // shape follows the INSTALLED provider README: recent versions nest
      // s3Options { credentials, params, region }, older ones use flat keys
      providerOptions: {
        s3Options: {
          credentials: {
            accessKeyId: env('AWS_ACCESS_KEY_ID'),
            secretAccessKey: env('AWS_ACCESS_SECRET'),
          },
          region: env('AWS_REGION'),
          params: {
            ACL: env('AWS_ACL', 'private'),
            Bucket: env('AWS_BUCKET'),
          },
        },
      },
    },
  },
  email: {
    config: {
      provider: 'sendgrid',
      providerOptions: {
        apiKey: env('SENDGRID_API_KEY'),
      },
    },
  },
});
```

Rules:

- Keep credentials in environment variables or a secrets manager. Never commit them in `config/plugins`.
- Use per-environment files such as `config/env/<env>/plugins.js|ts` when storage or credentials differ between environments.
- A community provider may require its full package name as the `provider` value; read its README.
- After changing provider configuration, restart Strapi and test an upload.

## Upload provider interface

A provider exports `init(providerOptions)` returning an object with some or all of:

| Method | Purpose | Required |
|---|---|---|
| `upload(file)` | Upload from `file.buffer` | Yes |
| `uploadStream(file)` | Upload from `file.stream` | Optional; Strapi 5.64+ falls back to `upload` when absent |
| `delete(file)` | Delete the stored object | Yes |
| `checkFileSize(file, { sizeLimit })` | Custom size limit logic | Optional |
| `getSignedUrl(file)` | Return `{ url }` for temporary access | Optional |
| `isPrivate()` | Return `true` to sign Content Manager asset URLs | Optional |

## Email provider interface

Email providers implement `send(options)` through the Email plugin's contract, receiving `providerOptions`, `settings` and the per-send `options`. The exact interface is documented with the Email plugin; follow the version you installed.

## Private providers and signed URLs

A private provider stores objects with private access and implements `isPrivate()` returning `true`. Strapi then generates a signed URL with `getSignedUrl(file)` for assets shown in the Content Manager.

Important limits:

- Only Content Manager assets are signed. The Content API does not return signed URLs; API consumers must sign URLs themselves.
- A signed URL normally expires. Do not cache or republish it as a permanent link.
- Private access depends on the bucket ACL or policy, not only on the provider method. Verify an unauthenticated request to the raw object URL is denied.
- Some storage services do not support ACLs (for example Cloudflare R2); configure access through the service's own policy and omit unsupported ACL options.

## Local providers

To use a provider without publishing it:

1. Create `providers/strapi-provider-<plugin>-<provider>/`.
2. Add it to `package.json` as `"strapi-provider-<plugin>-<provider>": "file:providers/..."`.
3. Configure it in `config/plugins.js|ts`.
4. Reinstall dependencies and restart.

## CSP and media previews

The default `strapi::security` middleware restricts `img-src` and `media-src` to `'self'`. Remote media previews in the admin break unless the storage or CDN domain is allowed in `config/middlewares.js|ts`. Allow only the specific domains you use, not a wildcard.

## Operational checks

- Upload, list, preview and delete one object through the Media Library.
- Confirm the object exists in the expected bucket or container and that its ACL matches the intent.
- Confirm a private object is not publicly readable and that a signed URL expires.
- Confirm the CSP change did not open unrelated origins.
- Confirm the app server's local disk does not still hold the only copy of an asset.
