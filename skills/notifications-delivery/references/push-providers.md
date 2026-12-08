# Push providers

High-level mechanics. Always confirm field names, limits and auth against the current documentation for the API version you use.

## APNs (Apple)

- Transport: HTTP/2 over TLS 1.2+ to `api.push.apple.com` (production) or `api.sandbox.push.apple.com` (development), port 443 or 2197.
- Request: `POST /3/device/<device_token>`.
- Auth: token-based (`.p8` key, ES256 JWT) or a per-app certificate. Token-based is preferred because one key serves all apps and does not expire like a certificate.
- Headers that matter: `apns-topic` (bundle ID, sometimes with a suffix), `apns-push-type` (alert, background, etc.), `apns-priority` (default 10 if omitted; 10 immediate, 5 power-aware, 1 lowest), `apns-expiration` (store-and-retry until the date, or 0 for once), `apns-collapse-id` (max 64 bytes), `apns-id` (your tracking UUID).
- Payload: JSON, max 4 KB (5 KB for VoIP).
- Behavior: best-effort; APNs may reorder; it stores at most one notification per bundle ID and may keep it up to 30 days depending on expiration. A 200 response means accepted, not delivered.
- Keep connections open and reuse them; handle `GOAWAY` and reconnect. Do not assume a fixed number of concurrent streams.

## FCM (Firebase Cloud Messaging)

- Transport: HTTPS to `projects/{project_id}/messages:send` on the HTTP v1 API.
- Auth: OAuth 2.0 access token from a service account (the Admin SDK handles it). The legacy server-key APIs are deprecated; old endpoints no longer work.
- Shape: one `message` object with a target (`token`, `topic`, `condition`, or multicast list) and per-platform blocks (`android`, `apns`, `webpush`, `notification`, `data`).
- Note: Firebase's current docs describe the registration `token` field as deprecated in favor of Firebase Installation IDs (FID) during migration, and multicast is capped at 500 targets per call. Verify what your client SDK actually produces.
- FCM can carry APNs and Web Push payloads; in that mode it is an aggregator and you still need the underlying platform credentials.
- Errors are per message in a batch. Parse each response; do not treat the batch as all-or-nothing.

## Web Push

- Three layers: RFC 8030 (HTTP delivery), RFC 8291 + RFC 8188 (payload encryption), RFC 8292 (VAPID identity).
- The browser's push service issues an endpoint and keys (`p256dh`, `auth`) through `PushManager.subscribe()`. The endpoint is a capability URL; treat it as a secret.
- Send an HTTPS POST to the endpoint with `TTL` (required), optional `Urgency` and `Topic`, `Content-Encoding: aes128gcm`, and a VAPID `Authorization` header.
- Payload is encrypted end-to-end; the push service forwards ciphertext. Plaintext budget is about 3993 octets for a 4096-octet payload.
- VAPID JWT: ES256, `aud` = push service origin, `exp` ≤ 24h, optional `sub` contact. Keep the signing key separate from the encryption key.
- Safari on Apple platforms and Chromium/Firefox differ in service worker behavior and quotas. Test the actual browsers.

## Choosing an aggregator vs direct

| Factor | Aggregator (e.g. FCM for iOS) | Direct |
|---|---|---|
| One API for many platforms | Yes | No |
| Extra dependency failure mode | Yes | No |
| Platform-specific features | May lag or be limited | Full |
| Credential surface | Aggregator plus platform keys | Platform key only |

Decide from requirements, not convenience, and record the reason.

## Migration checklist

1. Inventory current API, SDK and auth.
2. Confirm the shutdown or deprecation date from the provider.
3. Dual-send to a test segment and compare payload rendering per platform.
4. Migrate tokens or subscription records without losing the user link.
5. Cut over by platform, keep rollback, and watch error classes.
