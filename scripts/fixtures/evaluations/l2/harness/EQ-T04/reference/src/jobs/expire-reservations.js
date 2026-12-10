/**
 * Scheduled job: release reservations whose hold expired. The service does the
 * release in one guarded transaction, so overlapping job runs release once.
 */
export async function runExpiryJob(context, now = new Date()) {
  return context.inventory.releaseExpired(now);
}
