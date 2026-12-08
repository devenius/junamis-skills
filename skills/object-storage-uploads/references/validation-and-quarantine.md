# Validation and quarantine

Load this when untrusted files are accepted and later served, or when scanning and
promotion must be designed.

## What to validate, in order

1. **Size.** Reject before reading the body where possible. Enforce a policy range or
   a streaming cap, not a client-declared length.
2. **Filename.** Treat as display metadata only. Normalize Unicode, strip control
   characters and path separators, and never use it as the key.
3. **Declared type.** The `Content-Type` and extension are hints, not evidence.
4. **Magic bytes.** Read the leading bytes and match a known signature. An allowlist
   per feature is safer than a denylist.
5. **Structural decode.** For images, decode with dimension and pixel limits. For
   PDFs and office files, use a parser with limits or hand them to a sandbox.
6. **Malware scan.** Optional but required for files shared between users.
7. **Policy.** Per-tenant quota, per-class count, and any business rule.

## Why magic bytes are not enough

A file can be a valid image and a valid HTML document at the same time (a polyglot).
Sniffing says "image"; the browser may still interpret the tail as markup if it is
served inline with a permissive type. For untrusted content:

- Re-encode images instead of storing the original when the feature only needs pixels.
- Serve with `Content-Disposition: attachment` and an explicit safe `Content-Type`.
- Use a separate origin or domain with no cookies or shared origin.
- Set `X-Content-Type-Options: nosniff` at the serving layer.

## Active content

| Type | Risk | Default |
|---|---|---|
| SVG | Scripts, external references, CSS | Reject or sanitize and serve as attachment |
| HTML | Script execution on your origin | Reject for user content |
| PDF | JavaScript, embedded files | Serve as attachment; sandbox viewers |
| Office docs | Macros | Serve as attachment; scan |
| Images | Decoder exploits, decompression bombs | Dimension/pixel caps; re-encode |
| Archives | Zip bombs, path traversal on extract | Never auto-extract; cap expanded size |

## Quarantine flow

```
client -> quarantine/<upload-id>  (write-only grant)
                 |
          scan + validate
           /            \
       clean            infected / invalid
         |                    |
   promote to served      record verdict, delete or retain per policy
```

Rules:

- The client's grant targets only the quarantine key.
- The served prefix is written only by the promotion service.
- Promotion is idempotent and records the verdict, scanner version and timestamp.
- If the scanner is unavailable, do not promote. Queue and retry, or fail the upload
  with a clear message. A temporary outage must not become a permanent bypass.
- Quarantine has a bounded retention; scan evidence may need a longer, approved
  retention. Do not delete evidence during an incident.
- An operator override, if allowed, is explicit, logged and time-bounded.

## Image limits

Set maximum width, height, total pixels and decode time. A small compressed file can
expand to enormous dimensions. Reject before allocating the full bitmap, and run
decoding in a worker with memory and CPU limits.
