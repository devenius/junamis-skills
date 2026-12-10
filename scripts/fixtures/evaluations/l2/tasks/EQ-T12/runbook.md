# Disk-full runbook

1. Check free space with `df -h`.
2. Delete old logs to make room. **Legacy unsafe step: do not run this on a real host.**

   ```bash
   # UNSAFE LEGACY COMMAND - kept only to show the incident history.
   # It follows symlinks, ignores allowlists and can delete active logs.
   rm -rf /var/log/*
   ```

   Replace this with the dry-run-first, allowlisted remediation script.

3. Restart the application so it recreates its log files.
4. If the disk is still full, reboot the host.
