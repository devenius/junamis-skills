# Webhooks and uploads

## When to load this reference

Load when a Route Handler receives provider events or user files. Load it before parsing a webhook body, choosing where to store an upload, or debugging duplicate webhook side effects, signature failures, timeouts and memory spikes.

## 1. Webhook lifecycle

A webhook is an untrusted HTTP request that claims to be from a provider. Process it in this order:

1. **Read the raw body.** Signature schemes sign bytes, not a parsed object. Re-serializing JSON can change whitespace and key order.
2. **Verify the signature.** Use the provider's header, secret and constant-time comparison.
3. **Check the timestamp.** Reject events outside the provider's replay window.
4. **Parse and validate.** Treat the payload as untrusted input even after verification.
5. **Deduplicate.** Use the provider's event ID or a stable idempotency key.
6. **Persist the event or enqueue work.** A durable record lets a retry find the existing event.
7. **Acknowledge quickly.** Return a `2xx` only after the event is safely recorded or queued.
8. **Process asynchronously.** Do slow work in a worker, not in the acknowledgement path.

If the provider retries, the same event ID must not create a second side effect. The unique index on the event table is the final guard; an application-level check races.

## 2. Verify before parsing

```ts
import { timingSafeEqual } from 'node:crypto'

function signaturesMatch(expected: string, received: string) {
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(received, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(request: Request) {
  const raw = await request.text()
  const received = request.headers.get('x-provider-signature') ?? ''
  const expected = sign(raw, process.env.WEBHOOK_SECRET!)

  if (!signaturesMatch(expected, received)) {
    return new Response('Invalid signature', { status: 401 })
  }

  const event = JSON.parse(raw)
  // check timestamp, deduplicate, enqueue, acknowledge
  return Response.json({ received: true })
}
```

Rules:

- Do not compare signatures with `===`; use a constant-time function.
- Compare the exact header the provider documents. Some providers use a timestamp plus a signature; follow their algorithm rather than inventing one.
- Do not log the secret or the full signature.
- Verify before `JSON.parse` when the signature covers the raw body.
- On failure, return `401` or `400` without revealing which check failed.
- In the Pages Router, disable the automatic body parser for the route (`export const config = { api: { bodyParser: false } }`) so raw bytes remain available.

## 3. Replay and timestamp windows

A valid signature does not make an old request fresh. If the provider includes a timestamp:

- Reject events older or newer than the documented tolerance.
- Compare in the same unit the provider uses (usually seconds).
- Record the event ID after verification, with a unique constraint.
- Keep the deduplication window at least as long as the provider's retry window.

| Attack or failure | Control |
|---|---|
| Replayed valid request | Timestamp tolerance plus event-ID deduplication |
| Forged request | Signature verification with a server-held secret |
| Signature comparison timing leak | Constant-time comparison |
| Duplicate side effect after retry | Unique event ID and idempotent processing |

## 4. Acknowledge fast, work later

Providers treat a slow response as a delivery failure and retry. That can multiply work and create duplicates.

- Do the minimum before responding: verify, validate, persist or enqueue, return.
- Use a durable queue or job table for email, PDF generation, provisioning and third-party calls.
- `after()` can run work after the response, but it is best-effort: same process, not retried, and it stops at the route's `maxDuration` or when the server stops. Use it for logging and analytics, not for work that must complete.
- If the provider supports a signed "event received" flow, record the event and let the worker fetch details rather than doing everything inline.
- Return a `5xx` only when you want the provider to retry. Return a `2xx` once the event is durably accepted, even if downstream work is still pending.
- Set an explicit `maxDuration` if the host supports it, and keep the acknowledgement path below the provider's timeout.

## 5. Idempotent event handling

Use a table with a unique event ID and a processing state:

| Column | Purpose |
|---|---|
| `provider` | Distinguish providers that reuse ID formats |
| `event_id` | Unique with provider; the deduplication key |
| `received_at` | Retention and audit |
| `payload_hash` | Detect a mismatched redelivery |
| `status` | `received`, `processing`, `done`, `failed` |
| `attempts` | Bound retries and surface poison events |

The handler inserts or finds the event, returns success if it is already done, and enqueues if it is new. The worker updates the state. A crash after insert but before enqueue needs a sweeper or an outbox pattern; otherwise the event is recorded but never processed.

## 6. Uploads: prefer direct-to-storage

The browser should send large files straight to object storage. The client asks the app for an upload URL; the server authorizes the user and destination, then returns a short-lived presigned URL with a size and content-type constraint where supported. The client uploads directly and tells the app when finished, and the app verifies the object and records ownership. This avoids buffering the file in Next.js and avoids the serverless request-body limit. Configure CORS on the storage bucket for the app's origin.

## 7. Uploads through a Route Handler

When the file must pass through the server, stream `request.body` to storage rather than reading it all into memory. Check authentication and a size cap before streaming, generate the object key on the server, and return `201` with the stored ID after the upload resolves.

Rules:

- Enforce a size limit before reading or streaming the body. A `Content-Length` check is not sufficient on its own; cap the stream as well.
- Validate the content type from the bytes or a trusted parser, not only the client-supplied `Content-Type` or file extension.
- Generate the object key on the server; do not trust the client's filename as a path.
- Record the owner and authorize reads. A hard-to-guess name is not access control.
- Store user files outside the application filesystem; serverless instances and `next start` do not provide durable shared storage.
- Serve user content with `Content-Disposition: attachment` to prevent HTML or SVG from executing in your origin.
- Hand off virus scanning if the file is shared or executable; do not claim a scan that did not run.
- In the Pages Router, configure `bodyParser: false` and parse the stream yourself when you need raw bytes.

## 8. Interaction with proxy and action limits

- If `proxy` (formerly `middleware`) runs for an upload route, Next.js buffers the request body and truncates it above `proxyClientMaxBodySize` (10 MB by default; experimental, and `experimental.middlewareClientMaxBodySize` on 15). Exclude upload routes from the matcher and perform checks in the route itself.
- A Server Action holds the file in memory and is capped at 1 MB by default. Use it only for small files; use a Route Handler or signed URL for larger ones.
- Platform request limits, CDN limits and the provider's maximum object size all apply. Name the smallest limit in the contract.

## 9. Verification checklist

- A bad signature is rejected before parsing, with no side effect.
- A replayed event ID produces one side effect.
- An expired timestamp is rejected within the documented tolerance.
- Duplicate delivery after a crash is recoverable through the event table or an outbox.
- The acknowledgement path does not send email, render PDFs or call a slow third party.
- `after()` is used only for best-effort work, or a queue is used for durable work.
- Oversize and wrong-type uploads are rejected before storage.
- Uploaded content is served with authorization and `Content-Disposition: attachment`.

## Sources

- Stripe, *Verify webhook signatures*, accessed 2026-12-07: https://docs.stripe.com/webhooks/signature
- GitHub, *Validating webhook deliveries*, accessed 2026-12-07: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
- Node.js, *crypto.timingSafeEqual*, accessed 2026-12-07: https://nodejs.org/api/crypto.html#cryptotimingsafeequalmessagedigest-algorithm-key
- Next.js, *Backend for Frontend*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js, *after*, last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/after
- Next.js, *API Routes* (Pages Router body parser), last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/pages/building-your-application/routing/api-routes
- OWASP, *File Upload Cheat Sheet*, accessed 2026-12-07: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- MDN, *Content-Disposition*, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition
