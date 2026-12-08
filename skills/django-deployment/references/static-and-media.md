# Static and media files

Load this when assets 404, uploads vanish, the CDN serves stale files, or storage is being chosen.

## Static files

| Setting | Meaning | Common mistake |
|---|---|---|
| `STATIC_URL` | Public prefix | Overlaps `MEDIA_URL` |
| `STATICFILES_DIRS` | Source directories for `collectstatic` | Set equal to `STATIC_ROOT` |
| `STATIC_ROOT` | Output directory served in production | Not served by the proxy/CDN |
| `STATICFILES_STORAGE` (older) / `STORAGES["staticfiles"]` | Backend that copies and may hash files | Manifest storage configured but templates not using `{% static %}` |
| `STATICFILES_FINDERS` | Where `collectstatic` looks | Missing app directories or custom finders |

```bash
python manage.py collectstatic --noinput
python manage.py findstatic admin/css/base.css
```

- `STATIC_ROOT` must not be inside `STATICFILES_DIRS`, and must be empty before a clean collect when hashing is enabled.
- With `ManifestStaticFilesStorage`, a missing referenced asset raises during `collectstatic`, which is useful; a missing entry at runtime means the manifest was not collected or the template hard-coded the path.
- Hashed assets are immutable: serve them with a long `max-age`. HTML and the manifest are short-lived.
- In containers, run `collectstatic` once in the build or release step and share the output; do not let every web worker write it.
- WhiteNoise can serve static files from the application process for small deployments; for large traffic, put a proxy or CDN in front.

## Media files

| Setting | Meaning | Common mistake |
|---|---|---|
| `MEDIA_URL` | Public prefix | Served by Django in production without controls |
| `MEDIA_ROOT` | Local upload directory | On a container's ephemeral layer |
| `STORAGES["default"]` | Upload storage backend | Local filesystem in a multi-replica deploy |
| `FILE_UPLOAD_MAX_MEMORY_SIZE` | Threshold before a file goes to disk/temp | Assumed to be a total request limit |
| `DATA_UPLOAD_MAX_MEMORY_SIZE` | Request-body limit for non-file data | Left at a value that allows abuse |
| `DATA_UPLOAD_MAX_NUMBER_FILES` | File count guard | Ignored in upload endpoints |

- Uploads written to a container filesystem disappear on the next deploy or restart. Prove persistence by writing, restarting and reading back.
- Prefer object storage (S3-compatible, GCS, Azure Blob) with a vetted backend. Serve private files through signed URLs or an authenticated view, not a guessable path.
- Validate content type, extension, size and file count on the server; never trust the client's `Content-Type` alone. Randomize stored names and keep the original name as metadata only.
- Never serve user uploads from the same path as executable application code, and never enable directory listing.
- Direct-to-storage uploads reduce app-server load but need a callback or signed policy to validate size and type.

## CDN and cache invalidation

- Point the CDN at the proxy that serves `STATIC_ROOT`, not at the Django development server.
- Hashed filenames make invalidation mostly unnecessary; the HTML must reference the new hash.
- On deploy, verify a known hashed asset and the HTML that references it, not just the CDN root.
- Uploaded media is user content: set cache and content-disposition headers deliberately and prefer a separate domain.

## Storage backends and older projects

Django 4.2 introduced `STORAGES`; the older `DEFAULT_FILE_STORAGE` and `STATICFILES_STORAGE` settings were deprecated and later removed. A project on 5.2 LTS or an older release may still use the older settings or a third-party backend that has not migrated. Discover the installed versions and preserve the existing behaviour when splitting settings; do not assume the newest storage API exists.

Third-party backends (`django-storages`, WhiteNoise, cloud SDKs) have their own versions and options. Read the installed package, not the latest documentation, when the project pins an older one.

## Verification

```bash
python manage.py collectstatic --noinput
python manage.py findstatic <asset>
curl -I https://<host>/static/<hashed-asset>
curl -I https://<host>/media/<uploaded-file>
```

Expected: 200 with the intended content type and cache headers; a missing asset is a release failure, not a cosmetic issue. For media, upload a file, restart the process, and fetch it again.
