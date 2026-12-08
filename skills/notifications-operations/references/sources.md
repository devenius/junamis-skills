# Sources

Checked 2026-12-08. Quotas, thresholds and pricing change; read the current plan, contract and status page before quoting a number.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| IETF RFC 8030, *Generic Event Delivery Using HTTP Push* | December 2016 | Load management, push expiration, subscription expiration, reliability implications | https://www.rfc-editor.org/rfc/rfc8030 |
| Apple, *Sending notification requests to APNs* | Copyright 2026 | Best-effort delivery, storage, throttling, priority, 4 KB payload | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns |
| Firebase, *Send messages using the FCM HTTP v1 API* | Docs accessed 2026-12-08 | Per-message responses, multicast batching | https://firebase.google.com/docs/cloud-messaging/send-message |
| Android Developers, *Notification runtime permission* | Accessed 2026-12-08 | Android 13+ `POST_NOTIFICATIONS`, user-controlled channels | https://developer.android.com/develop/ui/views/notifications/notification-permission |
| MDN Web Docs, *Notifications API* | Page last modified 2026-05-25 | Persistent notifications and permission gating | https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API |

## Version caveats

- Provider quotas, rate limits and pricing are account- and region-specific. They are not stated here as fixed numbers.
- APNs explicitly describes delivery as best-effort and may throttle bursts; capacity planning must assume this.
- RFC 8030 describes push-service behavior at the protocol level; a specific browser's service may implement additional quotas (MDN notes Firefox's quota model).
- Suppression and complaint thresholds are provider policy and can change without notice.
- Legal retention and consent requirements are jurisdiction-specific; the compliance owner decides.
