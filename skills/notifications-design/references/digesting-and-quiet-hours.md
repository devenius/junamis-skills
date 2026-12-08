# Digesting and quiet hours

Both mechanisms exist to protect attention. Both can also hide something important. The policy must say which classes are protected.

## Digesting

A digest collects several events into one message. Decide:

| Question | Options | Notes |
|---|---|---|
| Window | Hourly, daily, weekly, per-user local time | Daily at midnight UTC is wrong for most users |
| Time zone | User's stored zone with fallback | Fallback must be documented |
| Cap | Maximum items, maximum message size | Overflow needs a "see all" destination |
| Ordering | Newest first, by category, by priority | Deterministic across retries |
| Collapse | Repeated events become one line with a count | "3 new messages from Alice" |
| Staleness | Drop items no longer relevant at send time | A reminder that already happened is noise |
| Channels | Digest by email, push summary, in-app | Each has a different length budget |
| Empty behavior | Send nothing, or a periodic status | Sending an empty digest trains opt-out |

A digest needs an idempotency key per window per user so a retry does not send it twice. Keep the items it contained so a user can see what was rolled up.

## Quiet hours

Quiet hours delay or suppress notifications during a user-defined window, usually at night.

Rules:

1. Resolve the user's time zone, including daylight-saving transitions. Test the boundary at both ends.
2. Classify each event. Critical security or safety events may break through under a stated policy; everything else waits or drops.
3. A delayed message must still be true when delivered. Re-check the condition before sending.
4. Decide the boundary behavior: inclusive/exclusive ends, what happens when a notification is queued exactly at the end.
5. Quiet hours are a preference, not a guarantee. The OS focus mode can still suppress the message; be honest about that in the UI.
6. Quiet hours and digesting interact. Define which wins: usually hold the digest until the window ends.

## Failure modes

- Quiet hours computed in server time.
- Digest sent after the items expired.
- Critical alerts silently dropped.
- Duplicate digest on retry.
- User in a time zone without a configured fallback gets no digest at all.
- DST shift producing a 23- or 25-hour window.

Test each of these explicitly; they are cheap to test and expensive in production.
