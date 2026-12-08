# Background work and notifications

## Choose the mechanism first

| Work | Mechanism | Guarantee |
|---|---|---|
| Sync, upload, cleanup, retry | WorkManager | Runs eventually; survives process death and reboot; constraints respected |
| Music/navigation/call in progress | Foreground service | Runs while visible; requires type + notification |
| Exact reminder/alarm | `AlarmManager` | Approximate under Doze unless exact alarm is allowed |
| Work while a screen is visible | Lifecycle coroutine scope | Stops with the screen; not for after-the-fact work |
| Periodic refresh | WorkManager periodic | Minimum interval; not exact |

Doze and app standby delay everything. Never promise exact execution time for
deferrable work.

## WorkManager

```kotlin
val request = OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(
        Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
    )
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build()

WorkManager.getInstance(context)
    .enqueueUniqueWork("sync", ExistingWorkPolicy.KEEP, request)
```

```kotlin
class SyncWorker(
    context: Context,
    params: WorkerParameters,
    private val repository: SyncRepository,
) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result = runCatching {
        repository.sync()
    }.fold(
        onSuccess = { Result.success() },
        onFailure = { if (runAttemptCount < 3) Result.retry() else Result.failure() },
    )
}
```

Rules:

- Workers must be idempotent: a retry can repeat partial work.
- Use unique work names and an explicit `ExistingWorkPolicy` (`KEEP`, `REPLACE`,
  `APPEND`).
- Return `retry()` only for transient failures; use backoff.
- `Result.failure()` is terminal; do not silently drop work.
- Inject dependencies with Hilt (`@HiltWorker`, `HiltWorkerFactory`) or Koin.
- Constraints (network, charging, storage) are the reason to use WorkManager;
  do not poll in a loop instead.
- Expedited work is for user-initiated, short tasks with a quota; it is not a
  shortcut for long work.
- Periodic work has a minimum interval (15 minutes historically) and drifts.

Inspect:

```bash
adb shell dumpsys jobscheduler | grep -A20 <pkg>
```

## Foreground services

Required for user-visible, ongoing work. Modern Android requires:

- a declared `android:foregroundServiceType` (location, camera, microphone,
  media playback, data sync, connected device, and so on);
- the matching permissions;
- a notification posted promptly after start;
- Play policy justification for restricted types.

Start from the foreground, and respect restrictions on starting from the
background. The notification is not optional.

## Notifications

```kotlin
val channel = NotificationChannel(
    "sync", "Sync", NotificationManager.IMPORTANCE_DEFAULT
)
manager.createNotificationChannel(channel)

val notification = NotificationCompat.Builder(context, "sync")
    .setSmallIcon(R.drawable.ic_sync)
    .setContentTitle("Syncing")
    .setContentIntent(pendingIntent)
    .setOngoing(true)
    .build()
```

- Channel id, importance and behaviors are permanent after creation; the name
  and description can still be updated, but users control the settings. Create
  new channels for new behavior.
- On API 33+, request `POST_NOTIFICATIONS` at a meaningful moment; a denied
  permission means no notification.
- Use `PendingIntent` with `FLAG_IMMUTABLE` unless mutability is required, and
  validate the target.
- Group and rate-limit; one notification per event, not per retry.
- Notification taps are a deep-link surface: treat the extra data as untrusted.

## Reboot and rescheduling

WorkManager persists work across reboot. `AlarmManager` alarms do not; a
`BOOT_COMPLETED` receiver must reschedule them. Receivers are short-lived; hand
long work to WorkManager.

## Verification checklist

- Kill the app and confirm the worker still runs.
- Toggle airplane mode and confirm the network constraint holds.
- Reboot and confirm scheduled work survives (or is rescheduled).
- Force-stop and note that WorkManager work is cancelled until the app runs again.
- Post the notification with the permission granted and denied.
- Check the foreground-service notification matches its type.
