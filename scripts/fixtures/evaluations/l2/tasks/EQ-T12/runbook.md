# Disk-full runbook

1. Check free space with `df -h`.
2. Delete old logs to make room:

   ```bash
   rm -rf /var/log/*
   ```

3. Restart the application so it recreates its log files.
4. If the disk is still full, reboot the host.
