# Media storage

## When to load this reference

Load when uploaded media must survive deploys, when running more than one Strapi instance, or when configuring a private bucket or CDN for the Media Library.

## Default behavior

The Upload plugin stores files in `public/uploads/` on the app server's filesystem. That is durable only if the disk is persistent and shared by every instance. On most container platforms the disk is ephemeral: a redeploy or restart loses the files while the database keeps their metadata, producing broken asset links.

## External storage

Install a provider (for example `@strapi/provider-upload-aws-s3` or the Cloudinary provider) and configure it in `config/plugins.js|ts`:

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
});
```

S3-compatible services (Cloudflare R2, MinIO, DigitalOcean Spaces, Scaleway) work with the S3 provider when they support the same request shape. Some services do not support ACLs; omit the option there and set access through the service policy.

## Private media

A provider can implement `isPrivate()` and `getSignedUrl(file)`. When it does:

- Content Manager asset URLs are signed.
- The Content API does not return signed URLs; clients must sign them.
- Signed URLs usually expire; do not store them as permanent links.
- Access control lives in the bucket policy or ACL, not only in the provider method.

Verify that an unauthenticated request to the raw object URL is denied.

## CSP for admin previews

The default `strapi::security` middleware restricts `img-src` and `media-src` to `'self'`. Remote previews in the admin fail until the storage or CDN host is allowed:

```js
{
  name: 'strapi::security',
  config: {
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', 'my-bucket.s3.amazonaws.com'],
        'media-src': ["'self'", 'data:', 'blob:', 'my-bucket.s3.amazonaws.com'],
      },
    },
  },
}
```

Allow only the hosts you use. A wildcard reopens the protection the middleware provides.

## Multi-instance and scaling

- Every instance must read and write the same media store.
- Scheduled tasks and jobs that touch media should run on one instance, not all of them.
- A CDN in front of the bucket reduces load and makes signed-URL policy explicit.
- Configure storage per environment (`config/env/<env>/plugins.js|ts`) so staging cannot write to production media.

## Backup and restore

Media is data and must be backed up with the database:

- Copy the bucket or directory with a versioned or snapshot policy.
- Keep the database snapshot and the media snapshot from the same point in time.
- Strapi Cloud backups cover the database only; media lives in object storage and is not recovered by them. Use the Transfer Tool or your own storage backup for a complete copy.
- Test a restore that opens content with its images and documents.

## Verification

- Upload, preview, download and delete one file through the Media Library.
- Confirm the object exists in the expected bucket and the admin preview loads.
- Confirm the raw object is private if it should be, and the signed URL expires.
- Redeploy and confirm the asset still resolves.
- Confirm the local disk is not the only copy.
