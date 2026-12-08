# Sources

Checked 2026-12-08. Versions and platform behavior change; confirm against the installed OS, browser and SDK before relying on a specific default. These are primary sources or first-party platform documentation.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| WHATWG, *Notifications API* | Living standard, last updated 2026-11-12 | Persistent vs non-persistent notifications, permission model, `tag` replacement, actions, direction, language | https://notifications.spec.whatwg.org/ |
| MDN Web Docs, *Notifications API* | Page last modified 2026-05-25 | User-gesture permission request; mobile requires service-worker notifications | https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API |
| MDN Web Docs, *Push API* | Page last modified 2025-05-28 | Service-worker subscription, endpoint secrecy, encryption keys | https://developer.mozilla.org/en-US/docs/Web/API/Push_API |
| IETF RFC 8030, *Generic Event Delivery Using HTTP Push* | December 2016 | TTL, urgency, topic and best-effort delivery semantics | https://www.rfc-editor.org/rfc/rfc8030 |
| Android Developers, *Notification runtime permission* | Accessed 2026-12-08 | Android 13 (API 33)+ `POST_NOTIFICATIONS`, denial behavior, exemptions | https://developer.android.com/develop/ui/views/notifications/notification-permission |
| Apple Developer Documentation, *Sending notification requests to APNs* | Copyright 2026 | Best-effort delivery, storage, priority, payload limits | https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns |

## Version caveats

- Android permission behavior depends on the app's target SDK. Targeting 12L or lower changes when the system shows the prompt and how a denial persists.
- APNs and FCM change payload shape and token models over time. Read the current provider documentation for the detected version; do not copy field names from an old tutorial.
- Browser support for the Notifications and Push APIs varies by platform and by whether the site is installed. Check the support matrix for the actual browsers you ship to.
- This skill does not bundle a provider SDK and does not assert a default value that the source did not state.
