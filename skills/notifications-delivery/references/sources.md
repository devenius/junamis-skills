# Sources

Checked 2026-12-08. Provider APIs, payload fields and limits change; verify against the exact SDK and API version in the project before coding.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| Apple, *Sending notification requests to APNs* | Copyright 2026 | HTTP/2 + TLS 1.2+, hosts, `/3/device/<token>`, headers, 4 KB (5 KB VoIP), storage, best-effort | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns |
| Apple, *Registering your app with APNs* | Copyright 2026 | Per-app device tokens, no local caching, re-register on launch | https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns |
| Firebase, *Send messages using the FCM HTTP v1 API* | Docs accessed 2026-12-08 | `messages:send`, OAuth 2.0, multicast 500, FID/token migration note | https://firebase.google.com/docs/cloud-messaging/send-message |
| IETF RFC 8030, *Generic Event Delivery Using HTTP Push* | December 2016 | TTL, Urgency, Topic, 4096-byte minimum payload support | https://www.rfc-editor.org/rfc/rfc8030 |
| IETF RFC 8291, *Message Encryption for Web Push* | November 2017 | `aes128gcm`, P-256 ECDH, HKDF-SHA-256, 3993-octet plaintext | https://www.rfc-editor.org/rfc/rfc8291 |
| IETF RFC 8292, *VAPID for Web Push* | November 2017 | ES256 JWT, `aud`, `exp` ≤ 24h, `sub`, key separation | https://www.rfc-editor.org/rfc/rfc8292 |
| MDN Web Docs, *Push API* | Page last modified 2025-05-28 | Subscription endpoint and keys | https://developer.mozilla.org/en-US/docs/Web/API/Push_API |
| Android Developers, *Notification runtime permission* | Accessed 2026-12-08 | Android 13+ `POST_NOTIFICATIONS` | https://developer.android.com/develop/ui/views/notifications/notification-permission |

## Version caveats

- Firebase's documentation currently describes registration tokens as deprecated in favor of Firebase Installation IDs (FID) during a migration period. Client SDK versions differ in what they emit; check the installed SDK.
- APNs and FCM payload schemas change between API versions. Field names from older tutorials may be rejected.
- Web Push support and quotas differ by browser and platform. Test the actual browsers you ship to.
- Limits quoted here are what the primary source states on the check date; they are not guarantees for every account or region.
