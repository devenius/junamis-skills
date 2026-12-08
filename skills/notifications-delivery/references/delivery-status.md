# Delivery status

Most "delivery" dashboards are wrong because they collapse distinct states. Model them explicitly and label what is unknown.

## State model

| State | Meaning | Source | Authority |
|---|---|---|---|
| Queued | Accepted into your system | Your queue | Exact |
| Rendered | Template resolved for the recipient | Your renderer | Exact |
| Submitted | Request built and sent to the provider | Your sender | Exact |
| Accepted | Provider acknowledged the request | Provider response | Exact for acceptance |
| Delivered | Reached the device/service | Provider or platform, often absent for push | Varies; often unknown |
| Displayed | OS showed it | Client callback, if any | Best-effort |
| Opened / clicked | User interacted | Client or link tracking | Best-effort |
| Bounced / complained | Email or channel rejection | Provider webhook | Exact once authenticated |
| Failed | Provider rejected | Provider response | Exact with an error code |
| Expired | TTL elapsed undelivered | Provider or your timer | Best-effort |

Do not rename "accepted" to "delivered". A green dashboard that only measures acceptance is a common cause of misplaced trust.

## Per-channel reality

- **APNs:** immediate HTTP response per request (200 accepted; 4xx/5xx with a reason). Delivery to the device is not reported. A 200 means APNs accepted it.
- **FCM:** per-message response in a batch; error codes per target. Delivery receipts depend on platform support and are limited.
- **Web Push:** the push service HTTP response indicates acceptance; the service worker may never run if the browser/OS blocks it.
- **Email:** provider events (delivered, bounced, complained) are comparatively rich but still not "read".
- **SMS:** carrier receipts vary and may be delayed or absent.
- **In-app:** you control read state entirely; it is the most reliable record.

## Metrics that help

- Accepted / submitted by provider and platform.
- Error rate by class (transient, permanent, quota).
- Invalid-token rate and pruning lag.
- Duplicate detections.
- Click/open where available, clearly labeled as best-effort.
- Complaint and unsubscribe rate per stream.
- Time from event to acceptance (p50, p95) per channel.

## Reconciliation

Store the provider message ID with your event key. Use it to:
- Investigate a user report ("did we send it?").
- Correlate provider logs with your send log.
- Avoid resending after an ambiguous timeout.

## Reporting honestly

When asked "did the user get it?", answer with the states you know and the ones you do not. "The provider accepted it at 12:01; we have no delivery receipt; the in-app record exists" is more useful than "delivered".
