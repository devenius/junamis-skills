# Sources

Checked 2026-12-08. Platform behavior and specifications change; re-check before relying on a specific action limit or permission rule.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| WHATWG, *Notifications API* | Living standard, last updated 2026-11-12 | Title, body, `dir`, `lang`, actions, `tag`, `renotify`, `silent`, `requireInteraction`; action limit is implementation-defined | https://notifications.spec.whatwg.org/ |
| MDN Web Docs, *Notifications API* | Page last modified 2026-05-25 | Permission must come from a user gesture; persistent notifications on mobile | https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API |
| MDN Web Docs, *Push API* | Page last modified 2025-05-28 | Service-worker delivery and subscription data | https://developer.mozilla.org/en-US/docs/Web/API/Push_API |
| Android Developers, *Notification runtime permission* | Accessed 2026-12-08 | Android 13+ `POST_NOTIFICATIONS`; per-channel user control | https://developer.android.com/develop/ui/views/notifications/notification-permission |

## Version caveats

- The Notifications API is a living standard. Option names and supported action counts can differ by browser and platform; the maximum number of actions is explicitly implementation-defined.
- Android notification channels are user-controlled after creation; changing a channel's importance later does not override the user's choice.
- Localization rules (plural categories, date formats) come from Unicode CLDR and the locale data bundled with your runtime; verify the runtime's locale data rather than assuming.
- This skill does not prescribe a translation vendor or a specific i18n library.
